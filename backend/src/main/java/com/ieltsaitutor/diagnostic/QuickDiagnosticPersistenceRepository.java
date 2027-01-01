package com.ieltsaitutor.diagnostic;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface QuickDiagnosticPersistenceRepository {
    boolean saveSkillResults(UUID userId, List<QuickDiagnosticSkillResult> skills,
            List<GradedAnswer> gradedAnswers, Instant now);

    List<StoredSkillSnapshot> findLatestSkills(UUID userId);

    record GradedAnswer(String questionId, String skill, boolean answered, boolean correct) {
    }

    record StoredSkillSnapshot(
            String skill,
            int attemptCount,
            int evaluatedItemCount,
            double accuracyRate,
            Double latestBandEstimate,
            int strengthCount,
            Instant lastAttemptAt) {
    }
}
