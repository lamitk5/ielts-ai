package com.ieltsaitutor.learning.plan;

public record StudyPlanTask(
        String id,
        String title,
        String skill,
        String frequency,
        int durationMinutes,
        String route,
        String actionLabel) {
}
