package com.ieltsaitutor.speaking.assessment;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Rule-based + local LanguageTool estimate of Fluency and Coherence, Lexical Resource,
 * Grammatical Range & Accuracy, and Topic Relevance. No third-party generative AI model is called.
 * Pronunciation is never mixed into contentBand. Bands are estimates, not an examiner result.
 */
public final class SpeakingContentScorer {
    public static final String DISCLAIMER =
            "Band ước lượng từ transcript bằng quy tắc cục bộ & LanguageTool offline. Không phải điểm giám khảo IELTS. Ngữ điệu không nằm trong band nội dung.";

    private static final Pattern WORD = Pattern.compile("[A-Za-z][A-Za-z'-]*");
    private static final Pattern LINKER = Pattern.compile(
            "\\b(because|so|then|after|however|for example|for instance|although|though|if|when|which|while|whereas|since|but|also|besides|firstly|secondly|finally|on the other hand|as a result|rather than|ultimately|moreover|furthermore|consequently|therefore|meanwhile|in addition|nevertheless|overall|instead)\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern REASON = Pattern.compile(
            "\\b(because|so that|reason|in order to|since|due to|as a result of|thanks to|given that|that is why|which is why|rather than|motivated|helped me|allowed me|enabled me)\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern RESULT = Pattern.compile(
            "\\b(result|so now|after that|in the end|consequently|finally|eventually|since then|ultimately|therefore|thus|hence|ever since|impact|changed|transformed|improved|shaped|inspired|as a consequence)\\b",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern SUBORDINATE = Pattern.compile(
            "\\b(because|although|though|while|whereas|since|unless|until|so that|when|after|before|whenever)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern RELATIVE = Pattern.compile("\\b(which|who|whom|whose|where)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern PAST = Pattern.compile("\\b(was|were|did|had|went|made|took|saw|came|got|\\w{3,}ed)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern FUTURE = Pattern.compile("\\b(will|going to|shall)\\b|'ll\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern PERFECT = Pattern.compile("\\b(have|has|had)\\s+(been|done|gone|made|seen|taken|\\w{3,}ed|\\w{3,}en)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern CONDITIONAL = Pattern.compile("\\b(would|could|might)\\b|\\bif\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern PASSIVE = Pattern.compile("\\b(is|are|was|were|been|being|be)\\s+\\w{3,}(ed|en)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern COMPARATIVE = Pattern.compile("\\b(more|less|most|least)\\s+\\w+|\\b\\w{3,}er\\s+than\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern GERUND_OPENER = Pattern.compile("(^|[.!?]\\s+)\\w{3,}ing\\b", Pattern.CASE_INSENSITIVE);

    private static final List<Set<String>> TOPIC_CLUSTERS = List.of(
            Set.of("study", "library", "read", "book", "learn", "school", "university", "class", "exam", "focus", "quiet", "teacher", "student", "course", "knowledge", "language"),
            Set.of("city", "urban", "town", "park", "green", "space", "public", "housing", "street", "neighbour", "neighbourhood", "community", "transport", "bus", "train", "commute", "traffic"),
            Set.of("tech", "technology", "digital", "app", "phone", "laptop", "computer", "screen", "online", "internet", "tool", "software", "automat", "ai", "media", "news"),
            Set.of("health", "exercise", "sport", "run", "gym", "walk", "habit", "sleep", "diet", "food", "cook", "meal", "energy", "stress", "mood", "fitness"),
            Set.of("work", "job", "career", "office", "company", "team", "skill", "salary", "profession", "productive", "deadline", "project", "manager"),
            Set.of("travel", "trip", "journey", "visit", "museum", "historic", "building", "heritage", "culture", "architecture", "tourist", "beach", "hotel", "seafood", "island", "flight", "coast", "mountain", "scenery", "holiday", "vacation"));

    private static final Set<String> STOPWORDS = Set.of(
            "a", "an", "the", "and", "or", "but", "of", "to", "in", "on", "at", "for", "with", "about", "your", "you", "do", "does",
            "did", "is", "are", "was", "were", "be", "it", "this", "that", "these", "those", "what", "which", "who", "how", "why",
            "when", "where", "can", "could", "would", "should", "describe", "tell", "me", "my", "i", "some", "any", "have", "has",
            "like", "enjoy", "think", "say", "there", "their", "they", "them", "we", "us", "our", "from", "by", "as", "if", "so");

    private SpeakingContentScorer() {}

    public static ContentScore score(String part, String prompt, String transcript) {
        return score(part, prompt, transcript, null, null);
    }

    public static ContentScore score(String part, String prompt, String transcript, SpeakingFluencyMetrics metrics) {
        return score(part, prompt, transcript, metrics, null);
    }

    /** {@code metrics} and {@code grammarReport} may be null when not available. */
    public static ContentScore score(
            String part,
            String prompt,
            String transcript,
            SpeakingFluencyMetrics metrics,
            SpeakingGrammarAnalyzer.GrammarReport grammarReport) {
        String text = transcript == null ? "" : transcript.trim();
        if (text.isEmpty()) {
            return new ContentScore(null, null, null, null, null, List.of("Chưa có transcript. Hệ thống không tự viết lời thoại."), DISCLAIMER);
        }
        String resolvedPart = part == null || part.isBlank() ? inferPart(prompt) : part.trim().toUpperCase(Locale.ROOT);
        List<String> words = words(text);
        int wordCount = words.size();
        int linkers = count(LINKER, text);
        boolean reason = REASON.matcher(text).find();
        boolean result = RESULT.matcher(text).find();

        double fluency = metrics == null ? textFluency(resolvedPart, wordCount, linkers) : timedFluency(resolvedPart, wordCount, linkers, metrics);
        if ("PART_3".equals(resolvedPart) && (!reason || wordCount < 50)) {
            fluency = Math.min(fluency, (metrics != null && metrics.pauseRatio() > 0.25) ? 5.5 : 6.0);
        } else if ("PART_2".equals(resolvedPart) && (!reason || !result || wordCount < 70)) {
            fluency = Math.min(fluency, 6.0);
        }
        if (grammarReport != null && grammarReport.errorsPer100Words() >= 6.0 && grammarReport.errorCount() >= 4) {
            fluency = Math.min(fluency, 6.0);
        }
        double lexical = lexical(words, grammarReport);
        StructureProfile structures = structures(text);
        double grammar = grammar(text, wordCount, structures, grammarReport);
        double topicRelevance = topicRelevanceScore(prompt, words);
        boolean offTopic = wordCount >= 12 && topicRelevance < 20.0;
        if (offTopic) {
            fluency = Math.min(fluency, 5.0);
        }
        double overall = roundHalf((fluency + lexical + grammar) / 3.0);
        if (offTopic) {
            overall = Math.min(overall, 5.0);
        }

        List<String> notes = new ArrayList<>();
        if (metrics == null) {
            notes.add("Fluency and Coherence ước lượng từ độ dài và từ nối trên chữ vì không có mốc thời gian từng từ.");
        } else {
            notes.add(fluencyNote(metrics));
            if (metrics.longPauseCount() > 0) notes.add("Có " + metrics.longPauseCount() + " quãng dừng trên 2 giây. Hãy dùng cụm nối như \"let me think\" thay vì im lặng.");
            if (metrics.fillersPer100Words() > 4) notes.add("Từ đệm (um, uh) hơi nhiều: " + metrics.fillerCount() + " lần.");
        }
        if ("PART_2".equals(resolvedPart) && !reason) notes.add("Part 2 còn thiếu lý do. Hãy thêm because.");
        if ("PART_2".equals(resolvedPart) && !result) notes.add("Part 2 còn thiếu kết quả. Hãy nói chuyện gì xảy ra sau đó.");
        if ("PART_3".equals(resolvedPart) && !reason) notes.add("Part 3 cần một lý do, không chỉ yes hoặc no.");
        if (wordCount < minimumWords(resolvedPart)) notes.add("Bài nói còn ngắn so với phần này.");
        if (offTopic) {
            notes.add("Chưa thấy từ khóa hoặc chủ đề khớp với đề bài (độ bám đề " + Math.round(topicRelevance)
                    + "%). Trần band nội dung bị giới hạn tối đa 5.0 vì nguy cơ lạc đề.");
        }
        notes.add("Lexical Resource ước lượng từ độ đa dạng từ (MATTR) và tỷ lệ từ dài.");
        if (grammarReport != null) {
            notes.add("Grammatical Range & Accuracy: nhận ra " + structures.distinct()
                    + " loại cấu trúc và " + grammarReport.errorCount()
                    + " lỗi ngữ pháp qua LanguageTool cục bộ (độ chính xác ~" + Math.round(grammarReport.accuracyScore()) + "%).");
        } else {
            notes.add("Grammatical Range dựa trên " + structures.distinct()
                    + " loại cấu trúc nhận ra được. Độ chính xác ngữ pháp chưa đo được khi không bật LanguageTool.");
        }
        return new ContentScore(overall, roundHalf(fluency), roundHalf(lexical), roundHalf(grammar), topicRelevance, List.copyOf(notes), DISCLAIMER);
    }

    static String inferPart(String prompt) {
        String text = prompt == null ? "" : prompt.toLowerCase(Locale.ROOT);
        if (text.contains("describe")) return "PART_2";
        if (text.contains("why") || text.contains("should") || text.contains("discuss")) return "PART_3";
        return "PART_1";
    }

    private static String fluencyNote(SpeakingFluencyMetrics metrics) {
        StringBuilder note = new StringBuilder("Đo từ mốc thời gian: ");
        note.append(metrics.wordsPerMinute() == null ? "chưa đủ dài để tính tốc độ" : metrics.wordsPerMinute().intValue() + " từ/phút");
        note.append(", ").append(metrics.pauseCount()).append(" quãng dừng từ 0,7 giây");
        note.append(", ").append(Math.round(metrics.pauseRatio() * 100)).append("% thời gian là im lặng.");
        return note.toString();
    }

    private static double textFluency(String part, int words, int linkers) {
        double base = switch (part) {
            case "PART_2" -> 4.0 + Math.min(words, 140) / 40.0;
            case "PART_3" -> 4.0 + Math.min(words, 100) / 28.0;
            default -> 4.0 + Math.min(words, 50) / 16.0;
        };
        if (linkers >= 2) base += 0.5;
        return clamp(base);
    }

    private static double timedFluency(String part, int words, int linkers, SpeakingFluencyMetrics m) {
        double band = m.wordsPerMinute() == null ? textFluency(part, words, linkers) - 0.5 : paceBand(m.wordsPerMinute());
        if (m.pauseRatio() > 0.30) band -= 1.0;
        else if (m.pauseRatio() > 0.20) band -= 0.5;
        if (m.longPauseCount() >= 2) band -= 0.5;
        if (m.fillersPer100Words() > 8) band -= 0.5;
        else if (m.fillersPer100Words() > 4) band -= 0.25;
        if (m.repetitionCount() >= 4) band -= 0.25;
        if (linkers >= 4) band += 0.5;
        else if (linkers >= 2) band += 0.25;
        if (words < minimumWords(part)) band = Math.min(band, 5.0);
        else if (words < 20) band = Math.min(band, 5.5);
        return clamp(band);
    }

    private static double paceBand(double wpm) {
        if (wpm < 60) return 4.5;
        if (wpm < 80) return 5.0;
        if (wpm < 100) return 5.5;
        if (wpm < 120) return 6.0;
        if (wpm < 140) return 6.5;
        if (wpm <= 200) return 7.0;
        return 6.5;
    }

    /** MATTR over a 25-word window is stable for short spoken turns, unlike plain type/token ratio. */
    static double mattr(List<String> words) {
        List<String> lower = words.stream().map(word -> word.toLowerCase(Locale.ROOT)).toList();
        int window = Math.min(25, lower.size());
        if (window == 0) return 0;
        double sum = 0;
        int windows = 0;
        for (int start = 0; start + window <= lower.size(); start++) {
            sum += new HashSet<>(lower.subList(start, start + window)).size() / (double) window;
            windows++;
        }
        return sum / windows;
    }

    private static double lexical(List<String> words, SpeakingGrammarAnalyzer.GrammarReport grammarReport) {
        double diversity = mattr(words);
        double band = 4.5 + (diversity - 0.62) * 8.5;
        // Count distinct 7+ letter words so repeating a single topic word (e.g. "technology" x5) never inflates LR.
        long distinctLongWords = words.stream()
                .map(word -> word.toLowerCase(Locale.ROOT).replace("'", "").replace("-", ""))
                .filter(word -> word.length() >= 7)
                .distinct()
                .count();
        double longRatio = words.isEmpty() ? 0.0 : distinctLongWords / (double) words.size();
        if (distinctLongWords >= 4 && longRatio >= 0.11) {
            band += 0.5;
        }
        // Require genuinely rich academic/advanced vocabulary density to reach Band 7.5-8.0.
        if (distinctLongWords < 10 || longRatio < 0.16 || diversity < 0.74) {
            band = Math.min(band, 7.0);
        }
        // Heavy repetition (low MATTR) or frequent basic grammar errors cap Lexical Resource.
        if (words.size() >= 25 && diversity < 0.55) band = Math.min(band, 5.0);
        else if (words.size() >= 25 && diversity < 0.62) band = Math.min(band, 5.5);
        if (grammarReport != null && grammarReport.errorsPer100Words() >= 5.0 && longRatio < 0.14) {
            band = Math.min(band, 5.5);
        }
        // Short turns cannot prove Band 7-8 lexical range via MATTR alone.
        if (words.size() < 20) band = Math.min(band, 5.5);
        else if (words.size() < 30) band = Math.min(band, 6.0);
        else if (words.size() < 45) band = Math.min(band, 6.5);
        return clamp(band);
    }

    record StructureProfile(int distinct) {}

    private static StructureProfile structures(String text) {
        Pattern[] all = {SUBORDINATE, RELATIVE, PAST, FUTURE, PERFECT, CONDITIONAL, PASSIVE, COMPARATIVE, GERUND_OPENER};
        int distinct = 0;
        for (Pattern pattern : all) {
            if (pattern.matcher(text).find()) distinct++;
        }
        return new StructureProfile(distinct);
    }

    private static double grammar(String text, int words, StructureProfile structures, SpeakingGrammarAnalyzer.GrammarReport report) {
        int sentences = Math.max(1, text.split("[.!?]+\\s*").length);
        double rangeBand = 4.5 + Math.min(structures.distinct(), 5) * 0.5;
        boolean lowErrors = report == null || report.errorsPer100Words() < 8.0;
        if (lowErrors && words / (double) sentences >= 10) rangeBand += 0.5;
        if (words < 20) rangeBand = Math.min(rangeBand, 5.5);

        if (report == null) return clamp(rangeBand);

        // Combine structural range (35%) + measured offline grammatical accuracy (65%),
        // but cap grammatical range when very few distinct structures or very few words are used.
        double accuracyBand = 3.0 + Math.max(0.0, Math.min(100.0, report.accuracyScore()) - 25.0) / 75.0 * 5.5;
        double combined = rangeBand * 0.35 + accuracyBand * 0.65;
        if (structures.distinct() <= 1) combined = Math.min(combined, 5.5);
        else if (structures.distinct() == 2) combined = Math.min(combined, 6.5);
        if (words < 30) combined = Math.min(combined, 6.0);
        if (report.errorsPer100Words() >= 20.0) combined = Math.min(combined, 4.0);
        else if (report.errorsPer100Words() >= 12.0) combined = Math.min(combined, 5.0);
        else if (report.errorsPer100Words() >= 5.0) combined = Math.min(combined, 5.5);
        else if (report.errorCount() >= 1) combined = Math.min(combined, 7.5);
        double rounded = roundHalf(combined);
        return Math.max(3.0, Math.min(8.0, rounded));
    }

    /** Computes 0..100 topic relevance using direct keyword overlap plus IELTS semantic domain clusters. */
    public static double topicRelevanceScore(String prompt, List<String> spoken) {
        if (prompt == null || prompt.isBlank() || spoken.isEmpty()) return 100.0;
        Set<String> spokenStems = new HashSet<>();
        for (String word : spoken) {
            String lower = word.toLowerCase(Locale.ROOT);
            if (STOPWORDS.contains(lower) || lower.length() < 2) continue;
            spokenStems.add(stem(lower));
        }

        Set<String> promptKeywords = new HashSet<>();
        for (String word : words(prompt)) {
            String lower = word.toLowerCase(Locale.ROOT);
            if (lower.length() < 4 || STOPWORDS.contains(lower)) continue;
            promptKeywords.add(stem(lower));
        }
        if (promptKeywords.isEmpty()) return 100.0;

        int directHits = 0;
        for (String kw : promptKeywords) {
            if (spokenStems.contains(kw)) directHits++;
        }
        int clusterHits = 0;
        for (Set<String> cluster : TOPIC_CLUSTERS) {
            boolean promptInCluster = promptKeywords.stream().anyMatch(kw -> cluster.stream().anyMatch(c -> matchesClusterTerm(kw, c)));
            if (!promptInCluster) continue;
            long spokenClusterCount = spokenStems.stream().filter(sw -> cluster.stream().anyMatch(c -> matchesClusterTerm(sw, c))).count();
            clusterHits += (int) Math.min(3, spokenClusterCount);
        }
        double directRatio = directHits / (double) Math.min(promptKeywords.size(), 4);
        double score = Math.min(100.0, directRatio * 75.0 + Math.min(3, clusterHits) * 18.0);
        return Math.round(score);
    }

    private static boolean matchesClusterTerm(String term, String clusterWord) {
        if (term.equals(clusterWord)) return true;
        // Require >= 4 chars on BOTH sides for prefix matching so short words like "a"/"to" never match "architecture"/"tourist".
        return term.length() >= 4 && clusterWord.length() >= 4
                && (term.startsWith(clusterWord) || clusterWord.startsWith(term));
    }

    private static String stem(String word) {
        String lower = word.toLowerCase(Locale.ROOT);
        for (String suffix : new String[] {"ing", "ed", "es", "s"}) {
            if (lower.length() > suffix.length() + 3 && lower.endsWith(suffix)) return lower.substring(0, lower.length() - suffix.length());
        }
        return lower;
    }

    private static int minimumWords(String part) {
        return switch (part) {
            case "PART_2" -> 40;
            case "PART_3" -> 20;
            default -> 8;
        };
    }

    private static List<String> words(String text) {
        List<String> words = new ArrayList<>();
        Matcher matcher = WORD.matcher(text);
        while (matcher.find()) words.add(matcher.group());
        return words;
    }

    private static int count(Pattern pattern, String text) {
        int count = 0;
        Matcher matcher = pattern.matcher(text);
        while (matcher.find()) count++;
        return count;
    }

    static double roundHalf(double value) {
        return Math.round(value * 2.0) / 2.0;
    }

    static double clamp(double value) {
        double rounded = roundHalf(value);
        if (rounded < 4.0) return 4.0;
        if (rounded > 8.0) return 8.0;
        return rounded;
    }

    public record ContentScore(
            Double overall,
            Double fluencyAndCoherence,
            Double lexicalResource,
            Double grammaticalRangeAndAccuracy,
            Double topicRelevanceScore,
            List<String> notes,
            String disclaimer) {
    }
}
