package com.ieltsaitutor.paper;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.Duration;
import java.util.Locale;

import javax.imageio.ImageIO;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.ieltsaitutor.ai.provider.AiProvider;
import com.ieltsaitutor.auth.AuthInterceptor;
import com.ieltsaitutor.auth.AuthPrincipal;
import com.ieltsaitutor.security.SlidingWindowRateLimiter;

@RestController
@RequestMapping("/api/practice/papers")
public class UserPaperController {
    private static final int MAX_TEXT_CHARS = 25_000;
    private static final long MAX_IMAGE_PIXELS = 25_000_000L;

    private final UserPaperService papers;
    private final ContributedPaperBank bank;
    private final SlidingWindowRateLimiter generateLimiter = new SlidingWindowRateLimiter(15, Duration.ofSeconds(60));

    public UserPaperController(AiProvider provider, ContributedPaperBank bank) {
        this(provider, bank, true);
    }

    @Autowired
    public UserPaperController(
            AiProvider provider,
            ContributedPaperBank bank,
            @Value("${paper.generator.local-first:true}") boolean localFirst) {
        this.papers = new UserPaperService(provider, new com.fasterxml.jackson.databind.ObjectMapper(), localFirst);
        this.bank = bank;
    }

    @PostMapping(value = "/generate", consumes = MediaType.APPLICATION_JSON_VALUE)
    public GeneratedPaper text(@RequestBody TextRequest request, HttpServletRequest httpRequest) {
        enforceRateLimit(httpRequest);
        if (request == null) throw new IllegalArgumentException("Thiếu nội dung đề.");
        if (request.sourceText() != null && request.sourceText().length() > MAX_TEXT_CHARS) {
            throw new IllegalArgumentException("Nội dung đề vượt quá giới hạn 25.000 ký tự.");
        }
        return papers.fromText(request.skill(), request.sourceText());
    }

    @PostMapping(value = "/generate", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public GeneratedPaper image(@RequestParam String skill, @RequestParam("image") MultipartFile image,
            HttpServletRequest httpRequest) {
        enforceRateLimit(httpRequest);
        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("Ảnh không có nội dung.");
        }
        try {
            byte[] bytes = image.getBytes();
            validateImagePayload(image.getContentType(), bytes);
            return papers.fromImage(skill, image.getOriginalFilename(), image.getContentType(), bytes);
        } catch (IOException exception) {
            throw new IllegalArgumentException("Không đọc được ảnh.");
        }
    }

    @GetMapping("/bank")
    public java.util.List<ContributedPaper> bank() {
        return bank.all();
    }

    @GetMapping("/bank/{id}")
    public ContributedPaper one(@PathVariable String id) {
        return bank.find(id);
    }

    @PostMapping("/bank")
    public ContributedPaper admit(@RequestBody GeneratedPaper paper, HttpServletRequest request) {
        AuthPrincipal principal = (AuthPrincipal) request.getAttribute(AuthInterceptor.PRINCIPAL_ATTRIBUTE);
        if (principal == null) {
            throw new IllegalArgumentException("Đăng nhập để ghi nguồn người thêm đề.");
        }
        String name = principal.firstName() == null || principal.firstName().isBlank()
                ? "Người học" : principal.firstName().trim();
        return bank.admit(paper, principal.userId().toString(), name);
    }

    private void enforceRateLimit(HttpServletRequest request) {
        String key = rateLimitKey(request);
        SlidingWindowRateLimiter.Decision decision = generateLimiter.tryAcquire(key);
        if (!decision.allowed()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Bạn đang sinh đề quá nhanh. Vui lòng thử lại sau " + decision.retryAfterSeconds() + " giây.");
        }
    }

    private static String rateLimitKey(HttpServletRequest request) {
        if (request == null) return "unknown";
        Object principal = request.getAttribute(AuthInterceptor.PRINCIPAL_ATTRIBUTE);
        if (principal instanceof AuthPrincipal auth) {
            return "member:" + auth.userId();
        }
        return "ip:" + SlidingWindowRateLimiter.clientIp(request);
    }

    static void validateImagePayload(String contentType, byte[] bytes) {
        if (bytes == null || bytes.length == 0) {
            throw new IllegalArgumentException("Ảnh không có nội dung.");
        }
        if (bytes.length > UserPaperService.MAX_IMAGE_BYTES) {
            throw new IllegalArgumentException("Ảnh vượt quá 4MB.");
        }
        String type = contentType == null ? "" : contentType.toLowerCase(Locale.ROOT).trim();
        boolean png = type.equals("image/png") && bytes.length >= 4
                && bytes[0] == (byte) 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G';
        boolean jpg = type.equals("image/jpeg") && bytes.length >= 3
                && bytes[0] == (byte) 0xFF && bytes[1] == (byte) 0xD8 && bytes[2] == (byte) 0xFF;
        boolean webp = type.equals("image/webp") && bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
        if (!(png || jpg || webp)) {
            throw new IllegalArgumentException("Ảnh tải lên không khớp chữ ký PNG, JPEG hoặc WEBP hợp lệ.");
        }
        if (png || jpg) {
            try {
                var decoded = ImageIO.read(new ByteArrayInputStream(bytes));
                if (decoded == null) {
                    throw new IllegalArgumentException("Không thể giải mã nội dung ảnh.");
                }
                if ((long) decoded.getWidth() * decoded.getHeight() > MAX_IMAGE_PIXELS) {
                    throw new IllegalArgumentException("Kích thước ảnh vượt quá giới hạn an toàn.");
                }
            } catch (IOException ex) {
                throw new IllegalArgumentException("Không thể đọc dữ liệu ảnh.");
            }
        }
    }

    public record TextRequest(String skill, String sourceText) {
    }
}
