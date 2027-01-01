package com.ieltsaitutor.practice.khode;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;

import com.ieltsaitutor.practice.PracticeSet;
import com.ieltsaitutor.practice.repository.DatabasePracticeCatalogStore;
import com.ieltsaitutor.speaking.SpeakingPrompt;
import com.ieltsaitutor.writing.WritingTask;

class KhoDeCatalogServiceTest {

    @Test
    void loadsLocalKhoDeAcrossAllFourSkillsWhenPresent() {
        Assumptions.assumeTrue(
                Files.isDirectory(Path.of("kho-de")) || Files.isDirectory(Path.of("../kho-de")),
                "kho-de directory not present on disk");

        DatabasePracticeCatalogStore store = new DatabasePracticeCatalogStore();
        KhoDeCatalogService service = new KhoDeCatalogService(store, "");
        service.seedIntoCatalog();

        List<PracticeSet> listening = store.findBySkill("listening");
        assertTrue(listening.size() >= 10, "Expected >= 10 Listening sets from kho-de, got " + listening.size());
        assertTrue(listening.stream().allMatch(s -> s.audioUrl() != null && s.audioUrl().startsWith("/api/practice/kho-de/media/")));
        long bbcCount = listening.stream().filter(s -> s.id().startsWith("khode-bbc-")).count();
        assertTrue(bbcCount >= 7,
                "Expected >= 7 BBC 6 Minute English sets, got " + bbcCount);
        assertTrue(listening.stream()
                .filter(s -> s.id().startsWith("khode-bbc-"))
                .allMatch(s -> s.questions().size() == 6),
                "Each BBC worksheet should have 6 questions");
        PracticeSet microplastics = store.findById("khode-bbc-bbc-6minuteenglish-test2-microplastics-2026-11-19").orElseThrow();
        assertTrue(microplastics.questions().get(5).options().get(2).endsWith("two or more things"),
                "Option C of Q6 must not leak episode title: " + microplastics.questions().get(5).options().get(2));
        PracticeSet sleep = store.findById("khode-bbc-bbc-6minuteenglish-test6-sleep-2026-10-22").orElseThrow();
        assertTrue(sleep.title().contains("night's sleep?"));
        assertTrue(sleep.questions().get(5).options().get(2).equals("magic bullet"),
                "Sleep Q6 opt C was: " + sleep.questions().get(5).options().get(2));

        List<PracticeSet> reading = store.findBySkill("reading");
        assertTrue(reading.size() >= 5, "Expected >= 5 Reading sets from kho-de, got " + reading.size());
        PracticeSet rags = store.findById("khode-reading-academic-2025-p1").orElseThrow();
        assertFalse(rags.passage().paragraphs().isEmpty());
        assertTrue(rags.passage().paragraphs().stream().anyMatch(p -> p.text().contains("ragworm")));

        List<WritingTask> writing = service.writingTasks();
        assertTrue(writing.size() >= 8, "Expected >= 8 Writing tasks from kho-de");
        assertTrue(writing.stream().anyMatch(t -> t.id().equals("task-2-khode-science-gov-2024") && t.referencePdfUrl() != null));

        List<SpeakingPrompt> speaking = service.speakingPrompts();
        assertTrue(speaking.size() > 100, "Expected > 100 Speaking 2026 prompts, got " + speaking.size());
        assertTrue(speaking.stream().anyMatch(p -> "PART_1".equals(p.part())));
        assertTrue(speaking.stream().anyMatch(p -> "PART_2".equals(p.part()) && p.prompt().contains("local news")));
        assertTrue(speaking.stream().anyMatch(p -> "PART_3".equals(p.part())));
    }
}
