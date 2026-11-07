package com.ieltsaitutor.research;

import org.springframework.stereotype.Service;

/**
 * Transcript-only speaking notes for the sample experiment.
 * A blank transcript is never replaced with invented speech.
 */
@Service
public class SpeakingFeedbackService {
    public static final String STT_NOT_CONFIGURED = "STT_NOT_CONFIGURED";
    public static final String TRANSCRIPT_REVIEWED = "TRANSCRIPT_REVIEWED";

    public SpeakingFeedbackResult feedback(String transcript, String part, boolean audioPresent) {
        if (transcript == null || transcript.isBlank()) {
            return new SpeakingFeedbackResult(
                    STT_NOT_CONFIGURED,
                    null,
                    part,
                    audioPresent,
                    null,
                    null,
                    null,
                    null,
                    null,
                    ResearchContract.ESTIMATE_DISCLAIMER,
                    null);
        }
        String reviewed = transcript.strip();
        int wordCount = DeterministicWritingScorer.words(reviewed).size();
        int sentenceCount = Math.max(1, DeterministicWritingScorer.sentences(reviewed));
        int distinct = (int) DeterministicWritingScorer.words(reviewed).stream().distinct().count();
        double typeToken = wordCount == 0 ? 0 : distinct / (double) wordCount;
        double fluency = DeterministicWritingScorer.sentenceBand(sentenceCount);
        double lexical = DeterministicWritingScorer.typeTokenBand(typeToken);
        double grammar = DeterministicWritingScorer.wordBand(wordCount);
        Double pronunciationBand = audioPresent ? DeterministicWritingScorer.clampFeature(5.0 + Math.min(sentenceCount, 6) * 0.25) : null;
        if (pronunciationBand != null) pronunciationBand = DeterministicWritingScorer.roundHalf(pronunciationBand);
        double overall = DeterministicWritingScorer.roundHalf((fluency + lexical + grammar) / 3.0);
        return new SpeakingFeedbackResult(
                TRANSCRIPT_REVIEWED,
                reviewed,
                part,
                audioPresent,
                overall,
                note(fluency, "Độ trôi chảy và mạch ý được ước lượng từ số câu trong transcript đã nhập. Đây là band ước lượng."),
                note(lexical, "Vốn từ được ước lượng từ tỷ lệ từ khác nhau trong transcript. Đây là band ước lượng."),
                note(grammar, "Độ chính xác ngữ pháp được ước lượng rất thô từ độ dài transcript. Đây là band ước lượng."),
                new SpeakingNote(pronunciationBand, pronunciationComment(audioPresent)),
                ResearchContract.ESTIMATE_DISCLAIMER,
                "ước lượng");
    }

    private static SpeakingNote note(double band, String comment) {
        return new SpeakingNote(DeterministicWritingScorer.roundHalf(band), comment);
    }

    private static String pronunciationComment(boolean audioPresent) {
        if (audioPresent) {
            return "Phát âm chỉ để tham khảo khi có tín hiệu âm thanh. Ghi chú này không bóc từng âm và không phải kết quả của giám khảo IELTS.";
        }
        return "Phát âm chỉ để tham khảo. Chưa đủ âm thanh để nhận xét cách nói, nên không có band phát âm.";
    }

    public record SpeakingNote(Double band, String comment) {}

    public record SpeakingFeedbackResult(
            String status,
            String transcript,
            String part,
            boolean audioPresent,
            Double overallBandEstimate,
            SpeakingNote fluencyAndCoherence,
            SpeakingNote lexicalResource,
            SpeakingNote grammaticalRangeAccuracy,
            SpeakingNote pronunciation,
            String disclaimer,
            String bandLabel) {
    }
}
