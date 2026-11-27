package com.ieltsaitutor.speaking;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.UUID;

import org.junit.jupiter.api.Test;

class SpeakingServiceTest {
    @Test
    void promptCatalogCoversAllThreeParts() {
        SpeakingService service = new SpeakingService(new UnavailableSpeechToTextProvider(), new FakeSpeakingRepository());

        for (String part : java.util.List.of("PART_1", "PART_2", "PART_3")) {
            org.junit.jupiter.api.Assertions.assertTrue(
                    service.prompts().stream().filter(prompt -> part.equals(prompt.part())).count() >= 6);
        }
        assertEquals(service.prompts().size(), service.prompts().stream().map(SpeakingPrompt::id).distinct().count());
        org.junit.jupiter.api.Assertions.assertTrue(service.prompts().stream().anyMatch(p -> "speaking-p1-01".equals(p.id())));
        org.junit.jupiter.api.Assertions.assertTrue(service.prompts().stream().anyMatch(p -> "speaking-p2-01".equals(p.id())));
        org.junit.jupiter.api.Assertions.assertTrue(service.prompts().stream().anyMatch(p -> "speaking-p3-01".equals(p.id())));    }

    @Test
    void textInputIsSavedWithoutInventingTranscriptOrBand() {
        UUID userId = UUID.randomUUID();
        SpeakingAttempt result = new SpeakingService(new UnavailableSpeechToTextProvider(), new FakeSpeakingRepository())
                .record(userId, "speaking-p1-01", "I enjoy reading in the evening.", null);

        assertEquals("INPUT_SAVED", result.status());
        assertEquals("I enjoy reading in the evening.", result.transcript());
        assertNull(result.overallBandEstimate());
    }

    @Test
    void unavailableAudioReturnsExplicitSafeState() {
        SpeakingAttempt result = new SpeakingService(new UnavailableSpeechToTextProvider(), new FakeSpeakingRepository())
                .record(UUID.randomUUID(), "speaking-p2-01", null, "audio.webm");

        assertEquals("STT_NOT_CONFIGURED", result.status());
        assertNull(result.transcript());
        assertNull(result.overallBandEstimate());
    }

    static final class FakeSpeakingRepository implements SpeakingRepository {
        private final java.util.List<SpeakingAttempt> saved = new java.util.ArrayList<>();
        @Override public void save(SpeakingAttempt attempt) { saved.add(attempt); }
        @Override public java.util.List<SpeakingAttempt> findByUser(UUID userId) {
            return saved.stream().filter(attempt -> attempt.userId().equals(userId)).toList();
        }
    }

    @Test
    void assessedAttemptIsSavedWithItsEstimateAndRejectsUnknownPrompts() {
        FakeSpeakingRepository repository = new FakeSpeakingRepository();
        SpeakingService service = new SpeakingService(new UnavailableSpeechToTextProvider(), repository);
        UUID userId = UUID.randomUUID();

        SpeakingAttempt saved = service.recordAssessed(userId, "speaking-p1-01", "  I like reading.  ", 5.5);

        assertEquals("RECORDED", saved.status());
        assertEquals("I like reading.", saved.transcript());
        assertEquals(5.5, saved.overallBandEstimate());
        assertEquals(1, service.attempts(userId).size());
        org.junit.jupiter.api.Assertions.assertThrows(IllegalArgumentException.class,
                () -> service.recordAssessed(userId, "missing", "text", 5.0));
    }
}