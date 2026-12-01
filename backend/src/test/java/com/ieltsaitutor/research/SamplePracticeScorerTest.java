package com.ieltsaitutor.research;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Map;

import org.junit.jupiter.api.Test;

class SamplePracticeScorerTest {
    private final SamplePracticeScorer scorer = new SamplePracticeScorer();

    @Test
    void listeningAcceptsTheClockTimeCopiedFromTheScript() {
        SamplePracticeScorer.PracticeScoreResult result = scorer.score("listening", Map.of(
                "q1", "Thursday",
                "q2", "two o’clock",
                "q3", "level two",
                "q4", "a student card"));

        assertEquals(4, result.correct());
        assertTrue(result.questions().get("q2"));
    }

    @Test
    void listeningDoesNotTreatALaterClockTimeOrTheBookingTimeAsTheRoomLevel() {
        SamplePracticeScorer.PracticeScoreResult result = scorer.score("LISTENING", Map.of(
                "q2", "12:00",
                "q3", "two o'clock"));

        assertEquals(0, result.correct());
        assertFalse(result.questions().get("q2"));
        assertFalse(result.questions().get("q3"));
    }
}
