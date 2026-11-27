package com.ieltsaitutor.speaking.assessment;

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
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Opt-in Azure AI Speech Pronunciation Assessment.
 * Disabled by default ({@code speaking.pronunciation.azure.enabled=false}) so no learner audio
 * is sent to a third party unless explicitly enabled. Falls back to the local offline assessor
 * on any network or quota failure.
 */
@Component
@Order(1)
public class AzurePronunciationAssessor implements PronunciationAssessor {
    static final String PROVIDER = "azure-speech";
    private static final ObjectMapper JSON = new ObjectMapper();

    private final boolean enabled;
    private final String subscriptionKey;
    private final String region;
    private final String language;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    @Autowired
    public AzurePronunciationAssessor(
            @Value("${speaking.pronunciation.azure.enabled:false}") boolean enabled,
            @Value("${speaking.pronunciation.azure.key:}") String subscriptionKey,
            @Value("${speaking.pronunciation.azure.region:}") String region,
            @Value("${speaking.pronunciation.azure.language:en-US}") String language) {
        this.enabled = enabled;
        this.subscriptionKey = subscriptionKey == null ? "" : subscriptionKey.trim();
        this.region = region == null ? "" : region.trim();
        this.language = language == null || language.isBlank() ? "en-US" : language.trim();
    }

    @Override
    public String name() {
        return PROVIDER;
    }

    @Override
    public boolean available() {
        return enabled && !subscriptionKey.isBlank() && !region.isBlank();
    }

    @Override
    public Optional<PronunciationAssessment> assess(Path audio, TimedTranscript transcript) {
        if (audio == null || !available()) return Optional.empty();
        // Azure REST endpoint expects WAV/OGG PCM; only send WAV directly to avoid silent failures.
        if (!audio.toString().toLowerCase().endsWith(".wav")) return Optional.empty();
        try {
            Map<String, Object> config = new LinkedHashMap<>();
            config.put("ReferenceText", transcript != null && !transcript.isBlank() ? transcript.text() : "");
            config.put("GradingSystem", "HundredMark");
            config.put("Granularity", "Phoneme");
            config.put("Dimension", "Comprehensive");
            config.put("EnableProsodyAssessment", true);
            String encodedHeader = Base64.getEncoder()
                    .encodeToString(JSON.writeValueAsString(config).getBytes(StandardCharsets.UTF_8));

            URI uri = URI.create("https://" + region + ".stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language="
                    + language + "&format=detailed");
            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(30))
                    .header("Ocp-Apim-Subscription-Key", subscriptionKey)
                    .header("Content-Type", "audio/wav; codecs=audio/pcm; samplerate=16000")
                    .header("Pronunciation-Assessment", encodedHeader)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(Files.readAllBytes(audio)))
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

    static Optional<PronunciationAssessment> parse(String body) {
        if (body == null || body.isBlank()) return Optional.empty();
        try {
            JsonNode root = JSON.readTree(body);
            JsonNode nBest = root.path("NBest");
            if (!nBest.isArray() || nBest.isEmpty()) return Optional.empty();
            JsonNode top = nBest.get(0);
            JsonNode pa = top.path("PronunciationAssessment");
            if (pa.isMissingNode()) pa = top;

            Double accuracy = number(pa, "AccuracyScore");
            Double prosody = number(pa, "ProsodyScore");
            Double pronScore = number(pa, "PronScore");
            if (accuracy == null && prosody == null && pronScore == null) return Optional.empty();

            double basis = pronScore != null ? pronScore : (accuracy != null ? accuracy : prosody);
            double band = scoreToBand(basis);

            List<PronunciationAssessment.WordIssue> issues = new ArrayList<>();
            for (JsonNode wordNode : top.path("Words")) {
                String word = wordNode.path("Word").asText("").trim();
                JsonNode wpa = wordNode.path("PronunciationAssessment");
                Double wAcc = number(wpa, "AccuracyScore");
                String errType = wpa.path("ErrorType").asText("None");
                if (!word.isBlank() && (("Mispronunciation".equalsIgnoreCase(errType)) || (wAcc != null && wAcc < 65.0))
                        && issues.size() < 8) {
                    issues.add(new PronunciationAssessment.WordIssue(
                            word,
                            null,
                            null,
                            wAcc == null ? null : Math.round(wAcc) / 100.0,
                            "Azure đánh dấu lỗi phát âm ở \"" + word + "\" (" + (wAcc == null ? errType : Math.round(wAcc) + "/100") + ")."));
                }
            }

            List<String> notes = new ArrayList<>();
            if (accuracy != null) notes.add("Độ chính xác âm vị (Azure): " + Math.round(accuracy) + "/100.");
            if (prosody != null) notes.add("Ngữ điệu & trọng âm (Azure Prosody): " + Math.round(prosody) + "/100.");

            return Optional.of(new PronunciationAssessment(
                    PronunciationAssessment.READY,
                    PROVIDER,
                    "azure-phoneme-prosody",
                    band,
                    prosody,
                    accuracy,
                    null,
                    null,
                    prosody != null && prosody < 55.0,
                    issues,
                    notes,
                    "Điểm ngữ âm ước lượng từ Azure Speech Pronunciation Assessment. Không phải điểm giám khảo IELTS."));
        } catch (IOException exception) {
            return Optional.empty();
        }
    }

    private static Double number(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isNumber() ? value.doubleValue() : null;
    }

    private static double scoreToBand(double score100) {
        double band = 4.0 + Math.max(0.0, Math.min(100.0, score100) - 35.0) / 65.0 * 4.5;
        return Math.max(4.0, Math.min(8.5, Math.round(band * 2.0) / 2.0));
    }
}
