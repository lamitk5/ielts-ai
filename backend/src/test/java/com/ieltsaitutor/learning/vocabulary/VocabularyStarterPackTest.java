package com.ieltsaitutor.learning.vocabulary;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.ieltsaitutor.auth.AuthExceptionHandler;
import com.ieltsaitutor.auth.AuthInterceptor;
import com.ieltsaitutor.auth.AuthPrincipal;
import com.ieltsaitutor.auth.UserRole;

class VocabularyStarterPackTest {
    private static final Instant NOW = Instant.parse("2026-12-17T03:00:00Z");

    @Test
    void starterPacksListAndIdempotentlyImportAndPatchCleanly() throws Exception {
        InMemoryRepo repo = new InMemoryRepo();
        VocabularyService service = new VocabularyService(repo, Clock.fixed(NOW, ZoneOffset.UTC));
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new VocabularyController(service))
                .setControllerAdvice(new AuthExceptionHandler())
                .build();
        AuthPrincipal guest = new AuthPrincipal(AuthInterceptor.GUEST_USER_ID, "guest@ielts.local", "Khách", UserRole.CUSTOMER);

        // List all 4 starter packs
        mvc.perform(get("/api/vocabulary/starter-packs")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].id").value("environment"))
                .andExpect(jsonPath("$[0].wordCount").value(6));

        // Omitted packId defaults to "environment" and inserts 6 words
        mvc.perform(post("/api/vocabulary/starter-pack")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.packId").value("environment"))
                .andExpect(jsonPath("$.addedCount").value(6))
                .andExpect(jsonPath("$.items.length()").value(6));

        // Re-importing same pack is idempotent (0 added, still 6 items)
        mvc.perform(post("/api/vocabulary/starter-pack")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"packId\":\"environment\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.addedCount").value(0))
                .andExpect(jsonPath("$.items.length()").value(6));

        // Importing unknown pack returns 400 with clean Vietnamese error
        mvc.perform(post("/api/vocabulary/starter-pack")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"packId\":\"unknown-pack\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VOCABULARY_INVALID_REQUEST"))
                .andExpect(jsonPath("$.error.message").isNotEmpty());

        // PATCH updates status and increments reviewCount
        VocabularyItem first = service.list(guest.userId(), null, null).get(0);
        mvc.perform(patch("/api/vocabulary/" + first.id())
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"MASTERED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MASTERED"))
                .andExpect(jsonPath("$.reviewCount").value(1));

        // Blank word on POST returns 400 Vietnamese message
        mvc.perform(post("/api/vocabulary")
                        .requestAttr(AuthInterceptor.PRINCIPAL_ATTRIBUTE, guest)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"word\":\"   \",\"meaning\":\"nghĩa\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.message").value("Từ và nghĩa là bắt buộc."));

        assertThat(service.list(guest.userId(), null, null)).hasSize(6);
    }

    private static final class InMemoryRepo implements VocabularyRepository {
        private final Map<UUID, VocabularyItem> store = new LinkedHashMap<>();

        @Override
        public List<VocabularyItem> findByUser(UUID userId, String query, VocabularyStatus status, String sort) {
            return store.values().stream()
                    .filter(item -> item.userId().equals(userId))
                    .filter(item -> query == null || query.isBlank()
                            || item.normalizedWord().contains(query.toLowerCase(Locale.ROOT)))
                    .filter(item -> status == null || item.status() == status)
                    .toList();
        }

        @Override
        public Optional<VocabularyItem> findByIdAndUser(UUID userId, UUID id) {
            return Optional.ofNullable(store.get(id)).filter(item -> item.userId().equals(userId));
        }

        @Override
        public VocabularyItem save(VocabularyItem item) {
            store.put(item.id(), item);
            return item;
        }

        @Override
        public void delete(UUID userId, UUID id) {
            store.remove(id);
        }
    }
}
