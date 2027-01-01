package com.ieltsaitutor.diagnostic;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.ieltsaitutor.auth.AuthException;

@Service
public class QuickDiagnosticService {
    public static final String TEST_ID = "ielts-quick-placement-v1";
    public static final String TITLE = "Bài kiểm tra đầu vào IELTS (10 phút)";
    public static final int ESTIMATED_MINUTES = 10;
    public static final String DISCLAIMER = "Điểm band là ước lượng tham khảo giúp xây dựng lộ trình học cá nhân hóa.";

    private static final List<String> SKILL_ORDER = List.of("READING", "LISTENING", "VOCABULARY", "WRITING");
    private static final List<String> WEAKEST_TIE_PRIORITY = List.of("WRITING", "READING", "LISTENING", "VOCABULARY");

    private static final List<InternalQuestion> QUESTIONS = List.of(
            new InternalQuestion(
                    "q1", "READING", "Reading · Đọc hiểu học thuật",
                    "Urban planners increasingly promote green roofs—vegetated surfaces installed atop commercial buildings—as a way to counteract the urban heat island effect. A five-year study across twelve European municipalities found that green roofs lowered peak rooftop temperatures by up to 18°C and slowed rainwater runoff during heavy storms. Nevertheless, the authors cautioned that structural reinforcement costs and limited water availability during prolonged droughts prevent green roofs from serving as a universal solution for older city districts.",
                    "What does the passage imply about implementing green roofs in older urban districts?",
                    List.of(
                            "They fail to reduce peak rooftop temperatures in European climates.",
                            "Practical engineering and climatic constraints limit their widespread adoption there.",
                            "They eliminate the need for municipal stormwater drainage systems.",
                            "Municipal governments have banned them due to excessive maintenance fees."),
                    "B"),
            new InternalQuestion(
                    "q2", "READING", "Reading · Đọc hiểu học thuật",
                    "For decades, maritime historians assumed that prehistoric coastal communities rarely traded beyond neighbouring bays because their wooden vessels lacked deep keels. Recent underwater excavations in the Aegean, however, have uncovered obsidian blades originating from islands over 150 kilometres away, embedded alongside charred grain in submerged harbours. While these finds do not prove that early seafarers crossed open oceans, they strongly suggest that coastal navigation was considerably more organised and far-reaching than previously thought.",
                    "Which claim best reflects the author's position on prehistoric seafarers?",
                    List.of(
                            "They routinely completed transoceanic voyages despite simple boat designs.",
                            "Their trade networks were restricted to adjacent bays because of wooden hulls.",
                            "Archaeological evidence points to more extensive regional sea trade than earlier scholars believed.",
                            "Obsidian blades were primarily manufactured for agricultural harvesting rather than exchange."),
                    "C"),
            new InternalQuestion(
                    "q3", "READING", "Reading · Đọc hiểu học thuật",
                    "Psychologists use the term 'cognitive offloading' to describe the habit of relying on external tools—such as digital calendars or search engines—to store information that would otherwise be held in memory. Far from signalling mental decline, offloading frees limited working memory for complex problem-solving. Conversely, researchers warn that uncritical reliance on automated prompts can attenuate a person's ability to verify facts independently when technology is unavailable.",
                    "In this context, the word 'attenuate' is closest in meaning to:",
                    List.of("weaken", "accelerate", "guarantee", "duplicate"),
                    "A"),
            new InternalQuestion(
                    "q4", "LISTENING", "Listening · Ngữ cảnh học thuật & hội thoại",
                    "[Hội thoại IELTS Listening Part 3 — Hai sinh viên thảo luận khảo sát giao thông]\nMaya: We originally planned to interview 200 train commuters outside Central Station, didn't we?\nLiam: Yes, though Dr Patel pointed out that we only have four days before the ethics deadline. If we focus specifically on regular cyclists along the river corridor, 80 detailed responses will actually give us cleaner data.\nMaya: Fair point—let's drop the train station survey and go with the 80 cyclists instead.",
                    "What sample group do the two students finally decide to survey?",
                    List.of(
                            "200 train commuters outside Central Station",
                            "80 regular cyclists along the river corridor",
                            "Both train commuters and cyclists over two weeks",
                            "University lecturers selected by Dr Patel"),
                    "B"),
            new InternalQuestion(
                    "q5", "LISTENING", "Listening · Ngữ cảnh học thuật & hội thoại",
                    "[Thông báo IELTS Listening Part 2 — Hướng dẫn thư viện đại học]\nLibrarian: Group study pods on Level 3 can be reserved up to seven days in advance via the student portal. Please note that while weekday bookings are capped at two hours per group, students preparing for final dissertations may request an extra hour on weekends—provided they confirm their booking at the help desk fifteen minutes before arrival.",
                    "Under what condition can dissertation students use a Level 3 study pod for three hours?",
                    List.of(
                            "By reserving the pod more than fourteen days ahead",
                            "By booking on a weekday morning before 9 a.m.",
                            "By booking on a weekend and checking in at the help desk 15 minutes early",
                            "By obtaining written permission from the head librarian"),
                    "C"),
            new InternalQuestion(
                    "q6", "LISTENING", "Listening · Ngữ cảnh học thuật & hội thoại",
                    "[Trích bài giảng IELTS Listening Part 4 — Sinh học biển]\nLecturer: Many textbooks portray rising sea temperatures as the sole cause of reef collapse. Yet long-term monitoring on the Great Barrier Reef reveals a more nuanced pattern: while thermal stress triggers initial coral bleaching, what primarily governs whether a reef rebounds within a decade is local water quality—specifically, limiting agricultural nutrient runoff that fuels competing algae.",
                    "According to the lecturer, what is the primary factor determining whether a bleached coral reef recovers over the long term?",
                    List.of(
                            "The complete elimination of tourism near coastal reefs",
                            "Seasonal shifts in deep-ocean currents",
                            "The genetic diversity of predatory reef fish",
                            "Local water quality, especially controlling agricultural nutrient runoff"),
                    "D"),
            new InternalQuestion(
                    "q7", "VOCABULARY", "Từ vựng & Ngữ pháp học thuật",
                    "Sentence completion (Lexical Resource): Rapidly expanding urban sprawl without public transit investment tends to ______ traffic congestion rather than resolve it.",
                    "Choose the most accurate academic collocation to complete the sentence:",
                    List.of("exacerbate", "alleviate", "compensate", "fabricate"),
                    "A"),
            new InternalQuestion(
                    "q8", "VOCABULARY", "Từ vựng & Ngữ pháp học thuật",
                    "Grammar Range & Accuracy (Band 7.5+): ______ substantial upfront funding, transitioning to solar microgrids substantially lowers rural energy costs over a twenty-year horizon.",
                    "Choose the grammatically accurate and formal opening phrase:",
                    List.of(
                            "Despite it requires",
                            "Although requiring of",
                            "Notwithstanding the need for",
                            "However requiring"),
                    "C"),
            new InternalQuestion(
                    "q9", "VOCABULARY", "Từ vựng & Ngữ pháp học thuật",
                    "Academic Register Upgrade: A candidate wrote in Task 2: \"Aging populations bring a lot of big money problems for governments.\"",
                    "Which revision best upgrades this sentence to natural Band 8.0 academic register?",
                    List.of(
                            "Aging populations make super huge cash troubles for countries.",
                            "Demographic ageing poses considerable fiscal pressures for public budgets.",
                            "Old people always destroy national finance completely.",
                            "The elderly group creates big-size money issues everywhere."),
                    "B"),
            new InternalQuestion(
                    "q10", "WRITING", "Writing Task 2 · Lập luận & Mạch lạc",
                    "IELTS Writing Task 2 Prompt: Some people believe governments should fund free public transport to cut emissions, while others argue that subsidies for electric vehicles are more effective. Discuss both views and give your own opinion.",
                    "Which thesis statement best fulfils Task Response for this prompt?",
                    List.of(
                            "In today's modern world, transport is a very controversial topic with many pros and cons to consider.",
                            "Electric cars are clearly better, so this essay will only explain why public buses are a waste of money.",
                            "Free public transport has existed in several European cities since 2013, and electric cars use lithium batteries.",
                            "While subsidising electric vehicles can accelerate private fleet renewal, investing in fare-free public transit delivers broader emission reductions and social equity—making it the stronger priority."),
                    "D"),
            new InternalQuestion(
                    "q11", "WRITING", "Writing Task 2 · Lập luận & Mạch lạc",
                    "Coherence & Cohesion — Body Paragraph Topic Sentence: \"Flexible remote-work arrangements can significantly alleviate peak-hour pressure on metropolitan transport networks.\"",
                    "Which follow-up sentence develops this topic sentence most logically and cohesively?",
                    List.of(
                            "When even a quarter of office staff work from home two days a week, commuter volumes drop sharply, easing bottlenecks on arterial roads and overcrowded rail lines.",
                            "Moreover, many restaurants near coastal beaches also experience seasonal shifts during the rainy months.",
                            "In conclusion, modern technology has completely transformed education and healthcare over the past century.",
                            "Nevertheless, office workers should still exercise for thirty minutes daily to remain healthy."),
                    "A"),
            new InternalQuestion(
                    "q12", "WRITING", "Writing Task 2 · Lập luận & Mạch lạc",
                    "Academic Hedging & Tone (Band 7.5–8.5): An essay discusses the impact of smartphones on teenagers' sleep quality.",
                    "Which sentence demonstrates appropriate IELTS academic tone without sweeping overgeneralisation?",
                    List.of(
                            "Smartphones undoubtedly ruin the academic future of every single teenager on Earth.",
                            "Nobody under eighteen has ever slept properly since mobile phones were invented.",
                            "Late-night exposure to backlit screens can disrupt adolescents' circadian rhythms, which in turn may impair next-day concentration.",
                            "Phones are 100% harmful for sleep and parents must permanently ban all digital devices."),
                    "C"));

    private final QuickDiagnosticPersistenceRepository repository;
    private final Clock clock;
    private final Map<UUID, QuickDiagnosticResult> fallbackStore = new ConcurrentHashMap<>();

    public QuickDiagnosticService() {
        this(null, Clock.systemUTC());
    }

    @Autowired
    public QuickDiagnosticService(QuickDiagnosticPersistenceRepository repository) {
        this(repository, Clock.systemUTC());
    }

    public QuickDiagnosticService(QuickDiagnosticPersistenceRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock == null ? Clock.systemUTC() : clock;
    }

    public QuickDiagnosticTestResponse getQuickTest(UUID userId) {
        List<QuickDiagnosticQuestion> publicQuestions = QUESTIONS.stream()
                .map(q -> new QuickDiagnosticQuestion(q.id(), q.skill(), q.sectionLabel(), q.context(), q.prompt(), q.options()))
                .toList();
        QuickDiagnosticResult latest = userId == null ? null : latestResult(userId).orElse(null);
        return new QuickDiagnosticTestResponse(TEST_ID, TITLE, ESTIMATED_MINUTES, DISCLAIMER, publicQuestions, latest);
    }

    public Optional<QuickDiagnosticResult> latestResult(UUID userId) {
        if (userId == null) {
            return Optional.empty();
        }
        if (repository != null) {
            List<QuickDiagnosticPersistenceRepository.StoredSkillSnapshot> rows = repository.findLatestSkills(userId);
            if (rows != null && !rows.isEmpty()) {
                return Optional.ofNullable(reconstructFromSnapshots(rows));
            }
        }
        return Optional.ofNullable(fallbackStore.get(userId));
    }

    public QuickDiagnosticResult submit(UUID userId, Map<String, String> rawAnswers) {
        if (userId == null) {
            throw new AuthException("AUTH_UNAUTHORIZED", HttpStatus.UNAUTHORIZED, "Đăng nhập để tiếp tục.");
        }
        if (rawAnswers == null || rawAnswers.isEmpty()) {
            throw new AuthException("DIAGNOSTIC_EMPTY_ANSWERS", HttpStatus.BAD_REQUEST,
                    "Vui lòng trả lời ít nhất 1 câu hỏi trước khi nộp bài đánh giá.");
        }

        Map<String, String> normalizedAnswers = new LinkedHashMap<>();
        for (Map.Entry<String, String> entry : rawAnswers.entrySet()) {
            if (entry.getKey() == null || entry.getValue() == null) {
                continue;
            }
            String key = entry.getKey().trim().toLowerCase(Locale.ROOT);
            String val = entry.getValue().trim();
            if (!key.isEmpty() && !val.isEmpty()) {
                normalizedAnswers.put(key, val);
            }
        }

        Map<String, int[]> skillCounts = new LinkedHashMap<>();
        for (String skill : SKILL_ORDER) {
            skillCounts.put(skill, new int[] { 0, 0 });
        }

        int answeredCount = 0;
        List<QuickDiagnosticPersistenceRepository.GradedAnswer> gradedAnswers = new ArrayList<>();
        for (InternalQuestion q : QUESTIONS) {
            int[] counts = skillCounts.get(q.skill());
            counts[1]++;
            String submitted = normalizedAnswers.get(q.id());
            String normalizedChoice = normalizeChoice(submitted, q.options());
            boolean answered = normalizedChoice != null;
            if (answered) {
                answeredCount++;
            }
            boolean correct = answered && q.correctOption().equals(normalizedChoice);
            if (correct) {
                counts[0]++;
            }
            gradedAnswers.add(new QuickDiagnosticPersistenceRepository.GradedAnswer(q.id(), q.skill(), answered, correct));
        }

        if (answeredCount == 0) {
            throw new AuthException("DIAGNOSTIC_EMPTY_ANSWERS", HttpStatus.BAD_REQUEST,
                    "Vui lòng trả lời ít nhất 1 câu hỏi hợp lệ trước khi nộp bài đánh giá.");
        }

        List<QuickDiagnosticSkillResult> skillResults = new ArrayList<>();
        for (String skill : SKILL_ORDER) {
            int[] counts = skillCounts.get(skill);
            int correct = counts[0];
            int total = counts[1];
            int accuracyPercent = total <= 0 ? 0 : (int) Math.round(correct * 100.0 / total);
            double band = estimateSkillBand(correct, total);
            skillResults.add(new QuickDiagnosticSkillResult(skill, correct, total, accuracyPercent, band));
        }

        Instant now = Instant.now(clock);
        boolean persisted = false;
        if (repository != null) {
            persisted = repository.saveSkillResults(userId, skillResults, gradedAnswers, now);
        }

        QuickDiagnosticResult result = buildResult(skillResults, persisted, answeredCount, QUESTIONS.size(), now);
        fallbackStore.put(userId, result);
        return result;
    }

    private QuickDiagnosticResult reconstructFromSnapshots(
            List<QuickDiagnosticPersistenceRepository.StoredSkillSnapshot> rows) {
        Map<String, QuickDiagnosticPersistenceRepository.StoredSkillSnapshot> bySkill = new LinkedHashMap<>();
        Instant latestTimestamp = null;
        for (QuickDiagnosticPersistenceRepository.StoredSkillSnapshot row : rows) {
            bySkill.put(row.skill(), row);
            if (row.lastAttemptAt() != null && (latestTimestamp == null || row.lastAttemptAt().isAfter(latestTimestamp))) {
                latestTimestamp = row.lastAttemptAt();
            }
        }
        List<QuickDiagnosticSkillResult> skillResults = new ArrayList<>();
        int totalQuestions = 0;
        for (String skill : SKILL_ORDER) {
            var snap = bySkill.get(skill);
            if (snap == null || snap.latestBandEstimate() == null) {
                continue;
            }
            int total = snap.evaluatedItemCount() > 0 ? snap.evaluatedItemCount() : 3;
            int correct = Math.max(0, Math.min(total,
                    snap.strengthCount() > 0 || snap.accuracyRate() == 0.0
                            ? snap.strengthCount()
                            : (int) Math.round(snap.accuracyRate() * total)));
            int accuracyPercent = total <= 0 ? 0 : (int) Math.round(correct * 100.0 / total);
            double band = clampBand(roundIeltsHalf(snap.latestBandEstimate()));
            skillResults.add(new QuickDiagnosticSkillResult(skill, correct, total, accuracyPercent, band));
            totalQuestions += total;
        }
        if (skillResults.isEmpty()) {
            return null;
        }
        return buildResult(skillResults, true, totalQuestions, Math.max(totalQuestions, QUESTIONS.size()),
                latestTimestamp == null ? Instant.now(clock) : latestTimestamp);
    }

    private QuickDiagnosticResult buildResult(
            List<QuickDiagnosticSkillResult> skillResults,
            boolean persisted,
            int answeredCount,
            int totalQuestions,
            Instant submittedAt) {
        double avgBand = skillResults.stream()
                .mapToDouble(QuickDiagnosticSkillResult::estimatedBand)
                .average()
                .orElse(5.5);
        double overallBand = clampBand(roundIeltsHalf(avgBand));
        double recommendedTarget = Math.min(8.5, roundIeltsHalf(overallBand + 1.0));

        QuickDiagnosticSkillResult weakest = skillResults.stream()
                .min(Comparator.comparingDouble(QuickDiagnosticSkillResult::estimatedBand)
                        .thenComparingInt(QuickDiagnosticSkillResult::accuracyPercent)
                        .thenComparingInt(item -> {
                            int idx = WEAKEST_TIE_PRIORITY.indexOf(item.skill());
                            return idx < 0 ? 99 : idx;
                        }))
                .orElse(skillResults.get(0));
        QuickDiagnosticSkillResult strongest = skillResults.stream()
                .max(Comparator.comparingDouble(QuickDiagnosticSkillResult::estimatedBand)
                        .thenComparingInt(QuickDiagnosticSkillResult::accuracyPercent))
                .orElse(skillResults.get(0));

        List<String> strengths = new ArrayList<>();
        List<String> focusAreas = new ArrayList<>();
        for (QuickDiagnosticSkillResult s : skillResults) {
            if (s.estimatedBand() >= 6.5) {
                strengths.add(skillVietnameseName(s.skill()) + " đạt ước lượng Band " + formatBand(s.estimatedBand())
                        + " (" + s.correctCount() + "/" + s.totalCount() + " câu đúng) — nền tảng ổn định để phát huy.");
            } else {
                focusAreas.add(skillVietnameseName(s.skill()) + " mới đạt ước lượng Band " + formatBand(s.estimatedBand())
                        + " (" + s.correctCount() + "/" + s.totalCount() + " câu đúng) — cần ưu tiên vá lỗ hổng ở Giai đoạn 1.");
            }
        }
        if (strengths.isEmpty()) {
            strengths.add(skillVietnameseName(strongest.skill()) + " là điểm sáng nhất hiện tại (Band "
                    + formatBand(strongest.estimatedBand()) + "), phù hợp làm đòn bẩy giữ nhịp tự tin.");
        }
        if (focusAreas.isEmpty()) {
            focusAreas.add("Duy trì độ chính xác học thuật ở " + skillVietnameseName(weakest.skill())
                    + " và tăng tốc luyện đề bấm giờ để bứt phá lên Band " + formatBand(recommendedTarget) + ".");
        }

        String summary = String.format(Locale.ROOT,
                "Hồ sơ khởi điểm ước lượng của bạn đạt Band %.1f. Điểm mạnh nổi bật là %s (Band %.1f), trong khi %s (Band %.1f) là kỹ năng cần ưu tiên cải thiện sớm nhất để chinh phục mục tiêu Band %.1f.",
                overallBand,
                skillVietnameseName(strongest.skill()), strongest.estimatedBand(),
                skillVietnameseName(weakest.skill()), weakest.estimatedBand(),
                recommendedTarget);

        return new QuickDiagnosticResult(
                TEST_ID,
                overallBand,
                skillResults,
                weakest.skill(),
                strongest.skill(),
                recommendedTarget,
                summary,
                strengths,
                focusAreas,
                persisted,
                DISCLAIMER,
                answeredCount,
                totalQuestions,
                submittedAt);
    }

    static double estimateSkillBand(int correct, int total) {
        if (total <= 0 || correct <= 0) {
            return 4.0;
        }
        double ratio = correct / (double) total;
        if (ratio >= 0.99) {
            return 8.5;
        }
        if (ratio >= 0.65) {
            return 6.5;
        }
        if (ratio >= 0.30) {
            return 5.0;
        }
        return 4.0;
    }

    static double roundIeltsHalf(double value) {
        return Math.floor(value * 2.0 + 0.5) / 2.0;
    }

    private static double clampBand(double band) {
        return Math.max(4.0, Math.min(8.5, band));
    }

    private static String normalizeChoice(String raw, List<String> options) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        String upper = trimmed.toUpperCase(Locale.ROOT);
        if (upper.equals("A") || upper.equals("0")) return "A";
        if (upper.equals("B") || upper.equals("1")) return "B";
        if (upper.equals("C") || upper.equals("2")) return "C";
        if (upper.equals("D") || upper.equals("3")) return "D";
        if (upper.length() >= 2 && upper.charAt(1) == '.' && "ABCD".indexOf(upper.charAt(0)) >= 0) {
            return String.valueOf(upper.charAt(0));
        }
        for (int i = 0; i < options.size() && i < 4; i++) {
            if (options.get(i).equalsIgnoreCase(trimmed)) {
                return String.valueOf((char) ('A' + i));
            }
        }
        return upper;
    }

    private static String skillVietnameseName(String skill) {
        return switch (skill) {
            case "READING" -> "Reading (Đọc hiểu)";
            case "LISTENING" -> "Listening (Nghe hiểu)";
            case "VOCABULARY" -> "Từ vựng & Ngữ pháp học thuật";
            case "WRITING" -> "Writing Task 2";
            case "SPEAKING" -> "Speaking";
            default -> skill;
        };
    }

    private static String formatBand(double band) {
        return String.format(Locale.ROOT, "%.1f", band);
    }

    private record InternalQuestion(
            String id,
            String skill,
            String sectionLabel,
            String context,
            String prompt,
            List<String> options,
            String correctOption) {
    }
}
