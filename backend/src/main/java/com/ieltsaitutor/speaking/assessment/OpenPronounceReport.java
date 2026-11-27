package com.ieltsaitutor.speaking.assessment;

import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Reference-only pronunciation report. It is not an IELTS pronunciation band.
 */
public record OpenPronounceReport(
        String status,
        Double prosodyReference,
        Double accuracyReference,
        Double fluencyReference,
        String heardTranscript,
        List<String> corrections,
        String note) {

    public static final String NOT_INSTALLED = "TOOL_NOT_INSTALLED";
    public static final String NO_AUDIO = "NO_AUDIO";
    public static final String READY = "READY";
    public static final String UNREADABLE = "UNREADABLE";

    public static OpenPronounceReport notInstalled() {
        return new OpenPronounceReport(NOT_INSTALLED, null, null, null, null, List.of(),
                "OpenPronounce chưa được cài. Chưa có điểm ngữ điệu tham khảo.");
    }

    public static OpenPronounceReport noAudio() {
        return new OpenPronounceReport(NO_AUDIO, null, null, null, null, List.of(),
                "Chưa có file ghi âm nên không chấm được ngữ điệu.");
    }

    public static OpenPronounceReport parse(String stdout) {
        if (stdout == null || stdout.isBlank()) {
            return new OpenPronounceReport(UNREADABLE, null, null, null, null, List.of(),
                    "OpenPronounce không trả báo cáo đọc được.");
        }
        int start = stdout.indexOf('{');
        int end = stdout.lastIndexOf('}');
        if (start < 0 || end <= start) {
            return new OpenPronounceReport(UNREADABLE, null, null, null, null, List.of(),
                    "OpenPronounce không trả JSON.");
        }
        try {
            JsonNode root = new ObjectMapper().readTree(stdout.substring(start, end + 1));
            JsonNode scores = root.path("scores");
            Double prosody = number(scores, "prosodic");
            if (prosody == null) prosody = number(root, "prosodic");
            List<String> corrections = new ArrayList<>();
            if (root.path("mispronounced").isArray()) {
                for (JsonNode item : root.path("mispronounced")) {
                    String word = item.path("word").asText("");
                    String expected = item.path("expected").asText("");
                    String heard = item.path("heard").asText("");
                    if (!word.isBlank()) {
                        corrections.add(expected.isBlank()
                                ? "Từ lệch: " + word
                                : "Nghe được khác câu mẫu ở \"" + word + "\". Mẫu cần " + expected + (heard.isBlank() ? "." : ", nghe được " + heard + "."));
                    }
                }
            }
            String transcript = root.path("transcription").asText("");
            if (transcript.isBlank()) transcript = root.path("transcript").asText("");
            return new OpenPronounceReport(READY, prosody, number(scores, "accuracy"), number(scores, "fluency"),
                    transcript.isBlank() ? null : transcript, List.copyOf(corrections),
                    "Điểm prosody 0–100 chỉ để tham khảo. Không phải band Pronunciation của giám khảo IELTS.");
        } catch (Exception exception) {
            return new OpenPronounceReport(UNREADABLE, null, null, null, null, List.of(),
                    "Không đọc được báo cáo OpenPronounce.");
        }
    }

    private static Double number(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isNumber() ? value.doubleValue() : null;
    }
}
