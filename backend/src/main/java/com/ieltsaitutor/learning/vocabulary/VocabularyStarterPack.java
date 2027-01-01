package com.ieltsaitutor.learning.vocabulary;

import java.util.List;

public record VocabularyStarterPack(
        String id,
        String title,
        String bandRange,
        String description,
        int wordCount) {

    public record ImportResult(String packId, int addedCount, List<VocabularyItem> items) {
        public ImportResult {
            items = items == null ? List.of() : List.copyOf(items);
        }
    }
}
