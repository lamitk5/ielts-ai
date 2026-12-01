package com.ieltsaitutor.research;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;

/**
 * Fixed answers for the sample listening and reading practice.
 * These counts are practice scores and are not part of the writing experiment.
 */
@Service
public class SamplePracticeScorer {
    public static final int TOTAL = 4;
    public static final String NOTE = "Điểm luyện tập mẫu, không thuộc thí nghiệm Writing.";

    public PracticeScoreResult score(String skill, Map<String, String> answers) {
        if (skill == null || skill.isBlank()) throw new IllegalArgumentException("Cần kỹ năng LISTENING hoặc READING.");
        String normalised = skill.trim().toUpperCase(Locale.ROOT);
        Map<String, String> given = answers == null ? Map.of() : answers;
        Map<String, Boolean> questions = switch (normalised) {
            case "LISTENING" -> listening(given);
            case "READING" -> reading(given);
            default -> throw new IllegalArgumentException("Cần kỹ năng LISTENING hoặc READING.");
        };
        int correct = (int) questions.values().stream().filter(Boolean::booleanValue).count();
        return new PracticeScoreResult(normalised, correct, TOTAL, questions, NOTE);
    }

    private static Map<String, Boolean> listening(Map<String, String> answers) {
        Map<String, Boolean> questions = new LinkedHashMap<>();
        questions.put("q1", equalsNormalized(answers.get("q1"), "thursday"));
        questions.put("q2", timeTwo(answers.get("q2")));
        questions.put("q3", levelTwo(answers.get("q3")));
        questions.put("q4", containsStudentCard(answers.get("q4")));
        return questions;
    }

    private static Map<String, Boolean> reading(Map<String, String> answers) {
        Map<String, Boolean> questions = new LinkedHashMap<>();
        questions.put("q1", equalsNormalized(answers.get("q1"), "true"));
        questions.put("q2", equalsNormalized(answers.get("q2"), "false"));
        questions.put("q3", equalsNormalized(answers.get("q3"), "true"));
        questions.put("q4", equalsNormalized(answers.get("q4"), "not given"));
        return questions;
    }

    private static boolean timeTwo(String raw) {
        String value = fold(raw);
        return value.equals("2") || value.equals("two") || value.equals("2:00")
                || value.equals("two o'clock") || value.equals("2 o'clock") || value.equals("14:00");
    }

    private static boolean levelTwo(String raw) {
        String value = fold(raw);
        return value.equals("2") || value.equals("two") || value.equals("level 2") || value.equals("level two");
    }

    private static boolean containsStudentCard(String raw) {
        return fold(raw).contains("student card");
    }

    private static boolean equalsNormalized(String raw, String expected) {
        return fold(raw).equals(expected);
    }

    private static String fold(String raw) {
        if (raw == null) return "";
        return raw.trim().toLowerCase(Locale.ROOT)
                .replace('\u2019', '\'')
                .replace('\u2018', '\'')
                .replace('\u02bc', '\'')
                .replaceAll("\\s+", " ");
    }

    public record PracticeScoreResult(
            String skill,
            int correct,
            int total,
            Map<String, Boolean> questions,
            String note) {}
}
