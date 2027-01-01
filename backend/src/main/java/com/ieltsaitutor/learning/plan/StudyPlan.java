package com.ieltsaitutor.learning.plan;

import java.time.LocalDate;
import java.util.List;

public record StudyPlan(
        Double currentEstimatedBand,
        Double targetBand,
        LocalDate examDate,
        long daysRemaining,
        List<StudyPlanRecommendation> recommendations,
        Double bandGap,
        int dailyMinutes,
        String weakestSkill,
        boolean needsCalibration,
        String summary,
        List<StudyPlanPhase> phases) {

    public StudyPlan {
        recommendations = recommendations == null ? List.of() : List.copyOf(recommendations);
        phases = phases == null ? List.of() : List.copyOf(phases);
        dailyMinutes = dailyMinutes <= 0 ? 45 : dailyMinutes;
        summary = summary == null ? "" : summary;
    }

    public StudyPlan(Double currentEstimatedBand, Double targetBand, LocalDate examDate,
            long daysRemaining, List<StudyPlanRecommendation> recommendations) {
        this(currentEstimatedBand, targetBand, examDate, daysRemaining, recommendations,
                null, 45, null, currentEstimatedBand == null, "", List.of());
    }
}
