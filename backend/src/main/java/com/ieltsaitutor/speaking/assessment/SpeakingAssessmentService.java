package com.ieltsaitutor.speaking.assessment;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.Semaphore;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Spoken-answer assessment. Pipeline:
 * recording -> transcript (local first) -> measured delivery metrics -> offline LanguageTool grammar
 * accuracy -> rule-based content & topic relevance estimate + pluggable pronunciation & prosody chain
 * (Azure opt-in -> Local Praat/Phoneme + per-word pitch -> OpenPronounce).
 * No third-party generative AI model is involved in scoring.
 */
@Service
public class SpeakingAssessmentService {
    public static final String SCORING_METHOD = "RULE_BASED_LOCAL_LANGUAGETOOL";
    public static final String HEARD = "HEARD";
    public static final String NO_SPEECH = "NO_SPEECH";
    public static final String STT_NOT_AVAILABLE = "STT_NOT_AVAILABLE";
    static final String STT_HINT =
            "Chưa bật nhận dạng giọng nói. Cài `pip install faster-whisper` để chấm offline, hoặc đặt SPEAKING_STT_REMOTE_ENABLED=true kèm GROQ_API_KEY để dùng dịch vụ ngoài.";

    private final OpenPronounceRunner pronunciation;
    private final List<SpeechTranscriber> transcribers;
    private final List<PronunciationAssessor> pronunciationAssessors;
    private final SpeakingGrammarAnalyzer grammarAnalyzer;
    private final Semaphore slots = new Semaphore(4);

    public SpeakingAssessmentService(OpenPronounceRunner pronunciation, List<SpeechTranscriber> transcribers) {
        this(pronunciation, transcribers, List.of(), null);
    }

    public SpeakingAssessmentService(
            OpenPronounceRunner pronunciation,
            List<SpeechTranscriber> transcribers,
            List<PronunciationAssessor> pronunciationAssessors) {
        this(pronunciation, transcribers, pronunciationAssessors, null);
    }

    @Autowired
    public SpeakingAssessmentService(
            OpenPronounceRunner pronunciation,
            List<SpeechTranscriber> transcribers,
            List<PronunciationAssessor> pronunciationAssessors,
            SpeakingGrammarAnalyzer grammarAnalyzer) {
        this.pronunciation = pronunciation;
        this.transcribers = transcribers == null ? List.of() : List.copyOf(transcribers);
        this.pronunciationAssessors = pronunciationAssessors == null ? List.of() : List.copyOf(pronunciationAssessors);
        this.grammarAnalyzer = grammarAnalyzer;
    }

    public SpeakingAssessment assess(String part, String prompt, Path audio) {
        if (audio == null) {
            return result(part, prompt, NO_SPEECH, null, null, OpenPronounceReport.noAudio(), PronunciationAssessment.noAudio(),
                    null, null, SpeakingContentScorer.score(part, prompt, ""));
        }
        if (!slots.tryAcquire()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Hệ thống đang chấm bài khác. Thử lại sau ít giây.");
        }
        try {
            return assessAudio(part, prompt, audio);
        } finally {
            slots.release();
        }
    }

    private SpeakingAssessment assessAudio(String part, String prompt, Path audio) {
        Optional<TimedTranscript> timed = transcribe(audio);
        PronunciationAssessment pronDetails = assessPronunciation(audio, timed.orElse(null));
        OpenPronounceReport sound = legacyReport(audio, pronDetails);

        String text = timed.map(TimedTranscript::text).orElse(null);
        String provider = timed.map(TimedTranscript::provider).orElse(null);
        SpeakingFluencyMetrics metrics = timed.map(SpeakingFluencyMetrics::from).orElse(null);
        if ((text == null || text.isBlank()) && sound.heardTranscript() != null && !sound.heardTranscript().isBlank()) {
            text = sound.heardTranscript();
            provider = "openpronounce";
        }
        if (text == null || text.isBlank()) {
            boolean anyAvailable = transcribers.stream().anyMatch(SpeechTranscriber::available) || pronunciation.installed();
            return result(part, prompt, anyAvailable ? NO_SPEECH : STT_NOT_AVAILABLE, null, null, sound, pronDetails, null, null,
                    anyAvailable ? SpeakingContentScorer.score(part, prompt, "")
                            : new SpeakingContentScorer.ContentScore(null, null, null, null, null, List.of(STT_HINT), SpeakingContentScorer.DISCLAIMER));
        }
        SpeakingGrammarAnalyzer.GrammarReport grammarReport = grammarAnalyzer == null ? null : grammarAnalyzer.analyze(text);
        return result(part, prompt, HEARD, text, provider, sound, pronDetails, metrics, grammarReport,
                SpeakingContentScorer.score(part, prompt, text, metrics, grammarReport));
    }

    private Optional<TimedTranscript> transcribe(Path audio) {
        for (SpeechTranscriber transcriber : transcribers) {
            if (!transcriber.available()) continue;
            Optional<TimedTranscript> heard = transcriber.transcribe(audio).filter(transcript -> !transcript.isBlank());
            if (heard.isPresent()) return heard;
        }
        return Optional.empty();
    }

    private PronunciationAssessment assessPronunciation(Path audio, TimedTranscript transcript) {
        Path wav = null;
        try {
            for (PronunciationAssessor assessor : pronunciationAssessors) {
                if (!assessor.available()) continue;
                Path target = audio;
                if (AzurePronunciationAssessor.PROVIDER.equals(assessor.name()) || "openpronounce".equals(assessor.name())) {
                    if (wav == null) wav = toWav(audio);
                    target = wav;
                }
                Optional<PronunciationAssessment> report = assessor.assess(target, transcript);
                if (report.isPresent()) return report.get();
            }
            return PronunciationAssessment.unavailable();
        } finally {
            if (wav != null && wav != audio) deleteQuietly(wav);
        }
    }

    private OpenPronounceReport legacyReport(Path audio, PronunciationAssessment pronDetails) {
        if (PronunciationAssessment.READY.equals(pronDetails.status())) {
            List<String> corrections = pronDetails.wordIssues().stream()
                    .map(PronunciationAssessment.WordIssue::issue)
                    .filter(line -> line != null && !line.isBlank())
                    .toList();
            return new OpenPronounceReport(
                    OpenPronounceReport.READY,
                    pronDetails.prosodyScore(),
                    pronDetails.accuracyScore(),
                    null,
                    null,
                    corrections,
                    pronDetails.note());
        }
        if (PronunciationAssessment.NO_SPEECH.equals(pronDetails.status())
                || PronunciationAssessment.UNREADABLE.equals(pronDetails.status())) {
            return new OpenPronounceReport(
                    pronDetails.status(),
                    null,
                    null,
                    null,
                    null,
                    List.of(),
                    pronDetails.note());
        }
        if (!pronunciation.installed()) return OpenPronounceReport.notInstalled();
        Path wav = toWav(audio);
        try {
            return pronunciation.assess(wav, null);
        } finally {
            if (wav != audio) deleteQuietly(wav);
        }
    }

    private SpeakingAssessment result(
            String part,
            String prompt,
            String status,
            String transcript,
            String provider,
            OpenPronounceReport sound,
            PronunciationAssessment pronDetails,
            SpeakingFluencyMetrics metrics,
            SpeakingGrammarAnalyzer.GrammarReport grammarReport,
            SpeakingContentScorer.ContentScore content) {
        boolean hasSpeech = HEARD.equals(status) && transcript != null && !transcript.isBlank();
        List<SpeakingInlineGrammarHighlight> grammarHighlights = hasSpeech
                ? SpeakingDeepCoachAnalyzer.buildGrammarHighlights(transcript, grammarReport)
                : List.of();
        List<SpeakingFillerHighlight> fillerHighlights = hasSpeech
                ? SpeakingDeepCoachAnalyzer.buildFillerHighlights(transcript)
                : List.of();
        List<SpeakingLexicalUpgrade> lexicalUpgrades = hasSpeech
                ? SpeakingDeepCoachAnalyzer.buildLexicalUpgrades(transcript, prompt)
                : List.of();
        SpeakingModelAnswer modelAnswer = hasSpeech
                ? SpeakingDeepCoachAnalyzer.buildModelAnswer(part, prompt, transcript)
                : null;
        return new SpeakingAssessment(status, transcript, content.overall(), content.fluencyAndCoherence(), content.lexicalResource(),
                content.grammaticalRangeAndAccuracy(), content.topicRelevanceScore(), content.notes(), sound, pronDetails, grammarReport,
                content.disclaimer(), metrics, provider, SCORING_METHOD, null,
                grammarHighlights, fillerHighlights, lexicalUpgrades, modelAnswer);
    }

    public Path storeAudio(byte[] bytes, String suffix) throws IOException {
        Path file = Files.createTempFile("speaking-", suffix == null || suffix.isBlank() ? ".webm" : suffix);
        Files.write(file, bytes);
        return file;
    }

    private Path toWav(Path source) {
        if (source.toString().toLowerCase().endsWith(".wav")) return source;
        Path wav = source.resolveSibling(source.getFileName().toString() + ".wav");
        try {
            Process process = new ProcessBuilder("ffmpeg", "-y", "-i", source.toString(), "-ar", "16000", "-ac", "1", wav.toString())
                    .redirectErrorStream(true)
                    .start();
            process.getInputStream().readAllBytes();
            if (!process.waitFor(30, java.util.concurrent.TimeUnit.SECONDS) || process.exitValue() != 0) {
                deleteQuietly(wav);
                return source;
            }
            return wav;
        } catch (IOException exception) {
            return source;
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return source;
        }
    }

    public void deleteQuietly(Path file) {
        if (file == null) return;
        try {
            Files.deleteIfExists(file);
        } catch (IOException ignored) {
            // Temporary audio is removed on a later cleanup if this delete fails.
        }
    }

    public record SpeakingAssessment(
            String status,
            String transcript,
            Double contentBand,
            Double fluencyAndCoherence,
            Double lexicalResource,
            Double grammaticalRangeAndAccuracy,
            Double topicRelevanceScore,
            List<String> contentNotes,
            OpenPronounceReport pronunciation,
            PronunciationAssessment pronunciationDetails,
            SpeakingGrammarAnalyzer.GrammarReport grammar,
            String disclaimer,
            SpeakingFluencyMetrics delivery,
            String transcriptionProvider,
            String scoringMethod,
            String attemptId,
            List<SpeakingInlineGrammarHighlight> inlineGrammarHighlights,
            List<SpeakingFillerHighlight> fillerHighlights,
            List<SpeakingLexicalUpgrade> lexicalUpgrades,
            SpeakingModelAnswer modelAnswer) {

        public SpeakingAssessment {
            inlineGrammarHighlights = inlineGrammarHighlights == null ? List.of() : List.copyOf(inlineGrammarHighlights);
            fillerHighlights = fillerHighlights == null ? List.of() : List.copyOf(fillerHighlights);
            lexicalUpgrades = lexicalUpgrades == null ? List.of() : List.copyOf(lexicalUpgrades);
        }

        public SpeakingAssessment(
                String status, String transcript, Double contentBand, Double fluencyAndCoherence, Double lexicalResource,
                Double grammaticalRangeAndAccuracy, Double topicRelevanceScore, List<String> contentNotes,
                OpenPronounceReport pronunciation, PronunciationAssessment pronunciationDetails,
                SpeakingGrammarAnalyzer.GrammarReport grammar, String disclaimer, SpeakingFluencyMetrics delivery,
                String transcriptionProvider, String scoringMethod, String attemptId) {
            this(status, transcript, contentBand, fluencyAndCoherence, lexicalResource, grammaticalRangeAndAccuracy,
                    topicRelevanceScore, contentNotes, pronunciation, pronunciationDetails, grammar, disclaimer,
                    delivery, transcriptionProvider, scoringMethod, attemptId,
                    List.of(), List.of(), List.of(), null);
        }

        public SpeakingAssessment withAttemptId(String id) {
            return new SpeakingAssessment(status, transcript, contentBand, fluencyAndCoherence, lexicalResource,
                    grammaticalRangeAndAccuracy, topicRelevanceScore, contentNotes, pronunciation, pronunciationDetails,
                    grammar, disclaimer, delivery, transcriptionProvider, scoringMethod, id,
                    inlineGrammarHighlights, fillerHighlights, lexicalUpgrades, modelAnswer);
        }
    }
}
