package com.ieltsaitutor.speaking.assessment;

import java.io.IOException;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Locale;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.ieltsaitutor.auth.AuthInterceptor;
import com.ieltsaitutor.auth.AuthPrincipal;
import com.ieltsaitutor.security.SlidingWindowRateLimiter;
import com.ieltsaitutor.speaking.SpeakingAudioValidator;
import com.ieltsaitutor.speaking.SpeakingService;

@RestController
@RequestMapping("/api/practice/speaking")
public class SpeakingAssessmentController {
    private final SpeakingAssessmentService assessments;
    private final SpeakingAudioValidator validator;
    private final SpeakingService attempts;
    private final SlidingWindowRateLimiter assessLimiter = new SlidingWindowRateLimiter(12, Duration.ofSeconds(60));

    public SpeakingAssessmentController(SpeakingAssessmentService assessments, SpeakingAudioValidator validator, SpeakingService attempts) {
        this.assessments = assessments;
        this.validator = validator;
        this.attempts = attempts;
    }

    /**
     * Anonymous learners get an assessment only. A signed-in learner who also sends {@code promptId}
     * gets the attempt saved to their history.
     */
    @PostMapping(value = "/assess", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public SpeakingAssessmentService.SpeakingAssessment assess(
            @RequestParam(required = false) String part,
            @RequestParam(required = false) String prompt,
            @RequestParam(required = false) String promptId,
            @RequestParam(required = false) MultipartFile audio,
            HttpServletRequest request) throws IOException {
        String key = (request != null && request.getAttribute(AuthInterceptor.PRINCIPAL_ATTRIBUTE) instanceof AuthPrincipal p)
                ? "member:" + p.userId()
                : "ip:" + SlidingWindowRateLimiter.clientIp(request);
        SlidingWindowRateLimiter.Decision decision = assessLimiter.tryAcquire(key);
        if (!decision.allowed()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Bạn đang gửi bài nói quá nhanh. Vui lòng thử lại sau " + decision.retryAfterSeconds() + " giây.");
        }
        Path stored = null;
        try {
            if (audio != null && !audio.isEmpty()) {
                byte[] bytes = audio.getBytes();
                try {
                    validator.validate(baseMime(audio.getContentType()), audio.getOriginalFilename(), bytes.length, bytes);
                    validator.validateAudioHeader(bytes);
                } catch (IllegalArgumentException invalid) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, invalid.getMessage());
                }
                stored = assessments.storeAudio(bytes, suffixOf(audio.getOriginalFilename()));
            }
            SpeakingAssessmentService.SpeakingAssessment result = assessments.assess(part, prompt, stored);
            return persistIfSignedIn(result, promptId, request);
        } finally {
            assessments.deleteQuietly(stored);
        }
    }

    private SpeakingAssessmentService.SpeakingAssessment persistIfSignedIn(
            SpeakingAssessmentService.SpeakingAssessment result, String promptId, HttpServletRequest request) {
        if (promptId == null || promptId.isBlank() || !SpeakingAssessmentService.HEARD.equals(result.status())) return result;
        if (!(request.getAttribute(AuthInterceptor.PRINCIPAL_ATTRIBUTE) instanceof AuthPrincipal principal)) return result;
        try {
            UUID id = attempts.recordAssessed(principal.userId(), promptId, result.transcript(), result.contentBand()).id();
            return result.withAttemptId(id.toString());
        } catch (IllegalArgumentException unknownPrompt) {
            return result;
        }
    }

    /** MediaRecorder reports types like {@code audio/webm;codecs=opus}; the validator wants the bare type. */
    private static String baseMime(String contentType) {
        if (contentType == null) return null;
        int semicolon = contentType.indexOf(';');
        return (semicolon < 0 ? contentType : contentType.substring(0, semicolon)).trim();
    }

    private static String suffixOf(String filename) {
        String name = filename == null ? "" : filename.toLowerCase(Locale.ROOT);
        if (name.endsWith(".wav")) return ".wav";
        if (name.endsWith(".mp3")) return ".mp3";
        if (name.endsWith(".ogg")) return ".ogg";
        if (name.endsWith(".m4a") || name.endsWith(".mp4")) return ".m4a";
        return ".webm";
    }
}
