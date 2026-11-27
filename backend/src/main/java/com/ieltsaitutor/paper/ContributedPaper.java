package com.ieltsaitutor.paper;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonIgnore;

public record ContributedPaper(
        String id,
        @JsonIgnore String contributorId,
        String contributorName,
        GeneratedPaper paper,
        Instant addedAt) {
}
