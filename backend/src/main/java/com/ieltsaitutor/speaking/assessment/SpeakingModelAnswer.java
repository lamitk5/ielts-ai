package com.ieltsaitutor.speaking.assessment;

import java.util.List;

public record SpeakingModelAnswer(
        String bandLabel,
        String answer,
        List<String> examinerTips) {
    public SpeakingModelAnswer {
        examinerTips = examinerTips == null ? List.of() : List.copyOf(examinerTips);
    }
}
