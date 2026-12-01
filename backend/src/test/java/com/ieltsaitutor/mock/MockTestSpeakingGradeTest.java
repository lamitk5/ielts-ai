package com.ieltsaitutor.mock;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.ieltsaitutor.results.ResultStatus;
import com.ieltsaitutor.speaking.assessment.SpeakingContentScorer;

class MockTestSpeakingGradeTest {
    private static final String PROMPT = "Describe an important decision you made in your academic or professional life.";

    @Test
    void localSpeakingDraftUsesTheSameContentEstimateAsPractice() {
        UUID userId = UUID.randomUUID();
        UUID sessionId = UUID.randomUUID();
        String transcript = "I decided to study architecture because I wanted to design public libraries. "
                + "After that, the result was a portfolio that helped me join a community studio.";
        MockTestLocalDraftStore drafts = new MockTestLocalDraftStore();
        drafts.save(sessionId, 0, Map.of("transcript", transcript));
        MockTestService sessions = mock(MockTestService.class);
        MockTestGradingService grading = new MockTestGradingService(sessions, null, drafts, null, null);
        Instant now = Instant.parse("2026-12-01T02:00:00Z");
        MockTestSection section = new MockTestSection(UUID.randomUUID(), sessionId, 0, "SPEAKING", "mock-speaking-01",
                "v1", "default-speaking-set", null, 900, MockTestSectionStatus.COMPLETED, now, now);
        when(sessions.getSession(userId, sessionId)).thenReturn(session(userId, sessionId, now, section));

        MockTestResult result = grading.getResult(userId, sessionId);

        double expected = SpeakingContentScorer.score("PART_2", PROMPT, transcript).overall();
        assertEquals(expected, result.sectionResults().get(0).learnerResult().estimatedBand());
        assertEquals(transcript, result.sectionResults().get(0).learnerResult().speaking().transcript());
        assertEquals("PROCESSED", result.sectionResults().get(0).learnerResult().speaking().status());
        assertEquals(SpeakingContentScorer.DISCLAIMER, result.sectionResults().get(0).learnerResult().aiDisclaimer());
        assertEquals(ResultStatus.READY, result.resultStatus());
        assertEquals(expected, result.estimatedOverallBand());
    }

    @Test
    void blankSpeakingDraftDoesNotInventABand() {
        UUID userId = UUID.randomUUID();
        UUID sessionId = UUID.randomUUID();
        MockTestLocalDraftStore drafts = new MockTestLocalDraftStore();
        drafts.save(sessionId, 0, Map.of("transcript", "   "));
        MockTestService sessions = mock(MockTestService.class);
        MockTestGradingService grading = new MockTestGradingService(sessions, null, drafts, null, null);
        Instant now = Instant.parse("2026-12-01T02:00:00Z");
        MockTestSection section = new MockTestSection(UUID.randomUUID(), sessionId, 0, "SPEAKING", "mock-speaking-01",
                "v1", "default-speaking-set", null, 900, MockTestSectionStatus.COMPLETED, now, now);
        when(sessions.getSession(userId, sessionId)).thenReturn(session(userId, sessionId, now, section));

        MockTestResult result = grading.getResult(userId, sessionId);

        assertNull(result.sectionResults().get(0).learnerResult());
        assertEquals("Phần thi chưa có câu trả lời để chấm điểm.", result.sectionResults().get(0).statusMessage());
        assertNull(result.estimatedOverallBand());
    }

    private static MockTestSession session(UUID userId, UUID sessionId, Instant now, MockTestSection section) {
        return new MockTestSession(sessionId, userId, "mock-academic-01", "v1", MockTestSessionStatus.COMPLETED,
                0, 900, 120, now, now, now, now, now, List.of(section));
    }
}
