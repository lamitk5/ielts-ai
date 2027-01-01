package com.ieltsaitutor.practice;

import java.util.List;

public record PracticeSet(
        String id,
        String skill,
        String title,
        String description,
        List<PracticeQuestion> questions,
        PracticePassage passage,
        String audioUrl,
        List<PracticeAttachment> attachments) {
    public PracticeSet {
        attachments = attachments == null ? List.of() : List.copyOf(attachments);
    }

    public PracticeSet(String id, String skill, String title, String description, List<PracticeQuestion> questions) {
        this(id, skill, title, description, questions, null, null, List.of());
    }

    public PracticeSet(String id, String skill, String title, String description, List<PracticeQuestion> questions, PracticePassage passage) {
        this(id, skill, title, description, questions, passage, null, List.of());
    }
}
