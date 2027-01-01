package com.ieltsaitutor.practice;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.ieltsaitutor.practice.attempt.AttemptService;
import com.ieltsaitutor.practice.attempt.AttemptStatus;
import com.ieltsaitutor.practice.attempt.PracticeAttempt;

@Service
public class PracticeService {
    private static final Pattern WORD = Pattern.compile("[A-Za-z0-9][A-Za-z0-9'-]*");
    private static final Set<String> STOPWORDS = Set.of(
            "the", "and", "for", "with", "that", "this", "from", "have", "were", "been", "they", "their", "them",
            "which", "what", "when", "where", "who", "whom", "whose", "will", "would", "could", "should", "about",
            "into", "over", "under", "between", "through", "during", "before", "after", "above", "below", "does",
            "most", "more", "some", "many", "such", "than", "then", "there", "these", "those", "only", "also",
            "according", "passage", "paragraph", "author", "text", "statement", "true", "false", "given", "answer",
            "question", "following", "best", "main", "idea", "not");

    private final SyntheticPracticeCatalog catalog;
    private final PracticeAttemptStore attempts;
    private final AttemptService durableAttempts;

    public PracticeService(SyntheticPracticeCatalog catalog, PracticeAttemptStore attempts) {
        this(catalog, attempts, null);
    }

    @Autowired
    public PracticeService(SyntheticPracticeCatalog catalog, PracticeAttemptStore attempts, AttemptService durableAttempts) {
        this.catalog = catalog;
        this.attempts = attempts;
        this.durableAttempts = durableAttempts;
    }

    public List<PracticeSet> sets(String skill) { return catalog.sets(skill); }
    public PracticeSet set(String skill, String id) { return catalog.find(skill, id); }

    public PracticeAttemptResult submit(String skill, String setId, Map<String, String> answers, UUID userId) {
        PracticeSet set = catalog.find(skill, setId);
        Map<String, String> safeAnswers = answers == null ? Map.of() : answers;
        List<PracticeReview> review = buildReview(set, safeAnswers);
        int score = (int) review.stream().filter(PracticeReview::correct).count();
        UUID attemptId = attempts.saveAndReturn(userId, set.skill().toLowerCase(Locale.ROOT), set.id(), score,
                set.questions().size(), safeAnswers);
        return new PracticeAttemptResult(attemptId, score, set.questions().size(), safeAnswers, review);
    }

    public List<PracticeReview> reviewForAttempt(PracticeAttempt attempt) {
        if (attempt == null || attempt.status() != AttemptStatus.SUBMITTED) {
            return List.of();
        }
        try {
            PracticeSet set = catalog.find(attempt.skill(), attempt.practiceId());
            return buildReview(set, attempt.answers() == null ? Map.of() : attempt.answers());
        } catch (RuntimeException ignored) {
            return List.of();
        }
    }

    public PracticeAttempt startReadingAttempt(String setId, UUID userId, String idempotencyKey) {
        requireDurableAttempts();
        PracticeSet set = catalog.find("reading", setId);
        return durableAttempts.start(userId, set.id(), versionOf(set), "reading", idempotencyKey);
    }

    public PracticeAttempt startListeningAttempt(String setId, UUID userId, String idempotencyKey) {
        requireDurableAttempts();
        PracticeSet set = catalog.find("listening", setId);
        return durableAttempts.start(userId, set.id(), versionOf(set), "listening", idempotencyKey);
    }

    public PracticeAttempt saveReadingAnswers(UUID userId, UUID attemptId, Map<String, String> answers) {
        requireDurableAttempts();
        return durableAttempts.saveAnswers(userId, attemptId, answers == null ? Map.of() : answers);
    }

    public PracticeAttempt saveObjectiveAnswers(UUID userId, UUID attemptId, Map<String, String> answers) {
        requireDurableAttempts();
        return durableAttempts.saveAnswers(userId, attemptId, answers == null ? Map.of() : answers);
    }

    public PracticeAttempt submitReadingAttempt(UUID userId, UUID attemptId, Map<String, String> answers, String idempotencyKey) {
        requireDurableAttempts();
        PracticeAttempt attempt = durableAttempts.get(userId, attemptId);
        if (attempt == null) throw new IllegalArgumentException("Reading attempt not found");
        if (!"reading".equalsIgnoreCase(attempt.skill())) throw new IllegalArgumentException("Attempt is not a Reading attempt");
        PracticeSet set = catalog.find("reading", attempt.practiceId());
        Map<String, String> submittedAnswers = answers == null ? Map.of() : Map.copyOf(answers);
        int score = 0;
        for (PracticeQuestion question : set.questions()) {
            if (question.answerKey().equalsIgnoreCase(submittedAnswers.getOrDefault(question.id(), "").trim())) score++;
        }
        return durableAttempts.submit(userId, attemptId, submittedAnswers, score, set.questions().size(),
                resultPayload(set), idempotencyKey);
    }

    public PracticeAttempt readingResult(UUID userId, UUID attemptId) {
        requireDurableAttempts();
        PracticeAttempt attempt = durableAttempts.get(userId, attemptId);
        if (attempt == null) throw new IllegalArgumentException("Reading attempt not found");
        if (!"reading".equalsIgnoreCase(attempt.skill())) throw new IllegalArgumentException("Attempt is not a Reading attempt");
        return attempt;
    }

    public PracticeAttempt submitListeningAttempt(UUID userId, UUID attemptId, Map<String, String> answers, String idempotencyKey) {
        requireDurableAttempts();
        PracticeAttempt attempt = durableAttempts.get(userId, attemptId);
        if (attempt == null) throw new IllegalArgumentException("Listening attempt not found");
        if (!"listening".equalsIgnoreCase(attempt.skill())) throw new IllegalArgumentException("Attempt is not a Listening attempt");
        PracticeSet set = catalog.find("listening", attempt.practiceId());
        Map<String, String> submittedAnswers = answers == null ? Map.of() : Map.copyOf(answers);
        int score = 0;
        for (PracticeQuestion question : set.questions()) {
            if (question.answerKey().equalsIgnoreCase(submittedAnswers.getOrDefault(question.id(), "").trim())) score++;
        }
        String mediaPayload = set.audioUrl() != null && !set.audioUrl().isBlank()
                ? "{\"skill\":\"listening\",\"mediaStatus\":\"READY\"}"
                : "{\"skill\":\"listening\",\"mediaStatus\":\"NOT_CONFIGURED\"}";
        return durableAttempts.submit(userId, attemptId, submittedAnswers, score, set.questions().size(),
                mediaPayload, idempotencyKey);
    }

    public PracticeAttempt listeningResult(UUID userId, UUID attemptId) {
        requireDurableAttempts();
        PracticeAttempt attempt = durableAttempts.get(userId, attemptId);
        if (attempt == null) throw new IllegalArgumentException("Listening attempt not found");
        if (!"listening".equalsIgnoreCase(attempt.skill())) throw new IllegalArgumentException("Attempt is not a Listening attempt");
        return attempt;
    }

    private List<PracticeReview> buildReview(PracticeSet set, Map<String, String> answers) {
        List<PracticeReview> review = new ArrayList<>();
        for (PracticeQuestion question : set.questions()) {
            String selected = answers.getOrDefault(question.id(), "");
            boolean correct = question.answerKey().equalsIgnoreCase(selected == null ? "" : selected.trim());
            String evidenceQuote = resolveEvidenceQuote(set, question);
            review.add(new PracticeReview(
                    question.id(),
                    selected,
                    question.answerKey(),
                    correct,
                    question.explanation(),
                    question.prompt(),
                    evidenceQuote,
                    question.questionType()));
        }
        return List.copyOf(review);
    }

    static String resolveEvidenceQuote(PracticeSet set, PracticeQuestion question) {
        String ref = question.evidenceReference() == null ? "" : question.evidenceReference().trim();
        PracticePassage passage = set == null ? null : set.passage();

        if (!ref.isEmpty()) {
            if (passage != null && passage.paragraphs() != null) {
                for (PracticeParagraph p : passage.paragraphs()) {
                    if (ref.equalsIgnoreCase(p.id()) && p.text() != null && !p.text().isBlank()) {
                        String best = bestMatchingSentence(List.of(p), question);
                        return best.isEmpty() ? truncate(p.text().trim(), 240) : best;
                    }
                }
            }
            if (ref.length() > 15) {
                return truncate(ref, 260);
            }
        }

        if (passage != null && passage.paragraphs() != null && !passage.paragraphs().isEmpty()) {
            String matched = bestMatchingSentence(passage.paragraphs(), question);
            if (!matched.isEmpty()) {
                return matched;
            }
        }
        return ref;
    }

    private static String bestMatchingSentence(List<PracticeParagraph> paragraphs, PracticeQuestion question) {
        Set<String> answerTokens = extractKeywords(resolveAnswerText(question) + " " + question.explanation());
        Set<String> promptTokens = extractKeywords(question.prompt());
        if (answerTokens.isEmpty() && promptTokens.isEmpty()) {
            return "";
        }

        String bestSentence = "";
        int bestScore = 0;
        for (PracticeParagraph paragraph : paragraphs) {
            if (paragraph.text() == null || paragraph.text().isBlank()) continue;
            String[] sentences = paragraph.text().trim().split("(?<=[.!?])\\s+");
            for (String rawSentence : sentences) {
                String sentence = rawSentence.trim();
                if (sentence.length() < 15) continue;
                Set<String> sentenceTokens = extractKeywords(sentence);
                int score = 0;
                for (String token : answerTokens) {
                    if (sentenceTokens.contains(token)) score += 3;
                }
                for (String token : promptTokens) {
                    if (sentenceTokens.contains(token)) score += 1;
                }
                if (score > bestScore) {
                    bestScore = score;
                    bestSentence = sentence;
                }
            }
        }
        return bestScore >= 2 ? truncate(bestSentence, 260) : "";
    }

    private static String resolveAnswerText(PracticeQuestion question) {
        String key = question.answerKey() == null ? "" : question.answerKey().trim();
        if (key.length() == 1 && question.options() != null && !question.options().isEmpty()) {
            int idx = Character.toUpperCase(key.charAt(0)) - 'A';
            if (idx >= 0 && idx < question.options().size()) {
                return question.options().get(idx);
            }
        }
        return key;
    }

    private static Set<String> extractKeywords(String text) {
        Set<String> tokens = new HashSet<>();
        if (text == null || text.isBlank()) return tokens;
        Matcher m = WORD.matcher(text.toLowerCase(Locale.ROOT));
        while (m.find()) {
            String word = m.group();
            if (word.length() >= 4 && !STOPWORDS.contains(word)) {
                tokens.add(stem(word));
            }
        }
        return tokens;
    }

    private static String stem(String word) {
        for (String suffix : new String[] { "ing", "ed", "es", "s" }) {
            if (word.length() > suffix.length() + 3 && word.endsWith(suffix)) {
                return word.substring(0, word.length() - suffix.length());
            }
        }
        return word;
    }

    private static String truncate(String value, int maxLen) {
        if (value == null || value.length() <= maxLen) return value == null ? "" : value;
        return value.substring(0, maxLen - 1).trim() + "…";
    }

    private String versionOf(PracticeSet set) { return set.id() + ":v1"; }

    private String resultPayload(PracticeSet set) {
        return "{\"skill\":\"reading\",\"questionCount\":" + set.questions().size()
                + ",\"passageReferences\":[\"" + escape(set.id()) + "\"]}";
    }

    private String escape(String value) { return value == null ? "" : value.replace("\\", "\\\\").replace("\"", "\\\""); }

    private void requireDurableAttempts() {
        if (durableAttempts == null) throw new IllegalStateException("Durable attempt service is not configured");
    }
}
