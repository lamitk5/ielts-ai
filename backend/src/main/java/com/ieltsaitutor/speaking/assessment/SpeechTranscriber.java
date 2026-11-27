package com.ieltsaitutor.speaking.assessment;

import java.nio.file.Path;
import java.util.Optional;

/**
 * Turns a spoken recording into text. Implementations are tried in order; the first that
 * returns speech wins. Local implementations come first so no learner audio leaves the machine
 * unless an operator explicitly enables a remote one.
 */
public interface SpeechTranscriber {
    String name();

    /** True when this transcriber can run right now (tool installed, remote explicitly enabled). */
    boolean available();

    Optional<TimedTranscript> transcribe(Path audio);
}
