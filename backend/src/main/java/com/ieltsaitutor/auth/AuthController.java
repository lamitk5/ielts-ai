package com.ieltsaitutor.auth;

import java.time.Duration;
import java.util.Locale;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ieltsaitutor.security.SlidingWindowRateLimiter;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService service;
    private final SlidingWindowRateLimiter loginLimiter;
    private final SlidingWindowRateLimiter registerLimiter;

    public AuthController(AuthService service) {
        this(service, 12, 6, Duration.ofSeconds(60));
    }

    @Autowired
    public AuthController(
            AuthService service,
            @Value("${auth.rate-limit.login-max:12}") int loginMax,
            @Value("${auth.rate-limit.register-max:6}") int registerMax,
            @Value("${auth.rate-limit.window:60s}") Duration window) {
        this.service = service;
        Duration effectiveWindow = (window == null || window.isZero() || window.isNegative()) ? Duration.ofSeconds(60) : window;
        this.loginLimiter = new SlidingWindowRateLimiter(Math.max(1, loginMax), effectiveWindow);
        this.registerLimiter = new SlidingWindowRateLimiter(Math.max(1, registerMax), effectiveWindow);
    }

    @PostMapping("/register")
    public AuthSessionResponse register(@Valid @RequestBody RegisterCommand command, HttpServletRequest request) {
        String key = SlidingWindowRateLimiter.clientIp(request);
        SlidingWindowRateLimiter.Decision decision = registerLimiter.tryAcquire(key);
        if (!decision.allowed()) {
            throw new AuthException("AUTH_RATE_LIMITED", HttpStatus.TOO_MANY_REQUESTS,
                    "Quá nhiều lượt đăng ký. Vui lòng thử lại sau " + decision.retryAfterSeconds() + " giây.");
        }
        return service.register(command);
    }

    @PostMapping("/login")
    public AuthSessionResponse login(@Valid @RequestBody LoginCommand command, HttpServletRequest request) {
        String email = command.email() == null ? "" : command.email().trim().toLowerCase(Locale.ROOT);
        String key = SlidingWindowRateLimiter.clientIp(request) + "|" + email;
        SlidingWindowRateLimiter.Decision decision = loginLimiter.tryAcquire(key);
        if (!decision.allowed()) {
            throw new AuthException("AUTH_RATE_LIMITED", HttpStatus.TOO_MANY_REQUESTS,
                    "Bạn đã thử đăng nhập quá nhiều lần. Vui lòng đợi " + decision.retryAfterSeconds() + " giây.");
        }
        return service.login(command);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        service.logout(authorization);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public AuthSessionResponse me(HttpServletRequest request,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        AuthPrincipal principal = (AuthPrincipal) request.getAttribute(AuthInterceptor.PRINCIPAL_ATTRIBUTE);
        if (principal != null) return new AuthSessionResponse(null,
                new AuthUserView(principal.userId(), principal.email(), principal.firstName(), principal.role()));
        return service.me(authorization);
    }
}
