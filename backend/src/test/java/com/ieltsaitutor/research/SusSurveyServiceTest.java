package com.ieltsaitutor.research;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;

import org.junit.jupiter.api.Test;

class SusSurveyServiceTest {
    @Test
    void knownResponsesMatchBrookesScoring() {
        assertEquals(100.0, SusSurveyService.score(List.of(5, 1, 5, 1, 5, 1, 5, 1, 5, 1)));
        assertEquals(50.0, SusSurveyService.score(List.of(3, 3, 3, 3, 3, 3, 3, 3, 3, 3)));
        assertEquals(75.0, SusSurveyService.score(List.of(4, 2, 4, 2, 4, 2, 4, 2, 4, 2)));
        List<Integer> items = List.of(5, 1, 5, 1, 5, 1, 5, 1, 5, 1);
        assertEquals(SusSurveyService.score(items), new SusSurveyService().submit(items, 1).susScore());
        assertEquals(new SusSurveyService().submit(items, 1).susScore(), new SusSurveyService().submit(items, 5).susScore());
    }

    @Test
    void seededSnapshotHasEightSampleResponses() {
        SusSurveyService service = new SusSurveyService();
        SusSurveyService.SusSnapshot snapshot = service.snapshot();
        assertEquals(8, snapshot.seededCount());
        assertEquals(8, snapshot.responseCount());
        assertEquals(0, snapshot.userCount());
        assertEquals(87.5, snapshot.meanSus(), 1e-9);
        assertEquals(4.5, snapshot.meanUsefulness(), 1e-9);
        assertEquals(10, snapshot.items().size());
        assertEquals(true, snapshot.items().get(0).positive());
        assertEquals(false, snapshot.items().get(1).positive());

        SusSurveyService.SusSubmissionResult saved = service.submit(List.of(5, 1, 5, 1, 5, 1, 5, 1, 5, 1), 3);
        assertEquals(ResearchContract.SUS_USER, saved.source());
        assertEquals(100.0, saved.susScore());
        assertEquals(3, saved.usefulness());
        assertEquals(8, saved.snapshot().seededCount());
        assertEquals(9, saved.snapshot().responseCount());
        assertEquals(1, saved.snapshot().userCount());
    }

    @Test
    void invalidResponsesAreRejected() {
        SusSurveyService service = new SusSurveyService();
        assertThrows(IllegalArgumentException.class, () -> service.submit(List.of(1, 2, 3), 3));
        assertThrows(IllegalArgumentException.class, () -> service.submit(List.of(0, 1, 1, 1, 1, 1, 1, 1, 1, 1), 3));
        assertThrows(IllegalArgumentException.class, () -> service.submit(List.of(5, 1, 5, 1, 5, 1, 5, 1, 5, 1), 6));
        assertEquals(8, service.snapshot().responseCount());
    }
}
