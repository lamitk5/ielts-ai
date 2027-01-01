package com.ieltsaitutor.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;

import com.ieltsaitutor.ai.attachment.TutorAttachmentRepository;
import com.ieltsaitutor.ai.attachment.TutorAttachmentService;
import com.ieltsaitutor.ai.attachment.TutorAttachmentStorage;
import com.ieltsaitutor.ai.attachment.TutorAttachmentValidator;
import com.ieltsaitutor.ai.controller.AiChatController;
import com.ieltsaitutor.ai.dto.AiChatContext;
import com.ieltsaitutor.ai.dto.AiChatRequest;
import com.ieltsaitutor.ai.exception.AiProviderException;
import com.ieltsaitutor.ai.service.AiChatService;
import com.ieltsaitutor.auth.AuthException;
import com.ieltsaitutor.paper.ContributedPaperBank;
import com.ieltsaitutor.paper.UserPaperController;
import com.ieltsaitutor.practice.khode.KhoDeCatalogService;
import com.ieltsaitutor.practice.khode.KhoDeMediaController;
import com.ieltsaitutor.research.ResearchController;
import com.ieltsaitutor.research.ResearchExperimentService;
import com.ieltsaitutor.research.SamplePracticeScorer;
import com.ieltsaitutor.research.SpeakingFeedbackService;
import com.ieltsaitutor.research.SusSurveyService;
import com.ieltsaitutor.research.SyntheticWritingCorpus;

class SecurityHardeningPhase2To4Test {
    private static final byte[] VALID_PNG = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=");

    @Test
    void legacyAttachmentUploadRunsValidatorWhenWired() {
        TutorAttachmentService service = new TutorAttachmentService(
                mock(TutorAttachmentRepository.class),
                mock(TutorAttachmentStorage.class),
                new TutorAttachmentValidator());
        MockMultipartFile spoofed = new MockMultipartFile("file", "fake.png", "image/png", "not-png".getBytes());

        assertThatThrownBy(() -> service.upload(UUID.randomUUID(), spoofed, "req-1"))
                .isInstanceOf(AuthException.class)
                .extracting("code")
                .isEqualTo("ATTACHMENT_SIGNATURE_MISMATCH");
    }

    @Test
    void userPaperRejectsSpoofedImageAndRateLimitsExcessRequests() {
        UserPaperController controller = new UserPaperController(null, new ContributedPaperBank());
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/practice/papers/generate");
        req.setRemoteAddr("198.51.100.7");

        MockMultipartFile spoofed = new MockMultipartFile("image", "hack.png", "image/png", "<html>".getBytes());
        assertThatThrownBy(() -> controller.image("READING", spoofed, req))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("PNG");

        String validPassage = """
                The campus library opens on Thursday at nine o'clock for all registered IELTS candidates.
                Students must bring a valid student card before they enter the quiet reading room.
                The language laboratory sits directly beside the main exhibition hall on floor two.
                """;
        for (int i = 0; i < 14; i++) {
            controller.text(new UserPaperController.TextRequest("READING", validPassage), req);
        }
        assertThatThrownBy(() -> controller.text(new UserPaperController.TextRequest("READING", validPassage), req))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(e -> ((ResponseStatusException) e).getStatusCode().value())
                .isEqualTo(429);

        // Ensure valid 1x1 PNG does not fail magic-byte decoding
        MockMultipartFile realPng = new MockMultipartFile("image", "ok.png", "image/png", VALID_PNG);
        assertThatThrownBy(() -> controller.image("READING", realPng, new MockHttpServletRequest("POST", "/api/practice/papers/generate")))
                .hasMessageContaining("Chưa đọc được chữ");
    }

    @Test
    void khoDeMediaBlocksInternalLogsAndSetsNosniff(@TempDir Path tempDir) throws Exception {
        Path listeningDir = tempDir.resolve("listening/demo");
        Files.createDirectories(listeningDir);
        Files.write(listeningDir.resolve("sample.mp3"), new byte[] {'I', 'D', '3', 3, 0, 0});
        Files.writeString(listeningDir.resolve("README.md"), "# Internal");
        Files.writeString(tempDir.resolve("_round3_download_log.txt"), "internal log");

        KhoDeCatalogService catalog = new KhoDeCatalogService(null, tempDir.toString());
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new KhoDeMediaController(catalog)).build();

        mvc.perform(get("/api/practice/kho-de/media/listening/demo/sample.mp3"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));

        mvc.perform(get("/api/practice/kho-de/media/listening/demo/README.md"))
                .andExpect(status().isForbidden());

        mvc.perform(get("/api/practice/kho-de/media/_round3_download_log.txt"))
                .andExpect(status().isForbidden());
    }

    @Test
    void researchControllerReturns404WhenDisabled() {
        ResearchController disabled = new ResearchController(
                mock(SyntheticWritingCorpus.class),
                mock(ResearchExperimentService.class),
                mock(SusSurveyService.class),
                mock(SpeakingFeedbackService.class),
                mock(SamplePracticeScorer.class),
                false);
        assertThatThrownBy(disabled::corpus)
                .isInstanceOf(ResponseStatusException.class)
                .extracting(e -> ((ResponseStatusException) e).getStatusCode().value())
                .isEqualTo(404);
    }

    @Test
    void securityHeadersFilterSetsHardeningAndNoStoreOnSensitiveRoutes() throws Exception {
        SecurityHeadersFilter filter = new SecurityHeadersFilter();
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/auth/me");
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, new MockFilterChain());

        assertThat(res.getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
        assertThat(res.getHeader("X-Frame-Options")).isEqualTo("DENY");
        assertThat(res.getHeader("Referrer-Policy")).isEqualTo("strict-origin-when-cross-origin");
        assertThat(res.getHeader("Cache-Control")).isEqualTo("no-store");
    }

    @Test
    void aiChatControllerIsolatesGuestsByClientIp() {
        AiChatController controller = new AiChatController(mock(AiChatService.class));
        AiChatRequest chatReq = new AiChatRequest("Hello IELTS", new AiChatContext("GENERAL", null, null, null, null, null, null), java.util.List.of());
        MockHttpServletRequest ip1 = new MockHttpServletRequest("POST", "/api/ai/chat");
        ip1.setRemoteAddr("198.51.100.11");
        MockHttpServletRequest ip2 = new MockHttpServletRequest("POST", "/api/ai/chat");
        ip2.setRemoteAddr("198.51.100.22");

        for (int i = 0; i < 12; i++) {
            controller.chat(chatReq, null, ip1);
        }
        assertThatThrownBy(() -> controller.chat(chatReq, null, ip1))
                .isInstanceOf(AiProviderException.class)
                .extracting(e -> ((AiProviderException) e).status().value())
                .isEqualTo(429);

        // Separate guest IP is unaffected by ip1 exhausting its quota
        controller.chat(chatReq, null, ip2);
    }
}
