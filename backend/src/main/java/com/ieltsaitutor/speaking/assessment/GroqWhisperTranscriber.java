package com.ieltsaitutor.speaking.assessment;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Opt-in remote fallback (Groq-hosted Whisper). Disabled unless {@code speaking.stt.remote.enabled=true}
 * and a key exists, because it sends learner audio to a third party. Used only if the local transcriber
 * is unavailable or heard nothing.
 */
@Component
@Order(2)
public class GroqWhisperTranscriber implements SpeechTranscriber {
    static final String PROVIDER = "groq-whisper";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final boolean enabled;
    private final String apiKey;
    private final String baseUrl;
    private final String model;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    @Autowired
    public GroqWhisperTranscriber(
            @Value("${speaking.stt.remote.enabled:false}") boolean enabled,
            @Value("${ai.groq.api-key:}") String apiKey,
            @Value("${ai.groq.base-url:https://api.groq.com/openai/v1}") String baseUrl,
            @Value("${speaking.stt.remote.model:whisper-large-v3-turbo}") String model) {
        this.enabled = enabled;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.baseUrl = baseUrl;
        this.model = model;
    }

    @Override
    public String name() {
        return PROVIDER;
    }

    @Override
    public boolean available() {
        return enabled && !apiKey.isBlank();
    }

    @Override
    public Optional<TimedTranscript> transcribe(Path audio) {
        if (audio == null || !available()) return Optional.empty();
        try {
            String boundary = "----speaking" + UUID.randomUUID();
            byte[] body = multipart(boundary, audio);
            HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + "/audio/transcriptions"))
                    .timeout(Duration.ofSeconds(60))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                    .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) return Optional.empty();
            return parse(response.body());
        } catch (IOException exception) {
            return Optional.empty();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        }
    }

    private byte[] multipart(String boundary, Path audio) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        field(out, boundary, "model", model);
        field(out, boundary, "response_format", "verbose_json");
        field(out, boundary, "language", "en");
        field(out, boundary, "temperature", "0");
        field(out, boundary, "timestamp_granularities[]", "word");
        String name = audio.getFileName().toString();
        out.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"" + name
                + "\"\r\nContent-Type: application/octet-stream\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(Files.readAllBytes(audio));
        out.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
        return out.toByteArray();
    }

    private static void field(ByteArrayOutputStream out, String boundary, String name, String value) throws IOException {
        out.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + name + "\"\r\n\r\n" + value + "\r\n")
                .getBytes(StandardCharsets.UTF_8));
    }

    static Optional<TimedTranscript> parse(String body) {
        if (body == null || body.isBlank()) return Optional.empty();
        try {
            JsonNode root = JSON.readTree(body);
            String text = root.path("text").asText("").trim();
            if (text.isBlank()) return Optional.empty();
            List<TimedTranscript.Word> words = new ArrayList<>();
            for (JsonNode node : root.path("words")) {
                String word = node.path("word").asText("").trim();
                if (word.isEmpty() || !node.path("start").isNumber() || !node.path("end").isNumber()) continue;
                words.add(new TimedTranscript.Word(word, node.path("start").asDouble(), node.path("end").asDouble(), null));
            }
            Double duration = root.path("duration").isNumber() ? root.path("duration").doubleValue() : null;
            return Optional.of(new TimedTranscript(text, words, duration, PROVIDER));
        } catch (IOException exception) {
            return Optional.empty();
        }
    }
}
