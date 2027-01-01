package com.ieltsaitutor.ai.controller;

import java.time.Duration;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ieltsaitutor.ai.dto.AiChatRequest;
import com.ieltsaitutor.ai.dto.AiChatResponse;
import com.ieltsaitutor.ai.exception.AiProviderException;
import com.ieltsaitutor.ai.service.AiChatService;
import com.ieltsaitutor.auth.AuthInterceptor;
import com.ieltsaitutor.auth.AuthPrincipal;
import com.ieltsaitutor.security.SlidingWindowRateLimiter;

@RestController
@RequestMapping("/api/ai")
public class AiChatController {
    private final AiChatService service;
    private final SlidingWindowRateLimiter guestIpLimiter = new SlidingWindowRateLimiter(12, Duration.ofSeconds(60));

    public AiChatController(AiChatService service) {
        this.service = service;
    }

    @PostMapping("/chat")
    public AiChatResponse chat(
            @Valid @RequestBody AiChatRequest request,
            @RequestAttribute(value = AuthInterceptor.PRINCIPAL_ATTRIBUTE, required = false) AuthPrincipal principal,
            HttpServletRequest httpRequest) {
        if (principal == null) {
            SlidingWindowRateLimiter.Decision decision = guestIpLimiter.tryAcquire(SlidingWindowRateLimiter.clientIp(httpRequest));
            if (!decision.allowed()) {
                throw new AiProviderException("AI_RATE_LIMITED", HttpStatus.TOO_MANY_REQUESTS,
                        "Trợ giảng AI đang nhận nhiều yêu cầu. Hãy thử lại sau " + decision.retryAfterSeconds() + " giây.");
            }
            return service.chat(request);
        }
        return service.chat(principal, request);
    }
}
