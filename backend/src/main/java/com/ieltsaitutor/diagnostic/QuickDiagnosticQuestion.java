package com.ieltsaitutor.diagnostic;

import java.util.List;

/**
 * Public question view for the 10-minute IELTS Placement Test.
 * Never exposes the correct answer key.
 */
public record QuickDiagnosticQuestion(
        String id,
        String skill,
        String sectionLabel,
        String context,
        String prompt,
        List<String> options) {
    public QuickDiagnosticQuestion {
        options = options == null ? List.of() : List.copyOf(options);
    }
}
