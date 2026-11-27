package com.ieltsaitutor.speaking.assessment;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Offline transcription through {@code backend/tools/transcribe.py} (faster-whisper).
 * Never invents text: any failure returns empty.
 */
@Component
@Order(1)
public class LocalWhisperTranscriber implements SpeechTranscriber {
    static final String PROVIDER = "local-whisper";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final boolean enabled;
    private final String python;
    private final String script;
    private final String model;
    private final long timeoutSeconds;
    private final LocalSpeakingWorkerClient worker;
    private volatile Boolean ready;

    public LocalWhisperTranscriber(
            boolean enabled,
            String python,
            String script,
            String model,
            long timeoutSeconds) {
        this(enabled, python, script, model, timeoutSeconds, null);
    }

    @Autowired
    public LocalWhisperTranscriber(
            @Value("${speaking.stt.local.enabled:true}") boolean enabled,
            @Value("${speaking.stt.local.python:python}") String python,
            @Value("${speaking.stt.local.script:backend/tools/transcribe.py}") String script,
            @Value("${speaking.stt.local.model:base.en}") String model,
            @Value("${speaking.stt.local.timeout-seconds:120}") long timeoutSeconds,
            LocalSpeakingWorkerClient worker) {
        this.enabled = enabled;
        this.python = python;
        this.script = script;
        this.model = model;
        this.timeoutSeconds = timeoutSeconds;
        this.worker = worker;
    }

    @Override
    public String name() {
        return PROVIDER;
    }

    @Override
    public boolean available() {
        if (!enabled) return false;
        Boolean cached = ready;
        if (cached == null) {
            cached = resolveScript() != null && canImportModel();
            ready = cached;
        }
        return cached;
    }

    @Override
    public Optional<TimedTranscript> transcribe(Path audio) {
        if (audio == null || !available()) return Optional.empty();
        if (worker != null) {
            Optional<String> fast = worker.postJson(
                    "/transcribe",
                    java.util.Map.of("audio", audio.toAbsolutePath().toString(), "model", model),
                    java.time.Duration.ofSeconds(timeoutSeconds));
            if (fast.isPresent()) {
                return parse(fast.get());
            }
        }
        Path scriptPath = resolveScript();
        List<String> command = List.of(python, scriptPath.toString(), audio.toAbsolutePath().toString(), model);
        try {
            Process process = new ProcessBuilder(command).redirectErrorStream(false).start();
            // Drain stderr so a chatty model download cannot block the process.
            Thread drain = new Thread(() -> {
                try {
                    process.getErrorStream().readAllBytes();
                } catch (IOException ignored) {
                    // best effort
                }
            }, "stt-stderr-drain");
            drain.setDaemon(true);
            drain.start();
            byte[] stdout = process.getInputStream().readAllBytes();
            if (!process.waitFor(timeoutSeconds, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                return Optional.empty();
            }
            if (process.exitValue() != 0) return Optional.empty();
            return parse(new String(stdout, StandardCharsets.UTF_8));
        } catch (IOException exception) {
            return Optional.empty();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        }
    }

    static Optional<TimedTranscript> parse(String stdout) {
        if (stdout == null || stdout.isBlank()) return Optional.empty();
        int start = stdout.indexOf('{');
        int end = stdout.lastIndexOf('}');
        if (start < 0 || end <= start) return Optional.empty();
        try {
            JsonNode root = JSON.readTree(stdout.substring(start, end + 1));
            if (root.has("error")) return Optional.empty();
            String text = root.path("text").asText("").trim();
            if (text.isBlank()) return Optional.empty();
            List<TimedTranscript.Word> words = new ArrayList<>();
            for (JsonNode node : root.path("words")) {
                String word = node.path("w").asText("").trim();
                if (word.isEmpty() || !node.path("start").isNumber() || !node.path("end").isNumber()) continue;
                Double prob = node.path("prob").isNumber() ? node.path("prob").doubleValue() : null;
                words.add(new TimedTranscript.Word(word, node.path("start").asDouble(), node.path("end").asDouble(), prob));
            }
            Double duration = root.path("duration").isNumber() ? root.path("duration").doubleValue() : null;
            return Optional.of(new TimedTranscript(text, words, duration, PROVIDER));
        } catch (IOException exception) {
            return Optional.empty();
        }
    }

    private Path resolveScript() {
        for (String candidate : List.of(script, "tools/transcribe.py", "backend/tools/transcribe.py")) {
            Path path = Path.of(candidate);
            if (Files.isRegularFile(path)) return path;
        }
        return null;
    }

    private boolean canImportModel() {
        try {
            Process process = new ProcessBuilder(python, "-c", "import faster_whisper").redirectErrorStream(true).start();
            process.getInputStream().readAllBytes();
            return process.waitFor(20, TimeUnit.SECONDS) && process.exitValue() == 0;
        } catch (IOException exception) {
            return false;
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return false;
        }
    }
}
