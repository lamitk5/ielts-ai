package com.ieltsaitutor.paper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import com.ieltsaitutor.ai.model.AiChatCommand;
import com.ieltsaitutor.ai.model.AiChatResult;
import com.ieltsaitutor.ai.provider.AiProvider;

class UserPaperServiceTest {
    private static final String SOURCE = """
            The campus library opens on Thursday at nine o'clock.
            Students must bring a student card before they enter the quiet room.
            The reading room is beside the language lab.
            """;

    @Test
    void textPaperUsesWordsFromTheLearnersMaterial() {
        GeneratedPaper paper = new UserPaperService(null, null).fromText("reading", SOURCE);

        assertEquals(UserPaperService.SOURCE_TEXT, paper.sourceKind());
        assertEquals(UserPaperService.GENERATOR_SAMPLE, paper.generator());
        assertTrue(paper.exam().questions().size() >= 2);
        for (PaperQuestion question : paper.exam().questions()) {
            assertTrue(SOURCE.contains(question.span()), question.span());
        }
    }

    @Test
    void shortTextIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> new UserPaperService(null, null).fromText("listening", "Too short"));
    }

    @Test
    void modelJsonIsKeptWhenSpansExist() {
        AiProvider provider = new AiProvider() {
            @Override
            public AiChatResult chat(AiChatCommand command) {
                return AiChatResult.answered("""
                        {"heading":"Library","sourceText":"%s","questions":[{"id":"q1","prompt":"Which day?","span":"Thursday","answer":"Thursday","accept":["thursday"],"point":"Ngày mở cửa."}]}
                        """.formatted(SOURCE.replace("\n", " ")));
            }
        };
        GeneratedPaper paper = new UserPaperService(provider, null).fromText("listening", SOURCE);

        assertEquals(UserPaperService.GENERATOR_LLM, paper.generator());
        assertEquals("Thursday", paper.exam().questions().get(0).span());
    }

    @Test
    void imageWithoutVisionDoesNotInventText() {
        AiProvider provider = command -> {
            throw new IllegalStateException("vision missing");
        };
        PaperVisionUnavailable error = assertThrows(PaperVisionUnavailable.class,
                () -> new UserPaperService(provider, null).fromImage("reading", "note.png", "image/png", new byte[] {1, 2, 3}));
        assertTrue(error.getMessage().contains("ảnh"));
    }

    @Test
    void clozeSkipsShortHeadingLabelsLikeQuestions() {
        String withLabel = "Campus Library Guide\nQuestions:\n" + SOURCE;
        GeneratedPaper paper = new UserPaperService(null, null, true).fromText("reading", withLabel);
        assertTrue(paper.exam().questions().stream().noneMatch(q -> "Questions".equalsIgnoreCase(q.answer())));
    }
}
