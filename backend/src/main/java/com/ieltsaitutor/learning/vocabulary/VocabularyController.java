package com.ieltsaitutor.learning.vocabulary;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.ieltsaitutor.auth.AuthException;
import com.ieltsaitutor.auth.AuthInterceptor;
import com.ieltsaitutor.auth.AuthPrincipal;

@RestController
@RequestMapping("/api/vocabulary")
public class VocabularyController {
    private final VocabularyService service;

    public VocabularyController(VocabularyService service) {
        this.service = service;
    }

    public record SaveRequest(String word, String meaning, String exampleSentence, String note, String source, String sourceReferenceId) {}
    public record PatchRequest(String word, String meaning, String exampleSentence, String note, String source, String sourceReferenceId, VocabularyStatus status) {}
    public record ReviewRequest(VocabularyStatus status) {}
    public record StarterPackRequest(String packId) {}

    @GetMapping
    public List<VocabularyItem> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) VocabularyStatus status,
            HttpServletRequest request) {
        return service.list(user(request), q, status);
    }

    @GetMapping("/starter-packs")
    public List<VocabularyStarterPack> starterPacks(HttpServletRequest request) {
        user(request);
        return service.listStarterPacks();
    }

    @PostMapping("/starter-pack")
    public VocabularyStarterPack.ImportResult importStarterPack(
            @RequestBody(required = false) StarterPackRequest request,
            HttpServletRequest http) {
        try {
            return service.importStarterPack(user(http), request == null ? null : request.packId());
        } catch (IllegalArgumentException ex) {
            throw badRequest(ex.getMessage());
        }
    }

    @PostMapping
    public VocabularyItem create(@RequestBody(required = false) SaveRequest request, HttpServletRequest http) {
        if (request == null) {
            throw badRequest("Từ và nghĩa là bắt buộc.");
        }
        try {
            return service.create(user(http), new VocabularyService.SaveCommand(
                    request.word(), request.meaning(), request.exampleSentence(),
                    request.note(), request.source(), request.sourceReferenceId()));
        } catch (IllegalArgumentException ex) {
            throw badRequest(ex.getMessage());
        }
    }

    @PutMapping("/{id}")
    public VocabularyItem update(@PathVariable UUID id, @RequestBody(required = false) SaveRequest request, HttpServletRequest http) {
        if (request == null) {
            throw badRequest("Từ và nghĩa là bắt buộc.");
        }
        try {
            return service.update(user(http), id, new VocabularyService.SaveCommand(
                    request.word(), request.meaning(), request.exampleSentence(),
                    request.note(), request.source(), request.sourceReferenceId()));
        } catch (IllegalArgumentException ex) {
            throw badRequest(ex.getMessage());
        } catch (NoSuchElementException ex) {
            throw notFound(ex.getMessage());
        }
    }

    @PatchMapping("/{id}")
    public VocabularyItem patch(@PathVariable UUID id, @RequestBody(required = false) PatchRequest request, HttpServletRequest http) {
        if (request == null) {
            throw badRequest("Dữ liệu cập nhật từ vựng không được để trống.");
        }
        try {
            return service.patch(user(http), id, new VocabularyService.PatchCommand(
                    request.word(), request.meaning(), request.exampleSentence(),
                    request.note(), request.source(), request.sourceReferenceId(), request.status()));
        } catch (IllegalArgumentException ex) {
            throw badRequest(ex.getMessage());
        } catch (NoSuchElementException ex) {
            throw notFound(ex.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id, HttpServletRequest http) {
        try {
            service.delete(user(http), id);
        } catch (NoSuchElementException ex) {
            throw notFound(ex.getMessage());
        }
    }

    @PostMapping("/{id}/review")
    public VocabularyItem review(@PathVariable UUID id, @RequestBody(required = false) ReviewRequest request, HttpServletRequest http) {
        try {
            return service.review(user(http), id, request == null ? null : request.status());
        } catch (NoSuchElementException ex) {
            throw notFound(ex.getMessage());
        }
    }

    private UUID user(HttpServletRequest request) {
        Object p = request.getAttribute(AuthInterceptor.PRINCIPAL_ATTRIBUTE);
        if (p instanceof AuthPrincipal principal) {
            return principal.userId();
        }
        throw new AuthException("AUTH_UNAUTHORIZED", HttpStatus.UNAUTHORIZED, "Đăng nhập để học từ vựng.");
    }

    private AuthException badRequest(String message) {
        return new AuthException("VOCABULARY_INVALID_REQUEST", HttpStatus.BAD_REQUEST, message);
    }

    private AuthException notFound(String message) {
        return new AuthException("VOCABULARY_NOT_FOUND", HttpStatus.NOT_FOUND, message);
    }
}
