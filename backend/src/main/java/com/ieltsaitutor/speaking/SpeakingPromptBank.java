package com.ieltsaitutor.speaking;

import java.util.List;
import java.util.Optional;

/**
 * Single source of truth for Speaking practice prompts across 10 official IELTS topic families
 * (10 Part 1, 10 Part 2 cue cards with 4 guiding points, 10 Part 3 analytical follow-ups matched
 * 1-to-1 by topic index with Part 2).
 */
public final class SpeakingPromptBank {
    private static final List<SpeakingPrompt> PROMPTS = List.of(
            // Part 1 — Introduction & Everyday Familiar Topics (4–5 mins)
            new SpeakingPrompt("speaking-p1-01", "PART_1", "Do you enjoy reading in your free time, and what kinds of books or articles do you usually choose?"),
            new SpeakingPrompt("speaking-p1-02", "PART_1", "What kind of place do you live in, and what do you like most about your neighbourhood?"),
            new SpeakingPrompt("speaking-p1-03", "PART_1", "Do you prefer to study or work in the morning or in the evening? Why?"),
            new SpeakingPrompt("speaking-p1-04", "PART_1", "How do you usually travel to school or work, and has your daily commute changed recently?"),
            new SpeakingPrompt("speaking-p1-05", "PART_1", "Which digital tool or mobile app helps you organise your daily tasks most effectively?"),
            new SpeakingPrompt("speaking-p1-06", "PART_1", "Do you prefer spending quiet weekends outdoors in parks or visiting indoor cultural venues?"),
            new SpeakingPrompt("speaking-p1-07", "PART_1", "What kind of physical exercise or sport do you do regularly to stay healthy?"),
            new SpeakingPrompt("speaking-p1-08", "PART_1", "How do you usually keep up with current news — through short videos, articles, or podcasts?"),
            new SpeakingPrompt("speaking-p1-09", "PART_1", "Are there any historic buildings or traditional neighbourhoods in your hometown that visitors notice?"),
            new SpeakingPrompt("speaking-p1-10", "PART_1", "What kind of work environment helps you stay motivated and productive during a busy week?"),

            // Part 2 — Individual Long Turn / Cue Cards (1 min prep + 1–2 mins talk)
            new SpeakingPrompt("speaking-p2-01", "PART_2",
                    "Describe a place where you like to study or concentrate. You should say: where it is, how often you go there, what makes the atmosphere suitable, and explain why you focus better there than elsewhere."),
            new SpeakingPrompt("speaking-p2-02", "PART_2",
                    "Describe a person who has helped you learn an important skill. You should say: who this person is, what skill they taught you, how they explained difficult steps, and explain why their guidance mattered to you."),
            new SpeakingPrompt("speaking-p2-03", "PART_2",
                    "Describe a memorable journey or short trip that you enjoyed. You should say: where you went, who travelled with you, what happened during the trip, and explain why you still remember it clearly."),
            new SpeakingPrompt("speaking-p2-04", "PART_2",
                    "Describe a piece of technology (not a smartphone) that made your study or work easier. You should say: what it is, when you started using it, how it changed your routine, and explain why you would recommend it."),
            new SpeakingPrompt("speaking-p2-05", "PART_2",
                    "Describe a public park, garden, or green space in a city you know well. You should say: where it is located, what people do there, how it looks in different times of day, and explain why it benefits the city."),
            new SpeakingPrompt("speaking-p2-06", "PART_2",
                    "Describe a challenge you overcame while preparing for an exam or project. You should say: what the goal was, what obstacle appeared, what strategy you used to solve it, and explain what you learned as a result."),
            new SpeakingPrompt("speaking-p2-07", "PART_2",
                    "Describe a healthy daily habit you adopted recently. You should say: what the habit is, what motivated you to start, how you maintained consistency, and explain how it improved your energy or mood."),
            new SpeakingPrompt("speaking-p2-08", "PART_2",
                    "Describe a historic building or museum you visited. You should say: where it is located, what architectural features stood out, what you learned during the visit, and explain why places like this should be preserved."),
            new SpeakingPrompt("speaking-p2-09", "PART_2",
                    "Describe an interesting science or news story you read or watched recently. You should say: what it was about, where you encountered it, why it caught your attention, and explain how it changed your perspective."),
            new SpeakingPrompt("speaking-p2-10", "PART_2",
                    "Describe a job or profession you find admirable. You should say: what the job involves, what skills or qualities it requires, how you learned about it, and explain why you respect people who do this work."),

            // Part 3 — Two-way Analytical Discussion (4–5 mins, paired 1-to-1 by topic with Part 2)
            new SpeakingPrompt("speaking-p3-01", "PART_3", "How can modern cities design public libraries and study spaces to support lifelong learning for adults?"),
            new SpeakingPrompt("speaking-p3-02", "PART_3", "Why do many adults find it harder to acquire a new skill or language than young children, and how can good teachers help?"),
            new SpeakingPrompt("speaking-p3-03", "PART_3", "Why do people value long-distance travel today, and how can popular destinations reduce the negative impacts of tourism?"),
            new SpeakingPrompt("speaking-p3-04", "PART_3", "In what ways does over-reliance on automated digital tools affect students' critical thinking skills?"),
            new SpeakingPrompt("speaking-p3-05", "PART_3", "How should fast-growing cities balance affordable housing expansion with preserving urban green spaces?"),
            new SpeakingPrompt("speaking-p3-06", "PART_3", "Why do some people perform better under strict deadlines while others produce higher quality work without time pressure?"),
            new SpeakingPrompt("speaking-p3-07", "PART_3", "Should public health campaigns focus more on educating individuals or on regulating urban environments and food labelling?"),
            new SpeakingPrompt("speaking-p3-08", "PART_3", "When is it justified for a city to demolish old buildings for modern infrastructure rather than restoring heritage structures?"),
            new SpeakingPrompt("speaking-p3-09", "PART_3", "How has algorithm-driven social media changed the reliability of journalism and how citizens verify science and news?"),
            new SpeakingPrompt("speaking-p3-10", "PART_3", "Which human capabilities are most likely to remain valuable in the workplace as routine technical tasks become automated?"));

    private SpeakingPromptBank() {}

    public static List<SpeakingPrompt> all() {
        return PROMPTS;
    }

    public static Optional<SpeakingPrompt> find(String id) {
        return PROMPTS.stream().filter(prompt -> prompt.id().equals(id)).findFirst();
    }
}
