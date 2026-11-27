package com.ieltsaitutor.paper;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.ieltsaitutor.ai.provider.AiProvider;
import com.ieltsaitutor.auth.AuthInterceptor;
import com.ieltsaitutor.auth.AuthPrincipal;

@RestController
@RequestMapping("/api/practice/papers")
public class UserPaperController {
    private final UserPaperService papers;
    private final ContributedPaperBank bank;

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
    public GeneratedPaper text(@RequestBody TextRequest request) {
        if (request == null) throw new IllegalArgumentException("Thiếu nội dung đề.");
        return papers.fromText(request.skill(), request.sourceText());
    }

    @PostMapping(value = "/generate", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public GeneratedPaper image(@RequestParam String skill, @RequestParam("image") MultipartFile image) {
        try {
            return papers.fromImage(skill, image.getOriginalFilename(), image.getContentType(), image.getBytes());
        } catch (java.io.IOException exception) {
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

    public record TextRequest(String skill, String sourceText) {
    }
}
