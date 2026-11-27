package com.ieltsaitutor.speaking.assessment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;

class PronunciationAssessorTest {

    private static PronunciationAssessor fake(String name, boolean available, PronunciationAssessment result) {
        return new PronunciationAssessor() {
            public String name() { return name; }
            public boolean available() { return available; }
            public Optional<PronunciationAssessment> assess(Path audio, TimedTranscript transcript) {
                return Optional.ofNullable(result);
            }
        };
    }

    @Test
    void azureStaysDisabledByDefaultAndParsesComprehensiveJson() {
        assertFalse(new AzurePronunciationAssessor(false, "key", "eastus", "en-US").available());
        assertFalse(new AzurePronunciationAssessor(true, "", "eastus", "en-US").available());
        assertTrue(new AzurePronunciationAssessor(true, "key", "eastus", "en-US").available());

        String azureJson = """
                {
                  "NBest": [{
                    "PronunciationAssessment": {"AccuracyScore": 84.0, "ProsodyScore": 79.0, "PronScore": 81.5},
                    "Words": [
                      {"Word": "library", "PronunciationAssessment": {"AccuracyScore": 52.0, "ErrorType": "Mispronunciation"}},
                      {"Word": "quiet", "PronunciationAssessment": {"AccuracyScore": 95.0, "ErrorType": "None"}}
                    ]
                  }]
                }
                """;
        PronunciationAssessment parsed = AzurePronunciationAssessor.parse(azureJson).orElseThrow();
        assertEquals(PronunciationAssessment.READY, parsed.status());
        assertEquals("azure-speech", parsed.provider());
        assertEquals(84.0, parsed.accuracyScore());
        assertEquals(79.0, parsed.prosodyScore());
        assertNotNull(parsed.pronunciationBandEstimate());
        assertEquals(1, parsed.wordIssues().size());
        assertEquals("library", parsed.wordIssues().get(0).word());
    }

    @Test
    void localPraatPhonemeJsonIsParsedWithIpaAndProsodyMetrics() {
        String json = """
                {
                  "status": "READY",
                  "provider": "local-praat-phoneme",
                  "phonemeEngine": "praat-dsp + cmudict-acoustic",
                  "prosodyScore": 76.5,
                  "accuracyScore": 82.0,
                  "pronunciationBandEstimate": 6.5,
                  "pitchRangeSemitones": 8.4,
                  "intensityRangeDb": 13.2,
                  "monotone": false,
                  "wordIssues": [
                    {"word": "books", "expectedIpa": "/bˈʊks/", "heardIpa": null, "confidence": 0.45, "issue": "Chú ý âm cuối /s/."}
                  ],
                  "notes": ["Biên độ cao độ 8.4 bán cung."],
                  "note": "Điểm ngữ âm ước lượng cục bộ."
                }
                """;
        PronunciationAssessment parsed = LocalPraatPhonemeAssessor.parse(json).orElseThrow();
        assertEquals(6.5, parsed.pronunciationBandEstimate());
        assertEquals(76.5, parsed.prosodyScore());
        assertEquals(8.4, parsed.pitchRangeSemitones());
        assertFalse(parsed.monotone());
        assertEquals(1, parsed.wordIssues().size());
        assertEquals("/bˈʊks/", parsed.wordIssues().get(0).expectedIpa());
    }

    @Test
    void pronunciationChainFallsBackToLocalWhenCloudIsUnavailable() throws Exception {
        PronunciationAssessment localResult = new PronunciationAssessment(
                PronunciationAssessment.READY, "local-praat-phoneme", "praat-dsp + cmudict-acoustic",
                6.5, 78.0, 81.0, 9.1, 14.0, false, List.of(), List.of("Ngữ điệu tự nhiên."), "Ước lượng cục bộ.");
        SpeakingAssessmentService service = new SpeakingAssessmentService(
                new OpenPronounceRunner(null),
                List.of(),
                List.of(fake("azure-speech", false, null), fake("local-praat-phoneme", true, localResult)));

        Path audio = service.storeAudio(new byte[] {1, 2, 3}, ".webm");
        try {
            SpeakingAssessmentService.SpeakingAssessment result = service.assess("PART_1", "Where do you study?", audio);
            assertEquals("local-praat-phoneme", result.pronunciationDetails().provider());
            assertEquals(6.5, result.pronunciationDetails().pronunciationBandEstimate());
            assertEquals(OpenPronounceReport.READY, result.pronunciation().status());
        } finally {
            service.deleteQuietly(audio);
        }
    }

    @Test
    void noAvailablePronunciationAssessorNeverInventsABand() throws Exception {
        SpeakingAssessmentService service = new SpeakingAssessmentService(
                new OpenPronounceRunner(null),
                List.of(),
                List.of(fake("azure-speech", false, null), fake("local-praat-phoneme", false, null)));
        Path audio = service.storeAudio(new byte[] {1, 2, 3}, ".webm");
        try {
            SpeakingAssessmentService.SpeakingAssessment result = service.assess("PART_1", "Where do you study?", audio);
            assertEquals(PronunciationAssessment.NOT_INSTALLED, result.pronunciationDetails().status());
            assertNull(result.pronunciationDetails().pronunciationBandEstimate());
        } finally {
            service.deleteQuietly(audio);
        }
    }
}
