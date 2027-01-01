package com.ieltsaitutor.learning.vocabulary;

import java.time.Clock;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VocabularyService {
    private final VocabularyRepository repository;
    private final Clock clock;

    @Autowired
    public VocabularyService(VocabularyRepository repository) {
        this(repository, Clock.systemUTC());
    }

    public VocabularyService(VocabularyRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    public List<VocabularyItem> list(UUID userId, String query, VocabularyStatus status) {
        return repository.findByUser(userId, query, status, "created");
    }

    public VocabularyItem create(UUID userId, SaveCommand command) {
        validate(command);
        Instant now = clock.instant();
        return repository.save(new VocabularyItem(UUID.randomUUID(), userId, command.word(), null, command.meaning(),
                command.exampleSentence(), command.note(), command.source(), command.sourceReferenceId(),
                VocabularyStatus.NEW, now, now, null, 0));
    }

    public VocabularyItem update(UUID userId, UUID id, SaveCommand command) {
        validate(command);
        VocabularyItem old = owned(userId, id);
        return repository.save(new VocabularyItem(old.id(), old.userId(), command.word(), null, command.meaning(),
                command.exampleSentence(), command.note(), command.source(), command.sourceReferenceId(),
                old.status(), old.createdAt(), clock.instant(), old.lastReviewedAt(), old.reviewCount()));
    }

    @Transactional
    public VocabularyItem patch(UUID userId, UUID id, PatchCommand command) {
        if (command == null) {
            throw new IllegalArgumentException("Dữ liệu cập nhật từ vựng không được để trống.");
        }
        VocabularyItem old = owned(userId, id);
        String nextWord = command.word() != null ? command.word() : old.word();
        String nextMeaning = command.meaning() != null ? command.meaning() : old.meaning();
        validateWordAndMeaning(nextWord, nextMeaning);

        String nextExample = command.exampleSentence() != null ? command.exampleSentence() : old.exampleSentence();
        String nextNote = command.note() != null ? command.note() : old.note();
        String nextSource = command.source() != null ? command.source() : old.source();
        String nextSourceRef = command.sourceReferenceId() != null ? command.sourceReferenceId() : old.sourceReferenceId();
        VocabularyStatus nextStatus = command.status() != null ? command.status() : old.status();

        Instant now = clock.instant();
        boolean reviewed = command.status() != null && command.status() != old.status();
        Instant nextReviewedAt = reviewed ? now : old.lastReviewedAt();
        int nextReviewCount = reviewed ? old.reviewCount() + 1 : old.reviewCount();

        return repository.save(new VocabularyItem(
                old.id(), old.userId(), nextWord, null, nextMeaning,
                nextExample, nextNote, nextSource, nextSourceRef,
                nextStatus, old.createdAt(), now, nextReviewedAt, nextReviewCount));
    }

    @Transactional
    public VocabularyItem review(UUID userId, UUID id, VocabularyStatus status) {
        VocabularyItem old = owned(userId, id);
        Instant now = clock.instant();
        return repository.save(new VocabularyItem(old.id(), old.userId(), old.word(), old.normalizedWord(),
                old.meaning(), old.exampleSentence(), old.note(), old.source(), old.sourceReferenceId(),
                status == null ? VocabularyStatus.LEARNING : status, old.createdAt(), now, now, old.reviewCount() + 1));
    }

    public void delete(UUID userId, UUID id) {
        owned(userId, id);
        repository.delete(userId, id);
    }

    public List<VocabularyStarterPack> listStarterPacks() {
        return VocabularyStarterPackCatalog.list();
    }

    @Transactional
    public VocabularyStarterPack.ImportResult importStarterPack(UUID userId, String rawPackId) {
        VocabularyStarterPackCatalog.PackDefinition pack = VocabularyStarterPackCatalog.find(rawPackId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Gói từ vựng không hợp lệ. Vui lòng chọn: environment, education, technology hoặc health."));

        List<VocabularyItem> existing = repository.findByUser(userId, null, null, "created");
        Set<String> existingNormalized = new HashSet<>();
        for (VocabularyItem item : existing) {
            existingNormalized.add(item.normalizedWord().toLowerCase(Locale.ROOT));
        }

        int addedCount = 0;
        Instant now = clock.instant();
        String packRef = "starter-pack:" + pack.metadata().id();
        String packNote = "Gói IELTS: " + pack.metadata().title();

        for (VocabularyStarterPackCatalog.Entry entry : pack.entries()) {
            String normalized = entry.word().trim().toLowerCase(Locale.ROOT);
            if (existingNormalized.contains(normalized)) {
                continue;
            }
            repository.save(new VocabularyItem(
                    UUID.randomUUID(),
                    userId,
                    entry.word(),
                    normalized,
                    entry.meaning(),
                    entry.exampleSentence(),
                    packNote,
                    entry.skill(),
                    packRef,
                    VocabularyStatus.NEW,
                    now,
                    now,
                    null,
                    0));
            existingNormalized.add(normalized);
            addedCount++;
        }

        List<VocabularyItem> updated = repository.findByUser(userId, null, null, "created");
        return new VocabularyStarterPack.ImportResult(pack.metadata().id(), addedCount, updated);
    }

    private VocabularyItem owned(UUID userId, UUID id) {
        return repository.findByIdAndUser(userId, id)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy từ vựng."));
    }

    private void validate(SaveCommand c) {
        if (c == null) {
            throw new IllegalArgumentException("Từ và nghĩa là bắt buộc.");
        }
        validateWordAndMeaning(c.word(), c.meaning());
    }

    private void validateWordAndMeaning(String word, String meaning) {
        if (word == null || word.isBlank() || meaning == null || meaning.isBlank()) {
            throw new IllegalArgumentException("Từ và nghĩa là bắt buộc.");
        }
        if (word.trim().length() > 180) {
            throw new IllegalArgumentException("Từ vựng tối đa 180 ký tự.");
        }
    }

    public record SaveCommand(String word, String meaning, String exampleSentence, String note, String source, String sourceReferenceId) {
        public SaveCommand(String word, String meaning, String exampleSentence, String source, String sourceReferenceId) {
            this(word, meaning, exampleSentence, null, source, sourceReferenceId);
        }
    }

    public record PatchCommand(String word, String meaning, String exampleSentence, String note,
            String source, String sourceReferenceId, VocabularyStatus status) {
    }
}
