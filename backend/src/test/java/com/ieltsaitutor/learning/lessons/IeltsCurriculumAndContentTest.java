package com.ieltsaitutor.learning.lessons;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.ieltsaitutor.practice.PracticeCatalogSeeder;
import com.ieltsaitutor.practice.SyntheticPracticeCatalog;
import com.ieltsaitutor.practice.repository.DatabasePracticeCatalogStore;
import com.ieltsaitutor.rag.cli.RagManifest;
import com.ieltsaitutor.rag.cli.RagManifestParser;
import com.ieltsaitutor.speaking.SpeakingPromptBank;
import com.ieltsaitutor.writing.WritingTaskBank;

class IeltsCurriculumAndContentTest {

    @Test
    void lessonCatalogCoversAllFourSkillsWithFourLessonsEach() {
        IeltsLessonCatalog catalog = new IeltsLessonCatalog();
        IeltsLessonCatalog.CurriculumResponse all = catalog.getCurriculum(null);

        assertEquals(4, all.examOverviews().size());
        assertEquals(16, all.lessons().size());
        assertEquals(15, all.officialReferences().size());
        assertTrue(all.officialReferences().stream().allMatch(ref -> ref.url().startsWith("https://")));
        assertTrue(all.contentProvenanceNote().contains("IELTS.org"));
        for (String skill : List.of("LISTENING", "READING", "WRITING", "SPEAKING")) {
            IeltsLessonCatalog.CurriculumResponse filtered = catalog.getCurriculum(skill);
            assertEquals(1, filtered.examOverviews().size());
            assertEquals(4, filtered.lessons().size());
        }
    }

    @Test
    void practiceSeederPopulatesStandardReadingAndListeningSetsIntoCatalog() {
        DatabasePracticeCatalogStore store = new DatabasePracticeCatalogStore();
        new PracticeCatalogSeeder(store).seed();
        SyntheticPracticeCatalog catalog = new SyntheticPracticeCatalog(store);

        assertEquals(7, catalog.sets("reading").size());
        assertEquals(7, catalog.sets("listening").size());
    }

    @Test
    void writingAndSpeakingBanksCoverAllOfficialSubtypes() {
        assertEquals(14, WritingTaskBank.all().size());
        assertEquals(7, WritingTaskBank.all().stream().filter(t -> "TASK_1".equals(t.taskType())).count());
        assertEquals(7, WritingTaskBank.all().stream().filter(t -> "TASK_2".equals(t.taskType())).count());

        assertEquals(30, SpeakingPromptBank.all().size());
        assertEquals(10, SpeakingPromptBank.all().stream().filter(p -> "PART_1".equals(p.part())).count());
        assertEquals(10, SpeakingPromptBank.all().stream().filter(p -> "PART_2".equals(p.part())).count());
        assertEquals(10, SpeakingPromptBank.all().stream().filter(p -> "PART_3".equals(p.part())).count());
    }

    @Test
    void ragManifestIncludesAllFourSkillCurriculumGuides() {
        Path root = Files.isDirectory(Path.of("rag-data/files"))
                ? Path.of("rag-data/files")
                : Path.of("backend/rag-data/files");
        Path manifest = Files.isRegularFile(Path.of("rag-data/manifest.yml"))
                ? Path.of("rag-data/manifest.yml")
                : Path.of("backend/rag-data/manifest.yml");

        RagManifest parsed = new RagManifestParser(root).parse(manifest);
        assertEquals(5, parsed.sources().size());
        assertTrue(parsed.sources().stream().allMatch(entry -> Files.isRegularFile(entry.file())));
    }
}
