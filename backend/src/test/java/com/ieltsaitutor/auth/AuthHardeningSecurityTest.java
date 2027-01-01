package com.ieltsaitutor.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import com.ieltsaitutor.onboarding.LearnerOnboardingService;
import com.ieltsaitutor.profile.ChangePasswordCommand;
import com.ieltsaitutor.profile.LearnerProfileRepository;
import com.ieltsaitutor.profile.LearnerProfileService;

class AuthHardeningSecurityTest {

    @Test
    void denyByDefaultBlocksUnprotectedApiRoutesAndMatrixAdminBypass() throws Exception {
        AuthService auth = mock(AuthService.class);
        UUID customerId = UUID.randomUUID();
        when(auth.authenticate("Bearer customer"))
                .thenReturn(new AuthUser(customerId, "c@example.com", "Customer", "hash", UserRole.CUSTOMER, Instant.now()));

        AuthInterceptor interceptor = new AuthInterceptor(auth, false, null);

        for (String[] route : new String[][] {
                {"GET", "/api/attempts/" + UUID.randomUUID()},
                {"GET", "/api/learning/profile"},
                {"GET", "/api/me/error-notebook"},
                {"POST", "/api/practice/reading/attempts/" + UUID.randomUUID() + "/submit"},
                {"POST", "/api/practice/papers/bank"}
        }) {
            MockHttpServletRequest req = new MockHttpServletRequest(route[0], route[1]);
            MockHttpServletResponse res = new MockHttpServletResponse();
            assertFalse(interceptor.preHandle(req, res, new Object()), "Expected 401 on " + route[0] + " " + route[1]);
            assertEquals(401, res.getStatus());
        }

        // Matrix variable and double-slash bypass attempts on admin routes must still enforce ADMIN role (403)
        for (String bypassPath : new String[] {"/api//admin/overview", "/api/admin;foo=bar/overview"}) {
            MockHttpServletRequest req = new MockHttpServletRequest("GET", bypassPath);
            req.addHeader("Authorization", "Bearer customer");
            MockHttpServletResponse res = new MockHttpServletResponse();
            assertFalse(interceptor.preHandle(req, res, new Object()), "Expected 403 on " + bypassPath);
            assertEquals(403, res.getStatus());
        }

        // Public catalog & health routes stay accessible
        for (String[] pub : new String[][] {
                {"GET", "/api/health"},
                {"GET", "/api/lessons"},
                {"GET", "/api/practice/reading/sets"}
        }) {
            MockHttpServletRequest req = new MockHttpServletRequest(pub[0], pub[1]);
            MockHttpServletResponse res = new MockHttpServletResponse();
            assertTrue(interceptor.preHandle(req, res, new Object()), "Expected public allow on " + pub[0] + " " + pub[1]);
        }
    }

    @Test
    void loginRateLimiterBlocksRepeatedAttemptsWith429() {
        AuthService auth = mock(AuthService.class);
        when(auth.login(any())).thenThrow(new AuthException("AUTH_INVALID_CREDENTIALS", org.springframework.http.HttpStatus.UNAUTHORIZED, "Sai"));
        AuthController controller = new AuthController(auth, 2, 2, Duration.ofSeconds(60));

        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/auth/login");
        req.setRemoteAddr("203.0.113.10");
        LoginCommand cmd = new LoginCommand("user@example.com", "wrong-pass");

        assertThrows(AuthException.class, () -> controller.login(cmd, req));
        assertThrows(AuthException.class, () -> controller.login(cmd, req));

        AuthException limited = assertThrows(AuthException.class, () -> controller.login(cmd, req));
        assertEquals("AUTH_RATE_LIMITED", limited.code());
        assertEquals(429, limited.status().value());
    }

    @Test
    void changePasswordRevokesExistingSessions() {
        UUID userId = UUID.randomUUID();
        AuthUserRepository users = mock(AuthUserRepository.class);
        LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
        LearnerOnboardingService onboarding = mock(LearnerOnboardingService.class);
        PasswordHasher hasher = new PasswordHasher();
        AuthSessionRepository sessions = mock(AuthSessionRepository.class);

        String oldHash = hasher.hash("old-password-123");
        when(users.findById(userId)).thenReturn(new AuthUser(userId, "u@example.com", "User", oldHash, UserRole.CUSTOMER, Instant.now()));

        LearnerProfileService profileService = new LearnerProfileService(users, profiles, onboarding, hasher, sessions);
        profileService.changePassword(userId, new ChangePasswordCommand("old-password-123", "new-password-456"));

        verify(profiles).updatePasswordHash(eq(userId), any());
        verify(sessions).revokeAllForUser(eq(userId), any());
    }
}
