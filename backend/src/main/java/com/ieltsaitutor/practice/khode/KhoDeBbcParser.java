package com.ieltsaitutor.practice.khode;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import com.ieltsaitutor.practice.PracticeAttachment;
import com.ieltsaitutor.practice.PracticeParagraph;
import com.ieltsaitutor.practice.PracticePassage;
import com.ieltsaitutor.practice.PracticeQuestion;
import com.ieltsaitutor.practice.PracticeSet;

/**
 * Dynamically extracts playable Listening quizzes (audio + 6 worksheet MCQs + official answer key)
 * from local BBC Learning English 6 Minute English folders inside kho-de/listening.
 */
final class KhoDeBbcParser {
    private static final Pattern QUIZ_START = Pattern.compile("5\\.\\s*Answer the quiz questions\\..*?", Pattern.CASE_INSENSITIVE);
    private static final Pattern QUESTION_BLOCK = Pattern.compile(
            "(?s)(?:^|\\n)\\s*([1-6])\\.\\s+(.+?)\\n\\s*a\\)\\s*(.+?)\\n\\s*b\\)\\s*(.+?)\\n\\s*c\\)\\s*(.+?)(?=\\n\\s*[1-6]\\.\\s+|\\n\\s*6\\.\\s+|\\n\\s*BBC LEARNING|$)");
    private static final Pattern ANSWER_ROW = Pattern.compile("5\\.\\s*((?:[1-6]\\s*[a-cA-C](?:\\s*,\\s*)?){6})");
    private static final Pattern ANSWER_PAIR = Pattern.compile("([1-6])\\s*([a-cA-C])");

    private KhoDeBbcParser() {}

    static List<PracticeSet> loadBbcSets(Path khoDeRoot) {
        Path listeningDir = khoDeRoot.resolve("listening");
        if (!Files.isDirectory(listeningDir)) return List.of();
        List<Path> episodeDirs;
        try (Stream<Path> dirs = Files.list(listeningDir)) {
            episodeDirs = dirs
                    .filter(Files::isDirectory)
                    .filter(p -> p.getFileName().toString().contains("6MinuteEnglish"))
                    .sorted(Comparator.comparing(p -> p.getFileName().toString()))
                    .toList();
        } catch (IOException ex) {
            return List.of();
        }

        List<PracticeSet> sets = new ArrayList<>();
        for (Path dir : episodeDirs) {
            try {
                PracticeSet parsed = parseEpisode(khoDeRoot, dir);
                if (parsed != null) sets.add(parsed);
            } catch (IOException ignored) {
                // skip unreadable episode folder without failing boot
            }
        }
        return sets;
    }

    private static PracticeSet parseEpisode(Path khoDeRoot, Path dir) throws IOException {
        Path mp3 = findFirst(dir, ".mp3", null);
        Path worksheet = findFirst(dir, ".pdf", "worksheet");
        Path transcript = findFirst(dir, ".pdf", "transcript");
        if (mp3 == null || worksheet == null) return null;

        String rawWorksheet = KhoDePdfSupport.extractText(worksheet, 1, 10);
        String rawTranscript = transcript != null ? KhoDePdfSupport.extractText(transcript, 1, 10) : "";

        Map<Integer, String> answerKey = parseAnswerKey(rawWorksheet);
        String folderName = dir.getFileName().toString();
        String title = extractEpisodeTitle(rawWorksheet, folderName);
        List<PracticeQuestion> questions = parseQuestions(folderName, rawWorksheet, answerKey, title);
        if (questions.isEmpty()) return null;

        String slug = folderName.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");

        String audioUrl = mediaUrl(khoDeRoot, mp3);
        List<PracticeAttachment> attachments = new ArrayList<>();
        attachments.add(new PracticeAttachment("Worksheet PDF", mediaUrl(khoDeRoot, worksheet), "worksheet_pdf"));
        if (transcript != null) {
            attachments.add(new PracticeAttachment("Transcript PDF", mediaUrl(khoDeRoot, transcript), "transcript"));
        }

        PracticePassage passage = buildTranscriptPreview(slug, title, rawTranscript);
        return new PracticeSet(
                "khode-bbc-" + slug,
                "Listening",
                "BBC 6 Minute English · " + title,
                "Audio thật từ BBC Learning English (~6 phút, giọng Anh - Anh) kèm 6 câu hỏi kiểm tra từ vựng & nghe hiểu từ worksheet chính thức.",
                questions,
                passage,
                audioUrl,
                attachments);
    }

    private static Map<Integer, String> parseAnswerKey(String rawWorksheet) {
        Map<Integer, String> map = new HashMap<>();
        String normalized = rawWorksheet.replace("\r\n", "\n");
        Matcher m = ANSWER_ROW.matcher(normalized);
        if (m.find()) {
            Matcher pair = ANSWER_PAIR.matcher(m.group(1));
            while (pair.find()) {
                int qNum = Integer.parseInt(pair.group(1));
                String letter = pair.group(2).toUpperCase(Locale.ROOT);
                map.put(qNum, letter);
            }
        }
        return map;
    }

    private static List<PracticeQuestion> parseQuestions(
            String folderName,
            String rawWorksheet,
            Map<Integer, String> answerKey,
            String episodeTitle) {
        String normalized = rawWorksheet.replace("\r\n", "\n").replace("\r", "\n");
        Matcher start = QUIZ_START.matcher(normalized);
        String quizSlice = start.find() ? normalized.substring(start.end()) : normalized;
        int section6 = quizSlice.indexOf("6. Write your own");
        if (section6 > 0) quizSlice = quizSlice.substring(0, section6);

        // Strip repeated multi-line PDF page headers inside the quiz slice
        quizSlice = quizSlice.replaceAll("(?s)BBC LEARNING ENGLISH.*?Page\\s+\\d+\\s+of\\s+\\d+", "");
        quizSlice = quizSlice.replaceAll("(?m)^.*BBC LEARNING ENGLISH.*$", "")
                .replaceAll("(?m)^.*6 Minute English worksheet.*$", "")
                .replaceAll("(?m)^.*British Broadcasting Corporation.*$", "")
                .replaceAll("(?m)^.*bbclearningenglish\\.com.*$", "")
                .replaceAll("(?m)^Page \\d+ of \\d+.*$", "");
        if (episodeTitle != null && !episodeTitle.isBlank()) {
            quizSlice = quizSlice.replaceAll("(?m)^\\s*" + Pattern.quote(episodeTitle) + "\\s*$", "");
        }

        String prefix = folderName.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-");
        List<PracticeQuestion> questions = new ArrayList<>();
        Matcher qm = QUESTION_BLOCK.matcher(quizSlice);
        while (qm.find()) {
            int qNum = Integer.parseInt(qm.group(1));
            String prompt = collapseWhitespace(qm.group(2));
            String optA = collapseWhitespace(qm.group(3));
            String optB = collapseWhitespace(qm.group(4));
            String optC = collapseWhitespace(qm.group(5));
            String key = answerKey.getOrDefault(qNum, "A");
            questions.add(new PracticeQuestion(
                    prefix + "-q" + qNum,
                    prompt,
                    List.of(optA, optB, optC),
                    key,
                    "Đáp án chính thức từ BBC 6 Minute English Worksheet là " + key + "."));
        }
        return questions;
    }

    private static String extractEpisodeTitle(String rawWorksheet, String fallbackFolder) {
        String[] lines = rawWorksheet.replace("\r\n", "\n").split("\n");
        StringBuilder collected = new StringBuilder();
        boolean capturing = false;
        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.toLowerCase(Locale.ROOT).startsWith("6 minute english worksheet")) {
                if (capturing && collected.length() > 0) {
                    return collected.toString().trim();
                }
                capturing = true;
                continue;
            }
            if (capturing) {
                if (line.startsWith("©") || line.startsWith("bbclearningenglish")) break;
                if (!line.isEmpty()) {
                    if (collected.length() > 0) collected.append(' ');
                    collected.append(line);
                }
            }
        }
        return collected.length() > 0 ? collected.toString().trim() : fallbackFolder.replace('_', ' ');
    }

    private static PracticePassage buildTranscriptPreview(String slug, String title, String rawTranscript) {
        if (rawTranscript == null || rawTranscript.isBlank()) return null;
        String cleaned = rawTranscript.replace("\r\n", "\n")
                .replaceAll("(?m)^.*BBC LEARNING ENGLISH.*$", "")
                .replaceAll("(?m)^.*6 Minute English.*$", "")
                .replaceAll("(?m)^.*British Broadcasting Corporation.*$", "")
                .replaceAll("(?m)^.*bbclearningenglish\\.com.*$", "")
                .replaceAll("(?m)^Page \\d+ of \\d+.*$", "");
        List<PracticeParagraph> paras = new ArrayList<>();
        int count = 0;
        for (String block : cleaned.split("\n\\s*\n+")) {
            String line = collapseWhitespace(block);
            if (line.length() < 35) continue;
            paras.add(new PracticeParagraph(slug + "-tr-" + (++count), line));
            if (count >= 12) break;
        }
        return paras.isEmpty() ? null : new PracticePassage("Transcript · " + title, paras);
    }

    private static Path findFirst(Path dir, String extension, String mustContain) throws IOException {
        try (Stream<Path> files = Files.list(dir)) {
            return files.filter(Files::isRegularFile)
                    .filter(p -> p.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(extension))
                    .filter(p -> mustContain == null || p.getFileName().toString().toLowerCase(Locale.ROOT).contains(mustContain))
                    .sorted()
                    .findFirst()
                    .orElse(null);
        }
    }

    private static String mediaUrl(Path root, Path file) {
        String rel = root.relativize(file).toString().replace('\\', '/');
        return "/api/practice/kho-de/media/" + rel;
    }

    private static String collapseWhitespace(String value) {
        return value == null ? "" : value.replaceAll("\\s+", " ").trim();
    }
}
