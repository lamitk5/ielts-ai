package com.ieltsaitutor.diagnostic;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcQuickDiagnosticRepository implements QuickDiagnosticPersistenceRepository {
    private static final Set<String> CANONICAL_EVENT_SKILLS = Set.of("READING", "LISTENING", "WRITING", "SPEAKING");

    private final NamedParameterJdbcTemplate jdbc;

    public JdbcQuickDiagnosticRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean saveSkillResults(UUID userId, List<QuickDiagnosticSkillResult> skills,
            List<GradedAnswer> gradedAnswers, Instant now) {
        Timestamp ts = Timestamp.from(now == null ? Instant.now() : now);
        String upsertSql = """
                INSERT INTO student_skill_profiles (
                    user_id, skill, attempt_count, evaluated_item_count, accuracy_rate,
                    latest_band_estimate, evidence_state, recent_trend,
                    strength_count, weakness_count, last_attempt_at, as_of
                ) VALUES (
                    :userId, :skill, 1, :evaluatedItemCount, :accuracyRate,
                    :latestBandEstimate, 'OBSERVATION', 'STABLE',
                    :strengthCount, :weaknessCount, :lastAttemptAt, :asOf
                )
                ON CONFLICT (user_id, skill) DO UPDATE SET
                    attempt_count = student_skill_profiles.attempt_count + 1,
                    evaluated_item_count = EXCLUDED.evaluated_item_count,
                    accuracy_rate = EXCLUDED.accuracy_rate,
                    latest_band_estimate = EXCLUDED.latest_band_estimate,
                    evidence_state = 'OBSERVATION',
                    recent_trend = CASE
                        WHEN student_skill_profiles.latest_band_estimate IS NULL THEN 'STABLE'
                        WHEN EXCLUDED.latest_band_estimate > student_skill_profiles.latest_band_estimate THEN 'IMPROVING'
                        WHEN EXCLUDED.latest_band_estimate < student_skill_profiles.latest_band_estimate THEN 'DECLINING'
                        ELSE 'STABLE'
                    END,
                    strength_count = EXCLUDED.strength_count,
                    weakness_count = EXCLUDED.weakness_count,
                    last_attempt_at = EXCLUDED.last_attempt_at,
                    as_of = EXCLUDED.as_of
                """;

        for (QuickDiagnosticSkillResult item : skills) {
            double rawRate = item.totalCount() <= 0 ? 0.0 : item.correctCount() / (double) item.totalCount();
            BigDecimal accuracyRate = BigDecimal.valueOf(Math.max(0.0, Math.min(1.0, rawRate)))
                    .setScale(5, RoundingMode.HALF_UP);
            BigDecimal bandEstimate = BigDecimal.valueOf(item.estimatedBand())
                    .setScale(1, RoundingMode.HALF_UP);
            int weaknessCount = Math.max(0, item.totalCount() - item.correctCount());
            jdbc.update(upsertSql, new MapSqlParameterSource()
                    .addValue("userId", userId)
                    .addValue("skill", item.skill())
                    .addValue("evaluatedItemCount", item.totalCount())
                    .addValue("accuracyRate", accuracyRate)
                    .addValue("latestBandEstimate", bandEstimate)
                    .addValue("strengthCount", item.correctCount())
                    .addValue("weaknessCount", weaknessCount)
                    .addValue("lastAttemptAt", ts)
                    .addValue("asOf", ts));
        }

        recordAnalyticsEvents(userId, gradedAnswers, ts);
        return true;
    }

    private void recordAnalyticsEvents(UUID userId, List<GradedAnswer> gradedAnswers, Timestamp ts) {
        if (gradedAnswers == null || gradedAnswers.isEmpty()) {
            return;
        }
        UUID attemptId = UUID.randomUUID();
        String insertEventSql = """
                INSERT INTO learning_events (
                    id, user_id, event_type, skill, practice_set_id, attempt_id, question_id,
                    source_reference, payload, occurred_at, recorded_at
                ) VALUES (
                    :id, :userId, :eventType, :skill, :practiceSetId, :attemptId, :questionId,
                    :sourceReference, CAST(:payload AS jsonb), :occurredAt, :recordedAt
                )
                ON CONFLICT DO NOTHING
                """;
        Set<String> completedSkills = new LinkedHashSet<>();
        for (GradedAnswer answer : gradedAnswers) {
            if (!answer.answered() || !CANONICAL_EVENT_SKILLS.contains(answer.skill())) {
                continue;
            }
            completedSkills.add(answer.skill());
            String eventType = answer.correct() ? "QUESTION_CORRECT" : "QUESTION_INCORRECT";
            String payload = "{\"questionType\":\"PLACEMENT_" + answer.skill() + "\",\"testId\":\""
                    + QuickDiagnosticService.TEST_ID + "\"}";
            jdbc.update(insertEventSql, new MapSqlParameterSource()
                    .addValue("id", UUID.randomUUID())
                    .addValue("userId", userId)
                    .addValue("eventType", eventType)
                    .addValue("skill", answer.skill())
                    .addValue("practiceSetId", QuickDiagnosticService.TEST_ID)
                    .addValue("attemptId", attemptId)
                    .addValue("questionId", answer.questionId())
                    .addValue("sourceReference", "quick-diagnostic:" + attemptId + ":" + answer.questionId())
                    .addValue("payload", payload)
                    .addValue("occurredAt", ts)
                    .addValue("recordedAt", ts));
        }
        for (String skill : completedSkills) {
            String payload = "{\"testId\":\"" + QuickDiagnosticService.TEST_ID + "\"}";
            jdbc.update(insertEventSql, new MapSqlParameterSource()
                    .addValue("id", UUID.randomUUID())
                    .addValue("userId", userId)
                    .addValue("eventType", "PRACTICE_COMPLETED")
                    .addValue("skill", skill)
                    .addValue("practiceSetId", QuickDiagnosticService.TEST_ID)
                    .addValue("attemptId", attemptId)
                    .addValue("questionId", null)
                    .addValue("sourceReference", "quick-diagnostic:" + attemptId + ":completed:" + skill)
                    .addValue("payload", payload)
                    .addValue("occurredAt", ts)
                    .addValue("recordedAt", ts));
        }
    }

    @Override
    public List<StoredSkillSnapshot> findLatestSkills(UUID userId) {
        return jdbc.query("""
                SELECT skill, attempt_count, evaluated_item_count, accuracy_rate,
                       latest_band_estimate, strength_count, last_attempt_at
                FROM student_skill_profiles
                WHERE user_id = :userId
                  AND skill IN ('READING', 'LISTENING', 'VOCABULARY', 'WRITING')
                  AND latest_band_estimate IS NOT NULL
                """,
                new MapSqlParameterSource("userId", userId),
                (rs, row) -> {
                    Object bandObj = rs.getObject("latest_band_estimate");
                    Double band = bandObj == null ? null : ((Number) bandObj).doubleValue();
                    Timestamp lastAttempt = rs.getTimestamp("last_attempt_at");
                    return new StoredSkillSnapshot(
                            rs.getString("skill"),
                            rs.getInt("attempt_count"),
                            rs.getInt("evaluated_item_count"),
                            rs.getDouble("accuracy_rate"),
                            band,
                            rs.getInt("strength_count"),
                            lastAttempt == null ? null : lastAttempt.toInstant());
                });
    }
}
