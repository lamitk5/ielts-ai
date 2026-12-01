package com.ieltsaitutor.speaking;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;

class SpeakingPromptBankTest {
    @Test
    void bankHasTenPromptsInEachPartWithUniqueIds() {
        List<SpeakingPrompt> prompts = SpeakingPromptBank.all();
        assertEquals(30, prompts.size());
        assertEquals(30, prompts.stream().map(SpeakingPrompt::id).collect(Collectors.toSet()).size());
        assertEquals(10, count(prompts, "PART_1"));
        assertEquals(10, count(prompts, "PART_2"));
        assertEquals(10, count(prompts, "PART_3"));
        assertTrue(prompts.stream().filter(prompt -> "PART_2".equals(prompt.part()))
                .allMatch(prompt -> prompt.prompt().contains("You should say")));
        assertTrue(SpeakingPromptBank.find("speaking-p2-06").isPresent());
        assertTrue(SpeakingPromptBank.find("speaking-missing").isEmpty());
        assertEquals(Set.of("PART_1", "PART_2", "PART_3"),
                prompts.stream().map(SpeakingPrompt::part).collect(Collectors.toSet()));
    }

    private static long count(List<SpeakingPrompt> prompts, String part) {
        return prompts.stream().filter(prompt -> part.equals(prompt.part())).count();
    }
}
