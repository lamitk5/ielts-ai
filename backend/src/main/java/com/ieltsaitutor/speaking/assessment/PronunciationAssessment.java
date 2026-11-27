package com.ieltsaitutor.speaking.assessment;

import java.util.List;

/**
 * Provider-neutral pronunciation and prosody assessment measured from audio.
 * Never populated from text alone. Bands are estimates, not an IELTS examiner result.
 */
public record PronunciationAssessment(
        String status,
        String provider,
        String phonemeEngine,
        Double pronunciationBandEstimate,
        Double prosodyScore,
        Double accuracyScore,
        Double pitchRangeSemitones,
        Double intensityRangeDb,
        Boolean monotone,
        List<WordIssue> wordIssues,
        List<WordPitch> wordPitches,
        List<String> notes,
        String note) {

    public static final String READY = "READY";
    public static final String NO_AUDIO = "NO_AUDIO";
    public static final String NO_SPEECH = "NO_SPEECH";
    public static final String NOT_INSTALLED = "TOOL_NOT_INSTALLED";
    public static final String UNREADABLE = "UNREADABLE";

    public record WordIssue(
            String word,
            String expectedIpa,
            String heardIpa,
            Double confidence,
            String issue) {}

    /** Per-word pitch contour relative to the speaker's median pitch (semitones, gender-neutral). */
    public record WordPitch(
            String word,
            Double pitchHz,
            Double relativeSemitones,
            String stressLevel) {}

    public PronunciationAssessment(
            String status,
            String provider,
            String phonemeEngine,
            Double pronunciationBandEstimate,
            Double prosodyScore,
            Double accuracyScore,
            Double pitchRangeSemitones,
            Double intensityRangeDb,
            Boolean monotone,
            List<WordIssue> wordIssues,
            List<String> notes,
            String note) {
        this(status, provider, phonemeEngine, pronunciationBandEstimate, prosodyScore, accuracyScore,
                pitchRangeSemitones, intensityRangeDb, monotone, wordIssues, List.of(), notes, note);
    }

    public PronunciationAssessment {
        wordIssues = wordIssues == null ? List.of() : List.copyOf(wordIssues);
        wordPitches = wordPitches == null ? List.of() : List.copyOf(wordPitches);
        notes = notes == null ? List.of() : List.copyOf(notes);
    }

    public static PronunciationAssessment noAudio() {
        return new PronunciationAssessment(NO_AUDIO, null, null, null, null, null, null, null, null,
                List.of(), List.of(), List.of(), "Chưa có file ghi âm nên không chấm được ngữ âm.");
    }

    public static PronunciationAssessment unavailable() {
        return new PronunciationAssessment(NOT_INSTALLED, null, null, null, null, null, null, null, null,
                List.of(), List.of(), List.of(), "Chưa có bộ chấm ngữ âm khả dụng. Cài `pip install praat-parselmouth pronouncing` hoặc bật Azure Speech.");
    }

    public static PronunciationAssessment fromOpenPronounce(OpenPronounceReport report) {
        if (report == null) return unavailable();
        List<WordIssue> issues = report.corrections().stream()
                .map(line -> new WordIssue("", null, null, null, line))
                .toList();
        return new PronunciationAssessment(
                report.status(),
                "openpronounce",
                "openpronounce",
                null,
                report.prosodyReference(),
                report.accuracyReference(),
                null,
                null,
                null,
                issues,
                List.of(),
                List.of(),
                report.note());
    }
}
