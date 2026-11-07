package com.ieltsaitutor.research;

/** One criterion estimate. Serialises as {@code {"band": number, "comment": string}}. */
public record CriterionScore(double band, String comment) {}
