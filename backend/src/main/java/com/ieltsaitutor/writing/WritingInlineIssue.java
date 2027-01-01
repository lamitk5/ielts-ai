package com.ieltsaitutor.writing;

public record WritingInlineIssue(
        int fromPos,
        int toPos,
        String matchedText,
        String message,
        String replacement,
        String category) {
}
