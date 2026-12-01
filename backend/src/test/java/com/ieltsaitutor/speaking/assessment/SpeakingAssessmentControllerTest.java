package com.ieltsaitutor.speaking.assessment;

import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;

import com.ieltsaitutor.auth.AuthInterceptor;
import com.ieltsaitutor.auth.AuthPrincipal;
import com.ieltsaitutor.auth.UserRole;
import com.ieltsaitutor.speaking.SpeakingAttempt;
import com.ieltsaitutor.speaking.SpeakingAudioValidator;
import com.ieltsaitutor.speaking.SpeakingService;

class SpeakingAssessmentControllerTest {
    private static final byte[] WEBM = { 0x1A, 0x45, (byte) 0xDF, (byte) 0xA3, 1, 2, 3, 4 };
    private static final UUID USER_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID ATTEMPT_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

    private final SpeakingAssessmentService assessments = mock(SpeakingAssessmentService.class);
    private final SpeakingService attempts = mock(SpeakingService.class);
    private MockMvc mvc;

    @BeforeEach
    void setUp() throws Exception {
        mvc = MockMvcBuilders.standaloneSetup(
                new SpeakingAssessmentController(assessments, new SpeakingAudioValidator(), attempts)).build();
        when(assessments.storeAudio(any(), eq(".webm"))).thenReturn(Path.of("speaking-test.webm"));
    }

    @Test
    void anonymousLearnerGetsAnEstimateWithoutASavedAttempt() throws Exception {
        when(assessments.assess(eq("PART_1"), eq("Do you enjoy reading?"), any())).thenReturn(heard(null));

        mvc.perform(multipart("/api/practice/speaking/assess")
                        .file(audio("audio/webm;codecs=opus"))
                        .param("part", "PART_1")
                        .param("prompt", "Do you enjoy reading?")
                        .param("promptId", "speaking-p1-01"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("HEARD"))
                .andExpect(jsonPath("$.contentBand").value(6.5))
                .andExpect(jsonPath("$.attemptId").value(nullValue()));

        verify(attempts, never()).recordAssessed(any(), any(), any(), any());
        verify(assessments).deleteQuietly(any());
    }

    @Test
    void signedInHeardAnswerIsSavedAndReturnedWithItsAttempt() throws Exception {
        when(assessments.assess(eq("PART_1"), eq("Do you enjoy reading?"), any())).thenReturn(heard(null));
        when(attempts.recordAssessed(eq(USER_ID), eq("speaking-p1-01"), eq("I enjoy reading."), eq(6.5)))
                .thenReturn(new SpeakingAttempt(ATTEMPT_ID, USER_ID, "speaking-p1-01", "I enjoy reading.", null,
                        "RECORDED", 6.5, Instant.parse("2026-12-01T02:00:00Z")));

        mvc.perform(multipart("/api/practice/speaking/assess")
                        .file(audio("audio/webm"))
                        .param("part", "PART_1")
                        .param("prompt", "Do you enjoy reading?")
                        .param("promptId", "speaking-p1-01")
                        .with(principal()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attemptId").value(ATTEMPT_ID.toString()))
                .andExpect(jsonPath("$.scoringMethod").value(SpeakingAssessmentService.SCORING_METHOD));
    }

    @Test
    void unknownPromptStillReturnsTheEstimate() throws Exception {
        when(assessments.assess(any(), any(), any())).thenReturn(heard(null));
        when(attempts.recordAssessed(any(), eq("missing"), any(), any()))
                .thenThrow(new IllegalArgumentException("Unknown prompt"));

        mvc.perform(multipart("/api/practice/speaking/assess")
                        .file(audio("audio/webm"))
                        .param("part", "PART_2")
                        .param("prompt", "Describe a place")
                        .param("promptId", "missing")
                        .with(principal()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("HEARD"))
                .andExpect(jsonPath("$.attemptId").value(nullValue()));
    }

    @Test
    void unheardAudioIsNotWrittenToHistory() throws Exception {
        when(assessments.assess(any(), any(), any())).thenReturn(heard("NO_SPEECH"));

        mvc.perform(multipart("/api/practice/speaking/assess")
                        .file(audio("audio/webm"))
                        .param("promptId", "speaking-p1-01")
                        .with(principal()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("NO_SPEECH"));

        verify(attempts, never()).recordAssessed(any(), any(), any(), any());
    }

    @Test
    void spoofedAudioIsRejectedBeforeScoring() throws Exception {
        MockMultipartFile spoof = new MockMultipartFile("audio", "notes.webm", "audio/webm", "hello".getBytes());

        mvc.perform(multipart("/api/practice/speaking/assess").file(spoof).param("part", "PART_1"))
                .andExpect(status().isBadRequest());

        verify(assessments, never()).storeAudio(any(), any());
        verify(assessments, never()).assess(any(), any(), any());
    }

    @Test
    void emptyUploadIsScoredAsNoAudio() throws Exception {
        when(assessments.assess(eq("PART_3"), eq("Why?"), isNull())).thenReturn(heard("NO_SPEECH"));

        mvc.perform(multipart("/api/practice/speaking/assess")
                        .file(new MockMultipartFile("audio", "empty.webm", "audio/webm", new byte[0]))
                        .param("part", "PART_3")
                        .param("prompt", "Why?"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("NO_SPEECH"));

        verify(assessments, never()).storeAudio(any(), any());
    }

    @Test
    void busyScorerReturnsTooManyRequestsAndStillDeletesTheFile() throws Exception {
        when(assessments.assess(any(), any(), any()))
                .thenThrow(new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "busy"));

        mvc.perform(multipart("/api/practice/speaking/assess").file(audio("audio/webm")).param("part", "PART_1"))
                .andExpect(status().isTooManyRequests());

        verify(assessments).deleteQuietly(Path.of("speaking-test.webm"));
    }

    private static SpeakingAssessmentService.SpeakingAssessment heard(String status) {
        String resolved = status == null ? SpeakingAssessmentService.HEARD : status;
        Double band = SpeakingAssessmentService.HEARD.equals(resolved) ? 6.5 : null;
        return new SpeakingAssessmentService.SpeakingAssessment(
                resolved,
                SpeakingAssessmentService.HEARD.equals(resolved) ? "I enjoy reading." : null,
                band, band, band, band,
                SpeakingAssessmentService.HEARD.equals(resolved) ? 80.0 : null,
                List.of(),
                null, null, null,
                "Band ước lượng",
                null,
                "local",
                SpeakingAssessmentService.SCORING_METHOD,
                null);
    }

    private static MockMultipartFile audio(String contentType) {
        return new MockMultipartFile("audio", "speaking.webm", contentType, WEBM);
    }

    private static RequestPostProcessor principal() {
        return request -> {
            request.setAttribute(AuthInterceptor.PRINCIPAL_ATTRIBUTE,
                    new AuthPrincipal(USER_ID, "student@example.com", "Mai", UserRole.CUSTOMER));
            return request;
        };
    }
}
