package com.ieltsaitutor.speaking.assessment;

import java.nio.file.Path;
import java.util.Optional;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Wraps the existing local {@link OpenPronounceRunner} CLI as a fallback pronunciation assessor.
 */
@Component
@Order(3)
public class OpenPronounceAssessor implements PronunciationAssessor {
    private final OpenPronounceRunner runner;

    public OpenPronounceAssessor(OpenPronounceRunner runner) {
        this.runner = runner;
    }

    @Override
    public String name() {
        return "openpronounce";
    }

    @Override
    public boolean available() {
        return runner != null && runner.installed();
    }

    @Override
    public Optional<PronunciationAssessment> assess(Path audio, TimedTranscript transcript) {
        if (audio == null || !available()) return Optional.empty();
        OpenPronounceReport report = runner.assess(audio, null);
        if (!OpenPronounceReport.READY.equals(report.status())) return Optional.empty();
        return Optional.of(PronunciationAssessment.fromOpenPronounce(report));
    }
}
