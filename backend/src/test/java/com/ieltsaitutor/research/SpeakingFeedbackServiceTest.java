package com.ieltsaitutor.research;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class SpeakingFeedbackServiceTest {
    @Test
    void blankTranscriptDoesNotInventText() {
        SpeakingFeedbackService.SpeakingFeedbackResult result =
                new SpeakingFeedbackService().feedback("   ", "PART_2", false);
        assertEquals(SpeakingFeedbackService.STT_NOT_CONFIGURED, result.status());
        assertNull(result.transcript());
        assertNull(result.overallBandEstimate());
        assertNull(result.fluencyAndCoherence());
        assertNull(result.lexicalResource());
        assertNull(result.grammaticalRangeAccuracy());
        assertNull(result.pronunciation());
        assertEquals(ResearchContract.ESTIMATE_DISCLAIMER, result.disclaimer());
    }

    @Test
    void pronunciationCommentSaysItIsOnlyAReference() {
        String transcript = "I chose architecture because I wanted a practical skill and a quieter studio than my old office.";
        SpeakingFeedbackService.SpeakingFeedbackResult result =
                new SpeakingFeedbackService().feedback(transcript, "PART_2", false);
        assertEquals(SpeakingFeedbackService.TRANSCRIPT_REVIEWED, result.status());
        assertEquals(transcript, result.transcript());
        assertTrue(result.pronunciation().comment().toLowerCase().contains("tham khảo"));
        assertTrue(result.pronunciation().comment().contains("âm thanh"));
        assertNull(result.pronunciation().band());
        assertTrue(result.overallBandEstimate() != null);
        assertEquals(0.0, result.overallBandEstimate() * 2 - Math.rint(result.overallBandEstimate() * 2), 1e-9);
        assertEquals(ResearchContract.ESTIMATE_DISCLAIMER, result.disclaimer());
        assertEquals("ước lượng", result.bandLabel());
    }

    @Test
    void presentAudioNeverProducesAPronunciationBand() {
        String transcript = "I chose architecture because I wanted a practical skill. It was a hard decision. I do not regret it.";
        SpeakingFeedbackService.SpeakingFeedbackResult result =
                new SpeakingFeedbackService().feedback(transcript, "PART_2", true);
        assertTrue(result.audioPresent());
        assertNull(result.pronunciation().band());
    }
}