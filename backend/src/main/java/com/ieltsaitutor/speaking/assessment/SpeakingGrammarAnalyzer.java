package com.ieltsaitutor.speaking.assessment;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.atomic.AtomicInteger;

import org.languagetool.JLanguageTool;
import org.languagetool.Languages;
import org.languagetool.rules.RuleMatch;
import org.springframework.stereotype.Component;

/**
 * 100% offline grammatical accuracy checker powered by local Java LanguageTool.
 * Filters out typography/whitespace rules that are irrelevant to spoken STT transcripts,
 * reporting concrete grammar, agreement, tense, article, and preposition issues.
 */
@Component
public class SpeakingGrammarAnalyzer {
    public static final String ENGINE = "languagetool-offline";

    private static final Set<String> IGNORED_RULE_IDS = Set.of(
            "WHITESPACE_RULE",
            "UPPERCASE_SENTENCE_START",
            "DOUBLE_PUNCTUATION",
            "EN_QUOTES",
            "COMMA_PARENTHESIS_WHITESPACE",
            "PUNCTUATION_PARAGRAPH_END",
            "SENTENCE_WHITESPACE",
            "EN_UNPAIRED_BRACKETS",
            "COMMA_COMPOUND_SENTENCE",
            "COMMA_COMPOUND_SENTENCE_2",
            "OXFORD_COMMA",
            "EN_COMPOUND_ADJECTIVE_INTERNAL");

    private static final Set<String> IGNORED_CATEGORIES = Set.of("PUNCTUATION", "TYPOGRAPHY");

    private static final Set<String> BRITISH_IELTS_WORDS = Set.of(
            "labour", "labours", "colour", "colours", "coloured", "colourful", "behaviour", "behaviours",
            "behavioural", "favour", "favours", "favourable", "favourite", "favourites", "neighbour",
            "neighbours", "neighbourhood", "neighbourhoods", "honour", "honours", "humour", "flavour",
            "centre", "centres", "metre", "metres", "kilometre", "kilometres", "theatre", "theatres",
            "programme", "programmes", "judgement", "judgements", "acknowledgement", "defence", "offence",
            "licence", "licences", "practise", "practised", "practising", "catalogue", "dialogue",
            "travelled", "travelling", "traveller", "travellers", "cancelled", "cancelling", "modelled",
            "modelling", "labelled", "labelling", "counselled", "counselling", "enrolled", "enrolment",
            "fulfil", "fulfils", "fulfilment", "skilful", "wilful", "grey", "tyre", "tyres", "kerb",
            "aeroplane", "aluminium", "artefact", "artefacts", "cheque", "plough", "storey", "storeys");

    // Bounded pool of at most 4 LanguageTool instances to prevent unbounded RAM growth across Tomcat threads.
    private static final int MAX_POOL_SIZE = 4;
    private static final BlockingQueue<JLanguageTool> POOL = new ArrayBlockingQueue<>(MAX_POOL_SIZE);
    private static final AtomicInteger CREATED = new AtomicInteger(0);

    private static JLanguageTool borrowTool() throws InterruptedException {
        JLanguageTool tool = POOL.poll();
        if (tool != null) return tool;
        if (CREATED.incrementAndGet() <= MAX_POOL_SIZE) {
            JLanguageTool lt = new JLanguageTool(Languages.getLanguageForShortCode("en-US"));
            for (String ruleId : IGNORED_RULE_IDS) {
                lt.disableRule(ruleId);
            }
            return lt;
        }
        CREATED.decrementAndGet();
        return POOL.take();
    }

    private static void returnTool(JLanguageTool tool) {
        if (tool != null) {
            POOL.offer(tool);
        }
    }

    public record GrammarIssue(
            String ruleId,
            String category,
            String snippet,
            String message,
            List<String> suggestions,
            int fromPos,
            int toPos) {
        public GrammarIssue(String ruleId, String category, String snippet, String message, List<String> suggestions) {
            this(ruleId, category, snippet, message, suggestions, -1, -1);
        }
    }

    public record GrammarReport(
            int errorCount,
            double errorsPer100Words,
            double accuracyScore,
            List<GrammarIssue> issues,
            String engine) {

        public GrammarReport {
            issues = issues == null ? List.of() : List.copyOf(issues);
        }
    }

    public GrammarReport analyze(String transcript) {
        if (transcript == null || transcript.isBlank()) return null;
        int leadingOffset = 0;
        while (leadingOffset < transcript.length() && Character.isWhitespace(transcript.charAt(leadingOffset))) {
            leadingOffset++;
        }
        String text = transcript.trim();
        int wordCount = Math.max(1, text.split("\\s+").length);
        JLanguageTool tool = null;
        try {
            tool = borrowTool();
            List<RuleMatch> matches = tool.check(text);
            List<GrammarIssue> issues = new ArrayList<>();
            int totalErrors = 0;
            for (RuleMatch match : matches) {
                String ruleId = match.getRule() != null ? match.getRule().getId() : "GRAMMAR";
                if (IGNORED_RULE_IDS.contains(ruleId)) continue;
                String categoryId = match.getRule() != null && match.getRule().getCategory() != null
                        && match.getRule().getCategory().getId() != null
                        ? match.getRule().getCategory().getId().toString().toUpperCase(Locale.ROOT)
                        : "";
                if (IGNORED_CATEGORIES.contains(categoryId)) continue;
                int safeFrom = Math.max(0, Math.min(match.getFromPos(), text.length()));
                int safeTo = Math.max(safeFrom, Math.min(match.getToPos(), text.length()));
                String snippet = text.substring(safeFrom, safeTo).trim();
                String rawMsg = match.getMessage() == null ? "" : match.getMessage();
                // Do not flag capitalized proper nouns (e.g. Dalat, Hanoi) or standard British IELTS spellings (rigour, prioritise, labour, programmes).
                if (rawMsg.contains("is British English")
                        || ("MORFOLOGIK_RULE_EN_US".equals(ruleId) && (isLikelyProperNoun(snippet) || isBritishIeltsSpelling(snippet)))) {
                    continue;
                }
                totalErrors++;
                if (issues.size() < 10) {
                    String category = match.getRule() != null && match.getRule().getCategory() != null
                            ? match.getRule().getCategory().getName()
                            : "Grammar";
                    List<String> suggestions = match.getSuggestedReplacements() == null
                            ? List.of()
                            : match.getSuggestedReplacements().stream().limit(3).toList();
                    String cleanMessage = localizeMessage(ruleId, category, match.getMessage());
                    int originalFrom = Math.min(transcript.length(), safeFrom + leadingOffset);
                    int originalTo = Math.min(transcript.length(), safeTo + leadingOffset);
                    issues.add(new GrammarIssue(ruleId, category, snippet, cleanMessage, suggestions, originalFrom, originalTo));
                }
            }
            double per100 = Math.round(totalErrors * 1000.0 / wordCount) / 10.0;
            // 0 errors -> 96; each ~1 error per 100 words reduces accuracy smoothly down to floor 35.
            double accuracy = Math.max(35.0, Math.min(96.0, Math.round((96.0 - per100 * 5.0) * 10.0) / 10.0));
            return new GrammarReport(totalErrors, per100, accuracy, issues, ENGINE);
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            return null;
        } catch (IOException | RuntimeException exception) {
            return null;
        } finally {
            returnTool(tool);
        }
    }

    private static boolean isLikelyProperNoun(String snippet) {
        if (snippet == null || snippet.length() < 2) return false;
        return Character.isUpperCase(snippet.charAt(0)) && snippet.matches("[A-Z][a-zA-Z'-]+");
    }

    private static boolean isBritishIeltsSpelling(String snippet) {
        if (snippet == null || snippet.length() < 4) return false;
        String lower = snippet.toLowerCase(Locale.ROOT);
        if (BRITISH_IELTS_WORDS.contains(lower)) return true;
        return lower.matches("[a-z]{3,}(ise|ises|ised|ising|isation|isations|yse|yses|ysed|ysing)");
    }

    private static String localizeMessage(String ruleId, String category, String rawMessage) {
        String cleaned = rawMessage == null
                ? ""
                : rawMessage.replace("<suggestion>", "\"").replace("</suggestion>", "\"").trim();
        String id = ruleId == null ? "" : ruleId.toUpperCase(java.util.Locale.ROOT);
        String prefix;
        if (id.contains("VERB_AGR") || id.contains("PRONOUN_AGREEMENT") || id.contains("IT_VBZ")) {
            prefix = "Sai chia động từ theo chủ ngữ";
        } else if (id.contains("THERE_S_MANY") || id.contains("THERE_IS_A_LOT")) {
            prefix = "Dùng 'there are' với danh từ số nhiều";
        } else if (id.contains("PAST_TENSE") || id.contains("BEEN_PART")) {
            prefix = "Sai thì / dạng động từ";
        } else if (id.contains("I_AM_VB") || id.contains("AM_VB")) {
            prefix = "Không đặt động từ nguyên mẫu trực tiếp sau 'am/is/are'";
        } else if (id.contains("MANY_NN") || id.contains("PLURAL") || id.contains("A_NNS")) {
            prefix = "Sai số ít / số nhiều của danh từ";
        } else if (id.contains("EN_A_VS_AN") || id.contains("ARTICLE") || id.contains("DT_")) {
            prefix = "Sai mạo từ (a / an / the)";
        } else if (id.contains("PREPOSITION") || id.contains("IN_ON_AT")) {
            prefix = "Sai giới từ";
        } else if (category != null && category.toLowerCase(java.util.Locale.ROOT).contains("spell")) {
            prefix = "Kiểm tra chính tả / từ chưa rõ";
        } else {
            prefix = "Lỗi ngữ pháp";
        }
        return cleaned.isEmpty() ? prefix : prefix + " — " + cleaned;
    }
}
