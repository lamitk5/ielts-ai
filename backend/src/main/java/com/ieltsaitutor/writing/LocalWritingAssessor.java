package com.ieltsaitutor.writing;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import com.ieltsaitutor.practice.khode.KhoDeCatalogService;
import com.ieltsaitutor.speaking.assessment.SpeakingContentScorer;
import com.ieltsaitutor.speaking.assessment.SpeakingGrammarAnalyzer;

/**
 * 100% offline IELTS Writing evaluator powered by local LanguageTool 6.6 + structural IELTS rubric.
 * Never fabricates third-party AI feedback; clearly labeled as a local rule-based estimate.
 */
@Component
public class LocalWritingAssessor {
    public static final String LOCAL_DISCLAIMER =
            "Band ước lượng cục bộ (LanguageTool offline + tiêu chí cấu trúc IELTS) — không phải điểm giám khảo IELTS chính thức.";

    private static final Pattern WORD = Pattern.compile("[A-Za-z][A-Za-z'-]*");
    private static final Pattern ACADEMIC_LINKERS = Pattern.compile(
            "\\b(however|moreover|furthermore|consequently|therefore|nevertheless|although|whereas|in contrast|on the other hand|for instance|for example|in conclusion|overall|in summary|firstly|secondly|finally|as a result|in addition|despite|while)\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern OVERVIEW_MARKERS = Pattern.compile(
            "\\b(overall|in general|in summary|to summarise|to summarize|the most notable|broadly speaking|it is clear that)\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern OPINION_MARKERS = Pattern.compile(
            "\\b(i believe|i think|in my opinion|from my perspective|i firmly|i contend|i argue|my view|i agree|i disagree|it is clear that)\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern COMPLEX_STRUCTURES = Pattern.compile(
            "\\b(although|whereas|while|which|who|whose|unless|despite|if|would|could|should|has been|have been|was \\w+ed|were \\w+ed|is \\w+ed|are \\w+ed)\\b",
            Pattern.CASE_INSENSITIVE);

    private final SpeakingGrammarAnalyzer grammarAnalyzer;
    private final KhoDeCatalogService khoDeCatalog;

    public LocalWritingAssessor(SpeakingGrammarAnalyzer grammarAnalyzer) {
        this(grammarAnalyzer, null);
    }

    @Autowired
    public LocalWritingAssessor(
            @Autowired(required = false) SpeakingGrammarAnalyzer grammarAnalyzer,
            @Autowired(required = false) KhoDeCatalogService khoDeCatalog) {
        this.grammarAnalyzer = grammarAnalyzer != null ? grammarAnalyzer : new SpeakingGrammarAnalyzer();
        this.khoDeCatalog = khoDeCatalog;
    }

    public WritingAssessment assess(UUID userId, String taskId, String taskType, String responseText) {
        String rawText = responseText == null ? "" : responseText;
        String text = rawText.trim();
        List<String> words = extractWords(text);
        int wordCount = words.size();
        boolean isTask1 = "TASK_1".equalsIgnoreCase(taskType) || (taskId != null && taskId.toLowerCase(Locale.ROOT).startsWith("task-1"));
        String promptText = WritingTaskBank.findById(taskId)
                .or(() -> khoDeCatalog != null ? khoDeCatalog.findWritingTask(taskId) : java.util.Optional.empty())
                .map(WritingTask::prompt)
                .orElse("");
        if (wordCount < 20) {
            return new WritingAssessment(
                    "UNAVAILABLE",
                    userId,
                    taskId,
                    null,
                    Map.of(),
                    List.of(),
                    List.of("Bài viết quá ngắn (" + wordCount + " từ). Cần tối thiểu 20 từ để hệ thống chấm cục bộ."),
                    List.of("Viết thêm ít nhất 1 đoạn hoàn chỉnh rồi bấm nộp bài lại."),
                    List.of(),
                    "LOCAL_LANGUAGETOOL",
                    false,
                    LOCAL_DISCLAIMER,
                    Instant.now(),
                    text,
                    wordCount,
                    List.of(),
                    WritingDeepFeedbackEngine.buildLexicalUpgrades(rawText, promptText, isTask1),
                    WritingDeepFeedbackEngine.buildBand8Sample(taskId, promptText, rawText, isTask1));
        }
        int minWords = isTask1 ? 150 : 250;
        double topicRelevance = promptText.isBlank() ? 100.0 : SpeakingContentScorer.topicRelevanceScore(promptText, words);
        boolean offTopic = !promptText.isBlank() && wordCount >= 30 && topicRelevance < 20.0;

        String[] rawParagraphs = text.split("\\r?\\n\\s*\\r?\\n");
        int paragraphs = 0;
        for (String p : rawParagraphs) {
            if (!p.isBlank()) paragraphs++;
        }
        if (paragraphs <= 1 && text.contains("\n")) {
            long nonBlankLines = text.lines().filter(l -> !l.isBlank()).count();
            paragraphs = (int) nonBlankLines;
        }

        int linkers = countMatches(ACADEMIC_LINKERS, text);
        boolean hasOverview = OVERVIEW_MARKERS.matcher(text).find();
        boolean hasOpinion = OPINION_MARKERS.matcher(text).find();
        int complexHits = countMatches(COMPLEX_STRUCTURES, text);

        SpeakingGrammarAnalyzer.GrammarReport grammarReport = grammarAnalyzer.analyze(rawText);

        // 1. Task Achievement / Task Response
        double ta = 5.0;
        if (wordCount >= minWords) ta += 1.5;
        else if (wordCount >= minWords * 0.75) ta += 0.5;
        else ta -= 0.5;
        if (isTask1) {
            if (hasOverview) ta += 0.5;
            if (paragraphs >= 3) ta += 0.5;
        } else {
            if (hasOpinion) ta += 0.5;
            if (paragraphs >= 4) ta += 0.5;
            else if (paragraphs >= 3) ta += 0.25;
        }
        if (wordCount < minWords * 0.6) ta = Math.min(ta, 4.5);
        if (offTopic) ta = Math.min(ta, 4.5);
        ta = clamp(ta);

        // 2. Coherence & Cohesion
        double cc = 5.0;
        if (paragraphs >= (isTask1 ? 3 : 4)) cc += 1.0;
        else if (paragraphs >= 2) cc += 0.5;
        if (linkers >= 6) cc += 1.5;
        else if (linkers >= 3) cc += 1.0;
        else if (linkers >= 1) cc += 0.5;
        if (wordCount < minWords * 0.6) cc = Math.min(cc, 5.0);
        cc = clamp(cc);

        // 3. Lexical Resource (MATTR + distinct 7+ char words)
        double diversity = mattr(words);
        long distinctLong = words.stream()
                .map(w -> w.toLowerCase(Locale.ROOT).replace("'", "").replace("-", ""))
                .filter(w -> w.length() >= 7)
                .distinct()
                .count();
        double longRatio = wordCount == 0 ? 0.0 : distinctLong / (double) wordCount;
        double lr = 4.5 + (diversity - 0.62) * 8.0;
        if (distinctLong >= 12 && longRatio >= 0.12) lr += 0.5;
        if (longRatio < 0.14 || diversity < 0.72) lr = Math.min(lr, 7.0);
        if (wordCount < minWords * 0.6) lr = Math.min(lr, 5.5);
        else if (wordCount < 100) lr = Math.min(lr, 5.5);
        lr = clamp(lr);

        // 4. Grammatical Range & Accuracy (LanguageTool 6.6 + complex structures)
        double rangeBand = 5.0 + Math.min(complexHits, 6) * 0.35;
        double gra;
        if (grammarReport == null) {
            gra = clamp(rangeBand);
        } else {
            double accBand = 3.5 + Math.max(0.0, Math.min(100.0, grammarReport.accuracyScore()) - 30.0) / 70.0 * 4.5;
            gra = rangeBand * 0.35 + accBand * 0.65;
            if (grammarReport.errorsPer100Words() >= 15.0) gra = Math.min(gra, 4.0);
            else if (grammarReport.errorsPer100Words() >= 8.0) gra = Math.min(gra, 5.0);
            else if (grammarReport.errorsPer100Words() >= 4.0) gra = Math.min(gra, wordCount < 150 ? 5.0 : 6.0);
            gra = clamp(gra);
        }

        double overall = roundHalf((ta + cc + lr + gra) / 4.0);
        if (offTopic) {
            overall = Math.min(overall, 4.5);
        }

        Map<String, String> criteria = new LinkedHashMap<>();
        criteria.put(isTask1 ? "Task Achievement" : "Task Response", String.format(Locale.ROOT, "%.1f", ta));
        criteria.put("Coherence & Cohesion", String.format(Locale.ROOT, "%.1f", cc));
        criteria.put("Lexical Resource", String.format(Locale.ROOT, "%.1f", lr));
        criteria.put("Grammatical Range & Accuracy", String.format(Locale.ROOT, "%.1f", gra));

        List<String> strengths = new ArrayList<>();
        if (wordCount >= minWords) strengths.add("Đạt đủ dung lượng yêu cầu (" + wordCount + "/" + minWords + " từ).");
        if (paragraphs >= (isTask1 ? 3 : 4)) strengths.add("Bố cục chia đoạn rõ ràng (" + paragraphs + " đoạn).");
        if (linkers >= 3) strengths.add("Sử dụng tốt từ nối học thuật (" + linkers + " từ/cụm nối).");
        if (grammarReport != null && grammarReport.errorCount() <= 2) {
            strengths.add("Độ chính xác ngữ pháp ổn định (LanguageTool chỉ ghi nhận " + grammarReport.errorCount() + " lỗi).");
        }
        if (strengths.isEmpty()) strengths.add("Đã hoàn thành bản nháp " + wordCount + " từ để hệ thống phân tích.");

        List<String> issues = new ArrayList<>();
        if (offTopic) {
            issues.add("Nguy cơ lạc đề: chưa thấy từ khóa khớp yêu cầu đề bài (độ bám đề ~" + Math.round(topicRelevance)
                    + "%). Trần band bị giới hạn tối đa 4.5.");
        }
        if (wordCount < minWords) issues.add("Bài viết mới có " + wordCount + " từ, chưa đạt mức tối thiểu " + minWords + " từ.");
        if (paragraphs < (isTask1 ? 3 : 4)) issues.add("Nên chia rõ thành " + (isTask1 ? "3–4 đoạn (Mở bài, Overview, 2 thân bài)" : "4 đoạn (Mở bài, 2 thân bài, Kết bài)") + ".");
        if (isTask1 && !hasOverview) issues.add("Chưa thấy cụm mở đầu đoạn Overview (ví dụ: Overall, ...).");
        if (!isTask1 && !hasOpinion) issues.add("Lập trường cá nhân chưa nổi bật (nên nêu rõ In my opinion / I believe...).");
        if (grammarReport != null && grammarReport.errorCount() > 0) {
            int shown = 0;
            for (SpeakingGrammarAnalyzer.GrammarIssue gi : grammarReport.issues()) {
                if (shown >= 5) break;
                String sug = gi.suggestions().isEmpty() ? "" : " → Gợi ý: " + String.join(", ", gi.suggestions());
                issues.add("Ngữ pháp [" + gi.snippet() + "]: " + gi.message() + sug);
                shown++;
            }
        }

        List<String> suggestions = new ArrayList<>();
        if (wordCount < minWords) suggestions.add("Phát triển thêm ví dụ cụ thể và phân tích hệ quả để vượt mốc " + minWords + " từ.");
        if (linkers < 3) suggestions.add("Bổ sung các cụm liên kết học thuật (However, Moreover, Consequently, On the other hand).");
        if (longRatio < 0.14) suggestions.add("Thay các từ lặp phổ thông bằng collocation học thuật phù hợp chủ đề.");
        if (grammarReport != null && grammarReport.errorCount() > 0) {
            suggestions.add("Rà soát " + grammarReport.errorCount() + " lỗi ngữ pháp LanguageTool đánh dấu rồi nộp bản sửa để tăng Band GRA.");
        }
        if (suggestions.isEmpty()) suggestions.add("Tiếp tục tinh chỉnh lập luận chuyên sâu và đa dạng câu phức để hướng tới Band 8.0+.");

        List<WritingInlineIssue> inlineIssues = WritingDeepFeedbackEngine.buildInlineIssues(rawText, grammarReport);
        List<WritingLexicalUpgrade> lexicalUpgrades = WritingDeepFeedbackEngine.buildLexicalUpgrades(rawText, promptText, isTask1);
        WritingBand8Sample band8Sample = WritingDeepFeedbackEngine.buildBand8Sample(taskId, promptText, rawText, isTask1);

        return new WritingAssessment(
                "ANSWERED",
                userId,
                taskId,
                overall,
                criteria,
                List.copyOf(strengths),
                List.copyOf(issues),
                List.copyOf(suggestions),
                List.of(),
                "LOCAL_LANGUAGETOOL",
                false,
                LOCAL_DISCLAIMER,
                Instant.now(),
                text,
                wordCount,
                inlineIssues,
                lexicalUpgrades,
                band8Sample);
    }

    private static List<String> extractWords(String text) {
        List<String> out = new ArrayList<>();
        Matcher m = WORD.matcher(text);
        while (m.find()) out.add(m.group());
        return out;
    }

    private static int countMatches(Pattern pattern, String text) {
        int c = 0;
        Matcher m = pattern.matcher(text);
        while (m.find()) c++;
        return c;
    }

    private static double mattr(List<String> words) {
        List<String> lower = words.stream().map(w -> w.toLowerCase(Locale.ROOT)).toList();
        int window = Math.min(30, lower.size());
        if (window == 0) return 0;
        double sum = 0;
        int windows = 0;
        for (int i = 0; i + window <= lower.size(); i++) {
            sum += new HashSet<>(lower.subList(i, i + window)).size() / (double) window;
            windows++;
        }
        return sum / windows;
    }

    private static double roundHalf(double value) {
        return Math.round(value * 2.0) / 2.0;
    }

    private static double clamp(double value) {
        double rounded = roundHalf(value);
        return Math.max(4.0, Math.min(8.0, rounded));
    }
}
