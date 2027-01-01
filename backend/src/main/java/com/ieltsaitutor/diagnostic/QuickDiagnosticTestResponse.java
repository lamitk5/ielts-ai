package com.ieltsaitutor.diagnostic;

import java.util.List;

public record QuickDiagnosticTestResponse(
        String testId,
        String title,
        int estimatedMinutes,
        String disclaimer,
        List<QuickDiagnosticQuestion> questions,
        QuickDiagnosticResult latestResult) {
    public QuickDiagnosticTestResponse {
        questions = questions == null ? List.of() : List.copyOf(questions);
    }
}
