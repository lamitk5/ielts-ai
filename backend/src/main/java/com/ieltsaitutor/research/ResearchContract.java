package com.ieltsaitutor.research;

/**
 * Labels shared with frontend/src/features/exam-hall/examHallContract.js.
 * Official IELTS band-descriptor prose must not be copied into this module.
 */
public final class ResearchContract {
    public static final String ESTIMATE_DISCLAIMER =
            "Band ước lượng bởi AI — Không phải điểm thi IELTS chính thức.";
    public static final String SYNTHETIC_SOURCE = "SYNTHETIC";
    public static final String CONDITION_LLM = "LLM";
    public static final String CONDITION_LLM_RAG = "LLM_RAG";
    public static final String SCORER_DETERMINISTIC_SAMPLE = "DETERMINISTIC_SAMPLE";
    public static final String SCORER_LLM = "LLM";
    public static final String RATER_SYNTHETIC_RUBRIC = "SYNTHETIC_RUBRIC";
    public static final String SUS_SEEDED = "SEEDED_SAMPLE";
    public static final String SUS_USER = "USER";
    public static final String PROMPT_VERSION = "writing-ab-v1";

    public static final String[] TASK1_CRITERIA = {
            "taskAchievement", "coherenceCohesion", "lexicalResource", "grammaticalRangeAccuracy"
    };
    public static final String[] TASK2_CRITERIA = {
            "taskResponse", "coherenceCohesion", "lexicalResource", "grammaticalRangeAccuracy"
    };

    private ResearchContract() {}
}
