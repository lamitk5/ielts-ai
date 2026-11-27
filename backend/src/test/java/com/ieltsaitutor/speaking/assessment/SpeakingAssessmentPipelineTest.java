package com.ieltsaitutor.speaking.assessment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;

class SpeakingAssessmentPipelineTest {
    private static TimedTranscript spoken(double secondsPerWord, double gapEvery5, String... words) {
        List<TimedTranscript.Word> timed = new ArrayList<>();
        double clock = 0;
        for (int i = 0; i < words.length; i++) {
            if (i > 0 && i % 5 == 0) clock += gapEvery5;
            timed.add(new TimedTranscript.Word(words[i], clock, clock + secondsPerWord * 0.8, 0.9));
            clock += secondsPerWord;
        }
        return new TimedTranscript(String.join(" ", words), timed, clock, "fake");
    }

    private static SpeechTranscriber fake(boolean available, TimedTranscript result) {
        return new SpeechTranscriber() {
            public String name() { return "fake"; }
            public boolean available() { return available; }
            public Optional<TimedTranscript> transcribe(Path audio) { return Optional.ofNullable(result); }
        };
    }

    private static final String[] SENTENCE = ("I usually study at the city library because it is quiet and I can focus there. "
            + "Last year I moved closer to it, which made my routine much easier, and I would recommend it to anyone.").split(" ");

    @Test
    void steadyPaceHasMeasuredMetricsAndNoPauses() {
        SpeakingFluencyMetrics metrics = SpeakingFluencyMetrics.from(spoken(0.4, 0, SENTENCE));
        assertNotNull(metrics);
        assertEquals(0, metrics.pauseCount());
        assertTrue(metrics.wordsPerMinute() > 130 && metrics.wordsPerMinute() < 170, "wpm " + metrics.wordsPerMinute());
    }

    @Test
    void longHesitationsLowerFluencyBelowASteadyDelivery() {
        TimedTranscript steady = spoken(0.4, 0, SENTENCE);
        TimedTranscript hesitant = spoken(0.4, 2.5, SENTENCE);
        SpeakingFluencyMetrics steadyMetrics = SpeakingFluencyMetrics.from(steady);
        SpeakingFluencyMetrics hesitantMetrics = SpeakingFluencyMetrics.from(hesitant);
        assertTrue(hesitantMetrics.longPauseCount() >= 2);
        double steadyBand = SpeakingContentScorer.score("PART_1", "Where do you study?", steady.text(), steadyMetrics).fluencyAndCoherence();
        double hesitantBand = SpeakingContentScorer.score("PART_1", "Where do you study?", hesitant.text(), hesitantMetrics).fluencyAndCoherence();
        assertTrue(hesitantBand < steadyBand, hesitantBand + " < " + steadyBand);
    }

    @Test
    void fillersAreCountedAndLowConfidenceWordsAreListed() {
        List<TimedTranscript.Word> words = List.of(
                new TimedTranscript.Word("Um", 0, 0.3, 0.9),
                new TimedTranscript.Word("I", 0.4, 0.5, 0.95),
                new TimedTranscript.Word("enjoy", 0.6, 0.9, 0.2),
                new TimedTranscript.Word("uh", 1.0, 1.2, 0.8),
                new TimedTranscript.Word("reading", 1.3, 1.9, 0.9),
                new TimedTranscript.Word("reading", 2.0, 2.6, 0.9),
                new TimedTranscript.Word("books", 2.7, 3.5, 0.9));
        SpeakingFluencyMetrics metrics = SpeakingFluencyMetrics.from(new TimedTranscript("Um I enjoy uh reading reading books", words, 3.5, "fake"));
        assertEquals(2, metrics.fillerCount());
        assertEquals(1, metrics.repetitionCount());
        assertEquals(List.of("enjoy"), metrics.unclearWords());
    }

    @Test
    void transcriptWithoutTimingsYieldsNoMetricsInsteadOfGuesses() {
        assertNull(SpeakingFluencyMetrics.from(new TimedTranscript("hello there", List.of(), null, "fake")));
        assertNull(SpeakingFluencyMetrics.from(null));
    }

    @Test
    void firstAvailableTranscriberWinsAndUnavailableOnesAreSkipped() throws Exception {
        TimedTranscript heard = spoken(0.4, 0, SENTENCE);
        SpeakingAssessmentService service = new SpeakingAssessmentService(new OpenPronounceRunner(null),
                List.of(fake(false, spoken(0.4, 0, "should", "not", "be", "used")), fake(true, heard)));
        Path audio = service.storeAudio(new byte[] {1, 2, 3}, ".webm");
        try {
            SpeakingAssessmentService.SpeakingAssessment result = service.assess("PART_1", "Where do you study?", audio);
            assertEquals("HEARD", result.status());
            assertEquals(heard.text(), result.transcript());
            assertEquals("fake", result.transcriptionProvider());
            assertEquals(SpeakingAssessmentService.SCORING_METHOD, result.scoringMethod());
            assertNotNull(result.delivery());
            assertNotNull(result.contentBand());
        } finally {
            service.deleteQuietly(audio);
        }
    }

    @Test
    void recordingWithNoTranscriberGetsNoBandAndAnEnableHint() throws Exception {
        SpeakingAssessmentService service = new SpeakingAssessmentService(new OpenPronounceRunner(null), List.of(fake(false, null)));
        Path audio = service.storeAudio(new byte[] {1, 2, 3}, ".webm");
        try {
            SpeakingAssessmentService.SpeakingAssessment result = service.assess("PART_1", "Where do you study?", audio);
            assertEquals("STT_NOT_AVAILABLE", result.status());
            assertNull(result.contentBand());
            assertNull(result.transcript());
            assertTrue(result.contentNotes().get(0).contains("faster-whisper"));
        } finally {
            service.deleteQuietly(audio);
        }
    }

    @Test
    void availableTranscriberThatHearsNothingReportsNoSpeech() throws Exception {
        SpeakingAssessmentService service = new SpeakingAssessmentService(new OpenPronounceRunner(null), List.of(fake(true, null)));
        Path audio = service.storeAudio(new byte[] {1, 2, 3}, ".webm");
        try {
            SpeakingAssessmentService.SpeakingAssessment result = service.assess("PART_1", "Where do you study?", audio);
            assertEquals("NO_SPEECH", result.status());
            assertNull(result.contentBand());
        } finally {
            service.deleteQuietly(audio);
        }
    }

    @Test
    void localWhisperJsonIsParsedWithConfidenceAndErrorsAreRejected() {
        String json = "{\"text\":\"I like tea\",\"duration\":2.1,\"words\":[{\"w\":\"I\",\"start\":0.0,\"end\":0.2,\"prob\":0.99},"
                + "{\"w\":\"like\",\"start\":0.3,\"end\":0.6,\"prob\":0.9},{\"w\":\"tea\",\"start\":0.7,\"end\":1.1,\"prob\":0.4}]}";
        TimedTranscript parsed = LocalWhisperTranscriber.parse("noise before " + json).orElseThrow();
        assertEquals("I like tea", parsed.text());
        assertEquals(3, parsed.words().size());
        assertEquals(0.4, parsed.words().get(2).probability());
        assertTrue(LocalWhisperTranscriber.parse("{\"error\":\"faster-whisper is not installed\"}").isEmpty());
        assertTrue(LocalWhisperTranscriber.parse("not json").isEmpty());
        assertTrue(LocalWhisperTranscriber.parse("{\"text\":\"  \",\"words\":[]}").isEmpty());
    }

    @Test
    void groqVerboseJsonIsParsedAndRemoteStaysOffByDefault() {
        String json = "{\"text\":\"Hello world\",\"duration\":1.5,\"words\":[{\"word\":\"Hello\",\"start\":0.0,\"end\":0.4},{\"word\":\"world\",\"start\":0.5,\"end\":0.9}]}";
        TimedTranscript parsed = GroqWhisperTranscriber.parse(json).orElseThrow();
        assertEquals(2, parsed.words().size());
        assertNull(parsed.words().get(0).probability());
        assertTrue(!new GroqWhisperTranscriber(false, "key", "http://localhost", "m").available());
        assertTrue(!new GroqWhisperTranscriber(true, " ", "http://localhost", "m").available());
        assertTrue(new GroqWhisperTranscriber(true, "key", "http://localhost", "m").available());
    }

    @Test
    void richerAnswerOutscoresASimpleOneOnLexicalAndGrammar() {
        String simple = "I like the park. The park is big. I go to the park. I like it. It is good. I like the park a lot.";
        String rich = "Although I usually prefer quiet places, I have recently discovered a botanical garden which completely changed my routine. "
                + "If the weather is pleasant, I would spend hours there because the atmosphere is far more relaxing than my crowded office.";
        SpeakingContentScorer.ContentScore low = SpeakingContentScorer.score("PART_1", "Do you like parks?", simple);
        SpeakingContentScorer.ContentScore high = SpeakingContentScorer.score("PART_1", "Do you like parks?", rich);
        assertTrue(high.lexicalResource() > low.lexicalResource());
        assertTrue(high.grammaticalRangeAndAccuracy() > low.grammaticalRangeAndAccuracy());
        assertTrue(high.notes().stream().anyMatch(note -> note.contains("chưa đo được")));
    }

    @Test
    void offTopicAnswerIsFlagged() {
        String text = "Yesterday I watched a football match with my brother and we ate pizza while shouting at the television for ninety minutes.";
        SpeakingContentScorer.ContentScore score = SpeakingContentScorer.score("PART_3", "How can cities support lifelong learning?", text);
        assertTrue(score.notes().stream().anyMatch(note -> note.contains("lạc đề")));
    }
}
