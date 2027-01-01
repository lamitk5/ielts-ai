package com.ieltsaitutor.writing;

import java.util.List;

public record WritingBand8Sample(
        String title,
        String bandLabel,
        String essay,
        List<String> keyTakeaways) {
    public WritingBand8Sample {
        keyTakeaways = keyTakeaways == null ? List.of() : List.copyOf(keyTakeaways);
    }
}
