package com.ieltsaitutor.research;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;

/**
 * Eight short original rater notes, two for each criterion family.
 * Task achievement and task response are the task-fulfilment family.
 * Retrieval is token overlap only. It does not call a model.
 */
public final class RubricKnowledge {
    private final List<RubricChunk> chunks;

    public RubricKnowledge() {
        this.chunks = List.of(
                chunk("rk-task-1", "taskAchievement",
                        "A careful rater asks whether the response covers the comparison, stage, or change the prompt actually names. The opening should show the largest pattern before smaller figures appear. A number helps only when it supports that pattern, and a reason invented from outside the visual is not evidence."),
                chunk("rk-task-2", "taskResponse",
                        "A careful rater checks that both sides of a discussion, or the writer's own view, can be found without guessing. One developed example is more useful than a list of undeveloped claims. A response that answers a neighbouring question, rather than the prompt on the page, is only partly on task."),
                chunk("rk-cc-1", "coherenceCohesion",
                        "A careful rater follows the line from one sentence into the next. Paragraphs should keep one comparison or one reason together instead of jumping between groups. A linking word earns its place only when it marks a real contrast, time shift, or result."),
                chunk("rk-cc-2", "coherenceCohesion",
                        "Raters notice whether the first sentence of a paragraph tells the reader what that paragraph will do. Pronouns need a clear noun, and a long answer can still feel scattered if every sentence opens a new idea. A brief close can restate the pattern without adding a fresh figure."),
                chunk("rk-lr-1", "lexicalResource",
                        "A careful rater listens for topic words that fit the grammar around them, such as rise, remain, or share. Using one adjective for every change makes the description sound thin. A less common word is welcome when a reader can still tell what it means."),
                chunk("rk-lr-2", "lexicalResource",
                        "Raters notice whether the writer can paraphrase the prompt instead of copying its nouns in every line. A phrase such as sharp fall or steady increase should match the size of the change. A near miss may leave the meaning standing, yet it makes the line harder to trust."),
                chunk("rk-gra-1", "grammaticalRangeAccuracy",
                        "A careful rater looks for a mix of short and slightly longer sentences that still finish cleanly. The verb form should match the time in the task, especially when two years are compared. Repeated missing articles or broken word order can hide a comparison that is otherwise clear."),
                chunk("rk-gra-2", "grammaticalRangeAccuracy",
                        "Raters notice plural forms, subject-verb agreement, and comparisons such as higher than or as many as. A complex sentence helps only when both of its clauses are complete. Occasional slips do less harm than errors that force the reader to guess the number or the subject.")
        );
    }

    public List<RubricChunk> chunks() {
        return chunks;
    }

    public List<RetrievedRubric> retrieve(String query, int topK) {
        if (query == null || query.isBlank() || topK <= 0) return List.of();
        Set<String> queryTokens = tokens(query);
        if (queryTokens.isEmpty()) return List.of();
        List<RetrievedRubric> ranked = new ArrayList<>();
        for (RubricChunk chunk : chunks) {
            Set<String> chunkTokens = tokens(chunk.text());
            int overlap = 0;
            for (String token : queryTokens) {
                if (chunkTokens.contains(token)) overlap++;
            }
            int union = queryTokens.size() + chunkTokens.size() - overlap;
            double similarity = union == 0 ? 0 : overlap / (double) union;
            ranked.add(new RetrievedRubric(chunk.id(), chunk.criterion(), similarity, chunk.text()));
        }
        ranked.sort(Comparator.comparingDouble(RetrievedRubric::similarity).reversed()
                .thenComparing(RetrievedRubric::chunkId));
        return List.copyOf(ranked.subList(0, Math.min(topK, ranked.size())));
    }

    static Set<String> tokens(String text) {
        Set<String> tokens = new TreeSet<>();
        StringBuilder current = new StringBuilder();
        for (int i = 0; i < text.length(); i++) {
            char character = text.charAt(i);
            if (Character.isLetterOrDigit(character)) {
                current.append(Character.toLowerCase(character));
            } else if (current.length() > 0) {
                keep(tokens, current);
            }
        }
        if (current.length() > 0) keep(tokens, current);
        return tokens;
    }

    private static void keep(Set<String> tokens, StringBuilder current) {
        if (current.length() >= 3) tokens.add(current.toString().toLowerCase(Locale.ROOT));
        current.setLength(0);
    }

    private static RubricChunk chunk(String id, String criterion, String text) {
        return new RubricChunk(id, criterion, text);
    }

    public record RubricChunk(String id, String criterion, String text) {}

    public record RetrievedRubric(String chunkId, String criterion, double similarity, String text) {}
}
