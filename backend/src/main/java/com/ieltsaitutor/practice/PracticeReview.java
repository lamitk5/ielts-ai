package com.ieltsaitutor.practice;

public record PracticeReview(
        String questionId,
        String selectedAnswer,
        String correctAnswer,
        boolean correct,
        String explanation,
        String prompt,
        String evidenceQuote,
        String questionType) {

    public PracticeReview {
        selectedAnswer = selectedAnswer == null ? "" : selectedAnswer;
        correctAnswer = correctAnswer == null ? "" : correctAnswer;
        explanation = explanation == null ? "" : explanation;
        prompt = prompt == null ? "" : prompt;
        evidenceQuote = evidenceQuote == null ? "" : evidenceQuote;
        questionType = questionType == null || questionType.isBlank() ? "MULTIPLE_CHOICE" : questionType;
    }

    public PracticeReview(String questionId, String selectedAnswer, String correctAnswer, boolean correct, String explanation) {
        this(questionId, selectedAnswer, correctAnswer, correct, explanation, "", "", "MULTIPLE_CHOICE");
    }
}
