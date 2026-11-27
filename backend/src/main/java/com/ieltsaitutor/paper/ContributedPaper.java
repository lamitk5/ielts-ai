package com.ieltsaitutor.paper;

import java.time.Instant;

public record ContributedPaper(
        String id,
        String contributorId,
        String contributorName,
        GeneratedPaper paper,
        Instant addedAt) {
}
