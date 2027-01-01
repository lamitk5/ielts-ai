package com.ieltsaitutor.learning.plan;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.ieltsaitutor.auth.AuthInterceptor;
import com.ieltsaitutor.auth.AuthPrincipal;
import com.ieltsaitutor.learning.intelligence.EvidenceState;
import com.ieltsaitutor.learning.intelligence.LearningIntelligenceService;
import com.ieltsaitutor.learning.intelligence.Skill;
import com.ieltsaitutor.learning.intelligence.StudentSkillProfile;
import com.ieltsaitutor.learning.vocabulary.VocabularyService;
import com.ieltsaitutor.profile.LearnerProfileService;

@RestController
@RequestMapping("/api/study-plan")
public class StudyPlanController {
    private final LearnerProfileService profiles;
    private final LearningIntelligenceService intelligence;
    private final StudyPlanService plans;
    private final VocabularyService vocabulary;
    private final NamedParameterJdbcTemplate jdbc;

    public StudyPlanController(LearnerProfileService profiles, LearningIntelligenceService intelligence,
            VocabularyService vocabulary) {
        this(profiles, intelligence, vocabulary, null);
    }

    @Autowired
    public StudyPlanController(LearnerProfileService profiles, LearningIntelligenceService intelligence,
            VocabularyService vocabulary, @Autowired(required = false) NamedParameterJdbcTemplate jdbc) {
        this.profiles = profiles;
        this.intelligence = intelligence;
        this.vocabulary = vocabulary;
        this.jdbc = jdbc;
        this.plans = new StudyPlanService();
    }

    @GetMapping
    public StudyPlan get(@RequestAttribute(value = AuthInterceptor.PRINCIPAL_ATTRIBUTE, required = false) AuthPrincipal principal) {
        UUID userId = user(principal);
        var profile = profiles.getProfile(userId);
        List<StudentSkillProfile> eventSkills = intelligence.skills(userId);
        PersistedSkillSummary persisted = loadPersistedSkillProfiles(userId);
        List<StudentSkillProfile> mergedSkills = mergeSkills(userId, eventSkills, persisted.bySkill());
        return plans.buildForLearner(
                profile,
                mergedSkills,
                intelligence.activity(userId),
                vocabulary.list(userId, null, null).size(),
                LocalDate.now(),
                persisted.overallBand(),
                persisted.weakestSkill());
    }

    private PersistedSkillSummary loadPersistedSkillProfiles(UUID userId) {
        if (jdbc == null) {
            return PersistedSkillSummary.EMPTY;
        }
        List<PersistedSkillRow> rows = jdbc.query("""
                SELECT skill, attempt_count, evaluated_item_count, accuracy_rate,
                       latest_band_estimate, evidence_state, recent_trend,
                       strength_count, weakness_count, last_attempt_at, as_of
                FROM student_skill_profiles
                WHERE user_id = :userId
                """,
                new MapSqlParameterSource("userId", userId),
                (rs, n) -> {
                    Object bandObj = rs.getObject("latest_band_estimate");
                    Double band = bandObj == null ? null : ((Number) bandObj).doubleValue();
                    Timestamp lastAttempt = rs.getTimestamp("last_attempt_at");
                    Timestamp asOf = rs.getTimestamp("as_of");
                    return new PersistedSkillRow(
                            rs.getString("skill"),
                            rs.getInt("attempt_count"),
                            rs.getInt("evaluated_item_count"),
                            rs.getDouble("accuracy_rate"),
                            band,
                            rs.getString("evidence_state"),
                            rs.getString("recent_trend"),
                            rs.getInt("strength_count"),
                            rs.getInt("weakness_count"),
                            lastAttempt == null ? null : lastAttempt.toInstant(),
                            asOf == null ? Instant.now() : asOf.toInstant());
                });
        if (rows.isEmpty()) {
            return PersistedSkillSummary.EMPTY;
        }
        Map<String, PersistedSkillRow> bySkill = new LinkedHashMap<>();
        List<PersistedSkillRow> banded = new ArrayList<>();
        for (PersistedSkillRow row : rows) {
            bySkill.put(row.skill(), row);
            if (row.latestBandEstimate() != null) {
                banded.add(row);
            }
        }
        Double overallBand = banded.isEmpty()
                ? null
                : Math.floor(banded.stream().mapToDouble(PersistedSkillRow::latestBandEstimate).average().orElse(5.5) * 2.0 + 0.5) / 2.0;
        String weakest = banded.stream()
                .filter(row -> isCanonicalSkill(row.skill()))
                .min(Comparator.comparingDouble(PersistedSkillRow::latestBandEstimate)
                        .thenComparingDouble(PersistedSkillRow::accuracyRate))
                .map(PersistedSkillRow::skill)
                .orElse(null);
        return new PersistedSkillSummary(bySkill, overallBand, weakest);
    }

    private static boolean isCanonicalSkill(String skill) {
        if (skill == null) {
            return false;
        }
        return switch (skill.toUpperCase(java.util.Locale.ROOT)) {
            case "READING", "LISTENING", "WRITING", "SPEAKING" -> true;
            default -> false;
        };
    }

    private List<StudentSkillProfile> mergeSkills(
            UUID userId,
            List<StudentSkillProfile> eventSkills,
            Map<String, PersistedSkillRow> persisted) {
        if (persisted == null || persisted.isEmpty()) {
            return eventSkills == null ? List.of() : eventSkills;
        }
        Map<Skill, StudentSkillProfile> bySkill = new LinkedHashMap<>();
        if (eventSkills != null) {
            for (StudentSkillProfile item : eventSkills) {
                bySkill.put(item.skill(), item);
            }
        }
        List<StudentSkillProfile> merged = new ArrayList<>();
        for (Skill skill : Skill.values()) {
            StudentSkillProfile existing = bySkill.get(skill);
            PersistedSkillRow stored = persisted.get(skill.name());
            if (stored == null) {
                if (existing != null) {
                    merged.add(existing);
                }
                continue;
            }
            int attempts = Math.max(existing == null ? 0 : existing.attemptCount(), stored.attemptCount());
            int evaluated = Math.max(existing == null ? 0 : existing.evaluatedItemCount(), stored.evaluatedItemCount());
            boolean storedNewer = stored.lastAttemptAt() != null
                    && (existing == null || existing.lastAttemptAt() == null
                            || !stored.lastAttemptAt().isBefore(existing.lastAttemptAt()));
            double accuracy = storedNewer || existing == null || existing.evaluatedItemCount() == 0
                    ? stored.accuracyRate()
                    : existing.accuracyRate();
            Double band = stored.latestBandEstimate() != null
                    ? stored.latestBandEstimate()
                    : (existing == null ? null : existing.latestBandEstimate());
            EvidenceState state = (evaluated > 0 || band != null)
                    ? EvidenceState.OBSERVATION
                    : (existing == null ? EvidenceState.INSUFFICIENT_DATA : existing.evidenceState());
            String trend = stored.recentTrend() != null ? stored.recentTrend()
                    : (existing == null ? "STABLE" : existing.recentTrend());
            Instant lastAttempt = storedNewer ? stored.lastAttemptAt()
                    : (existing == null ? stored.lastAttemptAt() : existing.lastAttemptAt());
            merged.add(new StudentSkillProfile(
                    userId, skill, attempts, evaluated, accuracy, band, state, trend,
                    Math.max(existing == null ? 0 : existing.strengthCount(), stored.strengthCount()),
                    Math.max(existing == null ? 0 : existing.weaknessCount(), stored.weaknessCount()),
                    lastAttempt, stored.asOf()));
        }
        return merged;
    }

    private UUID user(AuthPrincipal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Đăng nhập để xem lộ trình.");
        }
        return principal.userId();
    }

    private record PersistedSkillRow(
            String skill,
            int attemptCount,
            int evaluatedItemCount,
            double accuracyRate,
            Double latestBandEstimate,
            String evidenceState,
            String recentTrend,
            int strengthCount,
            int weaknessCount,
            Instant lastAttemptAt,
            Instant asOf) {
    }

    private record PersistedSkillSummary(
            Map<String, PersistedSkillRow> bySkill,
            Double overallBand,
            String weakestSkill) {
        static final PersistedSkillSummary EMPTY = new PersistedSkillSummary(Map.of(), null, null);
    }
}
