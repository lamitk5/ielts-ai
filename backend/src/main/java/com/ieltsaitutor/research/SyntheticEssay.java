package com.ieltsaitutor.research;

import java.util.Map;

/** One anonymised synthetic writing script. {@code referenceSource} is never a lecturer judgement. */
public record SyntheticEssay(
        String id,
        String taskType,
        String prompt,
        String responseText,
        double referenceOverall,
        Map<String, Double> referenceCriteria,
        String referenceSource) {
}
