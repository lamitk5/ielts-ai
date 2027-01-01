package com.ieltsaitutor.paper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;

@Service
public class ContributedPaperBank {
    static final int MAX_BANK_PAPERS = 200;
    static final int MAX_SOURCE_CHARS = 25_000;
    static final int MAX_QUESTIONS = 10;

    private final List<ContributedPaper> papers = new CopyOnWriteArrayList<>();
    private final Path storageFile;
    private final ObjectMapper mapper;

    public ContributedPaperBank() {
        this((Path) null);
    }

    @Autowired
    public ContributedPaperBank(
            @Value("${paper.bank.storage-file:.runtime/contributed-papers.json}") String storagePath) {
        this(storagePath == null || storagePath.isBlank() ? null : Path.of(storagePath));
    }

    ContributedPaperBank(Path storageFile) {
        this.storageFile = storageFile;
        this.mapper = new ObjectMapper()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        loadFromDisk();
    }

    public ContributedPaper admit(GeneratedPaper paper, String contributorId, String contributorName) {
        if (paper == null || paper.exam() == null) {
            throw new IllegalArgumentException(ExamIntake.REJECTION);
        }
        String source = sourceOf(paper);
        if (source.length() > MAX_SOURCE_CHARS) {
            throw new IllegalArgumentException("Nội dung đề vượt quá giới hạn 25.000 ký tự.");
        }
        ExamIntake.requireExam(source);
        if (paper.exam().questions() == null || paper.exam().questions().isEmpty()
                || paper.exam().questions().size() > MAX_QUESTIONS) {
            throw new IllegalArgumentException(ExamIntake.REJECTION);
        }
        for (PaperQuestion question : paper.exam().questions()) {
            if (question.span() != null && !question.span().isBlank() && !source.contains(question.span())) {
                throw new IllegalArgumentException(ExamIntake.REJECTION);
            }
            if (question.prompt() == null || question.prompt().isBlank() || question.answer() == null || question.answer().isBlank()) {
                throw new IllegalArgumentException(ExamIntake.REJECTION);
            }
        }
        if (papers.size() >= MAX_BANK_PAPERS) {
            papers.remove(0);
        }
        String name = contributorName == null || contributorName.isBlank() ? "Người học" : contributorName.trim();
        if (name.length() > 60) name = name.substring(0, 60);
        String id = contributorId == null || contributorId.isBlank() ? "anonymous" : contributorId;
        ContributedPaper saved = new ContributedPaper(UUID.randomUUID().toString(), id, name, paper, Instant.now());
        papers.add(saved);
        persistToDisk();
        return saved;
    }

    public List<ContributedPaper> all() {
        return List.copyOf(papers);
    }

    public ContributedPaper find(String id) {
        return papers.stream().filter(paper -> paper.id().equals(id)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy đề đã được nhận."));
    }

    private void loadFromDisk() {
        if (storageFile == null || !Files.isRegularFile(storageFile)) return;
        try {
            List<ContributedPaper> loaded = mapper.readValue(storageFile.toFile(), new TypeReference<>() {});
            if (loaded != null) papers.addAll(loaded);
        } catch (IOException ignored) {
            // Start cleanly if existing cache file cannot be parsed.
        }
    }

    private synchronized void persistToDisk() {
        if (storageFile == null) return;
        try {
            if (storageFile.getParent() != null) {
                Files.createDirectories(storageFile.getParent());
            }
            Path tmp = storageFile.resolveSibling(storageFile.getFileName().toString() + ".tmp");
            mapper.writerWithDefaultPrettyPrinter().writeValue(tmp.toFile(), List.copyOf(papers));
            try {
                Files.move(tmp, storageFile, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (IOException atomicUnsupported) {
                Files.move(tmp, storageFile, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            org.slf4j.LoggerFactory.getLogger(ContributedPaperBank.class)
                    .warn("Failed to persist contributed papers to {}", storageFile, ex);
        }
    }

    static String sourceOf(GeneratedPaper paper) {
        PaperIntro intro = paper.exam().intro();
        if (intro == null) return "";
        if (intro.prompt() != null && !intro.prompt().isBlank()) return intro.prompt();
        if (intro.script() != null && !intro.script().isEmpty()) return String.join("\n", intro.script());
        if (intro.paragraphs() != null && !intro.paragraphs().isEmpty()) return String.join("\n", intro.paragraphs());
        return "";
    }
}
