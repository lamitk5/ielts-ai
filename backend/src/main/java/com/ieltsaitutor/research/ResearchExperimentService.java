package com.ieltsaitutor.research;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

/**
 * Runs the deterministic sample twice, once without retrieval and once with the rubric notes.
 * Nothing here is a lecturer study or a live language model.
 */
@Service
public class ResearchExperimentService {
    public static final String SAMPLE_BANNER =
            "Kết quả mẫu trên bộ chấm tất định. Không phải kết luận thí nghiệm với giảng viên hay LLM thật.";
    private static final int REPEATS = 3;

    private final SyntheticWritingCorpus corpus;
    private final DeterministicWritingScorer scorer;
    private final FeedbackRubric rubric;

    public ResearchExperimentService() {
        this.corpus = new SyntheticWritingCorpus();
        this.scorer = new DeterministicWritingScorer();
        this.rubric = new FeedbackRubric();
    }

    public ExperimentReport run() {
        List<SyntheticEssay> essays = corpus.essays();
        List<ConditionSummary> conditions = new ArrayList<>();
        for (String condition : List.of(ResearchContract.CONDITION_LLM, ResearchContract.CONDITION_LLM_RAG)) {
            conditions.add(summarise(essays, condition));
        }
        return new ExperimentReport(
                SAMPLE_BANNER,
                essays.size(),
                ResearchContract.SCORER_DETERMINISTIC_SAMPLE,
                ResearchContract.SYNTHETIC_SOURCE,
                List.copyOf(conditions));
    }

    private ConditionSummary summarise(List<SyntheticEssay> essays, String condition) {
        int count = essays.size();
        double[] predicted = new double[count];
        double[] reference = new double[count];
        double feedbackTotal = 0;
        int withChunks = 0;
        String grounding = null;
        String promptVersion = null;
        String modelId = null;
        String scorerId = null;
        String disclaimer = null;
        double consistency = 0;
        for (int index = 0; index < count; index++) {
            SyntheticEssay essay = essays.get(index);
            double low = Double.POSITIVE_INFINITY;
            double high = Double.NEGATIVE_INFINITY;
            WritingSampleScore first = null;
            for (int run = 0; run < REPEATS; run++) {
                WritingSampleScore score = scorer.score(essay, condition);
                low = Math.min(low, score.overallBand());
                high = Math.max(high, score.overallBand());
                if (run == 0) first = score;
            }
            consistency = Math.max(consistency, high - low);
            predicted[index] = first.overallBand();
            reference[index] = essay.referenceOverall();
            feedbackTotal += rubric.rate(first).feedbackScore();
            if (!first.retrievedChunkIds().isEmpty()) withChunks++;
            grounding = grounding == null || grounding.equals(first.groundingStatus()) ? first.groundingStatus() : "MIXED";
            promptVersion = first.promptVersion();
            modelId = first.modelId();
            scorerId = first.scorerId();
            disclaimer = first.disclaimer();
        }
        return new ConditionSummary(
                condition,
                promptVersion,
                modelId,
                scorerId,
                disclaimer,
                grounding,
                withChunks,
                ResearchMetrics.spearman(predicted, reference),
                ResearchMetrics.pearson(predicted, reference),
                ResearchMetrics.mae(predicted, reference),
                ResearchMetrics.rmse(predicted, reference),
                ResearchMetrics.quadraticWeightedKappa(predicted, reference),
                count == 0 ? 0 : feedbackTotal / count,
                consistency,
                count);
    }

    public record ExperimentReport(
            String banner,
            int corpusSize,
            String scorerId,
            String referenceSource,
            List<ConditionSummary> conditions) {}

    public record ConditionSummary(
            String condition,
            String promptVersion,
            String modelId,
            String scorerId,
            String disclaimer,
            String groundingStatus,
            int scoresWithRetrievedChunks,
            Double spearman,
            Double pearson,
            Double mae,
            Double rmse,
            Double quadraticWeightedKappa,
            double meanFeedbackScore,
            double consistencyRange,
            int essayCount) {}
}
