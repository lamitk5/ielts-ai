package com.ieltsaitutor.research;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.ieltsaitutor.security.SlidingWindowRateLimiter;

@RestController
@RequestMapping("/api/research")
public class ResearchController {
    private final SyntheticWritingCorpus corpus;
    private final ResearchExperimentService experiment;
    private final SusSurveyService sus;
    private final SpeakingFeedbackService speaking;
    private final SamplePracticeScorer practice;
    private final boolean enabled;
    private final SlidingWindowRateLimiter postLimiter = new SlidingWindowRateLimiter(20, Duration.ofSeconds(60));

    public ResearchController(
            SyntheticWritingCorpus corpus,
            ResearchExperimentService experiment,
            SusSurveyService sus,
            SpeakingFeedbackService speaking,
            SamplePracticeScorer practice) {
        this(corpus, experiment, sus, speaking, practice, true);
    }

    @Autowired
    public ResearchController(
            SyntheticWritingCorpus corpus,
            ResearchExperimentService experiment,
            SusSurveyService sus,
            SpeakingFeedbackService speaking,
            SamplePracticeScorer practice,
            @Value("${research.enabled:false}") boolean enabled) {
        this.corpus = corpus;
        this.experiment = experiment;
        this.sus = sus;
        this.speaking = speaking;
        this.practice = practice;
        this.enabled = enabled;
    }

    @GetMapping("/corpus")
    public CorpusResponse corpus() {
        ensureEnabled();
        return new CorpusResponse(
                corpus.essays().size(),
                ResearchContract.SYNTHETIC_SOURCE,
                "Bộ bài viết tổng hợp để chạy mẫu. referenceSource luôn là SYNTHETIC, không phải điểm giảng viên.",
                corpus.essays());
    }

    @GetMapping("/experiment")
    public ResearchExperimentService.ExperimentReport experiment() {
        ensureEnabled();
        return experiment.run();
    }

    @GetMapping("/sus")
    public SusSurveyService.SusSnapshot sus() {
        ensureEnabled();
        return sus.snapshot();
    }

    @PostMapping("/sus")
    public SusSurveyService.SusSubmissionResult submitSus(@RequestBody SusRequest request, HttpServletRequest http) {
        ensureEnabled();
        enforcePostRateLimit(http);
        if (request == null) throw new IllegalArgumentException("Thiếu nội dung khảo sát.");
        return sus.submit(request.items(), request.usefulness());
    }

    @PostMapping("/speaking/feedback")
    public SpeakingFeedbackService.SpeakingFeedbackResult speaking(@RequestBody SpeakingRequest request, HttpServletRequest http) {
        ensureEnabled();
        enforcePostRateLimit(http);
        if (request == null) throw new IllegalArgumentException("Thiếu transcript.");
        return speaking.feedback(request.transcript(), request.part(), request.audioPresent());
    }

    @PostMapping("/practice/score")
    public SamplePracticeScorer.PracticeScoreResult practice(@RequestBody PracticeRequest request, HttpServletRequest http) {
        ensureEnabled();
        enforcePostRateLimit(http);
        if (request == null) throw new IllegalArgumentException("Thiếu bài luyện.");
        return practice.score(request.skill(), request.answers() == null ? Map.of() : request.answers());
    }

    private void ensureEnabled() {
        if (!enabled) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Research endpoints are disabled.");
        }
    }

    private void enforcePostRateLimit(HttpServletRequest http) {
        SlidingWindowRateLimiter.Decision decision = postLimiter.tryAcquire(SlidingWindowRateLimiter.clientIp(http));
        if (!decision.allowed()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Quá nhiều yêu cầu nghiên cứu.");
        }
    }

    public record CorpusResponse(int size, String referenceSource, String note, List<SyntheticEssay> essays) {}

    public record SusRequest(List<Integer> items, int usefulness) {}

    public record SpeakingRequest(String transcript, String part, boolean audioPresent) {}

    public record PracticeRequest(String skill, Map<String, String> answers) {}
}
