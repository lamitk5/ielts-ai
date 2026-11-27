package com.ieltsaitutor.paper;

import java.io.ByteArrayInputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ieltsaitutor.ai.attachment.AttachmentKind;
import com.ieltsaitutor.ai.model.AiAttachmentPart;
import com.ieltsaitutor.ai.model.AiChatCommand;
import com.ieltsaitutor.ai.model.AiChatResult;
import com.ieltsaitutor.ai.provider.AiProvider;
import com.ieltsaitutor.ai.provider.ProviderCapability;

/**
 * Builds a practice paper from material the learner supplies.
 * Official IELTS papers are not copied. An image is read only when a vision model is available.
 */
public class UserPaperService {
    public static final String GENERATOR_LLM = "LLM";
    public static final String GENERATOR_SAMPLE = "DETERMINISTIC_SAMPLE";
    public static final String SOURCE_TEXT = "USER_TEXT";
    public static final String SOURCE_IMAGE = "USER_IMAGE";
    public static final String DISCLAIMER =
            "Đề sinh từ tài liệu bạn đưa. Đáp án là ước lượng để luyện tập, không phải điểm thi IELTS chính thức.";
    public static final int MAX_IMAGE_BYTES = 4_000_000;

    private static final Set<String> STOP = Set.of(
            "about", "after", "again", "their", "there", "these", "those", "which", "where", "while",
            "would", "could", "should", "because", "before", "students", "student", "people", "other");
    private static final Pattern WORD = Pattern.compile("[A-Za-z][A-Za-z'-]{4,}");
    private static final Set<String> SKILLS = Set.of("LISTENING", "READING", "WRITING", "SPEAKING");
    private static final Set<String> IMAGES = Set.of("image/png", "image/jpeg", "image/webp");

    private final AiProvider provider;
    private final ObjectMapper objectMapper;
    private final boolean localFirst;

    public UserPaperService(AiProvider provider, ObjectMapper objectMapper) {
        this(provider, objectMapper, false);
    }

    public UserPaperService(AiProvider provider, ObjectMapper objectMapper, boolean localFirst) {
        this.provider = provider;
        this.objectMapper = objectMapper == null ? new ObjectMapper() : objectMapper;
        this.localFirst = localFirst;
    }

    public GeneratedPaper fromText(String skill, String sourceText) {
        String normalisedSkill = skill(skill);
        String source = clean(sourceText);
        ExamIntake.requireExam(source);
        if (localFirst) {
            return deterministic(normalisedSkill, source, SOURCE_TEXT);
        }
        GeneratedPaper drafted = askModel(normalisedSkill, source, SOURCE_TEXT, List.of(), Set.of());
        return drafted == null ? deterministic(normalisedSkill, source, SOURCE_TEXT) : drafted;
    }

    public GeneratedPaper fromImage(String skill, String filename, String mediaType, byte[] bytes) {
        String normalisedSkill = skill(skill);
        if (bytes == null || bytes.length == 0) throw new IllegalArgumentException("Ảnh không có nội dung.");
        if (bytes.length > MAX_IMAGE_BYTES) throw new IllegalArgumentException("Ảnh vượt quá 4MB.");
        String type = mediaType == null ? "" : mediaType.toLowerCase(Locale.ROOT);
        if (!IMAGES.contains(type)) throw new IllegalArgumentException("Chỉ nhận ảnh PNG, JPEG hoặc WEBP.");
        AiAttachmentPart part = new AiAttachmentPart(UUID.randomUUID(), filename == null ? "source.png" : filename, type,
                AttachmentKind.IMAGE, () -> new ByteArrayInputStream(bytes));
        GeneratedPaper drafted = askModel(normalisedSkill, "", SOURCE_IMAGE, List.of(part), Set.of(ProviderCapability.VISION_IMAGE));
        if (drafted == null) {
            throw new PaperVisionUnavailable("Chưa đọc được chữ trong ảnh. Hãy dán nội dung, hoặc bật mô hình có khả năng đọc hình.");
        }
        return drafted;
    }

    private GeneratedPaper askModel(String skill, String source, String sourceKind, List<AiAttachmentPart> attachments,
            Set<ProviderCapability> capabilities) {
        if (provider == null) return null;
        try {
            String prompt = prompt(skill, source, sourceKind);
            AiChatResult result = provider.chat(new AiChatCommand(prompt, null, List.of(), UUID.randomUUID().toString(),
                    null, attachments, capabilities));
            if (result == null || !"ANSWERED".equals(result.status()) || result.answer() == null) return null;
            return parse(skill, source, sourceKind, result.answer());
        } catch (PaperVisionUnavailable unavailable) {
            throw unavailable;
        } catch (IllegalArgumentException rejected) {
            throw rejected;
        } catch (RuntimeException exception) {
            if (SOURCE_IMAGE.equals(sourceKind)) throw new PaperVisionUnavailable(
                    "Chưa đọc được chữ trong ảnh. Hãy dán nội dung, hoặc bật mô hình có khả năng đọc hình.");
            return null;
        }
    }

    private GeneratedPaper parse(String skill, String fallbackSource, String sourceKind, String raw) {
        try {
            int start = raw.indexOf('{');
            int end = raw.lastIndexOf('}');
            if (start < 0 || end <= start) return null;
            JsonNode root = objectMapper.readTree(raw.substring(start, end + 1));
            String source = text(root, "sourceText");
            if (source.isBlank()) source = fallbackSource;
            if (source.length() < 40) return null;
            ExamIntake.requireExam(source);
            List<PaperQuestion> questions = new ArrayList<>();
            for (JsonNode node : root.path("questions")) {
                PaperQuestion question = question(node, source, questions.size() + 1);
                if (question != null) questions.add(question);
                if (questions.size() == 4) break;
            }
            if (questions.isEmpty()) return null;
            String heading = text(root, "heading");
            if (heading.isBlank()) heading = "Đề từ tài liệu của bạn";
            return paper(skill, sourceKind, GENERATOR_LLM, heading, source, questions);
        } catch (IllegalArgumentException rejected) {
            throw rejected;
        } catch (RuntimeException | java.io.IOException exception) {
            return null;
        }
    }

    private PaperQuestion question(JsonNode node, String source, int number) {
        String prompt = text(node, "prompt");
        String span = text(node, "span");
        String answer = text(node, "answer");
        if (prompt.isBlank() || span.isBlank() || answer.isBlank() || !source.contains(span)) return null;
        List<String> accept = new ArrayList<>();
        if (node.path("accept").isArray()) {
            node.path("accept").forEach(item -> {
                if (!item.asText("").isBlank()) accept.add(item.asText().toLowerCase(Locale.ROOT));
            });
        }
        if (accept.isEmpty()) accept.add(answer.toLowerCase(Locale.ROOT));
        return new PaperQuestion("q" + number, prompt, false, span, "includes", accept, answer,
                text(node, "point").isBlank() ? "Én lấy đáp án từ đúng chỗ được gạch trong bài bạn đưa." : text(node, "point"),
                null);
    }

    private GeneratedPaper deterministic(String skill, String source, String sourceKind) {
        if ("WRITING".equals(skill) || "SPEAKING".equals(skill)) return productive(skill, source, sourceKind);
        List<String> lines = lines(source);
        String heading = "Đề từ tài liệu của bạn";
        List<String> contentLines = lines;
        if (lines.size() >= 2 && lines.get(0).length() <= 72 && !lines.get(0).endsWith(".") && !lines.get(0).endsWith("?")) {
            heading = lines.get(0);
            contentLines = lines.subList(1, lines.size());
        }
        List<PaperQuestion> questions = new ArrayList<>();
        for (String line : contentLines) {
            String trimmedLine = line.trim();
            // Skip short label/heading lines like "Questions:" or "Part 1:" when building cloze gaps.
            if ((trimmedLine.endsWith(":") && trimmedLine.split("\\s+").length <= 3) || trimmedLine.split("\\s+").length < 4) {
                continue;
            }
            String span = contentWord(line, questions);
            if (span == null) continue;
            questions.add(new PaperQuestion("q" + (questions.size() + 1),
                    "Điền từ còn thiếu: " + line.replaceFirst(Pattern.quote(span), "____"),
                    false, span, "includes", List.of(span.toLowerCase(Locale.ROOT)), span,
                    "Từ này đứng trong bài bạn đưa. Én gạch đúng chỗ đó khi câu sai.", null));
            if (questions.size() == 4) break;
        }
        if (questions.isEmpty()) throw new IllegalArgumentException("Đoạn này chưa đủ từ để sinh câu hỏi.");
        return paper(skill, sourceKind, GENERATOR_SAMPLE, heading, String.join("\n", contentLines), questions);
    }

    private GeneratedPaper productive(String skill, String source, String sourceKind) {
        String span = contentWord(source, List.of());
        if (span == null) throw new IllegalArgumentException("Đề này chưa đủ từ để sinh bài luyện.");
        PaperQuestion question = new PaperQuestion("response",
                source,
                true, span, "includes", List.of(span.toLowerCase(Locale.ROOT)), span,
                "Bài làm cần nhắc từ khóa trong đề và dài đủ để Én chữa.", 40);
        return paper(skill, sourceKind, GENERATOR_SAMPLE, "Đề từ tài liệu của bạn", source, List.of(question));
    }

    private GeneratedPaper paper(String skill, String sourceKind, String generator, String heading, String source,
            List<PaperQuestion> questions) {
        List<String> lines = lines(source);
        PaperIntro intro = new PaperIntro(heading,
                DISCLAIMER + " Nguồn: tài liệu bạn thêm.",
                "LISTENING".equals(skill) || "SPEAKING".equals(skill) ? lines : null,
                "READING".equals(skill) ? lines : null,
                "WRITING".equals(skill) ? source : null);
        return new GeneratedPaper(sourceKind, generator, DISCLAIMER,
                new PaperExam(skill.toLowerCase(Locale.ROOT), "user-" + UUID.randomUUID(), skill, skillLabel(skill),
                        minutes(skill), "Đề người dùng thêm", intro, List.copyOf(questions)));
    }

    private static String contentWord(String line, List<PaperQuestion> used) {
        Matcher matcher = WORD.matcher(line);
        String best = null;
        while (matcher.find()) {
            String word = matcher.group();
            if (STOP.contains(word.toLowerCase(Locale.ROOT))) continue;
            boolean taken = used.stream().anyMatch(question -> question.span().equalsIgnoreCase(word));
            if (taken) continue;
            if (best == null || word.length() > best.length()) best = word;
        }
        return best;
    }

    private static List<String> lines(String source) {
        String[] raw = source.split("\\R");
        List<String> lines = new ArrayList<>();
        for (String line : raw) {
            String trimmed = line.trim();
            if (!trimmed.isEmpty()) lines.add(trimmed);
        }
        if (lines.size() > 1) return List.copyOf(lines);
        String[] sentences = source.split("(?<=[.!?])\\s+");
        List<String> split = new ArrayList<>();
        for (String sentence : sentences) {
            String trimmed = sentence.trim();
            if (!trimmed.isEmpty()) split.add(trimmed);
        }
        return split.isEmpty() ? List.of(source) : List.copyOf(split);
    }

    private static String skill(String skill) {
        String value = skill == null ? "" : skill.trim().toUpperCase(Locale.ROOT);
        if (!SKILLS.contains(value)) throw new IllegalArgumentException("Chọn Listening, Reading, Writing hoặc Speaking.");
        return value;
    }

    private static String clean(String source) {
        return source == null ? "" : source.trim().replaceAll("[ \\t]+", " ");
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asText("").trim();
    }

    private static String skillLabel(String skill) {
        return switch (skill) {
            case "LISTENING" -> "Listening";
            case "READING" -> "Reading";
            case "WRITING" -> "Writing";
            default -> "Speaking";
        };
    }

    private static int minutes(String skill) {
        return switch (skill) {
            case "LISTENING" -> 30;
            case "READING" -> 60;
            case "WRITING" -> 40;
            default -> 15;
        };
    }

    private static String prompt(String skill, String source, String sourceKind) {
        String material = SOURCE_IMAGE.equals(sourceKind)
                ? "Read the attached image. Transcribe the learner's material into sourceText. Do not invent text that is not visible."
                : "Use only the source below. sourceText must be that source, unchanged in meaning.";
        return """
                Create an English practice paper for one IELTS skill from the learner's own material.
                Do not copy an official exam. Every span must be an exact substring of sourceText.
                Return JSON only, with no markdown:
                {"heading":"short title","sourceText":"...","questions":[{"id":"q1","prompt":"...","span":"exact words from sourceText","answer":"...","accept":["lowercase answer"],"point":"one short Vietnamese explanation"}]}
                Write at most 4 questions. Skill: %s
                %s
                Source:
                %s
                """.formatted(skill, material, source);
    }
}
