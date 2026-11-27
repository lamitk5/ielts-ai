package com.ieltsaitutor.mock;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ieltsaitutor.submission.CanonicalSubmissionService;
import com.ieltsaitutor.submission.PracticeSubmission;
import com.ieltsaitutor.submission.SubmissionStartCommand;
import com.ieltsaitutor.practice.catalog.ApprovedPracticeCatalogService;

@Service
public class MockTestService {

    private final MockTestSessionRepository sessionRepository;
    private final MockTestSectionRepository sectionRepository;
    private final MockSectionResolver sectionResolver;
    private final MockTestStateMachine stateMachine;
    private final MockTestTimingService timingService;
    private final CanonicalSubmissionService canonicalSubmissionService;
    private final MockTestCatalogRepository catalogRepository;
    private final ApprovedPracticeCatalogService approvedPracticeCatalogService;

    public MockTestService(
            MockTestSessionRepository sessionRepository,
            MockTestSectionRepository sectionRepository,
            MockSectionResolver sectionResolver,
            MockTestStateMachine stateMachine,
            MockTestTimingService timingService) {
        this(sessionRepository, sectionRepository, sectionResolver, stateMachine, timingService, null, null, null);
    }

    public MockTestService(
            MockTestSessionRepository sessionRepository,
            MockTestSectionRepository sectionRepository,
            MockSectionResolver sectionResolver,
            MockTestStateMachine stateMachine,
            MockTestTimingService timingService,
            @Autowired(required = false) CanonicalSubmissionService canonicalSubmissionService) {
        this(sessionRepository, sectionRepository, sectionResolver, stateMachine, timingService, canonicalSubmissionService, null, null);
    }

    public MockTestService(
            MockTestSessionRepository sessionRepository,
            MockTestSectionRepository sectionRepository,
            MockSectionResolver sectionResolver,
            MockTestStateMachine stateMachine,
            MockTestTimingService timingService,
            @Autowired(required = false) CanonicalSubmissionService canonicalSubmissionService,
            @Autowired(required = false) MockTestCatalogRepository catalogRepository) {
        this(sessionRepository, sectionRepository, sectionResolver, stateMachine, timingService,
                canonicalSubmissionService, catalogRepository, null);
    }

    @Autowired
    public MockTestService(
            MockTestSessionRepository sessionRepository,
            MockTestSectionRepository sectionRepository,
            MockSectionResolver sectionResolver,
            MockTestStateMachine stateMachine,
            MockTestTimingService timingService,
            @Autowired(required = false) CanonicalSubmissionService canonicalSubmissionService,
            @Autowired(required = false) MockTestCatalogRepository catalogRepository,
            @Autowired(required = false) ApprovedPracticeCatalogService approvedPracticeCatalogService) {
        this.sessionRepository = Objects.requireNonNull(sessionRepository, "sessionRepository must not be null");
        this.sectionRepository = Objects.requireNonNull(sectionRepository, "sectionRepository must not be null");
        this.sectionResolver = Objects.requireNonNull(sectionResolver, "sectionResolver must not be null");
        this.stateMachine = Objects.requireNonNull(stateMachine, "stateMachine must not be null");
        this.timingService = Objects.requireNonNull(timingService, "timingService must not be null");
        this.canonicalSubmissionService = canonicalSubmissionService;
        this.catalogRepository = catalogRepository;
        this.approvedPracticeCatalogService = approvedPracticeCatalogService;
    }

    @Transactional
    public MockTestSession startOrResume(UUID userId, String mockTestId) {
        Objects.requireNonNull(userId, "userId must not be null");
        String testId = mockTestId != null && !mockTestId.isBlank() ? mockTestId.trim() : MockTestDefinition.DEFAULT_MOCK.id();

        Optional<MockTestSession> active = sessionRepository.findActiveByUser(userId);
        if (active.isPresent()) {
            return enrichSession(active.get());
        }

        Instant now = Instant.now();
        UUID sessionId = UUID.randomUUID();
        MockTestDefinition def = definitionFor(testId);

        List<MockTestSection> sections = sectionResolver.resolveSections(sessionId, def);

        // Link with Phase 4 canonical submissions if submission service is present
        if (canonicalSubmissionService != null) {
            for (int i = 0; i < sections.size(); i++) {
                MockTestSection sec = sections.get(i);
                if (!hasActivePublication(sec)) continue;
                try {
                    String idempotencyKey = "mock-" + sessionId + "-" + sec.skill() + "-" + sec.sectionOrder();
                    PracticeSubmission sub = canonicalSubmissionService.start(userId, new SubmissionStartCommand(sec.publishedSetId(), sec.skill(), idempotencyKey));
                    sections.set(i, sec.withSubmission(sub.id()));
                } catch (Exception ignored) {
                    // Keep section with null submissionId if catalog set resolution is mocked/stubbed
                }
            }
        }

        MockTestSession session = new MockTestSession(
                sessionId,
                userId,
                testId,
                def.version(),
                MockTestSessionStatus.IN_PROGRESS,
                0,
                def.totalTimeLimitSeconds(),
                0,
                now,
                now.plusSeconds(def.totalTimeLimitSeconds()),
                null,
                now,
                now,
                sections
        );

        sessionRepository.save(session);
        sectionRepository.saveAll(sections);

        return session;
    }

    private boolean hasActivePublication(MockTestSection section) {
        if (approvedPracticeCatalogService == null) return true;
        return approvedPracticeCatalogService.findActive(section.publishedSetId())
                .filter(publication -> publication.skill().equalsIgnoreCase(section.skill()))
                .isPresent();
    }

    public MockTestSession getSession(UUID userId, UUID sessionId) {
        Objects.requireNonNull(userId, "userId must not be null");
        MockTestSession session = sessionRepository.findByUserAndId(userId, sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phiên thi thử hoặc không có quyền truy cập"));

        MockTestSession enriched = enrichSession(session);
        if (timingService.isExpired(enriched) && enriched.status().isMutable()) {
            MockTestSession expired = stateMachine.transition(enriched, MockTestCommand.EXPIRE);
            sessionRepository.updateStatus(expired.id(), MockTestSessionStatus.EXPIRED, Instant.now());
            return enriched.withStatus(MockTestSessionStatus.EXPIRED);
        }

        return enriched;
    }

    @Transactional
    public MockTestSession executeCommand(UUID userId, UUID sessionId, MockTestCommand command) {
        MockTestSession current = getSession(userId, sessionId);

        if (timingService.isExpired(current) && command != MockTestCommand.SUBMIT) {
            MockTestSession expired = stateMachine.transition(current, MockTestCommand.EXPIRE);
            sessionRepository.updateStatus(expired.id(), MockTestSessionStatus.EXPIRED, Instant.now());
            return expired;
        }

        MockTestSession next = stateMachine.transition(current, command);

        // Extend expiresAt by the remaining time when resuming from PAUSE so learners are never penalized for paused time.
        if (command == MockTestCommand.RESUME) {
            int remaining = Math.max(1, current.totalTimeLimitSeconds() - current.elapsedSeconds());
            next = next.withTiming(current.elapsedSeconds(), Instant.now().plusSeconds(remaining));
        }

        // Update section completion states so local-draft sessions accurately reflect progress.
        List<MockTestSection> currentSections = current.sections();
        if (command == MockTestCommand.NEXT_SECTION && !currentSections.isEmpty()) {
            int leavingIdx = current.currentSectionIndex();
            if (leavingIdx >= 0 && leavingIdx < currentSections.size()) {
                MockTestSection leaving = currentSections.get(leavingIdx);
                if (leaving.status() != MockTestSectionStatus.COMPLETED) {
                    sectionRepository.save(leaving.withStatus(MockTestSectionStatus.COMPLETED));
                }
            }
        } else if (command == MockTestCommand.SUBMIT && !currentSections.isEmpty()) {
            for (MockTestSection sec : currentSections) {
                if (sec.status() == MockTestSectionStatus.IN_PROGRESS
                        || sec.sectionOrder() <= current.currentSectionIndex()) {
                    if (sec.status() != MockTestSectionStatus.COMPLETED) {
                        sectionRepository.save(sec.withStatus(MockTestSectionStatus.COMPLETED));
                    }
                }
            }
        }

        Instant completedAt = (next.status() == MockTestSessionStatus.SUBMITTED || next.status() == MockTestSessionStatus.COMPLETED || next.status() == MockTestSessionStatus.EXPIRED)
                ? (next.completedAt() != null ? next.completedAt() : Instant.now())
                : null;
        if (completedAt != null && next.completedAt() == null) {
            next = next.withCompletedAt(completedAt);
        }

        sessionRepository.save(next);
        if (completedAt != null) {
            sessionRepository.updateStatus(next.id(), next.status(), completedAt);
        }

        return enrichSession(next);
    }

    @Transactional
    public void markSectionInProgress(UUID sessionId, int sectionOrder) {
        sectionRepository.findBySessionIdAndOrder(sessionId, sectionOrder).ifPresent(sec -> {
            if (sec.status() == MockTestSectionStatus.NOT_STARTED) {
                sectionRepository.save(sec.withStatus(MockTestSectionStatus.IN_PROGRESS));
            }
        });
    }

    public List<MockTestSession> listUserSessions(UUID userId) {
        Objects.requireNonNull(userId, "userId must not be null");
        return sessionRepository.findByUser(userId).stream()
                .map(this::enrichSession)
                .toList();
    }

    private MockTestSession enrichSession(MockTestSession session) {
        List<MockTestSection> sections = sectionRepository.findBySessionId(session.id());
        int elapsed = timingService.calculateElapsedSeconds(session);
        return session.withSections(sections).withTiming(elapsed, session.expiresAt());
    }

    private MockTestDefinition definitionFor(String testId) {
        if (catalogRepository != null) {
            var catalog = catalogRepository.findBySlug(testId).filter(MockTestCatalogItem::published);
            if (catalog.isPresent()) {
                var item = catalog.get();
                return new MockTestDefinition(item.slug(), item.title(), item.version(), item.totalTimeLimitSeconds(),
                        item.sections().stream().map(section -> new MockTestDefinition.MockSectionSpec(section.order(), section.skill(),
                                section.practiceSetId(), item.version(), section.practiceSetId(), section.timeLimitSeconds())).toList());
            }
        }
        return MockTestDefinition.DEFAULT_MOCK;
    }
}
