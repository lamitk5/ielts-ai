package com.ieltsaitutor.research;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class ResearchMetricsTest {
    @Test
    void emptyOrSingleInputsDoNotThrow() {
        assertNull(ResearchMetrics.pearson(new double[]{}, new double[]{}));
        assertNull(ResearchMetrics.pearson(new double[]{1}, new double[]{1}));
        assertNull(ResearchMetrics.spearman(new double[]{}, new double[]{}));
        assertNull(ResearchMetrics.spearman(new double[]{4}, new double[]{6}));
        assertNull(ResearchMetrics.quadraticWeightedKappa(new double[]{}, new double[]{}));
        assertNull(ResearchMetrics.pearson(null, new double[]{1, 2}));
        assertNull(ResearchMetrics.mae(new double[]{1}, new double[]{1, 2}));

        assertEquals(0.0, ResearchMetrics.mae(new double[]{}, new double[]{}));
        assertEquals(0.0, ResearchMetrics.rmse(new double[]{}, new double[]{}));
        assertEquals(1.0, ResearchMetrics.mae(new double[]{4}, new double[]{5}));
        assertEquals(1.0, ResearchMetrics.quadraticWeightedKappa(new double[]{6.0}, new double[]{6.0}));
        assertEquals(0.0, ResearchMetrics.quadraticWeightedKappa(new double[]{6.0}, new double[]{7.0}));
    }

    @Test
    void maeOfErrorsOneAndThreeIsTwo() {
        assertEquals(2.0, ResearchMetrics.mae(new double[]{5.0, 4.0}, new double[]{6.0, 7.0}));
        assertEquals(Math.sqrt(5.0), ResearchMetrics.rmse(new double[]{0, 0}, new double[]{1, 3}));
    }

    @Test
    void identicalRankingsProduceSpearmanOfOne() {
        assertEquals(1.0, ResearchMetrics.spearman(new double[]{1, 2, 3}, new double[]{4, 5, 6}));
        assertEquals(1.0, ResearchMetrics.spearman(new double[]{5, 5, 5}, new double[]{9, 9, 9}));
        assertEquals(1.0, ResearchMetrics.spearman(new double[]{1, 2, 2, 4}, new double[]{3, 8, 8, 10}));
        assertEquals(-1.0, ResearchMetrics.spearman(new double[]{1, 2, 3}, new double[]{3, 2, 1}));
    }

    @Test
    void averageTiesChangeTheRankCorrelation() {
        double expected = 1.5 / Math.sqrt(3.0);
        assertEquals(expected, ResearchMetrics.spearman(new double[]{1, 2, 3}, new double[]{1, 2, 2}), 1e-9);
        assertEquals(1.5, ResearchMetrics.averageRanks(new double[]{5, 1, 1})[1]);
        assertEquals(3.0, ResearchMetrics.averageRanks(new double[]{5, 1, 1})[0]);
    }

    @Test
    void pearsonMatchesAKnownSeries() {
        assertEquals(1.0, ResearchMetrics.pearson(new double[]{1, 2, 3, 4}, new double[]{2, 4, 6, 8}));
        assertEquals(-1.0, ResearchMetrics.pearson(new double[]{1, 2, 3}, new double[]{3, 2, 1}));
        assertNull(ResearchMetrics.pearson(new double[]{2, 2, 2}, new double[]{1, 2, 3}));
    }

    @Test
    void perfectAgreementKappaIsOneAndScoresAreRoundedToHalves() {
        double[] bands = {4.0, 5.5, 6.0, 7.5, 8.0};
        assertEquals(1.0, ResearchMetrics.quadraticWeightedKappa(bands, bands.clone()));
        double[] left = {4.1, 5.1, 6.6, 7.1, 8.1};
        double[] right = {4.2, 4.9, 6.7, 7.2, 7.9};
        assertEquals(1.0, ResearchMetrics.quadraticWeightedKappa(left, right));
        assertTrue(ResearchMetrics.quadraticWeightedKappa(new double[]{1, 2, 3, 4}, new double[]{7, 8, 9, 6}) < 0.5);
        assertEquals(8, ResearchMetrics.bandBin(4.1));
        assertEquals(8, ResearchMetrics.bandBin(4.2));
        assertEquals(0, ResearchMetrics.bandBin(-2));
        assertEquals(18, ResearchMetrics.bandBin(9.4));
    }
}
