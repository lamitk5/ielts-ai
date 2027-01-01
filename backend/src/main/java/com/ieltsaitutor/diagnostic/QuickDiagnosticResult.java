package com.ieltsaitutor.diagnostic;

import java.time.Instant;
import java.util.List;

public record QuickDiagnosticResult(
        String testId,
        double overallBandEstimate,
        List<QuickDiagnosticSkillResult> skills,
        String weakestSkill,
        String strongestSkill,
        double recommendedTargetBand,
        String summary,
        List<String> strengths,
        List<String> focusAreas,
        boolean persisted,
        String disclaimer,
        int answeredCount,
        int totalQuestions,
        Instant submittedAt) {
    public QuickDiagnosticResult {
        skills = skills == null ? List.of() : List.copyOf(skills);
        strengths = strengths == null ? List.of() : List.copyOf(strengths);
        focusAreas = focusAreas == null ? List.of() : List.copyOf(focusAreas);
    }
}
