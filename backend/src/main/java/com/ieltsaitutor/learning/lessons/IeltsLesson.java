package com.ieltsaitutor.learning.lessons;

import java.util.List;

/**
 * Structured IELTS Academic lesson unit with official format alignment, strategy steps,
 * Band 6.0 -> 7.5+ upgrade example, mini-quiz check, and direct practice route.
 */
public record IeltsLesson(
        String id,
        String skill,
        String levelTag,
        String title,
        int estimatedMinutes,
        String examFormatRule,
        List<String> coreSteps,
        String commonTrap,
        UpgradeExample upgradeExample,
        QuickCheck quickCheck,
        String practiceRoute,
        String practiceLabel) {

    public record UpgradeExample(String beforeLabel, String beforeText, String afterLabel, String afterText, String whyBetter) {}

    public record QuickCheck(String question, List<String> options, int correctIndex, String explanation) {}
}
