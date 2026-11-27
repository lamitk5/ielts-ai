package com.ieltsaitutor.paper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

class ExamIntakeTest {
    @Test
    void rejectsChatThatIsNotAnExam() {
        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> ExamIntake.requireExam("ok bạn ơi đi ăn cơm không nha"));
        assertTrue(error.getMessage().startsWith("Từ chối tiếp nhận"));
    }

    @Test
    void acceptsAReadingPassage() {
        ExamIntake.requireExam("""
                The campus library opens on Thursday at nine o'clock.
                Students must bring a student card before they enter the quiet room.
                The reading room is beside the language lab.
                """);
    }

    @Test
    void bankKeepsTheContributorAndRejectsANonExam() {
        ContributedPaperBank bank = new ContributedPaperBank();
        GeneratedPaper paper = new UserPaperService(null, null).fromText("reading", """
                The campus library opens on Thursday at nine o'clock.
                Students must bring a student card before they enter the quiet room.
                The reading room is beside the language lab.
                """);
        ContributedPaper saved = bank.admit(paper, "user-1", "Lâm");

        assertEquals("Lâm", saved.contributorName());
        assertEquals(1, bank.all().size());
        assertEquals(saved.id(), bank.find(saved.id()).id());

        GeneratedPaper fake = new GeneratedPaper("USER_TEXT", "DETERMINISTIC_SAMPLE", "x",
                new PaperExam("reading", "bad", "READING", "Reading", 60, "x",
                        new PaperIntro("Hello", "note", null, List.of("Hello friend"), null),
                        List.of(new PaperQuestion("q1", "Hi?", false, "Hello", "includes", List.of("hello"), "Hello", "x", null))));
        assertThrows(IllegalArgumentException.class, () -> bank.admit(fake, "user-1", "Lâm"));
    }
}
