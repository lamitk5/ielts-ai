package com.ieltsaitutor.practice;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.ieltsaitutor.auth.AuthInterceptor;
import com.ieltsaitutor.auth.AuthPrincipal;
import com.ieltsaitutor.auth.UserRole;

class PracticeReviewSubmitTest {

    @Test
    void submitReturnsEnrichedPerQuestionReviewWithEvidenceQuotesWhileGetHidesAnswerKey() throws Exception {
        PracticeAttemptStore store = mock(PracticeAttemptStore.class);
        UUID attemptId = UUID.randomUUID();
        when(store.saveAndReturn(any(), anyString(), anyString(), anyInt(), anyInt(), any())).thenReturn(attemptId);

        PracticeService service = new PracticeService(SyntheticPracticeCatalog.inMemory(), store);
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new PracticeController(service)).build();
        AuthPrincipal learner = new AuthPrincipal(UUID.randomUUID(), "learner@ielts.local", "Minh", UserRole.CUSTOMER);

        // GET never leaks answerKey
        mvc.perform(get("/api/practice/reading/sets/reading-foundation-01"))
                .andExpect(status().isOk())
                .andExpect(content().string(Matchers.not(Matchers.containsString("answerKey"))));

        // POST submit returns rich per-question review with evidenceQuote and without legacy "correctAnswer"
        String json = mvc.perform(post("/api/practice/reading/attempts")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, learner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"setId\":\"reading-foundation-01\",\"answers\":{\"reading-q1\":\"B\",\"reading-q2\":\"C\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attemptId").value(attemptId.toString()))
                .andExpect(jsonPath("$.score").value(1))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.review.length()").value(2))
                .andExpect(jsonPath("$.review[0].questionId").value("reading-q1"))
                .andExpect(jsonPath("$.review[0].selected").value("B"))
                .andExpect(jsonPath("$.review[0].answerKey").value("B"))
                .andExpect(jsonPath("$.review[0].correct").value(true))
                .andExpect(jsonPath("$.review[0].prompt").isNotEmpty())
                .andExpect(jsonPath("$.review[0].explanation").isNotEmpty())
                .andExpect(jsonPath("$.review[0].evidenceQuote").isNotEmpty())
                .andExpect(jsonPath("$.review[0].questionType").value("MULTIPLE_CHOICE"))
                .andExpect(jsonPath("$.review[1].correct").value(false))
                .andExpect(content().string(Matchers.not(Matchers.containsString("correctAnswer"))))
                .andExpect(content().string(Matchers.not(Matchers.containsString("answer_payload"))))
                .andReturn().getResponse().getContentAsString();

        assertThat(json).contains("evidenceQuote");
    }
}
