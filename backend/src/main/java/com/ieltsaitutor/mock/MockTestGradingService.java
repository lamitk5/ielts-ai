package com.ieltsaitutor.mock;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.ieltsaitutor.results.LearnerResult;
import com.ieltsaitutor.results.LearnerResultService;
import com.ieltsaitutor.results.ResultStatus;
import com.ieltsaitutor.speaking.assessment.SpeakingContentScorer;
import com.ieltsaitutor.speaking.assessment.SpeakingGrammarAnalyzer;
import com.ieltsaitutor.writing.LocalWritingAssessor;
import com.ieltsaitutor.writing.WritingAssessment;

@Service
public class MockTestGradingService {

    private final MockTestService mockTestService;
    private final LearnerResultService learnerResultService;
    private final MockTestLocalDraftStore localDraftStore;
    private final LocalWritingAssessor localWritingAssessor;
    private final SpeakingGrammarAnalyzer grammarAnalyzer;

    public MockTestGradingService(
            MockTestService mockTestService,
            LearnerResultService learnerResultService) {
        this(mockTestService, learnerResultService, null, null, null);
    }

    @Autowired
    public MockTestGradingService(
            MockTestService mockTestService,
            @Autowired(required = false) LearnerResultService learnerResultService,
            @Autowired(required = false) MockTestLocalDraftStore localDraftStore,
            @Autowired(required = false) LocalWritingAssessor localWritingAssessor,
            @Autowired(required = false) SpeakingGrammarAnalyzer grammarAnalyzer) {
        this.mockTestService = Objects.requireNonNull(mockTestService, "mockTestService must not be null");
        this.learnerResultService = learnerResultService;
        this.localDraftStore = localDraftStore;
        this.localWritingAssessor = localWritingAssessor;
        this.grammarAnalyzer = grammarAnalyzer;
    }

    public MockTestResult getResult(UUID userId, UUID sessionId) {
        MockTestSession session = mockTestService.getSession(userId, sessionId);

        List<MockTestResult.MockTestSectionResult> sectionResults = new ArrayList<>();
        List<Double> validBands = new ArrayList<>();
        boolean hasProcessing = false;
        boolean hasReady = false;
        boolean hasFailed = false;

        for (MockTestSection section : session.sections()) {
            LearnerResult learnerResult = null;
            String statusMsg = null;

            if (section.submissionId() != null && learnerResultService != null) {
                try {
                    learnerResult = learnerResultService.get(userId, section.submissionId());
                    if (learnerResult.resultStatus() == ResultStatus.READY) {
                        hasReady = true;
                        Double band = extractBand(learnerResult);
                        if (band != null) {
                            validBands.add(band);
                        }
                    } else if (learnerResult.resultStatus() == ResultStatus.PROCESSING
                            || learnerResult.resultStatus() == ResultStatus.PARTIALLY_AVAILABLE) {
                        hasProcessing = true;
                    } else if (learnerResult.resultStatus() == ResultStatus.FAILED) {
                        hasFailed = true;
                    }
                } catch (Exception ex) {
                    statusMsg = "Không thể tải kết quả phần thi: " + ex.getMessage();
                    hasFailed = true;
                }
            } else if (localDraftStore != null) {
                Optional<Map<String, String>> draftOpt = localDraftStore.find(session.id(), section.sectionOrder());
                if (draftOpt.isPresent() || section.status() == MockTestSectionStatus.COMPLETED) {
                    learnerResult = gradeLocalMockSection(userId, session, section, draftOpt.orElse(Map.of()));
                    if (learnerResult != null && learnerResult.resultStatus() == ResultStatus.READY) {
                        hasReady = true;
                        Double band = extractBand(learnerResult);
                        if (band != null) {
                            validBands.add(band);
                        }
                    } else {
                        statusMsg = "Phần thi chưa có câu trả lời để chấm điểm.";
                    }
                } else if (section.status() == MockTestSectionStatus.NOT_STARTED) {
                    statusMsg = "Phần thi chưa hoàn thành";
                }
            } else if (section.status() == MockTestSectionStatus.NOT_STARTED) {
                statusMsg = "Phần thi chưa hoàn thành";
            }

            sectionResults.add(new MockTestResult.MockTestSectionResult(
                    section.sectionOrder(),
                    section.skill(),
                    section.practiceId(),
                    section.submissionId(),
                    section.status().name(),
                    learnerResult,
                    statusMsg
            ));
        }

        ResultStatus overallStatus;
        if (hasProcessing) {
            overallStatus = ResultStatus.PARTIALLY_AVAILABLE;
        } else if (hasReady && !hasFailed) {
            overallStatus = ResultStatus.READY;
        } else if (hasReady && hasFailed) {
            overallStatus = ResultStatus.PARTIALLY_AVAILABLE;
        } else if (hasFailed) {
            overallStatus = ResultStatus.FAILED;
        } else {
            overallStatus = ResultStatus.PARTIALLY_AVAILABLE;
        }

        Double overallBand = null;
        // Calculate estimated overall band ONLY if all sections in session have valid bands
        if (!session.sections().isEmpty() && validBands.size() == session.sections().size()) {
            double sum = 0.0;
            for (Double b : validBands) {
                sum += b;
            }
            double rawAvg = sum / validBands.size();
            overallBand = roundToIeltsBand(rawAvg);
        }

        Instant completedAt = session.completedAt() != null ? session.completedAt() : session.updatedAt();

        return new MockTestResult(
                session.id(),
                session.userId(),
                session.mockTestId(),
                session.mockTestVersion(),
                session.status().name(),
                overallStatus,
                overallBand,
                overallBand != null ? "Band ước lượng tổng thể" : null,
                MockTestResult.DEFAULT_AI_DISCLAIMER,
                completedAt,
                session.elapsedSeconds(),
                sectionResults
        );
    }

    private Double extractBand(LearnerResult lr) {
        if (lr == null) return null;
        if (lr.estimatedBand() != null) return lr.estimatedBand();
        if (lr.aiEvaluation() != null && lr.aiEvaluation().estimatedBand() != null) return lr.aiEvaluation().estimatedBand();
        if (lr.humanReview() != null && lr.humanReview().overallBand() != null) return lr.humanReview().overallBand();
        return null;
    }

    private LearnerResult gradeLocalMockSection(
            UUID userId,
            MockTestSession session,
            MockTestSection section,
            Map<String, String> answers) {
        String skill = section.skill() == null ? "" : section.skill().toUpperCase(Locale.ROOT);
        Instant now = session.completedAt() != null ? session.completedAt() : Instant.now();
        return switch (skill) {
            case "LISTENING" -> gradeSampleListening(section, answers, now, session.elapsedSeconds());
            case "READING" -> gradeSampleReading(section, answers, now, session.elapsedSeconds());
            case "WRITING" -> gradeLocalWriting(userId, section, answers, now, session.elapsedSeconds());
            case "SPEAKING" -> gradeLocalSpeaking(section, answers, now, session.elapsedSeconds());
            default -> null;
        };
    }

    private LearnerResult gradeSampleListening(MockTestSection section, Map<String, String> answers, Instant submittedAt, long elapsed) {
        if (allBlank(answers)) return null;
        int score = listeningCorrectCount(answers);
        double band = objectiveBand(score, 4);
        BigDecimal acc = BigDecimal.valueOf(score / 4.0).setScale(2, RoundingMode.HALF_UP);
        return new LearnerResult(
                section.id(), "LISTENING", section.practiceId(), section.practiceVersionId(),
                "GRADED", ResultStatus.READY, submittedAt, elapsed, score, 4, acc, band,
                "Band ước lượng", MockTestResult.DEFAULT_AI_DISCLAIMER, null, null,
                List.of(), List.of(), null, List.of(), null);
    }

    private LearnerResult gradeSampleReading(MockTestSection section, Map<String, String> answers, Instant submittedAt, long elapsed) {
        if (allBlank(answers)) return null;
        int score = 0;
        if ("true".equals(norm(answers.get("q1")))) score++;
        if ("false".equals(norm(answers.get("q2")))) score++;
        if ("true".equals(norm(answers.get("q3")))) score++;
        if ("not given".equals(norm(answers.get("q4")))) score++;
        double band = objectiveBand(score, 4);
        BigDecimal acc = BigDecimal.valueOf(score / 4.0).setScale(2, RoundingMode.HALF_UP);
        return new LearnerResult(
                section.id(), "READING", section.practiceId(), section.practiceVersionId(),
                "GRADED", ResultStatus.READY, submittedAt, elapsed, score, 4, acc, band,
                "Band ước lượng", MockTestResult.DEFAULT_AI_DISCLAIMER, null, null,
                List.of(), List.of(), null, List.of(), null);
    }

    private LearnerResult gradeLocalWriting(UUID userId, MockTestSection section, Map<String, String> answers, Instant submittedAt, long elapsed) {
        String essay = answers.getOrDefault("essay", "");
        if (essay == null || essay.isBlank()) {
            essay = answers.values().stream().filter(v -> v != null && !v.isBlank()).findFirst().orElse("");
        }
        if (essay == null || essay.trim().split("\\s+").length < 20) {
            return null;
        }
        LocalWritingAssessor assessor = localWritingAssessor != null ? localWritingAssessor : new LocalWritingAssessor(grammarAnalyzer);
        WritingAssessment assessed = assessor.assess(userId, "task-2-opinion-01", "TASK_2", essay);
        Double band = assessed.overallBandEstimate();
        if (band == null) return null;
        LearnerResult.EvaluationSummary eval = new LearnerResult.EvaluationSummary(
                UUID.randomUUID(), 1, band, assessed.criteria(), assessed.strengths(), assessed.issues(),
                assessed.suggestions(), assessed.suggestions(), "LOCAL_LANGUAGETOOL", "GRADED",
                LocalWritingAssessor.LOCAL_DISCLAIMER, submittedAt);
        return new LearnerResult(
                section.id(), "WRITING", section.practiceId(), section.practiceVersionId(),
                "GRADED", ResultStatus.READY, submittedAt, elapsed, null, null, null, band,
                "Band ước lượng", LocalWritingAssessor.LOCAL_DISCLAIMER, eval, null,
                List.of(), List.of(), null, List.of(), null);
    }

    private LearnerResult gradeLocalSpeaking(MockTestSection section, Map<String, String> answers, Instant submittedAt, long elapsed) {
        String transcript = answers.getOrDefault("transcript", "");
        if (transcript == null || transcript.isBlank()) {
            transcript = answers.values().stream().filter(v -> v != null && !v.isBlank()).findFirst().orElse("");
        }
        if (transcript == null || transcript.isBlank()) {
            return null;
        }
        SpeakingGrammarAnalyzer.GrammarReport grammar = grammarAnalyzer != null
                ? grammarAnalyzer.analyze(transcript) : null;
        SpeakingContentScorer.ContentScore scored = SpeakingContentScorer.score(
                "PART_2",
                "Describe an important decision you made in your academic or professional life.",
                transcript,
                null,
                grammar);
        Double band = scored.overall();
        if (band == null) return null;
        LearnerResult.SpeakingSummary summary = new LearnerResult.SpeakingSummary(
                section.id(), section.practiceId(), "PROCESSED",
                transcript, "local-mock-transcript", false);
        return new LearnerResult(
                section.id(), "SPEAKING", section.practiceId(), section.practiceVersionId(),
                "GRADED", ResultStatus.READY, submittedAt, elapsed, null, null, null, band,
                "Band ước lượng", SpeakingContentScorer.DISCLAIMER, null, null,
                List.of(), List.of(), summary, List.of(), null);
    }

    private static boolean allBlank(Map<String, String> answers) {
        return answers == null || answers.values().stream().allMatch(v -> v == null || v.isBlank());
    }

    private static double objectiveBand(int score, int total) {
        if (total <= 0) return 4.0;
        double ratio = score / (double) total;
        if (ratio >= 1.0) return 8.0;
        if (ratio >= 0.75) return 7.0;
        if (ratio >= 0.5) return 6.0;
        if (ratio >= 0.25) return 5.0;
        return 4.0;
    }

    static int listeningCorrectCount(Map<String, String> answers) {
        if (answers == null) return 0;
        int score = 0;
        if (bookingThursday(answers.get("q1"))) score++;
        String q2 = norm(answers.get("q2"));
        if (q2.equals("2") || q2.equals("two") || q2.equals("2:00") || q2.equals("two o'clock")
                || q2.equals("2 o'clock") || q2.equals("14:00")) score++;
        String q3 = norm(answers.get("q3"));
        if (q3.equals("2") || q3.equals("two") || q3.equals("level 2") || q3.equals("level two")) score++;
        if (studentCard(answers.get("q4"))) score++;
        return score;
    }

    private static boolean bookingThursday(String raw) {
        String text = norm(raw);
        if (!hasWord(text, "thursday")) return false;
        for (String word : text.split(" ")) {
            if (word.isEmpty()) continue;
            if (!word.equals("thursday") && !word.equals("the")
                    && !word.equals("twelfth") && !word.equals("afternoon")) {
                return false;
            }
        }
        return true;
    }

    private static boolean studentCard(String raw) {
        String text = norm(raw);
        String padded = " " + text + " ";
        String marker = " student card ";
        int at = padded.indexOf(marker);
        if (at < 0) return false;
        String rest = (padded.substring(0, at) + " " + padded.substring(at + marker.length())).trim();
        if (rest.isEmpty()) return true;
        for (String word : rest.split(" ")) {
            if (word.isEmpty()) continue;
            if (!word.equals("a") && !word.equals("an") && !word.equals("the")) return false;
        }
        return true;
    }

    private static boolean hasWord(String text, String word) {
        for (String part : text.split(" ")) {
            if (part.equals(word)) return true;
        }
        return false;
    }

    private static String norm(String raw) {
        if (raw == null) return "";
        return raw.trim().toLowerCase(Locale.ROOT)
                .replace('\u2019', '\'')
                .replace('\u2018', '\'')
                .replace('\u02bc', '\'')
                .replaceAll("\\s+", " ");
    }

    private double roundToIeltsBand(double raw) {
        // IELTS rounding: e.g. 6.25 -> 6.5, 6.75 -> 7.0, 6.125 -> 6.0
        double multiplied = raw * 2.0;
        double rounded = Math.round(multiplied) / 2.0;
        return BigDecimal.valueOf(rounded).setScale(1, RoundingMode.HALF_UP).doubleValue();
    }
}
