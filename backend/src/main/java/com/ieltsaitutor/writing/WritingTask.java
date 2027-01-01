package com.ieltsaitutor.writing;

public record WritingTask(String id, String taskType, String title, String prompt, int minimumWords, String referencePdfUrl) {
    public WritingTask(String id, String taskType, String title, String prompt, int minimumWords) {
        this(id, taskType, title, prompt, minimumWords, null);
    }
}
