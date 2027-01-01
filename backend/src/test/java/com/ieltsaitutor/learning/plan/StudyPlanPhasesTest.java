package com.ieltsaitutor.learning.plan;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.ieltsaitutor.learning.intelligence.EvidenceState;
import com.ieltsaitutor.learning.intelligence.Skill;
import com.ieltsaitutor.learning.intelligence.StudentSkillProfile;
import com.ieltsaitutor.onboarding.OnboardingState;
import com.ieltsaitutor.profile.LearnerProfile;

class StudyPlanPhasesTest {

    @Test
    void brandNewLearnerGetsRealisticStarterRoadmapWithThreePhases() {
        UUID userId = UUID.randomUUID();
        Instant now = Instant.parse("2026-12-17T00:00:00Z");
        LearnerProfile guest = new LearnerProfile(userId, "guest@ielts.local", "Khách", null, "CUSTOMER",
                null, null, null, null, null, null, OnboardingState.NOT_STARTED, 0L, now, now);

        StudyPlan plan = new StudyPlanService().buildForLearner(
                guest, List.of(), List.of(), 0, LocalDate.of(2026, 12, 17), null, null);

        assertThat(plan.currentEstimatedBand()).isNull();
        assertThat(plan.targetBand()).isEqualTo(7.0);
        assertThat(plan.daysRemaining()).isEqualTo(84L);
        assertThat(plan.bandGap()).isEqualTo(1.5);
        assertThat(plan.dailyMinutes()).isEqualTo(45);
        assertThat(plan.needsCalibration()).isTrue();
        assertThat(plan.weakestSkill()).isEqualTo("READING");
        assertThat(plan.summary()).contains("5.5").contains("7.0");
        assertThat(plan.recommendations()).isNotEmpty();
        assertThat(plan.recommendations()).allSatisfy(r -> assertThat(r.reason()).doesNotContain("Recommended because"));
        assertThat(plan.phases()).hasSize(3);
        assertThat(plan.phases().get(0).weekRange()).isEqualTo("Tuần 1–4");
        assertThat(plan.phases().get(0).tasks()).anyMatch(t -> "/diagnostic".equals(t.route()));
        assertThat(plan.phases().get(2).bandTarget()).isEqualTo(7.0);
        assertThat(plan.phases().get(2).tasks()).anyMatch(t -> "/mock-tests".equals(t.route()));
    }

    @Test
    void diagnosedLearnerGetsTailoredBandRaisingRoadmap() {
        UUID userId = UUID.randomUUID();
        Instant now = Instant.parse("2026-12-17T00:00:00Z");
        LearnerProfile profile = new LearnerProfile(userId, "learner@ielts.local", "Minh", null, "CUSTOMER",
                7.5, LocalDate.of(2027, 3, 11), Skill.WRITING, 60, 5, "INTERMEDIATE",
                OnboardingState.COMPLETED, 2L, now, now);
        List<StudentSkillProfile> skills = List.of(
                new StudentSkillProfile(userId, Skill.READING, 1, 3, 1.0, 8.5, EvidenceState.OBSERVATION, "STABLE", 3, 0, now, now),
                new StudentSkillProfile(userId, Skill.LISTENING, 1, 3, 0.67, 6.5, EvidenceState.OBSERVATION, "STABLE", 2, 1, now, now),
                new StudentSkillProfile(userId, Skill.WRITING, 1, 3, 0.33, 5.0, EvidenceState.OBSERVATION, "STABLE", 1, 2, now, now));

        StudyPlan plan = new StudyPlanService().buildForLearner(
                profile, skills, List.of(), 6, LocalDate.of(2026, 12, 17), 6.5, "WRITING");

        assertThat(plan.currentEstimatedBand()).isEqualTo(6.5);
        assertThat(plan.targetBand()).isEqualTo(7.5);
        assertThat(plan.bandGap()).isEqualTo(1.0);
        assertThat(plan.dailyMinutes()).isEqualTo(60);
        assertThat(plan.weakestSkill()).isEqualTo("WRITING");
        assertThat(plan.needsCalibration()).isFalse();
        assertThat(plan.phases()).hasSize(3);
        assertThat(plan.phases().get(0).focusSkills()).contains("WRITING", "VOCABULARY");
        assertThat(plan.phases().get(0).tasks()).anyMatch(t -> "/practice/writing".equals(t.route()));
        assertThat(plan.recommendations()).anyMatch(r -> "VOCABULARY".equals(r.skill()));
    }
}
