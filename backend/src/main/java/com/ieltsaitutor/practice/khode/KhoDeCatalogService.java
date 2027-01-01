package com.ieltsaitutor.practice.khode;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import jakarta.annotation.PostConstruct;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.ieltsaitutor.practice.PracticeAttachment;
import com.ieltsaitutor.practice.PracticeParagraph;
import com.ieltsaitutor.practice.PracticePassage;
import com.ieltsaitutor.practice.PracticeQuestion;
import com.ieltsaitutor.practice.PracticeSet;
import com.ieltsaitutor.practice.repository.DatabasePracticeCatalogStore;
import com.ieltsaitutor.speaking.SpeakingPrompt;
import com.ieltsaitutor.writing.WritingTask;

/**
 * Loads curated public-official, BBC/Yale educational, and 2026 Speaking recall sets from local
 * {@code d:\ielts-ai\kho-de} into Reading, Listening, Writing, and Speaking catalogs without
 * touching hardcoded unit-test baselines.
 */
@Component
public class KhoDeCatalogService {
    private static final Logger log = LoggerFactory.getLogger(KhoDeCatalogService.class);
    private static final List<String> TFNG_OPTIONS = List.of("TRUE", "FALSE", "NOT GIVEN");
    private static final List<String> YNNG_OPTIONS = List.of("YES", "NO", "NOT GIVEN");
    private static final List<String> PEOPLE_OPTIONS = List.of(
            "Gavin Freeman", "Jocelyn Penna", "Clark Perry", "Jeff Bond");

    private final DatabasePracticeCatalogStore store;
    private final String configuredRoot;

    private volatile List<PracticeSet> loadedReadingSets = List.of();
    private volatile List<PracticeSet> loadedListeningSets = List.of();
    private volatile List<WritingTask> loadedWritingTasks = List.of();
    private volatile List<SpeakingPrompt> loadedSpeakingPrompts = List.of();

    public KhoDeCatalogService() {
        this(null, "");
    }

    @Autowired
    public KhoDeCatalogService(
            DatabasePracticeCatalogStore store,
            @Value("${khode.root-dir:}") String configuredRoot) {
        this.store = store;
        this.configuredRoot = configuredRoot == null ? "" : configuredRoot.trim();
        loadFromDisk();
    }

    @PostConstruct
    public void seedIntoCatalog() {
        if (store == null) return;
        for (PracticeSet set : loadedReadingSets) {
            store.save(set);
        }
        for (PracticeSet set : loadedListeningSets) {
            store.save(set);
        }
        if (!loadedReadingSets.isEmpty() || !loadedListeningSets.isEmpty()) {
            log.info("Loaded kho-de bank: {} reading, {} listening, {} writing, {} speaking prompts",
                    loadedReadingSets.size(), loadedListeningSets.size(),
                    loadedWritingTasks.size(), loadedSpeakingPrompts.size());
        }
    }

    public Optional<Path> resolveRootDir() {
        if (!configuredRoot.isBlank()) {
            Path p = Path.of(configuredRoot).toAbsolutePath().normalize();
            if (Files.isDirectory(p)) return Optional.of(p);
        }
        for (Path candidate : List.of(Path.of("kho-de"), Path.of("../kho-de"))) {
            Path abs = candidate.toAbsolutePath().normalize();
            if (Files.isDirectory(abs)) return Optional.of(abs);
        }
        return Optional.empty();
    }

    public List<PracticeSet> readingSets() { return loadedReadingSets; }
    public List<PracticeSet> listeningSets() { return loadedListeningSets; }
    public List<WritingTask> writingTasks() { return loadedWritingTasks; }
    public List<SpeakingPrompt> speakingPrompts() { return loadedSpeakingPrompts; }

    public Optional<WritingTask> findWritingTask(String taskId) {
        if (taskId == null || taskId.isBlank()) return Optional.empty();
        String trimmed = taskId.trim();
        return loadedWritingTasks.stream().filter(t -> t.id().equalsIgnoreCase(trimmed)).findFirst();
    }

    public Optional<SpeakingPrompt> findSpeakingPrompt(String promptId) {
        if (promptId == null || promptId.isBlank()) return Optional.empty();
        String trimmed = promptId.trim();
        return loadedSpeakingPrompts.stream().filter(p -> p.id().equals(trimmed)).findFirst();
    }

    private void loadFromDisk() {
        Optional<Path> rootOpt = resolveRootDir();
        if (rootOpt.isEmpty()) {
            log.info("Local kho-de folder not found; skipping external local exam bank seeding.");
            return;
        }
        Path root = rootOpt.get();
        this.loadedReadingSets = buildReadingSets(root);
        this.loadedListeningSets = buildListeningSets(root);
        this.loadedWritingTasks = buildWritingTasks(root);
        this.loadedSpeakingPrompts = KhoDeSpeakingParser.parse(root.resolve("Bo_De_Speaking_2026.md"));
    }

    private List<PracticeSet> buildListeningSets(Path root) {
        List<PracticeSet> sets = new ArrayList<>();

        // 1. Official IELTS Access Arrangements Full Test MP3 — Section 2 (Q11-20)
        Path extraTimeDir = root.resolve("listening/IELTS_Official_AccessArrangements_ExtraTime_Test1");
        Path extraTimeMp3 = extraTimeDir.resolve("Listening_Audio.mp3");
        Path extraTimePaper = extraTimeDir.resolve("Question_Paper.pdf");
        if (Files.isRegularFile(extraTimeMp3)) {
            List<PracticeAttachment> att = Files.isRegularFile(extraTimePaper)
                    ? List.of(new PracticeAttachment("Question Paper PDF (Chính thức)", media(root, extraTimePaper), "question_pdf"))
                    : List.of();
            sets.add(new PracticeSet(
                    "khode-listening-official-aa-s2",
                    "Listening",
                    "IELTS Official Sample Test · Section 2: University Counselling (Q11–20)",
                    "Audio chính thức IELTS.org (Extra Time sample): nghe phần Section 2 (~p.4 trong Question Paper) về dịch vụ tư vấn sinh viên. Lưu ý bản Access Arrangements phát mỗi đoạn 2 lần.",
                    List.of(
                            q("khode-aa-q11", "Q11. The Counselling Service may contact tutors if",
                                    List.of("they are too slow in marking assignments.", "they give students a lot of work.", "they don't inform students about their progress."),
                                    "C", "Official Answer Key: C"),
                            q("khode-aa-q12", "Q12. Stress may be caused by",
                                    List.of("new teachers.", "time pressure.", "unfamiliar subject matter."),
                                    "B", "Official Answer Key: B"),
                            q("khode-aa-q13", "Q13. International students may find stress difficult to handle because",
                                    List.of("they lack support from family and friends.", "they don't have time to make new friends.", "they find it difficult to socialise."),
                                    "A", "Official Answer Key: A"),
                            q("khode-aa-q14", "Q14. A personal crisis may be caused by",
                                    List.of("studying for too long overseas.", "business problems in the students' own country.", "disruptions to personal relationships."),
                                    "C", "Official Answer Key: C"),
                            q("khode-aa-q15", "Q15. Students may lose self-esteem if",
                                    List.of("they have to change courses.", "they don't complete a course.", "their family puts too much pressure on them."),
                                    "B", "Official Answer Key: B"),
                            q("khode-aa-q16", "Q16. Students should consult Glenda Roberts if",
                                    List.of("their general health is poor.", "their diet is too strict.", "they can't eat the local food."),
                                    "C", "Official Answer Key: C"),
                            q("khode-aa-q17", "Q17. Students in financial difficulties can receive",
                                    List.of("assistance to buy books.", "a loan to pay their course fees.", "a no-interest loan to cover study expenses."),
                                    "A", "Official Answer Key: A"),
                            q("khode-aa-q18", "Q18. Loans are also available to students who",
                                    List.of("can't pay their rent.", "need to buy furniture.", "can't cover their living expenses."),
                                    "B", "Official Answer Key: B"),
                            q("khode-aa-q19", "Q19. The number of students counselled by the service last year was",
                                    List.of("214.", "240.", "2,600."),
                                    "B", "Official Answer Key: B"),
                            q("khode-aa-q20", "Q20. The speaker thinks the Counselling Service",
                                    List.of("has been effective in spite of staff shortages.", "is under-used by students.", "has suffered badly because of staff cuts."),
                                    "A", "Official Answer Key: A")),
                    null,
                    media(root, extraTimeMp3),
                    att));

            // 2. Same Official MP3 — Section 4: Corporate Crime Lecture (Q31-38)
            sets.add(new PracticeSet(
                    "khode-listening-official-aa-s4",
                    "Listening",
                    "IELTS Official Sample Test · Section 4: Corporate Crime Lecture (Q31–36)",
                    "Audio chính thức IELTS.org (Section 4 trong cùng file Listening_Audio.mp3): bài giảng học thuật về Corporate Crime kèm câu hỏi MCQ và kiểm tra từ khóa note completion.",
                    List.of(
                            q("khode-aa-q31", "Q31. Corporate crime is generally committed",
                                    List.of("against individuals.", "by groups.", "for companies."),
                                    "C", "Official Answer Key: C"),
                            q("khode-aa-q32", "Q32. Corporate crime does NOT include",
                                    List.of("employees stealing from their company.", "unintentional crime by employees.", "fraud resulting from company policy."),
                                    "A", "Official Answer Key: A"),
                            q("khode-aa-q33", "Q33. Corporate crime has been ignored by the ______ (e.g. films)",
                                    List.of("law courts", "mass media", "police departments"),
                                    "B", "Official Answer Key: mass media / media"),
                            q("khode-aa-q34", "Q34. It has also been ignored by ______",
                                    List.of("academic circles", "international banks", "small retailers"),
                                    "A", "Official Answer Key: academic circles"),
                            q("khode-aa-q35", "Q35. One reason is that it is more complex and needs ______",
                                    List.of("strict witnesses", "public sympathy", "specialist knowledge"),
                                    "C", "Official Answer Key: specialist knowledge / specialised knowledge"),
                            q("khode-aa-q36", "Q36. Economic effects: corporate crime can make large ______ for a company.",
                                    List.of("legal penalties", "illegal profits", "tax refunds"),
                                    "B", "Official Answer Key: illegal profit / illegal profits")),
                    null,
                    media(root, extraTimeMp3),
                    att));
        }

        // 3. IELTS.org 2023 Sample Task 2 — Shipping Insurance MCQ
        Path paper2023Dir = root.resolve("listening/IELTS_Official_Paper_SampleTasks_2023");
        Path task2Mp3 = paper2023Dir.resolve("audio/ielts-listening-sample-task-2-multiple-choice.mp3");
        if (Files.isRegularFile(task2Mp3)) {
            sets.add(new PracticeSet(
                    "khode-listening-official-2023-mcq",
                    "Listening",
                    "IELTS.org Official Sample Task 2 · Shipping Insurance (Part 1)",
                    "Audio chính thức IELTS.org (Sample Task 2, Multiple Choice Part 1): khách hàng trao đổi gói bảo hiểm và điểm giao nhận kiện hàng.",
                    List.of(
                            q("khode-t2-q9", "Q9. Type of insurance chosen by the customer",
                                    List.of("Economy", "Standard", "Premium"),
                                    "C", "Customer rejects Economy ('I've been stung before with Economy') and chooses the highest (Premium)."),
                            q("khode-t2-q10", "Q10. Customer wants goods delivered to",
                                    List.of("port", "home", "depot"),
                                    "A", "Customer confirms: 'The port'd be fine – I've got transport that end.'")),
                    new PracticePassage("Tapescript · IELTS.org Task 2", List.of(
                            new PracticeParagraph("khode-t2-ts1",
                                    "Agent: There's really three rates according to quality of insurance cover – the highest comprehensive cover which is Premium rate, then Standard rate and Economy rate."),
                            new PracticeParagraph("khode-t2-ts2",
                                    "Customer: Oh I've been stung before with Economy insurance so I'll go for the highest. The port'd be fine – I've got transport that end."))),
                    media(root, task2Mp3),
                    List.of()));
        }

        // 4. IELTS.org 2023 Sample Task 5 — Jack & Tutor Matching (Part 3)
        Path task5Mp3 = paper2023Dir.resolve("audio/ielts-listening-sample-task-5-matching.mp3");
        if (Files.isRegularFile(task5Mp3)) {
            List<String> stanceOptions = List.of(
                    "He'll definitely do it.",
                    "He may or may not do it.",
                    "He won't do it.");
            sets.add(new PracticeSet(
                    "khode-listening-official-2023-matching",
                    "Listening",
                    "IELTS.org Official Sample Task 5 · Course Options Tutorial (Part 3)",
                    "Audio chính thức IELTS.org (~3 phút, Part 3 Matching): Jack trao đổi với Dr Ray về 5 học phần tự chọn cho học kỳ tới.",
                    List.of(
                            q("khode-t5-q21", "Q21. Media Studies — Jack's decision", stanceOptions, "C",
                                    "Official Key: C (Jack prefers something completely new rather than repeating covered material)."),
                            q("khode-t5-q22", "Q22. Women and Power — Jack's decision", stanceOptions, "A",
                                    "Official Key: A"),
                            q("khode-t5-q23", "Q23. Culture and Society — Jack's decision", stanceOptions, "B",
                                    "Official Key: B (Jack says 'anyway I'll think about that one')."),
                            q("khode-t5-q24", "Q24. Identity and Popular Culture — Jack's decision", stanceOptions, "B",
                                    "Official Key: B (Jack will wait until next week to see who runs the module)."),
                            q("khode-t5-q25", "Q25. Introduction to Cultural Theory — Jack's decision", stanceOptions, "C",
                                    "Official Key: C")),
                    null,
                    media(root, task5Mp3),
                    List.of()));
        }

        // 5. IDP Official Short-Answer Sample 2 MP3 — Robotic Float Project
        Path idpFloatMp3 = root.resolve("listening/IDP_Vietnam_Official_SampleTasks_Test1/Audio_Short_answer_Sample_2.mp3");
        Path idpFloatPdf = root.resolve("listening/IDP_Vietnam_Official_SampleTasks_Test1/Listening_Sample_Task_Short_Answer_2.pdf");
        if (Files.isRegularFile(idpFloatMp3)) {
            List<PracticeAttachment> att = Files.isRegularFile(idpFloatPdf)
                    ? List.of(new PracticeAttachment("Question Sheet PDF (IDP)", media(root, idpFloatPdf), "question_pdf"))
                    : List.of();
            sets.add(new PracticeSet(
                    "khode-listening-idp-float",
                    "Listening",
                    "IDP Official Sample · The Robotic Float Project (Part 3)",
                    "Audio dài chính thức IDP (~12 MB): bài nghe Part 3 về dự án Robotic Float quan trắc đại dương (kèm file PDF đề gốc 21–30).",
                    List.of(
                            q("khode-idp-q26", "What natural climate phenomenon does the Robotic Float Project monitor?",
                                    List.of("Volcanic eruptions", "El Niño", "Tectonic earthquakes", "Solar flares"),
                                    "B", "Question 26 in Sample Listening A references El Niño."),
                            q("khode-idp-q25", "Beside changes in salinity, what ocean variable does the float record?",
                                    List.of("Seafloor depth", "Temperature", "Plastic density", "Tidal noise"),
                                    "B", "Floats measure ocean salinity and temperature profile data for satellite relay.")),
                    null,
                    media(root, idpFloatMp3),
                    att));
        }

        // 6. BBC Learning English — All 7 downloaded 6 Minute English episodes
        sets.addAll(KhoDeBbcParser.loadBbcSets(root));

        // 7. Academic Stamina Lectures — BBC Reith 2025 & Yale PHIL 181
        Path reithMp3 = root.resolve("listening/BBC_ReithLectures_2025_MoralRevolution_Lecture1/Lecture1_A_Time_of_Monsters.mp3");
        Path reithTranscript = root.resolve("listening/BBC_ReithLectures_2025_MoralRevolution_Lecture1/Lecture1_Transcript.pdf");
        if (Files.isRegularFile(reithMp3)) {
            sets.add(new PracticeSet(
                    "khode-listening-reith-2025-1",
                    "Listening",
                    "BBC Reith Lectures 2025 · Lecture 1: A Time of Monsters (UK Stamina)",
                    "Bài giảng học thuật dài (~58 phút, giọng Anh - Anh) của sử gia Rutger Bregman giúp rèn sức bền nghe Part 4 & từ vựng trừu tượng (không phải đề thi IELTS).",
                    List.of(
                            q("khode-reith-q1", "According to the host Anita Anand, how old was Rutger Bregman when he wrote his first bestselling book?",
                                    List.of("19 years old", "25 years old", "35 years old", "42 years old"),
                                    "B", "Transcript: 'Now that first one was written when he was just 25 years of age.'"),
                            q("khode-reith-q2", "Which historical work does Bregman quote at the start of his lecture to illustrate societal decline?",
                                    List.of("Adam Smith's Wealth of Nations", "Edward Gibbon's Decline and Fall of the Roman Empire", "Plato's Republic"),
                                    "B", "Transcript cites Edward Gibbon's Decline and Fall of the Roman Empire.")),
                    null,
                    media(root, reithMp3),
                    Files.isRegularFile(reithTranscript)
                            ? List.of(new PracticeAttachment("Lecture 1 Transcript PDF", media(root, reithTranscript), "transcript"))
                            : List.of()));
        }

        Path yaleMp3 = root.resolve("listening/Yale_OYC_PHIL181_Lecture1/Lecture1_Audio.mp3");
        Path yaleTxt = root.resolve("listening/Yale_OYC_PHIL181_Lecture1/Lecture1_Transcript.txt");
        Path yaleGuide = root.resolve("listening/Yale_OYC_PHIL181_Lecture1/Reading_Guide_1.pdf");
        if (Files.isRegularFile(yaleMp3)) {
            List<PracticeAttachment> yaleAtt = new ArrayList<>();
            if (Files.isRegularFile(yaleTxt)) yaleAtt.add(new PracticeAttachment("Official Transcript (TXT)", media(root, yaleTxt), "transcript"));
            if (Files.isRegularFile(yaleGuide)) yaleAtt.add(new PracticeAttachment("Reading Guide PDF", media(root, yaleGuide), "reference_pdf"));
            sets.add(new PracticeSet(
                    "khode-listening-yale-phil181-1",
                    "Listening",
                    "Yale Open Courses · PHIL 181 Lecture 1 (US Academic Lecture)",
                    "Bài giảng đại học Yale (~43 phút, Creative Commons, giọng Anh - Mỹ) của GS Tamar Gendler về Triết học & Khoa học Bản chất Con người.",
                    List.of(
                            q("khode-yale-q1", "Besides Philosophy, which two academic areas allow credit for this cross-listed Yale course?",
                                    List.of("Biology and Physics", "Cognitive Science and Psychology", "Economics and Law"),
                                    "B", "Official overview/transcript notes Cognitive Science and Psychology."),
                            q("khode-yale-q2", "Which classic thought experiment is NOT listed among the three introductory lecture examples?",
                                    List.of("The Ring of Gyges", "Trolley problems", "Prisoner's naval radar", "Procrastination"),
                                    "C", "The three examples are The Ring of Gyges, Trolley problems, and Procrastination.")),
                    null,
                    media(root, yaleMp3),
                    yaleAtt));
        }

        return sets;
    }

    private List<PracticeSet> buildReadingSets(Path root) {
        List<PracticeSet> sets = new ArrayList<>();
        Path acadText = root.resolve("reading/Reading_IELTS_Academic_LargePrint_Text_2025.pdf");
        Path acadQues = root.resolve("reading/Reading_IELTS_Academic_LargePrint_Questions_2025.pdf");
        if (Files.isRegularFile(acadText)) {
            List<PracticeAttachment> acadAtt = new ArrayList<>();
            acadAtt.add(new PracticeAttachment("Text Booklet PDF (Chính thức)", media(root, acadText), "text_pdf"));
            if (Files.isRegularFile(acadQues)) {
                acadAtt.add(new PracticeAttachment("Question Booklet PDF (Chính thức)", media(root, acadQues), "question_pdf"));
            }

            try {
                // Passage 1: Rags to Riches (pages 2-4)
                String p1Text = KhoDePdfSupport.extractText(acadText, 2, 4);
                sets.add(new PracticeSet(
                        "khode-reading-academic-2025-p1",
                        "Reading",
                        "IELTS Official Academic Reading · Passage 1: Rags to Riches",
                        "Đề thi mẫu chính thức IELTS.org (Academic 2025, Q1–6 True/False/Not Given + kiểm tra chi tiết nghiên cứu): vật liệu sinh học từ hàm giun biển.",
                        List.of(
                                q("khode-r1-q1", "1. The natural world is often the first place people think about with regard to new engineering materials.", TFNG_OPTIONS, "B", "Official Key: FALSE — 'the animal kingdom rarely comes to mind.'"),
                                q("khode-r1-q2", "2. Spider-silk is a natural substance that can be used in the production of certain types of specialist clothing.", TFNG_OPTIONS, "A", "Official Key: TRUE — used in bulletproof jackets."),
                                q("khode-r1-q3", "3. According to fishermen, ragworm numbers in the North Atlantic have increased.", TFNG_OPTIONS, "C", "Official Key: NOT GIVEN"),
                                q("khode-r1-q4", "4. Apart from its jaw, the rest of a ragworm is soft.", TFNG_OPTIONS, "A", "Official Key: TRUE"),
                                q("khode-r1-q5", "5. Some synthetic plastics are weaker than ragworm jaws.", TFNG_OPTIONS, "A", "Official Key: TRUE"),
                                q("khode-r1-q6", "6. Ragworms that live in clean water have less zinc in their jaws than those that live in dirty water.", TFNG_OPTIONS, "B", "Official Key: FALSE"),
                                q("khode-r1-q7", "7. Dr Broomell and Dr Waite found ragworm jaws were very strong but also very ______.",
                                        List.of("heavy", "light", "brittle", "flexible"), "B", "Official Key Q7: light"),
                                q("khode-r1-q10", "10. Besides zinc, they discovered large quantities of ______ in the protein mix.",
                                        List.of("calcium", "iron", "histidine", "silica"), "C", "Official Key Q10: histidine")),
                        KhoDePdfSupport.toPassage("khode-r1", "Rags to Riches — The jaws of ragworms may yield a valuable new material", p1Text),
                        null,
                        acadAtt));

                // Passage 2: The Nature and Aims of Archaeology (pages 5-8)
                String p2Text = KhoDePdfSupport.extractText(acadText, 5, 8);
                sets.add(new PracticeSet(
                        "khode-reading-academic-2025-p2",
                        "Reading",
                        "IELTS Official Academic Reading · Passage 2: Nature & Aims of Archaeology",
                        "Đề thi mẫu chính thức IELTS.org (Academic 2025, Q14–18 Yes/No/Not Given + kiểm tra ý chính): bản chất và mục tiêu của khảo cổ học.",
                        List.of(
                                q("khode-r2-q14", "14. Archaeology involves creativity as well as careful investigative work.", YNNG_OPTIONS, "A", "Official Key: YES"),
                                q("khode-r2-q15", "15. Archaeologists must be able to translate texts from ancient languages.", YNNG_OPTIONS, "C", "Official Key: NOT GIVEN"),
                                q("khode-r2-q16", "16. Movies give a realistic picture of the work of archaeologists.", YNNG_OPTIONS, "B", "Official Key: NO"),
                                q("khode-r2-q17", "17. Archaeology is a more demanding study than anthropology.", YNNG_OPTIONS, "C", "Official Key: NOT GIVEN"),
                                q("khode-r2-q18", "18. The history of Europe has been documented since 3000 BC.", YNNG_OPTIONS, "B", "Official Key: NO")),
                        KhoDePdfSupport.toPassage("khode-r2", "The Nature and Aims of Archaeology", p2Text),
                        null,
                        acadAtt));

                // Passage 3: Winning With Our Minds (pages 9-12)
                String p3Text = KhoDePdfSupport.extractText(acadText, 9, 12);
                sets.add(new PracticeSet(
                        "khode-reading-academic-2025-p3",
                        "Reading",
                        "IELTS Official Academic Reading · Passage 3: Winning With Our Minds",
                        "Đề thi mẫu chính thức IELTS.org (Academic 2025, Q27–33 Matching People + Q40 Subtitle): tâm lý học thể thao và tư duy thành tích đỉnh cao.",
                        List.of(
                                q("khode-r3-q27", "27. You need to focus on exactly what you want to achieve as well as all the steps needed to achieve it.", PEOPLE_OPTIONS, "B", "Official Key: B (Jocelyn Penna)"),
                                q("khode-r3-q28", "28. You are more likely to succeed if you recognise that you have prepared well.", PEOPLE_OPTIONS, "B", "Official Key: B (Jocelyn Penna)"),
                                q("khode-r3-q29", "29. Some people want to win and others don't want to lose.", PEOPLE_OPTIONS, "A", "Official Key: A (Gavin Freeman)"),
                                q("khode-r3-q30", "30. A fear of losing should be faced.", PEOPLE_OPTIONS, "C", "Official Key: C (Clark Perry)"),
                                q("khode-r3-q31", "31. Some people only attempt to do things they know they will achieve.", PEOPLE_OPTIONS, "A", "Official Key: A (Gavin Freeman)"),
                                q("khode-r3-q32", "32. Successful people actively use available resources.", PEOPLE_OPTIONS, "D", "Official Key: D (Jeff Bond)"),
                                q("khode-r3-q33", "33. It is better to think about the here and now rather than what you will do next.", PEOPLE_OPTIONS, "C", "Official Key: C (Clark Perry)"),
                                q("khode-r3-q40", "40. Which is the most suitable subtitle for Reading Passage 3?",
                                        List.of(
                                                "Motivational techniques for business success",
                                                "How facing difficulties can lead to success",
                                                "Sports psychologists describe what we can learn from the minds of champions",
                                                "Psychologists disagree on why some talented athletes fail while others succeed"),
                                        "C", "Official Key: C")),
                        KhoDePdfSupport.toPassage("khode-r3", "Winning With Our Minds", p3Text),
                        null,
                        acadAtt));
            } catch (IOException ex) {
                log.warn("Failed reading Academic 2025 Reading PDFs: {}", ex.getMessage());
            }
        }

        // General Training 2025 — Section 1 Rideline Information Service (Q8-14)
        Path gtText = root.resolve("reading/Reading_IELTS_General_Training_LargePrint_Text_2025.pdf");
        Path gtQues = root.resolve("reading/Reading_IELTS_General_Training_LargePrint_Questions_2025.pdf");
        if (Files.isRegularFile(gtText)) {
            List<PracticeAttachment> gtAtt = new ArrayList<>();
            gtAtt.add(new PracticeAttachment("GT Text Booklet PDF (Chính thức)", media(root, gtText), "text_pdf"));
            if (Files.isRegularFile(gtQues)) {
                gtAtt.add(new PracticeAttachment("GT Question Booklet PDF (Chính thức)", media(root, gtQues), "question_pdf"));
            }
            try {
                String gtS1 = KhoDePdfSupport.extractText(gtText, 4, 5);
                sets.add(new PracticeSet(
                        "khode-reading-gt-2025-rideline",
                        "Reading",
                        "IELTS Official General Training Reading · Rideline Public Transport (Q8–14)",
                        "Đề thi mẫu chính thức IELTS General Training 2025: thông tin vé và dịch vụ xe buýt Rideline tại Auckland.",
                        List.of(
                                q("khode-gt-q8", "8. Rideline gives advice on transport services in cities throughout the country.", TFNG_OPTIONS, "B", "Official Key: FALSE — Auckland city only; intercity has a separate phone service."),
                                q("khode-gt-q9", "9. Passengers are able to purchase a smart card from the driver.", TFNG_OPTIONS, "C", "Official Key: NOT GIVEN"),
                                q("khode-gt-q10", "10. Drivers can only accept the exact amount of money for a cash fare.", TFNG_OPTIONS, "B", "Official Key: FALSE — small notes can usually be accepted and change given."),
                                q("khode-gt-q11", "11. Stage points are evenly spaced along the route.", TFNG_OPTIONS, "A", "Official Key: TRUE — set every four kilometres."),
                                q("khode-gt-q12", "12. All tertiary students travel at half the adult fare.", TFNG_OPTIONS, "C", "Official Key: NOT GIVEN"),
                                q("khode-gt-q13", "13. Senior citizen fares apply at all hours during weekdays.", TFNG_OPTIONS, "B", "Official Key: FALSE — not available before 9am on weekdays."),
                                q("khode-gt-q14", "14. Visitors are encouraged to buy a 24-hour Discovery Pass.", TFNG_OPTIONS, "A", "Official Key: TRUE")),
                        KhoDePdfSupport.toPassage("khode-gt", "Rideline Information Service (Auckland)", gtS1),
                        null,
                        gtAtt));
            } catch (IOException ex) {
                log.warn("Failed reading General Training 2025 Reading PDF: {}", ex.getMessage());
            }
        }

        // Academic Sample Tasks 2023 — Marie Curie TFNG
        Path acad2023 = root.resolve("reading/Reading_IELTS_Academic_Sample_Tasks_2023.pdf");
        if (Files.isRegularFile(acad2023)) {
            try {
                String curieRaw = KhoDePdfSupport.extractText(acad2023, 12, 12);
                sets.add(new PracticeSet(
                        "khode-reading-academic-2023-curie",
                        "Reading",
                        "IELTS.org Official Sample Task · Marie Curie (True / False / Not Given)",
                        "Bài mẫu chính thức IELTS.org (Sample Tasks 2023): luyện nhận diện True / False / Not Given về nhà khoa học Marie Curie.",
                        List.of(
                                q("khode-curie-q1", "1. Marie Curie's husband was a joint winner of both Marie's Nobel Prizes.", TFNG_OPTIONS, "B", "Official Key: FALSE — Marie was sole winner of the 1911 Nobel Prize for Chemistry."),
                                q("khode-curie-q2", "2. Marie became interested in science when she was a child.", TFNG_OPTIONS, "C", "Official Key: NOT GIVEN"),
                                q("khode-curie-q3", "3. Marie was able to attend the Sorbonne because of her sister's financial contribution.", TFNG_OPTIONS, "A", "Official Key: TRUE — Bronia fulfilled the mutual promise to help fund her studies.")),
                        KhoDePdfSupport.toPassage("khode-curie", "The Life and Work of Marie Curie", curieRaw),
                        null,
                        List.of(new PracticeAttachment("Sample Tasks 2023 PDF", media(root, acad2023), "question_pdf"))));
            } catch (IOException ex) {
                log.warn("Failed reading Academic Sample Tasks 2023 PDF: {}", ex.getMessage());
            }
        }

        return sets;
    }

    private List<WritingTask> buildWritingTasks(Path root) {
        List<WritingTask> tasks = new ArrayList<>();
        Path acad2024 = root.resolve("writing/Writing_IELTS_Academic_LargePrint_FullTest_2024.pdf");
        Path gt2024 = root.resolve("writing/Writing_IELTS_General_Training_LargePrint_FullTest_2024.pdf");
        Path acad2023 = root.resolve("writing/Writing_IELTS_Academic_Sample_Tasks_2023.pdf");
        Path gt2023 = root.resolve("writing/Writing_IELTS_General_Training_Sample_Tasks_2023.pdf");
        Path acadComments = root.resolve("writing/Writing_IELTS_Academic_Examiner_Comments_2023.pdf");
        Path gtComments = root.resolve("writing/Writing_IELTS_General_Training_Examiner_Comments_2023.pdf");

        String acad2024Url = Files.isRegularFile(acad2024) ? media(root, acad2024) : null;
        String gt2024Url = Files.isRegularFile(gt2024) ? media(root, gt2024) : null;
        String acad2023Url = Files.isRegularFile(acadComments) ? media(root, acadComments) : (Files.isRegularFile(acad2023) ? media(root, acad2023) : null);
        String gt2023Url = Files.isRegularFile(gtComments) ? media(root, gtComments) : (Files.isRegularFile(gt2023) ? media(root, gt2023) : null);

        tasks.add(new WritingTask(
                "task-1-khode-bicycle-2024",
                "TASK_1",
                "Kho đề Chính thức 2024 · Bicycle Usage by Age Table (Academic)",
                "The table gives information about the percentage of the population by age group in one town who rode a bicycle in June 2011 (0–9: Male 51.3%, Female 50.3%; 10–17: Male 42.2%, Female 24.6%; 18–39: Male 17.1%, Female 9.7%; 40–59: Male 12.3%, Female 8.0%; 60+: Male 18.5%, Female 13.2%). Summarise the information by selecting and reporting the main features, and make comparisons where relevant.",
                150,
                acad2024Url));

        tasks.add(new WritingTask(
                "task-2-khode-science-gov-2024",
                "TASK_2",
                "Kho đề Chính thức 2024 · Government vs. Private Scientific Research (Academic)",
                "Scientific research should be carried out and controlled by governments, rather than by private companies. To what extent do you agree or disagree? Give reasons for your answer and include any relevant examples from your own knowledge or experience.",
                250,
                acad2024Url));

        tasks.add(new WritingTask(
                "task-1-khode-gt-suitcase-2024",
                "TASK_1",
                "Kho đề Chính thức 2024 · Informal Letter: Borrowed Suitcase (General Training)",
                "A friend borrowed a suitcase from you some time ago and has not yet returned it. Write a letter to this friend. In your letter: remind your friend about the suitcase; explain why you need it now; suggest how your friend can return the suitcase to you.",
                150,
                gt2024Url));

        tasks.add(new WritingTask(
                "task-2-khode-gt-taxes-2024",
                "TASK_2",
                "Kho đề Chính thức 2024 · High Taxes & Public Services (General Training)",
                "Some people think that high taxes are necessary so that the government will have enough money to provide good public services for the population. Others disagree. Discuss both these views and give your own opinion.",
                250,
                gt2024Url));

        tasks.add(new WritingTask(
                "task-2-khode-wealth-2023",
                "TASK_2",
                "Kho đề Chính thức 2023 · Wealth & Adult Resilience (Examiner Scripts)",
                "Children who are brought up in families that do not have large amounts of money are better prepared to deal with the problems of adult life than children brought up by wealthy parents. To what extent do you agree or disagree with this opinion?",
                250,
                acad2023Url));

        tasks.add(new WritingTask(
                "task-2-khode-tourism-2023",
                "TASK_2",
                "Kho đề Chính thức 2023 · International Tourism Impact (Examiner Scripts)",
                "International tourism has brought enormous benefit to many places. At the same time, there is concern about its impact on local inhabitants and the environment. Do the disadvantages of international tourism outweigh the advantages?",
                250,
                acad2023Url));

        tasks.add(new WritingTask(
                "task-1-khode-gt-library-2023",
                "TASK_1",
                "Kho đề Chính thức 2023 · Public Library Feedback Letter (General Training)",
                "Your local public library wants to make improvements to their services and facilities. Write a letter to the librarian: describe what you like about the library; say what you don't like; make suggestions for improvements.",
                150,
                gt2023Url));

        tasks.add(new WritingTask(
                "task-2-khode-gt-shopping-2023",
                "TASK_2",
                "Kho đề Chính thức 2023 · Shopping as Leisure Activity (General Training)",
                "Shopping is becoming more and more popular as a leisure activity. However, some people feel that this has both positive and negative effects. Why is shopping so popular? What effects does its increase in popularity have on individuals and on society?",
                250,
                gt2023Url));

        return tasks;
    }

    private static PracticeQuestion q(String id, String prompt, List<String> options, String key, String explanation) {
        return new PracticeQuestion(id, prompt, options, key, explanation);
    }

    private static String media(Path root, Path file) {
        String rel = root.relativize(file).toString().replace('\\', '/');
        return "/api/practice/kho-de/media/" + rel;
    }
}
