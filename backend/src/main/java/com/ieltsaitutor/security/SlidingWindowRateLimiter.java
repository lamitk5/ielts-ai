package com.ieltsaitutor.security;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Bounded thread-safe sliding-window rate limiter with stale bucket eviction.
 */
public class SlidingWindowRateLimiter {
    private static final int MAX_BUCKETS = 10_000;

    private final int maxRequests;
    private final long windowMillis;
    private final Clock clock;
    private final Map<String, ArrayDeque<Long>> buckets = new ConcurrentHashMap<>();

    public SlidingWindowRateLimiter(int maxRequests, Duration window) {
        this(maxRequests, window, Clock.systemUTC());
    }

    public SlidingWindowRateLimiter(int maxRequests, Duration window, Clock clock) {
        if (maxRequests < 1 || window == null || window.isZero() || window.isNegative()) {
            throw new IllegalArgumentException("Rate limit and window must be positive.");
        }
        this.maxRequests = maxRequests;
        this.windowMillis = window.toMillis();
        this.clock = clock == null ? Clock.systemUTC() : clock;
    }

    public Decision tryAcquire(String key) {
        String normalizedKey = (key == null || key.isBlank()) ? "unknown" : key;
        long now = clock.millis();
        long cutoff = now - windowMillis;
        if (buckets.size() >= MAX_BUCKETS) {
            evictExpired(cutoff);
        }
        ArrayDeque<Long> queue = buckets.computeIfAbsent(normalizedKey, k -> new ArrayDeque<>());
        synchronized (queue) {
            while (!queue.isEmpty() && queue.peekFirst() <= cutoff) {
                queue.removeFirst();
            }
            if (queue.size() >= maxRequests) {
                long retryAfterSeconds = queue.isEmpty()
                        ? Math.max(1L, windowMillis / 1000L)
                        : Math.max(1L, (queue.peekFirst() + windowMillis - now + 999L) / 1000L);
                return new Decision(false, 0, retryAfterSeconds);
            }
            queue.addLast(now);
            return new Decision(true, maxRequests - queue.size(), 0L);
        }
    }

    private void evictExpired(long cutoff) {
        Iterator<Map.Entry<String, ArrayDeque<Long>>> iterator = buckets.entrySet().iterator();
        while (iterator.hasNext()) {
            Map.Entry<String, ArrayDeque<Long>> entry = iterator.next();
            ArrayDeque<Long> queue = entry.getValue();
            synchronized (queue) {
                while (!queue.isEmpty() && queue.peekFirst() <= cutoff) {
                    queue.removeFirst();
                }
                if (queue.isEmpty()) {
                    iterator.remove();
                }
            }
        }
    }

    public static String clientIp(HttpServletRequest request) {
        if (request == null) return "unknown";
        String remote = request.getRemoteAddr();
        return (remote == null || remote.isBlank()) ? "unknown" : remote.trim();
    }

    public record Decision(boolean allowed, int remaining, long retryAfterSeconds) {}
}
