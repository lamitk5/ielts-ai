package com.ieltsaitutor.diagnostic;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.ieltsaitutor.auth.AuthExceptionHandler;
import com.ieltsaitutor.auth.AuthInterceptor;
import com.ieltsaitutor.auth.AuthPrincipal;
import com.ieltsaitutor.auth.UserRole;
import com.ieltsaitutor.learning.intelligence.Skill;

class QuickDiagnosticServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-17T03:00:00Z");

    @Test
    void quickTestServesTwelveQuestionsWithoutLeakingAnswersAndGradesAccurately() throws Exception {
        InMemoryPersistence repo = new InMemoryPersistence();
        QuickDiagnosticService service = new QuickDiagnosticService(repo, Clock.fixed(NOW, ZoneOffset.UTC));
        DiagnosticController controller = new DiagnosticController(
                mock(DiagnosticSessionService.class),
                mock(DiagnosticSubmissionService.class),
                mock(DiagnosticAggregationService.class),
                service);
        MockMvc mvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new AuthExceptionHandler())
                .build();

        AuthPrincipal guest = new AuthPrincipal(AuthInterceptor.GUEST_USER_ID, "guest@ielts.local", "Khách", UserRole.CUSTOMER);

        String getJson = mvc.perform(get("/api/me/diagnostic/quick-test")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.testId").value("ielts-quick-placement-v1"))
                .andExpect(jsonPath("$.estimatedMinutes").value(10))
                .andExpect(jsonPath("$.questions.length()").value(12))
                .andExpect(jsonPath("$.latestResult").doesNotExist())
                .andReturn().getResponse().getContentAsString();

        assertThat(getJson).doesNotContain("correctOption");

        mvc.perform(get("/api/me/diagnostic/quick-test/latest")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest))
                .andExpect(status().isNoContent());

        // Empty submission returns 400 with clean Vietnamese error
        mvc.perform(post("/api/me/diagnostic/quick-test/submit")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answers\":{}}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("DIAGNOSTIC_EMPTY_ANSWERS"))
                .andExpect(jsonPath("$.error.message").isNotEmpty());

        // Perfect answers across all 12 questions -> Band 8.5
        String perfectPayload = """
                {"answers":{
                  "q1":"B","q2":"C","q3":"A",
                  "q4":"B","q5":"C","q6":"D",
                  "q7":"A","q8":"C","q9":"B",
                  "q10":"D","q11":"A","q12":"C"
                }}
                """;
        mvc.perform(post("/api/me/diagnostic/quick-test/submit")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(perfectPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overallBandEstimate").value(8.5))
                .andExpect(jsonPath("$.recommendedTargetBand").value(8.5))
                .andExpect(jsonPath("$.persisted").value(true))
                .andExpect(jsonPath("$.skills.length()").value(4))
                .andExpect(jsonPath("$.strengths.length()").isNotEmpty())
                .andExpect(jsonPath("$.focusAreas.length()").isNotEmpty());

        // Refreshing GET /quick-test and GET /quick-test/latest returns persisted latestResult
        mvc.perform(get("/api/me/diagnostic/quick-test/latest")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overallBandEstimate").value(8.5));

        mvc.perform(get("/api/me/diagnostic/quick-test")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.latestResult.overallBandEstimate").value(8.5));
    }

    @Test
    void mixedPerformanceIdentifiesWeakestSkillAndComputesTargetBand() {
        InMemoryPersistence repo = new InMemoryPersistence();
        QuickDiagnosticService service = new QuickDiagnosticService(repo, Clock.fixed(NOW, ZoneOffset.UTC));
        UUID userId = UUID.randomUUID();

        // Reading 3/3 (8.5), Listening 2/3 (6.5), Vocabulary 2/3 (6.5), Writing 0/3 (4.0)
        // Average = (8.5 + 6.5 + 6.5 + 4.0) / 4 = 6.375 -> IELTS 6.5, target 7.5
        Map<String, String> answers = new LinkedHashMap<>();
        answers.put("q1", "B"); answers.put("q2", "C"); answers.put("q3", "A");
        answers.put("q4", "B"); answers.put("q5", "C"); answers.put("q6", "A");
        answers.put("q7", "A"); answers.put("q8", "C"); answers.put("q9", "D");
        answers.put("q10", "A"); answers.put("q11", "B"); answers.put("q12", "A");

        QuickDiagnosticResult result = service.submit(userId, answers);

        assertThat(result.overallBandEstimate()).isEqualTo(6.5);
        assertThat(result.recommendedTargetBand()).isEqualTo(7.5);
        assertThat(result.strongestSkill()).isEqualTo("READING");
        assertThat(result.weakestSkill()).isEqualTo("WRITING");
        assertThat(result.persisted()).isTrue();
        assertThat(result.summary()).contains("6.5");
    }

    @Test
    void jdbcDiagnosticSectionRepositoryConvertsInstantToSqlTimestamp() {
        NamedParameterJdbcTemplate jdbc = mock(NamedParameterJdbcTemplate.class);
        JdbcDiagnosticSectionRepository repository = new JdbcDiagnosticSectionRepository(jdbc);
        DiagnosticSectionResult section = DiagnosticSectionResult.insufficient(
                UUID.randomUUID(), UUID.randomUUID(), Skill.READING, "Chưa khả dụng", NOW);

        repository.save(section);

        ArgumentCaptor<MapSqlParameterSource> captor = ArgumentCaptor.forClass(MapSqlParameterSource.class);
        verify(jdbc).update(anyString(), captor.capture());
        Object created = captor.getValue().getValue("created");
        assertThat(created).isInstanceOf(Timestamp.class);
        assertThat(((Timestamp) created).toInstant()).isEqualTo(NOW);
    }

    @Test
    void contentResolverFallsBackToUnavailableWhenSourceThrows() {
        DiagnosticContentResolver resolver = new DiagnosticContentResolver(skill -> {
            throw new IllegalStateException("catalog empty");
        });

        List<DiagnosticSectionPin> pins = resolver.resolveSnapshot();

        assertThat(pins).hasSize(4);
        assertThat(pins).allMatch(pin -> pin.availability() == DiagnosticAvailability.CAPABILITY_UNAVAILABLE);
    }

    private static final class InMemoryPersistence implements QuickDiagnosticPersistenceRepository {
        private final Map<UUID, List<StoredSkillSnapshot>> store = new LinkedHashMap<>();

        @Override
        public boolean saveSkillResults(UUID userId, List<QuickDiagnosticSkillResult> skills,
                List<GradedAnswer> gradedAnswers, Instant now) {
            List<StoredSkillSnapshot> snapshots = new ArrayList<>();
            for (QuickDiagnosticSkillResult s : skills) {
                double rate = s.totalCount() <= 0 ? 0.0 : s.correctCount() / (double) s.totalCount();
                snapshots.add(new StoredSkillSnapshot(
                        s.skill(), 1, s.totalCount(), rate, s.estimatedBand(), s.correctCount(), now));
            }
            store.put(userId, snapshots);
            return true;
        }

        @Override
        public List<StoredSkillSnapshot> findLatestSkills(UUID userId) {
            return store.getOrDefault(userId, List.of());
        }
    }
}
