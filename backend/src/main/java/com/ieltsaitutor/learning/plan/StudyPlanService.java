package com.ieltsaitutor.learning.plan;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

import com.ieltsaitutor.learning.intelligence.LearningEvent;
import com.ieltsaitutor.learning.intelligence.Skill;
import com.ieltsaitutor.learning.intelligence.StudentSkillProfile;
import com.ieltsaitutor.onboarding.LearnerOnboardingProfile;
import com.ieltsaitutor.profile.LearnerProfile;

public class StudyPlanService {
    private static final double DEFAULT_BASELINE_BAND = 5.5;
    private static final double DEFAULT_TARGET_BAND = 7.0;
    private static final long DEFAULT_STARTER_DAYS = 84L;
    private static final int DEFAULT_DAILY_MINUTES = 45;

    public StudyPlan build(LearnerProfile profile, List<StudentSkillProfile> skills,
            List<LearningEvent> events, int vocabularyReviewCount, LocalDate today) {
        return buildInternal(toOnboarding(profile), skills, events, vocabularyReviewCount, today,
                null, null, false);
    }

    public StudyPlan buildForLearner(LearnerProfile profile, List<StudentSkillProfile> skills,
            List<LearningEvent> events, int vocabularyReviewCount, LocalDate today,
            Double persistedOverallBand, String persistedWeakestSkill) {
        return buildInternal(toOnboarding(profile), skills, events, vocabularyReviewCount, today,
                persistedOverallBand, persistedWeakestSkill, true);
    }

    public StudyPlan build(LearnerOnboardingProfile profile, List<StudentSkillProfile> skills,
            List<LearningEvent> events, int vocabularyReviewCount, LocalDate today) {
        return buildInternal(profile, skills, events, vocabularyReviewCount, today,
                null, null, false);
    }

    private StudyPlan buildInternal(
            LearnerOnboardingProfile profile,
            List<StudentSkillProfile> skills,
            List<LearningEvent> events,
            int vocabularyReviewCount,
            LocalDate today,
            Double persistedOverallBand,
            String persistedWeakestSkill,
            boolean includeStarterRecommendations) {

        LocalDate referenceDate = today == null ? LocalDate.now() : today;
        List<StudentSkillProfile> measured = skills == null ? List.of() : skills.stream()
                .filter(item -> item.evidenceState() != null && item.evidenceState().name().equals("OBSERVATION"))
                .sorted(Comparator.comparingDouble(StudentSkillProfile::accuracyRate))
                .toList();

        Double measuredBand = persistedOverallBand;
        if (measuredBand == null) {
            measuredBand = measured.stream()
                    .map(StudentSkillProfile::latestBandEstimate)
                    .filter(Objects::nonNull)
                    .mapToDouble(Double::doubleValue)
                    .average()
                    .stream()
                    .map(StudyPlanService::roundHalf)
                    .boxed()
                    .findFirst()
                    .orElse(null);
        } else {
            measuredBand = roundHalf(measuredBand);
        }

        boolean hasOnboardingGoal = profile != null && (profile.isGoalEstablished()
                || profile.targetBand() != null
                || profile.targetExamDate() != null
                || profile.perceivedWeakestSkill() != null
                || (profile.selfReportedLevel() != null && !profile.selfReportedLevel().isBlank()));
        boolean needsCalibration = measured.isEmpty() && measuredBand == null && !hasOnboardingGoal;

        double effectiveBaseline = measuredBand != null
                ? measuredBand
                : baselineFromLevel(profile == null ? null : profile.selfReportedLevel());

        Double configuredTarget = profile == null ? null : profile.targetBand();
        double effectiveTarget = configuredTarget != null
                ? clampBand(roundHalf(configuredTarget))
                : (measuredBand != null ? Math.min(8.5, roundHalf(measuredBand + 1.0)) : DEFAULT_TARGET_BAND);
        if (effectiveTarget < effectiveBaseline) {
            effectiveTarget = Math.min(8.5, roundHalf(effectiveBaseline + 0.5));
        }

        double bandGap = Math.max(0.0, roundHalf(effectiveTarget - effectiveBaseline));

        LocalDate examDate = profile == null ? null : profile.targetExamDate();
        long daysRemaining = examDate != null
                ? Math.max(0, ChronoUnit.DAYS.between(referenceDate, examDate))
                : DEFAULT_STARTER_DAYS;

        int dailyMinutes = (profile != null && profile.dailyStudyMinutes() != null && profile.dailyStudyMinutes() >= 5)
                ? profile.dailyStudyMinutes()
                : DEFAULT_DAILY_MINUTES;

        String weakestSkill = resolveWeakestSkill(measured, persistedWeakestSkill, profile);

        List<StudyPlanRecommendation> recommendations = new ArrayList<>();
        if (!measured.isEmpty()) {
            for (StudentSkillProfile item : measured.stream().limit(4).toList()) {
                String skill = item.skill().name();
                String reason = item == measured.get(0)
                        ? "Ưu tiên cải thiện kỹ năng yếu nhất (weakest skill) dựa trên kết quả luyện tập đã hoàn thành."
                        : "Duy trì luyện tập đều đặn để giữ cân bằng cả 4 kỹ năng IELTS.";
                recommendations.add(new StudyPlanRecommendation(
                        skill, title(item.skill()), minutes(item.skill()), reason, route(item.skill())));
            }
        } else if (profile != null && profile.perceivedWeakestSkill() != null) {
            Skill skill = profile.perceivedWeakestSkill();
            recommendations.add(new StudyPlanRecommendation(
                    skill.name(), title(skill), minutes(skill),
                    "Được đề xuất ưu tiên vì đây là kỹ năng bạn chọn tập trung cải thiện.", route(skill)));
        } else if (includeStarterRecommendations) {
            recommendations.add(new StudyPlanRecommendation(
                    "IELTS", "Làm bài kiểm tra đầu vào (10 phút)", 10,
                    "Đo ước lượng Band hiện tại ở 4 mảng cốt lõi để cá nhân hóa chính xác từng tuần học.",
                    "/diagnostic"));
            recommendations.add(new StudyPlanRecommendation(
                    weakestSkill, skillTitle(weakestSkill), 25,
                    "Khởi động Giai đoạn 1 với bài luyện trọng tâm giúp vá lỗ hổng nhanh nhất.",
                    primaryPracticeRoute(weakestSkill)));
            recommendations.add(new StudyPlanRecommendation(
                    "VOCABULARY", "Nạp gói từ vựng IELTS Band 7.0–8.5", 15,
                    "Xây nền từ vựng & collocation học thuật thiết yếu cho Reading và Writing Task 2.",
                    "/vocabulary"));
        }

        if (vocabularyReviewCount > 0) {
            recommendations.add(new StudyPlanRecommendation(
                    "VOCABULARY", "Ôn lại từ vựng đã lưu", 10,
                    "Bạn đang có " + vocabularyReviewCount + " từ vựng trong sổ tay sẵn sàng ôn tập bằng Flashcard.",
                    "/vocabulary"));
        }

        List<StudyPlanPhase> phases = buildPhases(effectiveBaseline, effectiveTarget, bandGap,
                daysRemaining, dailyMinutes, weakestSkill, needsCalibration);
        String summary = buildSummary(measuredBand, effectiveBaseline, effectiveTarget, bandGap,
                daysRemaining, dailyMinutes, weakestSkill, needsCalibration);

        Double returnedTarget = configuredTarget != null ? configuredTarget : effectiveTarget;
        return new StudyPlan(
                measuredBand,
                returnedTarget,
                examDate,
                daysRemaining,
                recommendations,
                bandGap,
                dailyMinutes,
                weakestSkill,
                needsCalibration,
                summary,
                phases);
    }

    private List<StudyPlanPhase> buildPhases(
            double startBand,
            double targetBand,
            double bandGap,
            long daysRemaining,
            int dailyMinutes,
            String weakestSkill,
            boolean needsCalibration) {

        long effectiveDays = daysRemaining > 0 ? daysRemaining : DEFAULT_STARTER_DAYS;
        int totalWeeks = Math.max(3, (int) Math.ceil(effectiveDays / 7.0));
        int p1End = Math.max(1, (int) Math.round(totalWeeks / 3.0));
        int p2Start = p1End + 1;
        int p2End = Math.max(p2Start, (int) Math.round((totalWeeks * 2.0) / 3.0));
        int p3Start = Math.min(totalWeeks, p2End + 1);

        double p1Band = milestoneBand(startBand, targetBand, 0.35);
        double p2Band = milestoneBand(startBand, targetBand, 0.70);
        if (p2Band < p1Band) {
            p2Band = p1Band;
        }
        double p3Band = targetBand;

        Set<String> p1Focus = new LinkedHashSet<>();
        p1Focus.add(weakestSkill);
        p1Focus.add("VOCABULARY");
        if (p1Focus.size() < 2) {
            p1Focus.add("READING");
        }

        int coreBlock = Math.max(20, Math.min(40, (int) Math.round(dailyMinutes * 0.55)));
        int vocabBlock = Math.max(10, Math.min(20, (int) Math.round(dailyMinutes * 0.30)));

        List<StudyPlanTask> phase1Tasks = List.of(
                new StudyPlanTask(
                        "p1-t1",
                        needsCalibration
                                ? "Hoàn thành bài kiểm tra đầu vào IELTS (10 phút) để hiệu chuẩn Band gốc"
                                : "Đo kiểm tra lại Band ước lượng sau mỗi 2 tuần vá lỗ hổng",
                        "IELTS",
                        needsCalibration ? "Ngay tuần 1" : "2 tuần/lần",
                        10,
                        "/diagnostic",
                        needsCalibration ? "Làm Test đầu vào" : "Đo lại năng lực"),
                new StudyPlanTask(
                        "p1-t2",
                        weakestDrillTitle(weakestSkill),
                        weakestSkill,
                        "3 buổi/tuần",
                        coreBlock,
                        primaryPracticeRoute(weakestSkill),
                        primaryActionLabel(weakestSkill)),
                new StudyPlanTask(
                        "p1-t3",
                        "Nạp 1 gói từ vựng học thuật IELTS & ôn Flashcard hằng ngày",
                        "VOCABULARY",
                        "5 buổi/tuần",
                        vocabBlock,
                        "/vocabulary",
                        "Mở sổ tay Từ vựng"));

        List<StudyPlanTask> phase2Tasks = List.of(
                new StudyPlanTask(
                        "p2-t1",
                        "Viết & sửa dàn ý + bài luận Writing Task 2 theo tiêu chí chấm IELTS",
                        "WRITING",
                        "2 buổi/tuần",
                        Math.max(30, Math.min(45, dailyMinutes)),
                        "/practice/writing",
                        "Luyện Writing"),
                new StudyPlanTask(
                        "p2-t2",
                        "Luyện nói Speaking Part 1–3, rà phát âm và mở rộng ý học thuật",
                        "SPEAKING",
                        "3 buổi/tuần",
                        20,
                        "/practice/speaking",
                        "Luyện Speaking"),
                new StudyPlanTask(
                        "p2-t3",
                        "Luyện Reading theo dạng bài bẫy (True/False/Not Given, Matching Headings)",
                        "READING",
                        "2 buổi/tuần",
                        25,
                        "/practice/reading",
                        "Luyện Reading"),
                new StudyPlanTask(
                        "p2-t4",
                        "Luyện Listening nhận diện từ đồng nghĩa & bẫy tự sửa thông tin (Part 2–4)",
                        "LISTENING",
                        "2 buổi/tuần",
                        25,
                        "/practice/listening",
                        "Luyện Listening"));

        List<StudyPlanTask> phase3Tasks = List.of(
                new StudyPlanTask(
                        "p3-t1",
                        "Làm đề Reading bấm giờ trong Phòng thi ảo và phân tích từng câu sai",
                        "READING",
                        "2 đề/tuần",
                        60,
                        "/practice/exam/reading",
                        "Vào phòng Reading"),
                new StudyPlanTask(
                        "p3-t2",
                        "Làm đề Listening bấm giờ 30 phút và đối chiếu tapescript",
                        "LISTENING",
                        "2 đề/tuần",
                        35,
                        "/practice/exam/listening",
                        "Vào phòng Listening"),
                new StudyPlanTask(
                        "p3-t3",
                        "Thi thử IELTS Mock Test tổng hợp để rèn sức bền phòng thi",
                        "IELTS",
                        "1 đề/tuần",
                        90,
                        "/mock-tests",
                        "Làm Mock Test"),
                new StudyPlanTask(
                        "p3-t4",
                        "Rà soát xu hướng điểm & nhóm lỗi lặp lại trên bảng Phân tích",
                        "IELTS",
                        "Cuối mỗi tuần",
                        15,
                        "/analytics",
                        "Xem phân tích"));

        StudyPlanPhase phase1 = new StudyPlanPhase(
                1,
                "Giai đoạn 1: Xây nền tảng & Vá lỗ hổng",
                formatWeekRange(1, p1End),
                p1Band,
                String.format(Locale.ROOT,
                        "Tập trung vá kỹ năng yếu nhất (%s) và củng cố vốn từ vựng học thuật để ổn định nền Band %.1f.",
                        skillVietnameseLabel(weakestSkill), p1Band),
                List.copyOf(p1Focus),
                phase1Tasks);

        StudyPlanPhase phase2 = new StudyPlanPhase(
                2,
                "Giai đoạn 2: Tăng tốc 4 kỹ năng & Chiến thuật Band cao",
                formatWeekRange(p2Start, p2End),
                p2Band,
                String.format(Locale.ROOT,
                        "Nâng độ chính xác ở cả 4 kỹ năng, chuẩn hóa lập luận Writing & độ trôi chảy Speaking để chạm mốc Band %.1f.",
                        p2Band),
                List.of("WRITING", "SPEAKING", "READING", "LISTENING"),
                phase2Tasks);

        StudyPlanPhase phase3 = new StudyPlanPhase(
                3,
                "Giai đoạn 3: Thi thử áp lực thật & Bứt phá Band " + formatBand(p3Band),
                formatWeekRange(p3Start, totalWeeks),
                p3Band,
                String.format(Locale.ROOT,
                        "Luyện đề bấm giờ chuẩn Computer-Delivered IELTS, khóa lỗi lặp lại và giữ phong độ ổn định ở Band %.1f (%.1f band tăng trưởng).",
                        p3Band, bandGap),
                List.of("READING", "LISTENING", "WRITING", "SPEAKING"),
                phase3Tasks);

        return List.of(phase1, phase2, phase3);
    }

    private static String buildSummary(
            Double measuredBand,
            double effectiveBaseline,
            double targetBand,
            double bandGap,
            long daysRemaining,
            int dailyMinutes,
            String weakestSkill,
            boolean needsCalibration) {
        if (needsCalibration) {
            return String.format(Locale.ROOT,
                    "Lộ trình khởi điểm 3 giai đoạn (%d ngày, %d phút/ngày) giúp bạn đi từ nền dự kiến Band %.1f lên mục tiêu Band %.1f (+%.1f Band). Hãy làm bài Test đầu vào 10 phút hoặc chỉnh mục tiêu ngay bên dưới để giáo viên AI cá nhân hóa sát năng lực thực tế của bạn.",
                    daysRemaining, dailyMinutes, effectiveBaseline, targetBand, bandGap);
        }
        String currentLabel = measuredBand != null
                ? String.format(Locale.ROOT, "Band ước lượng %.1f", measuredBand)
                : String.format(Locale.ROOT, "mức khởi điểm Band %.1f", effectiveBaseline);
        return String.format(Locale.ROOT,
                "Từ %s đến mục tiêu Band %.1f (cần tăng +%.1f Band trong %d ngày với nhịp %d phút/ngày), chiến lược tối ưu là dành Giai đoạn 1 vá kỹ năng %s trước khi tăng tốc đồng đều 4 kỹ năng và luyện đề bấm giờ.",
                currentLabel, targetBand, bandGap, daysRemaining, dailyMinutes, skillVietnameseLabel(weakestSkill));
    }

    private static String resolveWeakestSkill(
            List<StudentSkillProfile> measured,
            String persistedWeakestSkill,
            LearnerOnboardingProfile profile) {
        if (persistedWeakestSkill != null && !persistedWeakestSkill.isBlank()) {
            String normalized = persistedWeakestSkill.trim().toUpperCase(Locale.ROOT);
            if (normalized.equals("READING") || normalized.equals("LISTENING")
                    || normalized.equals("WRITING") || normalized.equals("SPEAKING")) {
                return normalized;
            }
        }
        if (!measured.isEmpty()) {
            return measured.get(0).skill().name();
        }
        if (profile != null && profile.perceivedWeakestSkill() != null) {
            return profile.perceivedWeakestSkill().name();
        }
        return "READING";
    }

    private static LearnerOnboardingProfile toOnboarding(LearnerProfile profile) {
        if (profile == null) {
            return null;
        }
        return new LearnerOnboardingProfile(
                profile.id(), profile.selfReportedLevel(), profile.targetBand(), profile.targetExamDate(),
                profile.perceivedWeakestSkill(), profile.dailyStudyMinutes(), profile.studyDaysPerWeek(),
                profile.onboardingState(), "SELF_REPORTED", "LEARNER_DECLARATION",
                null, null, null, profile.onboardingVersion(), profile.createdAt(), profile.updatedAt());
    }

    private static double baselineFromLevel(String selfReportedLevel) {
        if (selfReportedLevel == null) {
            return DEFAULT_BASELINE_BAND;
        }
        return switch (selfReportedLevel.trim().toUpperCase(Locale.ROOT)) {
            case "BEGINNER" -> 4.5;
            case "ADVANCED" -> 6.5;
            default -> DEFAULT_BASELINE_BAND;
        };
    }

    private static double milestoneBand(double start, double target, double fraction) {
        if (target <= start) {
            return target;
        }
        double raw = start + (target - start) * fraction;
        double rounded = roundHalf(raw);
        return Math.max(start, Math.min(target, rounded));
    }

    private static String formatWeekRange(int startWeek, int endWeek) {
        if (endWeek <= startWeek) {
            return "Tuần " + startWeek;
        }
        return "Tuần " + startWeek + "–" + endWeek;
    }

    private static double roundHalf(double value) {
        return Math.floor(value * 2.0 + 0.5) / 2.0;
    }

    private static double clampBand(double value) {
        return Math.max(4.0, Math.min(9.0, value));
    }

    private static String formatBand(double value) {
        return String.format(Locale.ROOT, "%.1f", value);
    }

    private static String skillVietnameseLabel(String skill) {
        return switch (skill == null ? "" : skill.toUpperCase(Locale.ROOT)) {
            case "READING" -> "Reading (Đọc hiểu)";
            case "LISTENING" -> "Listening (Nghe hiểu)";
            case "WRITING" -> "Writing (Viết học thuật)";
            case "SPEAKING" -> "Speaking (Nói)";
            case "VOCABULARY" -> "Từ vựng & Ngữ pháp học thuật";
            default -> "Reading (Đọc hiểu)";
        };
    }

    private static String weakestDrillTitle(String skill) {
        return switch (skill == null ? "" : skill.toUpperCase(Locale.ROOT)) {
            case "LISTENING" -> "Luyện 1 bài Listening học thuật & phân tích bẫy từ khóa";
            case "WRITING" -> "Luyện viết mở bài + thân bài Writing Task 2 mạch lạc";
            case "SPEAKING" -> "Luyện nói Speaking Part 1–2 ghi âm và soát lỗi phát âm";
            case "VOCABULARY" -> "Học collocation học thuật theo chủ đề & luyện đặt câu";
            default -> "Luyện 1 bài Reading học thuật & phân tích câu sai";
        };
    }

    private static String primaryPracticeRoute(String skill) {
        return switch (skill == null ? "" : skill.toUpperCase(Locale.ROOT)) {
            case "LISTENING" -> "/practice/exam/listening";
            case "WRITING" -> "/practice/writing";
            case "SPEAKING" -> "/practice/speaking";
            case "VOCABULARY" -> "/vocabulary";
            default -> "/practice/exam/reading";
        };
    }

    private static String primaryActionLabel(String skill) {
        return switch (skill == null ? "" : skill.toUpperCase(Locale.ROOT)) {
            case "LISTENING" -> "Vào phòng Listening";
            case "WRITING" -> "Luyện Writing";
            case "SPEAKING" -> "Luyện Speaking";
            case "VOCABULARY" -> "Mở sổ tay Từ vựng";
            default -> "Vào phòng Reading";
        };
    }

    private static String skillTitle(String skill) {
        return switch (skill == null ? "" : skill.toUpperCase(Locale.ROOT)) {
            case "LISTENING" -> "Luyện Listening";
            case "WRITING" -> "Luyện Writing";
            case "SPEAKING" -> "Luyện Speaking";
            case "VOCABULARY" -> "Luyện Từ vựng học thuật";
            default -> "Luyện Reading";
        };
    }

    private String title(Skill skill) {
        return switch (skill) {
            case READING -> "Luyện Reading";
            case LISTENING -> "Luyện Listening";
            case WRITING -> "Luyện Writing";
            case SPEAKING -> "Luyện Speaking";
        };
    }

    private int minutes(Skill skill) {
        return skill == Skill.WRITING ? 40 : skill == Skill.SPEAKING ? 15 : 25;
    }

    private String route(Skill skill) {
        return "/practice/" + skill.name().toLowerCase(Locale.ROOT);
    }
}
