package com.ieltsaitutor.paper;

import java.util.List;

public record GeneratedPaper(String sourceKind, String generator, String disclaimer, PaperExam exam) {
}

record PaperExam(String id, String paperId, String skill, String title, int minutes, String format, PaperIntro intro,
        List<PaperQuestion> questions) {
}

record PaperIntro(String heading, String note, List<String> script, List<String> paragraphs, String prompt) {
}

record PaperQuestion(String id, String prompt, boolean longForm, String span, String match, List<String> accept,
        String answer, String point, Integer minWords) {
}
