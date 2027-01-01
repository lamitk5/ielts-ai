package com.ieltsaitutor.tutor.security;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.ieltsaitutor.auth.AuthPrincipal;

@Component
public class TutorRateLimiter {
    private static final int MAX_BUCKETS = 10_000;

    private final int guestLimit;
    private final int memberLimit;
    private final Duration window;
    private final Map<String, ArrayDeque<Long>> requests = new ConcurrentHashMap<>();

    public TutorRateLimiter(
            @Value("$" + "{ai.tutor.guest-rate-limit:10}") int guestLimit,
            @Value("$" + "{ai.tutor.member-rate-limit:30}") int memberLimit,
            @Value("$" + "{ai.tutor.rate-window:60s}") Duration window) {
        if (guestLimit < 1 || memberLimit < 1 || window.isZero() || window.isNegative()) {
            throw new IllegalArgumentException("Tutor rate limit must be positive.");
        }
        this.guestLimit = guestLimit;
        this.memberLimit = memberLimit;
        this.window = window;
    }

    public TutorRateLimitDecision allow(AuthPrincipal principal) {
        return allow(principal, null);
    }

    public TutorRateLimitDecision allow(AuthPrincipal principal, String clientKey) {
        long now = System.currentTimeMillis();
        long cutoff = now - window.toMillis();
        String guestSuffix = (clientKey == null || clientKey.isBlank()) ? "global" : clientKey.trim();
        String bucket = principal == null ? "guest:" + guestSuffix : "member:" + principal.userId();
        int limit = principal == null ? guestLimit : memberLimit;
        if (requests.size() >= MAX_BUCKETS) {
            evictExpired(cutoff);
        }
        ArrayDeque<Long> timestamps = requests.computeIfAbsent(bucket, ignored -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) timestamps.removeFirst();
            if (timestamps.size() >= limit) {
                long retryAfter = timestamps.isEmpty() ? window.toSeconds()
                        : Math.max(1, (timestamps.peekFirst() + window.toMillis() - now + 999) / 1000);
                return new TutorRateLimitDecision(false, 0, retryAfter);
            }
            timestamps.addLast(now);
            return new TutorRateLimitDecision(true, limit - timestamps.size(), 0);
        }
    }

    private void evictExpired(long cutoff) {
        Iterator<Map.Entry<String, ArrayDeque<Long>>> it = requests.entrySet().iterator();
        while (it.hasNext()) {
            ArrayDeque<Long> queue = it.next().getValue();
            synchronized (queue) {
                while (!queue.isEmpty() && queue.peekFirst() <= cutoff) queue.removeFirst();
                if (queue.isEmpty()) it.remove();
            }
        }
    }
}
