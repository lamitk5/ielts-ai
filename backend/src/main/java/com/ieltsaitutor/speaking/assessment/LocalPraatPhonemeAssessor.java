package com.ieltsaitutor.speaking.assessment;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Local 100% offline pronunciation & prosody analyzer via {@code backend/tools/pronounce.py}
 * (Praat DSP + CMUdict IPA + optional local wav2vec2 phoneme recognizer).
 */
@Component
@Order(2)
public class LocalPraatPhonemeAssessor implements PronunciationAssessor {
    static final String PROVIDER = "local-praat-phoneme";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final boolean enabled;
    private final String python;
    private final String script;
    private final long timeoutSeconds;
    private final LocalSpeakingWorkerClient worker;
    private volatile Boolean ready;

    public LocalPraatPhonemeAssessor(
            boolean enabled,
            String python,
            String script,
            long timeoutSeconds) {
        this(enabled, python, script, timeoutSeconds, null);
    }

    @Autowired
    public LocalPraatPhonemeAssessor(
            @Value("${speaking.pronunciation.local.enabled:true}") boolean enabled,
            @Value("${speaking.stt.local.python:python}") String python,
            @Value("${speaking.pronunciation.local.script:backend/tools/pronounce.py}") String script,
            @Value("${speaking.pronunciation.local.timeout-seconds:90}") long timeoutSeconds,
            LocalSpeakingWorkerClient worker) {
        this.enabled = enabled;
        this.python = python;
        this.script = script;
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
            cached = resolveScript() != null && canImportPraat();
            ready = cached;
        }
        return cached;
    }

    @Override
    public Optional<PronunciationAssessment> assess(Path audio, TimedTranscript transcript) {
        if (audio == null || !available()) return Optional.empty();
        if (worker != null) {
            Optional<String> fast = worker.postJson(
                    "/pronounce",
                    Map.of("audio", audio.toAbsolutePath().toString(), "words", wordPayloads(transcript)),
                    java.time.Duration.ofSeconds(timeoutSeconds));
            if (fast.isPresent()) {
                Optional<PronunciationAssessment> parsed = parse(fast.get());
                if (parsed.isPresent()) return parsed;
            }
        }
        Path scriptPath = resolveScript();
        Path transcriptFile = null;
        try {
            List<String> command = new ArrayList<>();
            command.add(python);
            command.add(scriptPath.toString());
            command.add(audio.toAbsolutePath().toString());
            if (transcript != null && !transcript.isBlank()) {
                transcriptFile = writeTranscriptJson(transcript);
                command.add("--transcript-file");
                command.add(transcriptFile.toAbsolutePath().toString());
            }
            Process process = new ProcessBuilder(command).redirectErrorStream(false).start();
            Thread drain = new Thread(() -> {
                try {
                    process.getErrorStream().readAllBytes();
                } catch (IOException ignored) {
                    // best effort
                }
            }, "pronounce-stderr-drain");
            drain.setDaemon(true);
            drain.start();
            byte[] stdout = process.getInputStream().readAllBytes();
            if (!process.waitFor(timeoutSeconds, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                return Optional.empty();
            }
            String out = new String(stdout, StandardCharsets.UTF_8);
            Optional<PronunciationAssessment> parsed = parse(out);
            if (parsed.isPresent()) return parsed;
            return Optional.empty();
        } catch (IOException exception) {
            return Optional.empty();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        } finally {
            if (transcriptFile != null) {
                try {
                    Files.deleteIfExists(transcriptFile);
                } catch (IOException ignored) {
                    // best effort
                }
            }
        }
    }

    private List<Map<String, Object>> wordPayloads(TimedTranscript transcript) {
        if (transcript == null || transcript.isBlank()) return List.of();
        List<Map<String, Object>> words = new ArrayList<>();
        for (TimedTranscript.Word word : transcript.words()) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("w", word.text());
            item.put("start", word.start());
            item.put("end", word.end());
            item.put("prob", word.probability());
            words.add(item);
        }
        return words;
    }

    private Path writeTranscriptJson(TimedTranscript transcript) throws IOException {
        Path file = Files.createTempFile("speaking-words-", ".json");
        Map<String, Object> payload = Map.of("text", transcript.text(), "words", wordPayloads(transcript));
        Files.writeString(file, JSON.writeValueAsString(payload), StandardCharsets.UTF_8);
        return file;
    }

    static Optional<PronunciationAssessment> parse(String stdout) {
        if (stdout == null || stdout.isBlank()) return Optional.empty();
        int start = stdout.indexOf('{');
        int end = stdout.lastIndexOf('}');
        if (start < 0 || end <= start) return Optional.empty();
        try {
            JsonNode root = JSON.readTree(stdout.substring(start, end + 1));
            String status = root.path("status").asText(PronunciationAssessment.UNREADABLE);
            if (PronunciationAssessment.NOT_INSTALLED.equals(status)) {
                return Optional.empty();
            }
            if (PronunciationAssessment.UNREADABLE.equals(status)) {
                return Optional.of(new PronunciationAssessment(
                        PronunciationAssessment.UNREADABLE,
                        PROVIDER,
                        null,
                        null, null, null, null, null, null,
                        List.of(), List.of(), List.of(),
                        root.path("note").asText("Không giải mã được file audio.")));
            }
            if (!PronunciationAssessment.READY.equals(status) && !PronunciationAssessment.NO_SPEECH.equals(status)) {
                return Optional.empty();
            }
            List<PronunciationAssessment.WordIssue> issues = new ArrayList<>();
            for (JsonNode item : root.path("wordIssues")) {
                issues.add(new PronunciationAssessment.WordIssue(
                        item.path("word").asText(""),
                        textOrNull(item, "expectedIpa"),
                        textOrNull(item, "heardIpa"),
                        number(item, "confidence"),
                        item.path("issue").asText("")));
            }
            List<PronunciationAssessment.WordPitch> wordPitches = new ArrayList<>();
            for (JsonNode item : root.path("wordPitches")) {
                String word = item.path("word").asText("").trim();
                if (!word.isEmpty()) {
                    wordPitches.add(new PronunciationAssessment.WordPitch(
                            word,
                            number(item, "pitchHz"),
                            number(item, "relativeSemitones"),
                            textOrNull(item, "stressLevel")));
                }
            }
            List<String> notes = new ArrayList<>();
            for (JsonNode n : root.path("notes")) {
                if (!n.asText("").isBlank()) notes.add(n.asText());
            }
            return Optional.of(new PronunciationAssessment(
                    status,
                    root.path("provider").asText(PROVIDER),
                    textOrNull(root, "phonemeEngine"),
                    number(root, "pronunciationBandEstimate"),
                    number(root, "prosodyScore"),
                    number(root, "accuracyScore"),
                    number(root, "pitchRangeSemitones"),
                    number(root, "intensityRangeDb"),
                    root.path("monotone").isBoolean() ? root.path("monotone").asBoolean() : null,
                    issues,
                    wordPitches,
                    notes,
                    root.path("note").asText("Điểm ngữ âm ước lượng cục bộ. Không phải điểm giám khảo IELTS.")));
        } catch (IOException exception) {
            return Optional.empty();
        }
    }

    private static Double number(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isNumber() ? value.doubleValue() : null;
    }

    private static String textOrNull(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (value.isMissingNode() || value.isNull()) return null;
        String text = value.asText("").trim();
        return text.isEmpty() ? null : text;
    }

    private Path resolveScript() {
        for (String candidate : List.of(script, "tools/pronounce.py", "backend/tools/pronounce.py")) {
            Path path = Path.of(candidate);
            if (Files.isRegularFile(path)) return path;
        }
        return null;
    }

    private boolean canImportPraat() {
        try {
            Process process = new ProcessBuilder(python, "-c", "import parselmouth, pronouncing, av")
                    .redirectErrorStream(true).start();
            process.getInputStream().readAllBytes();
            return process.waitFor(15, TimeUnit.SECONDS) && process.exitValue() == 0;
        } catch (IOException exception) {
            return false;
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return false;
        }
    }
}
