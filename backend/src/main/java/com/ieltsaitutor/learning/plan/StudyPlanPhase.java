package com.ieltsaitutor.learning.plan;

import java.util.List;

public record StudyPlanPhase(
        int phaseNumber,
        String title,
        String weekRange,
        double bandTarget,
        String objective,
        List<String> focusSkills,
        List<StudyPlanTask> tasks) {
    public StudyPlanPhase {
        focusSkills = focusSkills == null ? List.of() : List.copyOf(focusSkills);
        tasks = tasks == null ? List.of() : List.copyOf(tasks);
    }
}
