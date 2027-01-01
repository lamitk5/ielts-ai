package com.ieltsaitutor.practice.khode;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.ieltsaitutor.speaking.SpeakingPrompt;

/**
 * Parses kho-de/Bo_De_Speaking_2026.md into structured PART_1, PART_2, and PART_3 SpeakingPrompt entries.
 */
final class KhoDeSpeakingParser {
    private static final Pattern PART1_TOPIC = Pattern.compile("^\\*\\*(\\d+)\\.\\s+(.+?)\\*\\*(.*)$");
    private static final Pattern PART2_HEADING = Pattern.compile("^####\\s+([A-Z]+\\d+)\\.\\s+(.+)$");

    private KhoDeSpeakingParser() {}

    static List<SpeakingPrompt> parse(Path markdownPath) {
        if (markdownPath == null || !Files.isRegularFile(markdownPath)) {
            return List.of();
        }
        String content;
        try {
            content = Files.readString(markdownPath, StandardCharsets.UTF_8);
        } catch (IOException ex) {
            return List.of();
        }

        List<SpeakingPrompt> prompts = new ArrayList<>();
        prompts.addAll(parsePart1(content));
        prompts.addAll(parsePart2And3(content));
        return prompts;
    }

    private static List<SpeakingPrompt> parsePart1(String content) {
        int start = content.indexOf("## PHẦN A — PART 1");
        int end = content.indexOf("## PHẦN B — PART 2");
        if (start < 0 || end <= start) return List.of();

        String section = content.substring(start, end);
        List<SpeakingPrompt> result = new ArrayList<>();
        String currentNum = null;
        String currentTopic = null;
        String currentHeat = "";
        List<String> questions = new ArrayList<>();

        for (String rawLine : section.split("\\r?\\n")) {
            String line = rawLine.trim();
            Matcher topicMatcher = PART1_TOPIC.matcher(line);
            if (topicMatcher.matches()) {
                flushPart1(result, currentNum, currentTopic, currentHeat, questions);
                currentNum = topicMatcher.group(1);
                currentTopic = topicMatcher.group(2).trim();
                currentHeat = topicMatcher.group(3).trim();
                questions.clear();
                continue;
            }
            if (currentTopic != null && line.startsWith("- ")) {
                String q = cleanQuestionText(line.substring(2));
                if (!q.isBlank() && containsAsciiQuestion(q)) {
                    questions.add(q);
                }
            }
        }
        flushPart1(result, currentNum, currentTopic, currentHeat, questions);
        return result;
    }

    private static void flushPart1(List<SpeakingPrompt> out, String num, String topic, String heat, List<String> questions) {
        if (num == null || topic == null || questions.isEmpty()) return;
        String padded = num.length() == 1 ? "0" + num : num;
        String label = heat.isBlank() ? topic : topic + " " + heat;
        String joined = String.join(" | ", questions.stream().limit(4).toList());
        out.add(new SpeakingPrompt(
                "speaking-khode-p1-" + padded,
                "PART_1",
                "[Kho đề 2026 · " + label + "] " + joined));
    }

    private static List<SpeakingPrompt> parsePart2And3(String content) {
        int start = content.indexOf("## PHẦN B — PART 2");
        int end = content.indexOf("## PHẦN C — Từ vựng");
        if (start < 0) return List.of();
        if (end <= start) end = content.length();

        String section = content.substring(start, end);
        List<SpeakingPrompt> part2List = new ArrayList<>();
        List<SpeakingPrompt> part3List = new ArrayList<>();

        String code = null;
        String cardTitle = null;
        StringBuilder cueBullets = new StringBuilder();
        List<String> part3Questions = new ArrayList<>();
        boolean inPart3 = false;
        boolean beforeSignals = false;

        for (String rawLine : section.split("\\r?\\n")) {
            String line = rawLine.trim();
            Matcher hm = PART2_HEADING.matcher(line);
            if (hm.matches()) {
                flushPart2And3(part2List, part3List, code, cardTitle, cueBullets.toString(), part3Questions);
                code = hm.group(1).toLowerCase(Locale.ROOT);
                cardTitle = hm.group(2).trim();
                cueBullets = new StringBuilder();
                part3Questions = new ArrayList<>();
                inPart3 = false;
                beforeSignals = true;
                continue;
            }
            if (code == null) continue;
            if (line.startsWith("**Tín hiệu:**") || line.startsWith("**Gợi ý triển khai:**") || line.startsWith("Nguồn:")) {
                beforeSignals = false;
                inPart3 = false;
                continue;
            }
            if (line.startsWith("**Part 3 đi kèm")) {
                beforeSignals = false;
                inPart3 = true;
                continue;
            }
            if (beforeSignals && line.startsWith("- ")) {
                String cleanedBullet = cleanBullet(line.substring(2));
                if (!cleanedBullet.isBlank()) {
                    if (cueBullets.length() > 0) cueBullets.append("; ");
                    cueBullets.append(cleanedBullet);
                }
            } else if (inPart3 && line.startsWith("- ")) {
                extractPart3Questions(line.substring(2), part3Questions);
            }
        }
        flushPart2And3(part2List, part3List, code, cardTitle, cueBullets.toString(), part3Questions);

        List<SpeakingPrompt> combined = new ArrayList<>(part2List.size() + part3List.size());
        combined.addAll(part2List);
        combined.addAll(part3List);
        return combined;
    }

    private static void flushPart2And3(
            List<SpeakingPrompt> part2List,
            List<SpeakingPrompt> part3List,
            String code,
            String cardTitle,
            String cueBullets,
            List<String> part3Questions) {
        if (code == null || cardTitle == null) return;
        String p2Prompt = cueBullets.isBlank()
                ? "[Kho đề 2026 · " + code.toUpperCase(Locale.ROOT) + "] " + cardTitle
                : "[Kho đề 2026 · " + code.toUpperCase(Locale.ROOT) + "] " + cardTitle + " You should say: " + cueBullets + ".";
        part2List.add(new SpeakingPrompt("speaking-khode-p2-" + code, "PART_2", p2Prompt));

        Set<String> uniqueP3 = new LinkedHashSet<>(part3Questions);
        if (!uniqueP3.isEmpty()) {
            String topicName = cardTitle.replaceFirst("^Describe\\s+", "").replaceAll("🔥+", "").trim();
            String joined = String.join(" | ", uniqueP3.stream().limit(4).toList());
            part3List.add(new SpeakingPrompt(
                    "speaking-khode-p3-" + code,
                    "PART_3",
                    "[Kho đề 2026 · " + code.toUpperCase(Locale.ROOT) + " (" + topicName + ")] " + joined));
        }
    }

    private static void extractPart3Questions(String raw, List<String> out) {
        String text = raw.replaceAll("\\*\\([^)]*\\)\\*", "").replaceAll("\\*\\*[^*]+\\*\\*", "").trim();
        for (String segment : text.split("\\s*·\\s*")) {
            String cleaned = cleanQuestionText(segment);
            if (!cleaned.isBlank() && cleaned.contains("?") && containsAsciiQuestion(cleaned)) {
                out.add(cleaned);
            }
        }
    }

    private static String cleanBullet(String raw) {
        return raw.replaceAll("^\\*\\([^)]*\\)\\*\\s*", "")
                .replace(" · ", ", ")
                .trim();
    }

    private static String cleanQuestionText(String raw) {
        return raw.replaceAll("\\*\\([^)]*\\)\\*", "")
                .replaceAll("\\([^)]*(?:LM|IA|OP|NT|ZIM|TF|ON|RD|VEGA|IPO|ASH|8020)[^)]*\\)", "")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private static boolean containsAsciiQuestion(String text) {
        long asciiLetters = text.chars().filter(ch -> (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')).count();
        return asciiLetters >= 12 && text.contains("?");
    }
}
