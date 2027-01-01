package com.ieltsaitutor.speaking.assessment;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;

class SpeakingDeepCoachTest {

    @Test
    void speakingAssessmentIncludesInlineGrammarFillersUpgradesAndModelAnswer() throws Exception {
        String transcript = "Um, I like reading in the library because it is very good for my focus. "
                + "Actually, we sometimes discuss about a lot of informations there, and it was like, uh, sort of quiet, you know.";

        SpeechTranscriber fakeTranscriber = new SpeechTranscriber() {
            @Override public String name() { return "fake"; }
            @Override public boolean available() { return true; }
            @Override public Optional<TimedTranscript> transcribe(Path audio) {
                return Optional.of(new TimedTranscript(transcript, List.of(), 12.0, "fake"));
            }
        };

        SpeakingAssessmentService service = new SpeakingAssessmentService(
                new OpenPronounceRunner(null),
                List.of(fakeTranscriber),
                List.of(),
                new SpeakingGrammarAnalyzer());

        Path audio = service.storeAudio(new byte[] { 1, 2, 3 }, ".webm");
        try {
            SpeakingAssessmentService.SpeakingAssessment result =
                    service.assess("PART_2", "Describe a quiet place where you like to study", audio);

            assertThat(result.status()).isEqualTo("HEARD");
            assertThat(result.inlineGrammarHighlights()).isNotEmpty();
            for (SpeakingInlineGrammarHighlight h : result.inlineGrammarHighlights()) {
                assertThat(transcript.substring(h.fromPos(), h.toPos())).isEqualTo(h.matchedText());
            }

            assertThat(result.fillerHighlights()).isNotEmpty();
            assertThat(result.fillerHighlights()).extracting(h -> h.word().toLowerCase())
                    .contains("um", "actually", "uh", "sort of", "you know", "like");
            // Ensure verb "I like" at index 6..10 is NOT flagged as a filler
            assertThat(result.fillerHighlights()).noneMatch(h -> h.fromPos() == transcript.indexOf("like reading"));
            for (SpeakingFillerHighlight f : result.fillerHighlights()) {
                assertThat(transcript.substring(f.fromPos(), f.toPos())).isEqualTo(f.word());
            }

            assertThat(result.lexicalUpgrades()).hasSizeGreaterThanOrEqualTo(3);
            assertThat(result.lexicalUpgrades()).anyMatch(u -> u.original().equalsIgnoreCase("very good"));

            assertThat(result.modelAnswer()).isNotNull();
            assertThat(result.modelAnswer().bandLabel()).isEqualTo("Gợi ý trả lời Band 8.0");
            assertThat(result.modelAnswer().answer()).isNotBlank();
            assertThat(result.modelAnswer().examinerTips()).hasSizeGreaterThanOrEqualTo(3);
        } finally {
            service.deleteQuietly(audio);
        }
    }

    @Test
    void noSpeechReturnsEmptyCoachingHighlightsAndNoInventedModelAnswer() {
        SpeakingAssessmentService service = new SpeakingAssessmentService(
                new OpenPronounceRunner(null), List.of(), List.of(), new SpeakingGrammarAnalyzer());

        SpeakingAssessmentService.SpeakingAssessment result =
                service.assess("PART_1", "Where do you live?", null);

        assertThat(result.status()).isEqualTo("NO_SPEECH");
        assertThat(result.inlineGrammarHighlights()).isEmpty();
        assertThat(result.fillerHighlights()).isEmpty();
        assertThat(result.lexicalUpgrades()).isEmpty();
        assertThat(result.modelAnswer()).isNull();
    }
}
