package com.ieltsaitutor.research;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class ResearchExperimentServiceTest {
    @Test
    void sampleRunComparesBothConditionsOnTheSyntheticCorpus() {
        ResearchExperimentService.ExperimentReport report = new ResearchExperimentService().run();
        assertEquals(ResearchExperimentService.SAMPLE_BANNER, report.banner());
        assertEquals(24, report.corpusSize());
        assertEquals(ResearchContract.SCORER_DETERMINISTIC_SAMPLE, report.scorerId());
        assertEquals(ResearchContract.SYNTHETIC_SOURCE, report.referenceSource());
        assertEquals(2, report.conditions().size());

        ResearchExperimentService.ConditionSummary llm = condition(report, ResearchContract.CONDITION_LLM);
        ResearchExperimentService.ConditionSummary rag = condition(report, ResearchContract.CONDITION_LLM_RAG);

        assertEquals(0, llm.scoresWithRetrievedChunks());
        assertEquals(DeterministicWritingScorer.GROUNDING_NOT_ENABLED, llm.groundingStatus());
        assertTrue(rag.scoresWithRetrievedChunks() > 0);
        assertEquals(DeterministicWritingScorer.GROUNDING_GROUNDED, rag.groundingStatus());

        assertEquals(ResearchContract.PROMPT_VERSION, llm.promptVersion());
        assertEquals(llm.promptVersion(), rag.promptVersion());
        assertEquals("sample-local", llm.modelId());
        assertEquals(llm.modelId(), rag.modelId());
        assertEquals(ResearchContract.ESTIMATE_DISCLAIMER, llm.disclaimer());
        assertEquals(ResearchContract.ESTIMATE_DISCLAIMER, rag.disclaimer());
        assertEquals(0.0, llm.consistencyRange());
        assertEquals(0.0, rag.consistencyRange());

        assertNotNull(llm.spearman());
        assertNotNull(llm.pearson());
        assertNotNull(llm.mae());
        assertNotNull(llm.rmse());
        assertNotNull(llm.quadraticWeightedKappa());
        assertNotNull(rag.spearman());
        assertNotNull(rag.pearson());
        assertNotNull(rag.mae());
        assertNotNull(rag.rmse());
        assertNotNull(rag.quadraticWeightedKappa());
        assertTrue(llm.meanFeedbackScore() >= 1 && llm.meanFeedbackScore() <= 5);
        assertTrue(rag.meanFeedbackScore() >= 1 && rag.meanFeedbackScore() <= 5);
    }

    private static ResearchExperimentService.ConditionSummary condition(
            ResearchExperimentService.ExperimentReport report, String name) {
        return report.conditions().stream()
                .filter(item -> name.equals(item.condition()))
                .findFirst()
                .orElseThrow();
    }
}
