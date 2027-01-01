package com.ieltsaitutor.writing;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.ieltsaitutor.speaking.assessment.SpeakingGrammarAnalyzer;

class WritingDeepFeedbackTest {

    @Test
    void localWritingAssessorReturnsInlineHighlightsLexicalUpgradesAndTask2Band8Sample() {
        SpeakingGrammarAnalyzer analyzer = new SpeakingGrammarAnalyzer();
        LocalWritingAssessor assessor = new LocalWritingAssessor(analyzer);

        String essay = "Nowadays people discuss about climate change because it is a big problem with a lot of informations. "
                + "Many people think that renewable energy is very good and much more better than coal, which depends of government subsidies. "
                + "In conclusion, young people should protect the environment for our future.";

        WritingAssessment result = assessor.assess(UUID.randomUUID(), "task-2-environment-01", "TASK_2", essay);

        assertThat(result.status()).isEqualTo("ANSWERED");
        assertThat(result.overallBandEstimate()).isNotNull();
        assertThat(result.inlineIssues()).isNotEmpty();

        // Verify all inline issue offsets are strictly sorted, non-overlapping, and match essay slices
        int prevEnd = -1;
        for (WritingInlineIssue issue : result.inlineIssues()) {
            assertThat(issue.fromPos()).isGreaterThanOrEqualTo(0);
            assertThat(issue.toPos()).isGreaterThan(issue.fromPos());
            assertThat(issue.toPos()).isLessThanOrEqualTo(essay.length());
            assertThat(issue.fromPos()).isGreaterThanOrEqualTo(prevEnd);
            assertThat(essay.substring(issue.fromPos(), issue.toPos())).isEqualTo(issue.matchedText());
            prevEnd = issue.toPos();
        }
        assertThat(result.inlineIssues()).anyMatch(i -> i.matchedText().toLowerCase().contains("discuss about")
                || i.matchedText().toLowerCase().contains("informations")
                || i.matchedText().toLowerCase().contains("depends of"));

        assertThat(result.lexicalUpgrades()).hasSizeGreaterThanOrEqualTo(3);
        assertThat(result.lexicalUpgrades()).anyMatch(u -> u.original().equalsIgnoreCase("very good"));
        assertThat(result.lexicalUpgrades()).anyMatch(u -> u.original().equalsIgnoreCase("big problem"));

        assertThat(result.band8Sample()).isNotNull();
        assertThat(result.band8Sample().bandLabel()).isEqualTo("Tham khảo Band 8.0");
        assertThat(result.band8Sample().essay()).isNotBlank();
        assertThat(result.band8Sample().keyTakeaways()).hasSizeGreaterThanOrEqualTo(3);
    }

    @Test
    void cleanAcademicTask1EssayStillGetsTopicCollocationsAndTask1Sample() {
        LocalWritingAssessor assessor = new LocalWritingAssessor(new SpeakingGrammarAnalyzer());
        String essay = "The bar chart illustrates shifts in household electricity consumption across four European nations between 2005 and 2020. "
                + "Overall, renewable power generation rose substantially throughout the surveyed period, whereas coal-based output declined steadily in every country. "
                + "By 2020, wind and solar capacity accounted for nearly half of total supply across northern regions.";

        WritingAssessment result = assessor.assess(UUID.randomUUID(), "task-1-academic-01", "TASK_1", essay);

        assertThat(result.lexicalUpgrades()).hasSizeGreaterThanOrEqualTo(3);
        assertThat(result.band8Sample()).isNotNull();
        assertThat(result.band8Sample().title()).contains("Task 1");
        assertThat(result.band8Sample().bandLabel()).isEqualTo("Tham khảo Band 8.0");
    }
}
