package com.ieltsaitutor.writing;

import java.util.List;

/**
 * Curated bank of original exam-standard IELTS Academic Writing Task 1 and Task 2 prompts.
 * Task IDs strictly follow {@code task-1-*} and {@code task-2-*} prefixes so assessment routing works automatically.
 */
public final class WritingTaskBank {
    private static final List<WritingTask> TASKS = List.of(
            new WritingTask(
                    "task-1-academic-01",
                    "TASK_1",
                    "Academic Task 1 · Line & Bar Data",
                    "The chart summary compares the share of electricity generated from wind, solar, and hydroelectric sources across three European countries between 2005 and 2025 (Wind: 8% → 34% in Denmark, 4% → 22% in Spain, 2% → 15% in Italy; Solar rose sharpest after 2015 in Spain from 3% to 24%; Hydro remained steady at 16–19% in Italy). Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
                    150),
            new WritingTask(
                    "task-2-opinion-01",
                    "TASK_2",
                    "Essay Task 2 · Discuss Both Views",
                    "Some people believe that university education should focus primarily on preparing graduates for employment, while others argue that universities should advance academic theory and independent inquiry. Discuss both these views and give your own opinion.",
                    250),
            new WritingTask(
                    "task-1-process-02",
                    "TASK_1",
                    "Academic Task 1 · Process Diagram",
                    "The diagram stages describe a municipal rainwater harvesting system: (1) rooftop collection channels -> (2) coarse leaf-screen filter -> (3) underground sedimentation tank -> (4) sand-and-carbon filtration unit -> (5) UV disinfection chamber -> (6) distribution to household non-potable supply (garden irrigation & flushing) with overflow directed to storm drains. Summarise the process by selecting and reporting the main stages.",
                    150),
            new WritingTask(
                    "task-1-maps-03",
                    "TASK_1",
                    "Academic Task 1 · Comparative Floor Plans",
                    "Two floor plans show the ground floor of a university central library in 2005 and today: the central print-catalogue desks were replaced by self-service kiosks; the west newspaper room was converted into four soundproof group-study pods; a café and outdoor terrace were added along the south wall; quiet reading tables in the east wing were expanded from 40 to 64 seats. Summarise the main changes and make comparisons where relevant.",
                    150),
            new WritingTask(
                    "task-1-table-04",
                    "TASK_1",
                    "Academic Task 1 · Data Table",
                    "The table shows average daily commuting modes (%) and mean one-way travel time (minutes) in four metropolitan areas: Tokyo (Rail/Metro 68%, Car 12%, Active 20% · 44 mins), Amsterdam (Rail/Bus 28%, Car 24%, Cycling/Walking 48% · 26 mins), Los Angeles (Rail/Bus 9%, Car 84%, Active 7% · 36 mins), Melbourne (Rail/Tram 23%, Car 69%, Active 8% · 34 mins). Summarise the main features and make comparisons where relevant.",
                    150),
            new WritingTask(
                    "task-2-agree-02",
                    "TASK_2",
                    "Essay Task 2 · Agree or Disagree",
                    "Introducing congestion charges for private cars entering city centres during peak hours is the most effective way to reduce urban traffic and air pollution. To what extent do you agree or disagree?",
                    250),
            new WritingTask(
                    "task-2-problem-03",
                    "TASK_2",
                    "Essay Task 2 · Causes & Solutions",
                    "In many countries, secondary school and university students report greater difficulty sustaining concentration on long texts than previous generations. What are the main causes of this trend, and what practical measures can educators and individuals take to address it?",
                    250),
            new WritingTask(
                    "task-2-outweigh-04",
                    "TASK_2",
                    "Essay Task 2 · Advantages vs. Disadvantages",
                    "More universities are replacing traditional in-person lectures with recorded online modules while keeping small-group seminars on campus. Do the advantages of this hybrid model outweigh the disadvantages?",
                    250),
            new WritingTask(
                    "task-1-mixed-05",
                    "TASK_1",
                    "Academic Task 1 · Mixed Bar & Pie Charts",
                    "The bar chart compares average monthly household electricity usage (kWh) across four seasons (Winter 480, Spring 310, Summer 420, Autumn 330), while the pie chart breaks down annual electricity consumption by appliance (Heating & Cooling 44%, Water Heating 21%, Refrigeration & Cooking 19%, Lighting & Electronics 16%). Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
                    150),
            new WritingTask(
                    "task-1-pie-06",
                    "TASK_1",
                    "Academic Task 1 · Comparative Pie Charts",
                    "Two pie charts compare how a national research council allocated its science budget in 2010 and 2025: Renewable Energy & Climate rose from 14% to 31%; Biomedical Research grew from 28% to 33%; Basic Physics & Space fell from 24% to 15%; Agriculture & Food Science shifted from 18% to 12%; Humanities & Social Studies moved from 16% to 9%. Summarise the main changes and make comparisons where relevant.",
                    150),
            new WritingTask(
                    "task-1-cycle-07",
                    "TASK_1",
                    "Academic Task 1 · Natural Life Cycle",
                    "The diagram illustrates the natural life cycle of the Atlantic salmon: (1) eggs laid beneath clean river pebbles in upper freshwater streams (hatch in 5–6 months) -> (2) tiny 'fry' growing in slow-moving river pools -> (3) 'smolt' (12–15 cm) migrating downstream to estuaries to adapt to saltwater -> (4) adult salmon feeding in open ocean waters for 2–4 years (70–76 cm) -> (5) mature adults swimming back upstream to their natal rivers to spawn. Summarise the main stages.",
                    150),
            new WritingTask(
                    "task-2-twopart-05",
                    "TASK_2",
                    "Essay Task 2 · Two-Part Direct Question",
                    "In many urban centres, young adults are purchasing their first home significantly later in life than previous generations, or choosing to rent indefinitely. What are the primary reasons for this shift, and is it a positive or negative development for society?",
                    250),
            new WritingTask(
                    "task-2-posneg-06",
                    "TASK_2",
                    "Essay Task 2 · Positive or Negative Development",
                    "Hospitals and primary-care clinics are increasingly adopting automated diagnostic software to screen scans and patient records before a doctor reviews them. Do you consider this a positive or negative development?",
                    250),
            new WritingTask(
                    "task-2-priority-07",
                    "TASK_2",
                    "Essay Task 2 · Public Funding Priority",
                    "Some argue that national governments should invest substantial public funds in space exploration and satellite missions, whereas others contend that this money should be directed exclusively toward climate adaptation and healthcare on Earth. Discuss both views and give your own opinion.",
                    250));

    private WritingTaskBank() {}

    public static List<WritingTask> all() {
        return TASKS;
    }

    public static java.util.Optional<WritingTask> findById(String taskId) {
        if (taskId == null || taskId.isBlank()) return java.util.Optional.empty();
        return TASKS.stream().filter(task -> task.id().equalsIgnoreCase(taskId.trim())).findFirst();
    }
}
