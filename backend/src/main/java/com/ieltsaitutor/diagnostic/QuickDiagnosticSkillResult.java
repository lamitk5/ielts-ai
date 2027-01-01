package com.ieltsaitutor.diagnostic;

public record QuickDiagnosticSkillResult(
        String skill,
        int correctCount,
        int totalCount,
        int accuracyPercent,
        double estimatedBand) {
}
