package com.ieltsaitutor.speaking.assessment;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.util.Map;

import org.junit.jupiter.api.Test;

class LocalSpeakingWorkerClientTest {
    @Test
    void disabledWorkerNeverStartsAProcessOrCallsTheNetwork() {
        LocalSpeakingWorkerClient client = new LocalSpeakingWorkerClient(false, "python", "missing.py", "base.en", 18765);

        assertTrue(client.postJson("/transcribe", Map.of("audio", "clip.webm"), Duration.ofMillis(50)).isEmpty());
    }
}
