package com.ieltsaitutor.mock;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/**
 * Persists mock-test section draft answers in-process when canonical published sets are not linked,
 * ensuring learners never lose answers or receive empty mock-test results on submit.
 */
@Component
public class MockTestLocalDraftStore {
    private final Map<String, Map<String, String>> drafts = new ConcurrentHashMap<>();

    public void save(UUID sessionId, int sectionOrder, Map<String, String> answers) {
        if (sessionId == null) return;
        Map<String, String> copy = answers == null ? Map.of() : Map.copyOf(answers);
        drafts.put(key(sessionId, sectionOrder), copy);
    }

    public Optional<Map<String, String>> find(UUID sessionId, int sectionOrder) {
        if (sessionId == null) return Optional.empty();
        return Optional.ofNullable(drafts.get(key(sessionId, sectionOrder)));
    }

    private static String key(UUID sessionId, int sectionOrder) {
        return sessionId + ":" + sectionOrder;
    }
}
