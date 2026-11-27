package com.ieltsaitutor.speaking.assessment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import com.ieltsaitutor.speaking.assessment.SpeakingAssessmentService;

class SpeakingContentScorerTest {
    @Test
    void blankTranscriptHasNoBandAndNoInventedSpeech() {
        SpeakingContentScorer.ContentScore score = SpeakingContentScorer.score("PART_2", "Describe a place", "  ");
        assertNull(score.overall());
        assertTrue(score.notes().get(0).contains("không tự viết"));
    }

    @Test
    void part2WithoutReasonIsFlaggedAndPronunciationIsNotInTheBand() {
        String transcript = "I studied in a small library near my house. I went there every evening. It was quiet.";
        SpeakingContentScorer.ContentScore score = SpeakingContentScorer.score("PART_2", "Describe a quiet place", transcript);
        assertTrue(score.notes().stream().anyMatch(note -> note.contains("thiếu lý do")));
        assertEquals(score.overall(), SpeakingContentScorer.roundHalf(
                (score.fluencyAndCoherence() + score.lexicalResource() + score.grammaticalRangeAndAccuracy()) / 3.0));
    }

    @Test
    void developedAnswerScoresHigherFluencyThanAFragment() {
        SpeakingContentScorer.ContentScore fragment = SpeakingContentScorer.score("PART_1", "Where do you study?", "At school.");
        SpeakingContentScorer.ContentScore developed = SpeakingContentScorer.score("PART_1", "Where do you study?",
                "I study at a city library because it is quiet, and I go there after class when I need a long table.");
        assertTrue(developed.fluencyAndCoherence() > fragment.fluencyAndCoherence());
    }

    @Test
    void spokenAssessmentIgnoresTypedScript() {
        SpeakingAssessmentService.SpeakingAssessment result = new SpeakingAssessmentService(new OpenPronounceRunner(null), java.util.List.of())
                .assess("PART_2", "Describe a quiet place", null);
        assertNull(result.contentBand());
        assertEquals("NO_SPEECH", result.status());
    }
}
