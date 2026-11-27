package com.ieltsaitutor.paper;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Accepts only material that can be a practice paper. Anything else is refused immediately.
 */
public final class ExamIntake {
    public static final String REJECTION =
            "Từ chối tiếp nhận: nội dung này không phải đề. Hãy gửi bài đọc, hội thoại, hoặc một đề bài tiếng Anh.";

    private static final Pattern ENGLISH_WORD = Pattern.compile("[A-Za-z][A-Za-z'-]{1,}");
    private static final Pattern TASK = Pattern.compile(
            "\\b(describe|discuss|explain|complete|choose|write|summarise|summarize|true|false|letter|should say)\\b",
            Pattern.CASE_INSENSITIVE);

    private ExamIntake() {}

    public static void requireExam(String source) {
        String text = source == null ? "" : source.trim();
        int englishWords = englishWords(text);
        int sentences = sentences(text);
        boolean task = TASK.matcher(text).find();
        boolean dialogue = dialogueLines(text) >= 2;
        boolean passage = sentences >= 3 && englishWords >= 25;
        if (englishWords < 20 || (!task && !dialogue && !passage)) {
            throw new IllegalArgumentException(REJECTION);
        }
    }

    private static int englishWords(String text) {
        int count = 0;
        Matcher matcher = ENGLISH_WORD.matcher(text);
        while (matcher.find()) count++;
        return count;
    }

    private static int sentences(String text) {
        String[] parts = text.split("[.!?\\n]+");
        int count = 0;
        for (String part : parts) {
            if (englishWords(part) >= 4) count++;
        }
        return count;
    }

    private static int dialogueLines(String text) {
        int count = 0;
        for (String line : text.split("\\R")) {
            if (line.contains(":") && englishWords(line) >= 4) count++;
        }
        return count;
    }

    static String normalised(String source) {
        return source == null ? "" : source.trim().toLowerCase(Locale.ROOT);
    }
}
