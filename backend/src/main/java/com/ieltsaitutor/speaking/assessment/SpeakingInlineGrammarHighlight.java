package com.ieltsaitutor.speaking.assessment;

public record SpeakingInlineGrammarHighlight(
        int fromPos,
        int toPos,
        String matchedText,
        String message,
        String replacement) {
}
