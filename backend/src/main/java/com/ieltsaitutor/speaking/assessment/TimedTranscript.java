package com.ieltsaitutor.speaking.assessment;

import java.util.List;
import java.util.Locale;

/**
 * Provider-neutral transcript with optional word timings. No vendor payload leaks past this type.
 */
public record TimedTranscript(String text, List<Word> words, Double durationSeconds, String provider) {

    /** {@code probability} is the recognizer's own confidence (0..1) when the provider reports one. */
    public record Word(String text, double start, double end, Double probability) {
        public String normalized() {
            return text == null ? "" : text.toLowerCase(Locale.ROOT).replaceAll("[^a-z']", "");
        }
    }

    public TimedTranscript {
        words = words == null ? List.of() : List.copyOf(words);
        text = text == null ? "" : text.trim();
    }

    public boolean hasTimings() {
        return !words.isEmpty() && words.get(words.size() - 1).end() > words.get(0).start();
    }

    public boolean isBlank() {
        return text.isBlank();
    }
}
