package com.ieltsaitutor.research;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/research")
public class ResearchController {
    private final SyntheticWritingCorpus corpus;
    private final ResearchExperimentService experiment;
    private final SusSurveyService sus;
    private final SpeakingFeedbackService speaking;
    private final SamplePracticeScorer practice;

    public ResearchController(
            SyntheticWritingCorpus corpus,
            ResearchExperimentService experiment,
            SusSurveyService sus,
            SpeakingFeedbackService speaking,
            SamplePracticeScorer practice) {
        this.corpus = corpus;
        this.experiment = experiment;
        this.sus = sus;
        this.speaking = speaking;
        this.practice = practice;
    }

    @GetMapping("/corpus")
    public CorpusResponse corpus() {
        return new CorpusResponse(
                corpus.essays().size(),
                ResearchContract.SYNTHETIC_SOURCE,
                "Bộ bài viết tổng hợp để chạy mẫu. referenceSource luôn là SYNTHETIC, không phải điểm giảng viên.",
                corpus.essays());
    }

    @GetMapping("/experiment")
    public ResearchExperimentService.ExperimentReport experiment() {
        return experiment.run();
    }

    @GetMapping("/sus")
    public SusSurveyService.SusSnapshot sus() {
        return sus.snapshot();
    }

    @PostMapping("/sus")
    public SusSurveyService.SusSubmissionResult submitSus(@RequestBody SusRequest request) {
        if (request == null) throw new IllegalArgumentException("Thiếu nội dung khảo sát.");
        return sus.submit(request.items(), request.usefulness());
    }

    @PostMapping("/speaking/feedback")
    public SpeakingFeedbackService.SpeakingFeedbackResult speaking(@RequestBody SpeakingRequest request) {
        if (request == null) throw new IllegalArgumentException("Thiếu transcript.");
        return speaking.feedback(request.transcript(), request.part(), request.audioPresent());
    }

    @PostMapping("/practice/score")
    public SamplePracticeScorer.PracticeScoreResult practice(@RequestBody PracticeRequest request) {
        if (request == null) throw new IllegalArgumentException("Thiếu bài luyện.");
        return practice.score(request.skill(), request.answers() == null ? Map.of() : request.answers());
    }

    public record CorpusResponse(int size, String referenceSource, String note, List<SyntheticEssay> essays) {}

    public record SusRequest(List<Integer> items, int usefulness) {}

    public record SpeakingRequest(String transcript, String part, boolean audioPresent) {}

    public record PracticeRequest(String skill, Map<String, String> answers) {}
}
