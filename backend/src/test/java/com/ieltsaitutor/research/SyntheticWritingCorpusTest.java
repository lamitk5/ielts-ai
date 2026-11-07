package com.ieltsaitutor.research;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

class SyntheticWritingCorpusTest {
    @Test
    void corpusHasTwentyFourSyntheticEssaysSplitEvenly() {
        List<SyntheticEssay> essays = new SyntheticWritingCorpus().essays();
        assertEquals(24, essays.size());
        assertEquals(12, essays.stream().filter(essay -> "TASK_1".equals(essay.taskType())).count());
        assertEquals(12, essays.stream().filter(essay -> "TASK_2".equals(essay.taskType())).count());
        assertEquals(24, essays.stream().map(SyntheticEssay::id).distinct().count());
        assertTrue(essays.stream().allMatch(essay -> ResearchContract.SYNTHETIC_SOURCE.equals(essay.referenceSource())));

        Set<String> ids = new HashSet<>();
        for (int index = 1; index <= 24; index++) ids.add(String.format("W%02d", index));
        assertEquals(ids, essays.stream().map(SyntheticEssay::id).collect(java.util.stream.Collectors.toSet()));
    }

    @Test
    void eachEssayIsLongEnoughAndCriteriaStayNearTheOverallBand() {
        for (SyntheticEssay essay : new SyntheticWritingCorpus().essays()) {
            int words = essay.responseText().trim().split("\\s+").length;
            assertTrue(words >= 80, essay.id() + " has " + words + " words");
            String[] keys = "TASK_2".equals(essay.taskType())
                    ? ResearchContract.TASK2_CRITERIA
                    : ResearchContract.TASK1_CRITERIA;
            assertEquals(4, essay.referenceCriteria().size());
            for (String key : keys) {
                assertTrue(essay.referenceCriteria().containsKey(key), essay.id());
                assertTrue(Math.abs(essay.referenceCriteria().get(key) - essay.referenceOverall()) <= 1.0);
            }
        }
        List<Double> bands = new SyntheticWritingCorpus().essays().stream().map(SyntheticEssay::referenceOverall).toList();
        for (double band : new double[]{4.0, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0}) {
            assertTrue(bands.stream().filter(value -> value == band).count() >= 2, "missing " + band);
        }
    }
}
