package com.ieltsaitutor.speaking.assessment;

import java.nio.file.Path;
import java.util.Optional;

/**
 * Pluggable pronunciation & prosody assessor. Implementations are tried in @Order priority:
 * opt-in cloud (Azure, disabled by default) -> local offline (Praat + phoneme) -> OpenPronounce CLI.
 */
public interface PronunciationAssessor {
    String name();

    boolean available();

    Optional<PronunciationAssessment> assess(Path audio, TimedTranscript transcript);
}
