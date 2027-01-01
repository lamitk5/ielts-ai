package com.ieltsaitutor.auth;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class AuthInterceptor implements HandlerInterceptor {
    public static final String PRINCIPAL_ATTRIBUTE = "com.ieltsaitutor.auth.AuthInterceptor.principal";
    public static final UUID GUEST_USER_ID = UUID.fromString("00000000-0000-0000-0000-000000000099");

    private final AuthService service;
    private final boolean guestModeEnabled;
    private final NamedParameterJdbcTemplate jdbc;
    private volatile boolean guestUserEnsured = false;

    public AuthInterceptor(AuthService service) {
        this(service, false, null);
    }

    @Autowired
    public AuthInterceptor(
            AuthService service,
            @Value("${auth.guest-mode:false}") boolean guestModeEnabled,
            @Autowired(required = false) NamedParameterJdbcTemplate jdbc) {
        this.service = service;
        this.guestModeEnabled = guestModeEnabled;
        this.jdbc = jdbc;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws IOException {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = normalizePath(request);
        String method = request.getMethod() == null ? "GET" : request.getMethod().toUpperCase(java.util.Locale.ROOT);

        String authorization = request.getHeader("Authorization");
        if (authorization != null && !authorization.isBlank()) {
            try {
                AuthUser user = service.authenticate(authorization);
                request.setAttribute(PRINCIPAL_ATTRIBUTE, new AuthPrincipal(user.id(), user.email(), user.firstName(), user.role()));
            } catch (AuthException ignored) {
                if (requiresAuthentication(method, path) && !allowGuestFallback(path)) {
                    return reject(response);
                }
            }
        } else if (requiresAuthentication(method, path) && !allowGuestFallback(path)) {
            return reject(response);
        }

        if (guestModeEnabled && request.getAttribute(PRINCIPAL_ATTRIBUTE) == null && !requiresAdmin(path) && !isRagAdminPath(path)) {
            ensureGuestUser();
            request.setAttribute(PRINCIPAL_ATTRIBUTE, new AuthPrincipal(GUEST_USER_ID, "guest@ielts.local", "Khách", UserRole.CUSTOMER));
        }

        if (requiresAdmin(path)) {
            Object principal = request.getAttribute(PRINCIPAL_ATTRIBUTE);
            if (!(principal instanceof AuthPrincipal authenticated && authenticated.role() == UserRole.ADMIN)) {
                return rejectForbidden(response);
            }
        }
        return true;
    }

    private boolean allowGuestFallback(String path) {
        return guestModeEnabled && !requiresAdmin(path) && !isRagAdminPath(path);
    }

    private void ensureGuestUser() {
        if (guestUserEnsured || jdbc == null) return;
        synchronized (this) {
            if (guestUserEnsured) return;
            try {
                jdbc.update("""
                        INSERT INTO app_users (id, email_normalized, first_name, password_hash, role, created_at)
                        VALUES (:id, :email, :firstName, :hash, 'CUSTOMER', :createdAt)
                        ON CONFLICT (id) DO NOTHING
                        """,
                        Map.of(
                                "id", GUEST_USER_ID,
                                "email", "guest@ielts.local",
                                "firstName", "Khách",
                                "hash", "GUEST_PAUSED_AUTH",
                                "createdAt", java.sql.Timestamp.from(Instant.now())));
                guestUserEnsured = true;
            } catch (RuntimeException ignored) {
                // DB may be unavailable in unit tests
            }
        }
    }

    /**
     * Deny-by-default for /api/**: only explicit public endpoints may proceed unauthenticated.
     * Legacy /api/admin/rag/** is left for AdminTokenInterceptor (which enforces X-Admin-Token or ADMIN).
     */
    private boolean requiresAuthentication(String method, String path) {
        if (!path.startsWith("/api")) return false;
        if (isRagAdminPath(path)) return false;
        if (requiresAdmin(path)) return true;

        if ("GET".equals(method)) {
            if (path.equals("/api/health")
                    || path.equals("/api/lessons") || path.startsWith("/api/lessons/")
                    || path.equals("/api/mock-tests")
                    || path.equals("/api/practice/search")
                    || path.equals("/api/practice/writing/tasks")
                    || path.equals("/api/practice/speaking/prompts")
                    || path.equals("/api/practice/papers/bank") || path.startsWith("/api/practice/papers/bank/")
                    || path.startsWith("/api/practice/kho-de/media/")
                    || path.matches("/api/practice/[^/]+/sets(?:/[^/]+)?")
                    || path.startsWith("/api/research/")) {
                return false;
            }
        }

        if ("POST".equals(method)) {
            if (path.equals("/api/auth/register")
                    || path.equals("/api/auth/login")
                    || path.equals("/api/auth/logout")
                    || path.equals("/api/ai/chat")
                    || path.equals("/api/practice/speaking/assess")
                    || path.equals("/api/practice/papers/generate")
                    || path.startsWith("/api/research/")) {
                return false;
            }
        }

        return true;
    }

    private boolean requiresAdmin(String path) {
        if (isRagAdminPath(path)) return false;
        return path.equals("/api/admin") || path.startsWith("/api/admin/");
    }

    private static boolean isRagAdminPath(String path) {
        return path.equals("/api/admin/rag") || path.startsWith("/api/admin/rag/");
    }

    static String normalizePath(HttpServletRequest request) {
        String raw = request.getServletPath();
        if (raw == null || raw.isBlank()) {
            raw = request.getRequestURI();
        }
        if (raw == null || raw.isBlank()) {
            return "/";
        }
        StringBuilder cleaned = new StringBuilder(raw.length());
        String[] segments = raw.split("/", -1);
        for (String segment : segments) {
            if (segment.isEmpty()) continue;
            int semi = segment.indexOf(';');
            String cleanSeg = semi >= 0 ? segment.substring(0, semi) : segment;
            if (!cleanSeg.isEmpty()) {
                cleaned.append('/').append(cleanSeg);
            }
        }
        return cleaned.isEmpty() ? "/" : cleaned.toString();
    }

    private boolean reject(HttpServletResponse response) throws IOException {
        response.setStatus(401);
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"error\":{\"code\":\"AUTH_UNAUTHORIZED\",\"message\":\"Đăng nhập để tiếp tục.\"}}");
        return false;
    }

    private boolean rejectForbidden(HttpServletResponse response) throws IOException {
        response.setStatus(403);
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"error\":{\"code\":\"AUTH_FORBIDDEN\",\"message\":\"Quyền quản trị viên là bắt buộc.\"}}");
        return false;
    }
}
