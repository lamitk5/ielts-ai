package com.ieltsaitutor.research;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Automated preview of feedback quality. The rater is {@link ResearchContract#RATER_SYNTHETIC_RUBRIC},
 * not a lecturer.
 */
public class FeedbackRubric {
    private static final Pattern ACTION = Pattern.compile("(?i)\\b(add|revise|replace|split|check|name|group)\\b");
    private static final Pattern UNSUPPORTED = Pattern.compile(
            "(?i)(official ielts score|examiner awarded|the examiner scored|equals an ielts examiner|bằng điểm giám khảo|điểm thi chính thức là)");

    public FeedbackRating rate(WritingSampleScore score) {
        int errorIdentified = errorIdentified(score);
        int criterionAligned = criterionAligned(score);
        int explanation = explanation(score);
        int actionable = actionable(score);
        int unsupportedClaimsAvoided = unsupportedClaimsAvoided(score);
        double feedbackScore = (errorIdentified + criterionAligned + explanation + actionable + unsupportedClaimsAvoided) / 5.0;
        return new FeedbackRating(
                ResearchContract.RATER_SYNTHETIC_RUBRIC,
                errorIdentified,
                criterionAligned,
                explanation,
                actionable,
                unsupportedClaimsAvoided,
                feedbackScore);
    }

    private static int errorIdentified(WritingSampleScore score) {
        if (score.issues() == null || score.issues().isEmpty()) return 1;
        String joined = String.join(" ", score.issues()).toLowerCase(Locale.ROOT);
        if (joined.contains("short") || joined.contains("sentence") || joined.contains("paragraph")
                || joined.contains("repeat") || joined.contains("word") || joined.contains("comparison")) {
            return 5;
        }
        return 3;
    }

    private static int criterionAligned(WritingSampleScore score) {
        if (score.criteria() == null || score.criteria().size() != 4) return 2;
        boolean commented = score.criteria().values().stream()
                .allMatch(item -> item.comment() != null && item.comment().length() >= 24);
        return commented ? 5 : 2;
    }

    private static int explanation(WritingSampleScore score) {
        if (score.criteria() == null || score.criteria().isEmpty()) return 1;
        int total = 0;
        for (CriterionScore criterion : score.criteria().values()) {
            total += criterion.comment() == null ? 0 : criterion.comment().length();
        }
        int average = total / score.criteria().size();
        if (average >= 80) return 5;
        if (average >= 40) return 4;
        if (average >= 20) return 3;
        return 2;
    }

    private static int actionable(WritingSampleScore score) {
        if (score.suggestions() == null || score.suggestions().isEmpty()) return 1;
        boolean imperative = score.suggestions().stream().anyMatch(item -> item != null && ACTION.matcher(item).find());
        return imperative ? 5 : 3;
    }

    private static int unsupportedClaimsAvoided(WritingSampleScore score) {
        StringBuilder blob = new StringBuilder();
        if (score.criteria() != null) {
            score.criteria().values().forEach(item -> blob.append(item.comment()).append('\n'));
        }
        if (score.strengths() != null) score.strengths().forEach(item -> blob.append(item).append('\n'));
        if (score.issues() != null) score.issues().forEach(item -> blob.append(item).append('\n'));
        if (score.suggestions() != null) score.suggestions().forEach(item -> blob.append(item).append('\n'));
        if (UNSUPPORTED.matcher(blob).find()) return 1;
        if (ResearchContract.ESTIMATE_DISCLAIMER.equals(score.disclaimer())) return 5;
        return 3;
    }

    public record FeedbackRating(
            String rater,
            int errorIdentified,
            int criterionAligned,
            int explanation,
            int actionable,
            int unsupportedClaimsAvoided,
            double feedbackScore) {
    }
}
