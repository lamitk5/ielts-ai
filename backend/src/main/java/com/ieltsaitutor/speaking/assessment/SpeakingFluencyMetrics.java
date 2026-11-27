package com.ieltsaitutor.speaking.assessment;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Measured (not guessed) delivery facts computed from word timings. Pure, deterministic, offline.
 */
public record SpeakingFluencyMetrics(
        int wordCount,
        double speechSeconds,
        Double wordsPerMinute,
        int pauseCount,
        int longPauseCount,
        double pauseRatio,
        int fillerCount,
        int repetitionCount,
        Double averageConfidence,
        List<String> unclearWords) {

    static final double PAUSE_SECONDS = 0.7;
    static final double LONG_PAUSE_SECONDS = 2.0;
    static final double UNCLEAR_PROBABILITY = 0.5;
    private static final Set<String> FILLERS = Set.of("um", "uh", "er", "erm", "uhm", "ah", "hmm", "mm", "umm", "uhh");

    public SpeakingFluencyMetrics {
        unclearWords = unclearWords == null ? List.of() : List.copyOf(unclearWords);
    }

    public double fillersPer100Words() {
        return wordCount == 0 ? 0 : fillerCount * 100.0 / wordCount;
    }

    /** Null when the transcript has no word timings, so callers never score delivery they did not measure. */
    public static SpeakingFluencyMetrics from(TimedTranscript transcript) {
        if (transcript == null || !transcript.hasTimings()) return null;
        List<TimedTranscript.Word> words = transcript.words();
        double first = words.get(0).start();
        double last = words.get(words.size() - 1).end();
        double speech = Math.max(0.0, last - first);

        int pauses = 0;
        int longPauses = 0;
        double pausedTime = 0;
        int fillers = 0;
        int repeats = 0;
        double confidenceSum = 0;
        int confidenceCount = 0;
        Set<String> unclear = new LinkedHashSet<>();

        for (int i = 0; i < words.size(); i++) {
            TimedTranscript.Word word = words.get(i);
            String normalized = word.normalized();
            if (FILLERS.contains(normalized)) fillers++;
            if (i > 0) {
                TimedTranscript.Word previous = words.get(i - 1);
                double gap = word.start() - previous.end();
                if (gap >= PAUSE_SECONDS) {
                    pauses++;
                    pausedTime += gap;
                    if (gap >= LONG_PAUSE_SECONDS) longPauses++;
                }
                if (!normalized.isEmpty() && normalized.equals(previous.normalized()) && !FILLERS.contains(normalized)) repeats++;
            }
            if (word.probability() != null) {
                confidenceSum += word.probability();
                confidenceCount++;
                if (word.probability() < UNCLEAR_PROBABILITY && normalized.length() > 1 && !FILLERS.contains(normalized)
                        && unclear.size() < 8) {
                    unclear.add(word.text().replaceAll("[^A-Za-z'-]", ""));
                }
            }
        }
        unclear.removeIf(String::isBlank);
        List<String> unclearList = new ArrayList<>(unclear);
        Double wpm = speech >= 3.0 ? words.size() / (speech / 60.0) : null;
        return new SpeakingFluencyMetrics(
                words.size(),
                round1(speech),
                wpm == null ? null : round1(wpm),
                pauses,
                longPauses,
                speech == 0 ? 0 : Math.round(pausedTime / speech * 100.0) / 100.0,
                fillers,
                repeats,
                confidenceCount == 0 ? null : Math.round(confidenceSum / confidenceCount * 100.0) / 100.0,
                unclearList);
    }

    private static double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
