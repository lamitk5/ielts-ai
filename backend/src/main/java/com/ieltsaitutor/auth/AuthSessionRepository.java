package com.ieltsaitutor.auth;

import java.time.Instant;
import java.util.UUID;

public interface AuthSessionRepository {
    AuthSession save(AuthSession session);
    AuthSession findActiveByTokenHash(String tokenHash, Instant now);
    void revoke(String tokenHash, Instant revokedAt);
    default void revokeAllForUser(UUID userId, Instant revokedAt) {}
}
