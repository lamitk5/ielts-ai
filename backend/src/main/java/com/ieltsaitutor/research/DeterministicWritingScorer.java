package com.ieltsaitutor.research;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Sample scorer used for both LLM and LLM+RAG conditions.
 * The same length, type-token, sentence, and paragraph features feed both conditions.
 * No random noise and no live model call. {@link ResearchContract#SCORER_DETERMINISTIC_SAMPLE} is the scorer id.
 */
public class DeterministicWritingScorer {
    public static final String MODEL_ID = "sample-local";
    public static final String GROUNDING_NOT_ENABLED = "NOT_ENABLED";
    public static final String GROUNDING_GROUNDED = "GROUNDED";
    public static final String GROUNDING_NOT_GROUNDED = "NOT_GROUNDED";

    private final RubricKnowledge knowledge;

    public DeterministicWritingScorer() {
        this(new RubricKnowledge());
    }

    public DeterministicWritingScorer(RubricKnowledge knowledge) {
        this.knowledge = knowledge;
    }

    public WritingSampleScore score(SyntheticEssay essay, String condition) {
        if (essay == null) throw new IllegalArgumentException("Cần một bài viết.");
        boolean retrieve = switch (condition == null ? "" : condition) {
            case ResearchContract.CONDITION_LLM -> false;
            case ResearchContract.CONDITION_LLM_RAG -> true;
            default -> throw new IllegalArgumentException("Điều kiện không hợp lệ.");
        };
        String text = essay.responseText() == null ? "" : essay.responseText();
        List<String> words = words(text);
        int sentences = sentences(text);
        int paragraphs = paragraphs(text);
        double typeToken = words.isEmpty() ? 0 : distinct(words) / (double) words.size();
        double wordBand = wordBand(words.size());
        double typeBand = typeTokenBand(typeToken);
        double sentenceBand = sentenceBand(sentences);
        double paragraphBand = paragraphBand(paragraphs);
        double featureBand = roundHalf((wordBand + typeBand + sentenceBand + paragraphBand) / 4.0);

        List<RubricKnowledge.RetrievedRubric> retrieved = retrieve
                ? knowledge.retrieve(text, 4)
                : List.of();
        String[] keys = "TASK_2".equals(essay.taskType())
                ? ResearchContract.TASK2_CRITERIA
                : ResearchContract.TASK1_CRITERIA;
        double[] base = {wordBand, roundHalf((sentenceBand + paragraphBand) / 2.0), typeBand, sentenceBand};
        Map<String, CriterionScore> criteria = new LinkedHashMap<>();
        Set<String> usedChunkIds = new LinkedHashSet<>();
        for (int index = 0; index < keys.length; index++) {
            boolean matched = false;
            for (RubricKnowledge.RetrievedRubric chunk : retrieved) {
                if (keys[index].equals(chunk.criterion())) {
                    matched = true;
                    usedChunkIds.add(chunk.chunkId());
                }
            }
            double band = matched ? nudgeToward(base[index], featureBand) : base[index];
            criteria.put(keys[index], new CriterionScore(band, comment(keys[index], band)));
        }
        double overall = roundHalf(criteria.values().stream().mapToDouble(CriterionScore::band).average().orElse(4.0));
        String grounding = !retrieve
                ? GROUNDING_NOT_ENABLED
                : (usedChunkIds.isEmpty() ? GROUNDING_NOT_GROUNDED : GROUNDING_GROUNDED);
        return new WritingSampleScore(
                essay.id(),
                condition,
                ResearchContract.SCORER_DETERMINISTIC_SAMPLE,
                MODEL_ID,
                ResearchContract.PROMPT_VERSION,
                overall,
                Map.copyOf(criteria),
                strengths(words.size(), paragraphs),
                issues(words.size(), sentences, paragraphs, typeToken),
                suggestions(),
                grounding,
                List.copyOf(usedChunkIds),
                ResearchContract.ESTIMATE_DISCLAIMER);
    }

    static double roundHalf(double value) {
        return Math.round(value * 2.0) / 2.0;
    }

    static double clampFeature(double raw) {
        double rounded = roundHalf(raw);
        if (rounded < 4.0) return 4.0;
        if (rounded > 8.0) return 8.0;
        return rounded;
    }

    static double wordBand(int words) {
        return clampFeature(4.0 + (words - 70) / 40.0);
    }

    static double typeTokenBand(double ratio) {
        return clampFeature(4.0 + (ratio - 0.35) * 10.0);
    }

    static double sentenceBand(int sentences) {
        return clampFeature(4.0 + (sentences - 3) * 0.5);
    }

    static double paragraphBand(int paragraphs) {
        return switch (Math.max(paragraphs, 1)) {
            case 1 -> 4.5;
            case 2 -> 6.0;
            case 3 -> 7.0;
            default -> 8.0;
        };
    }

    static double nudgeToward(double current, double target) {
        double gap = target - current;
        if (Math.abs(gap) < 0.25) return current;
        return clampFeature(current + Math.copySign(0.5, gap));
    }

    private static String comment(String key, double band) {
        String body = switch (key) {
            case "taskAchievement", "taskResponse" ->
                    "The draft keeps a main point in view. Length is only a rough signal of how far that point is developed.";
            case "coherenceCohesion" ->
                    "Sentence breaks and paragraph grouping show how easily a reader can follow the line of ideas.";
            case "lexicalResource" ->
                    "Word variety is estimated from the share of distinct words. Repeated wording can stay clear while still sounding narrow.";
            case "grammaticalRangeAccuracy" ->
                    "The count of finished sentences stands in for grammatical control. It does not inspect every article or clause.";
            default -> "This feature was read from the draft's shape.";
        };
        return body + " Band ước lượng " + band + ".";
    }

    private static List<String> strengths(int words, int paragraphs) {
        String paragraphWord = paragraphs == 1 ? "paragraph" : "paragraphs";
        return List.of(
                "The response is a readable draft of " + words + " words across " + paragraphs + " " + paragraphWord + ".",
                "A reader can find a main point rather than a stack of unrelated notes.");
    }

    private static List<String> issues(int words, int sentences, int paragraphs, double typeToken) {
        List<String> issues = new ArrayList<>();
        if (words < 160) {
            issues.add("The draft is still short, so at least one example stays too thin to support the main point.");
        }
        if (sentences < 8) {
            issues.add("Several ideas sit in short sentences, and the link from one idea to the next is easy to miss.");
        }
        if (paragraphs < 3) {
            issues.add("Too few paragraph breaks leave the comparison and the reasons inside one block.");
        }
        if (typeToken < 0.58) {
            issues.add("A noticeable set of content words is repeated, which narrows the wording.");
        }
        if (issues.isEmpty()) {
            issues.add("A few sentences could still name the comparison, the stage, or the reason more precisely.");
        }
        return List.copyOf(issues);
    }

    private static List<String> suggestions() {
        return List.of(
                "Add one concrete comparison and name the group or year it refers to.",
                "Split the longest block into two paragraphs so the main point and the detail are easy to find.",
                "Replace one repeated noun with a more precise word and check that each sentence has a clear subject.");
    }

    static List<String> words(String text) {
        List<String> tokens = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (int i = 0; i < text.length(); i++) {
            char character = text.charAt(i);
            if (Character.isLetterOrDigit(character)) current.append(Character.toLowerCase(character));
            else if (current.length() > 0) {
                tokens.add(current.toString());
                current.setLength(0);
            }
        }
        if (current.length() > 0) tokens.add(current.toString());
        return tokens;
    }

    private static int distinct(List<String> words) {
        return (int) words.stream().map(word -> word.toLowerCase(Locale.ROOT)).distinct().count();
    }

    static int sentences(String text) {
        int count = 0;
        boolean inSentence = false;
        for (int i = 0; i < text.length(); i++) {
            char character = text.charAt(i);
            if (character == '.' || character == '!' || character == '?') {
                if (inSentence) count++;
                inSentence = false;
            } else if (Character.isLetterOrDigit(character)) {
                inSentence = true;
            }
        }
        if (inSentence) count++;
        return count;
    }

    static int paragraphs(String text) {
        String[] parts = text.split("\\n\\s*\\n");
        int count = 0;
        for (String part : parts) {
            if (!part.isBlank()) count++;
        }
        return Math.max(count, text.isBlank() ? 0 : 1);
    }
}
