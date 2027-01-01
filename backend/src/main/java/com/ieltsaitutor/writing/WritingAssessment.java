package com.ieltsaitutor.writing;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonIgnore;

public record WritingAssessment(
        String status,
        UUID userId,
        String taskId,
        Double overallBandEstimate,
        Map<String, String> criteria,
        List<String> strengths,
        List<String> issues,
        List<String> suggestions,
        List<String> citations,
        String groundingStatus,
        boolean grounded,
        String disclaimer,
        Instant createdAt,
        @JsonIgnore String submittedText,
        int wordCount,
        List<WritingInlineIssue> inlineIssues,
        List<WritingLexicalUpgrade> lexicalUpgrades,
        WritingBand8Sample band8Sample) {

    public WritingAssessment {
        criteria = criteria == null ? Map.of() : criteria;
        strengths = strengths == null ? List.of() : List.copyOf(strengths);
        issues = issues == null ? List.of() : List.copyOf(issues);
        suggestions = suggestions == null ? List.of() : List.copyOf(suggestions);
        citations = citations == null ? List.of() : List.copyOf(citations);
        inlineIssues = inlineIssues == null ? List.of() : List.copyOf(inlineIssues);
        lexicalUpgrades = lexicalUpgrades == null ? List.of() : List.copyOf(lexicalUpgrades);
    }

    public WritingAssessment(
            String status, UUID userId, String taskId, Double overallBandEstimate,
            Map<String, String> criteria, List<String> strengths, List<String> issues, List<String> suggestions,
            List<String> citations, String groundingStatus, boolean grounded, String disclaimer, Instant createdAt,
            String submittedText, int wordCount) {
        this(status, userId, taskId, overallBandEstimate, criteria, strengths, issues, suggestions,
                citations, groundingStatus, grounded, disclaimer, createdAt, submittedText, wordCount,
                List.of(), List.of(), null);
    }

    public static WritingAssessment unavailable(UUID userId, String taskId) {
        return new WritingAssessment("UNAVAILABLE", userId, taskId, null, Map.of(), List.of(), List.of(), List.of(),
                List.of(), "NOT_ENABLED", false, "Chưa có đánh giá AI khả dụng cho bài viết này.", Instant.now(), null, 0);
    }
}
