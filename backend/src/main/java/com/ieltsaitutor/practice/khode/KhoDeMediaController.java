package com.ieltsaitutor.practice.khode;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriUtils;

/**
 * Streams local kho-de MP3, PDF booklets/worksheets, and transcripts with strict path traversal,
 * extension allowlist, nosniff headers, and raw answer-key blocking.
 */
@RestController
@RequestMapping("/api/practice/kho-de/media")
public class KhoDeMediaController {
    private static final String PREFIX = "/api/practice/kho-de/media/";
    private static final List<String> ALLOWED_EXTENSIONS = List.of(".mp3", ".pdf", ".txt", ".md");
    private static final List<String> BLOCKED_ANSWER_KEY_TOKENS = List.of(
            "answerkey", "answer_key", "answer-key", "listening_answers", "answers-listening", "answers_");
    private static final List<String> BLOCKED_INTERNAL_FILES = List.of(
            "readme.md", "_round3_download_log.txt");

    private final KhoDeCatalogService catalog;

    public KhoDeMediaController(KhoDeCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/**")
    public ResponseEntity<Resource> streamMedia(HttpServletRequest request) {
        Optional<Path> rootOpt = catalog.resolveRootDir();
        if (rootOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Thư mục kho-de không khả dụng trên máy chủ này.");
        }
        String uri = request.getServletPath();
        if (uri == null || uri.isBlank()) {
            uri = request.getRequestURI();
        }
        int idx = uri == null ? -1 : uri.indexOf(PREFIX);
        if (idx < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Đường dẫn media không hợp lệ.");
        }
        String rawRelative = uri.substring(idx + PREFIX.length());
        String decoded;
        try {
            decoded = UriUtils.decode(rawRelative, StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Đường dẫn media không hợp lệ.");
        }
        if (decoded.isBlank() || decoded.contains("\0") || decoded.contains("..")
                || decoded.startsWith("/") || decoded.startsWith("\\")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Đường dẫn media không hợp lệ.");
        }

        try {
            Path realRoot = rootOpt.get().toRealPath();
            Path target = realRoot.resolve(decoded.replace('\\', '/')).normalize();
            if (!target.startsWith(realRoot) || !Files.isRegularFile(target)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài nguyên media.");
            }
            Path realTarget = target.toRealPath();
            if (!realTarget.startsWith(realRoot)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Truy cập bị từ chối.");
            }

            String filename = realTarget.getFileName().toString().toLowerCase(Locale.ROOT);
            if (filename.startsWith(".") || BLOCKED_INTERNAL_FILES.contains(filename)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tệp nội bộ không được phép truy cập trực tiếp.");
            }
            for (String blocked : BLOCKED_ANSWER_KEY_TOKENS) {
                if (filename.contains(blocked)) {
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "File đáp án thô không được phép tải trực tiếp.");
                }
            }
            MediaType mediaType = resolveMediaType(filename);
            if (mediaType == null) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Định dạng file không được phép phát.");
            }

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(mediaType);
            headers.setContentDisposition(ContentDisposition.inline().filename(realTarget.getFileName().toString(), StandardCharsets.UTF_8).build());
            headers.set("X-Content-Type-Options", "nosniff");
            headers.setCacheControl(CacheControl.noCache());
            return ResponseEntity.ok().headers(headers).body(new FileSystemResource(realTarget));
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không thể đọc tài nguyên media.");
        }
    }

    private static MediaType resolveMediaType(String lowerFilename) {
        if (ALLOWED_EXTENSIONS.stream().noneMatch(lowerFilename::endsWith)) {
            return null;
        }
        if (lowerFilename.endsWith(".mp3")) return MediaType.valueOf("audio/mpeg");
        if (lowerFilename.endsWith(".pdf")) return MediaType.APPLICATION_PDF;
        if (lowerFilename.endsWith(".txt") || lowerFilename.endsWith(".md")) {
            return new MediaType("text", "plain", StandardCharsets.UTF_8);
        }
        return null;
    }
}
