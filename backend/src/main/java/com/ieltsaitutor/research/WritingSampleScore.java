package com.ieltsaitutor.research;

import java.util.List;
import java.util.Map;

public record WritingSampleScore(
        String essayId,
        String condition,
        String scorerId,
        String modelId,
        String promptVersion,
        double overallBand,
        Map<String, CriterionScore> criteria,
        List<String> strengths,
        List<String> issues,
        List<String> suggestions,
        String groundingStatus,
        List<String> retrievedChunkIds,
        String disclaimer) {
}
