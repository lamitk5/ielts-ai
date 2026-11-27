package com.ieltsaitutor.learning.lessons;

import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;

/**
 * Curated 4-skill IELTS Academic lesson curriculum (16 lessons: 4 per skill) synthesized from
 * public IELTS.org & British Council specifications. Original pedagogical text; zero copyrighted copies.
 */
@Service
public class IeltsLessonCatalog {

    public record SkillExamOverview(
            String skill,
            String duration,
            String structure,
            String scoringRule,
            List<String> bandBenchmarks,
            String sourceLabel,
            String sourceUrl) {}

    public record OfficialReference(
            String title,
            String organization,
            String url,
            String scopeNote) {}

    public record CurriculumResponse(
            List<SkillExamOverview> examOverviews,
            List<IeltsLesson> lessons,
            List<OfficialReference> officialReferences,
            String contentProvenanceNote) {}

    private static final String PROVENANCE_NOTE =
            "Quy chuẩn cấu trúc, thời lượng, thang quy đổi điểm và 4 tiêu chí chấm được tổng hợp từ tài liệu công khai chính thức của IELTS.org và British Council (TakeIELTS). "
            + "Các đoạn đọc, kịch bản nghe, đề viết, cue card nói và câu hỏi kiểm tra nhanh đều do dự án tự biên soạn mới (PROJECT_CREATED) bám theo đúng định dạng công khai — không sao chép đề thi có bản quyền hay sách Cambridge IELTS.";

    private static final List<OfficialReference> OFFICIAL_REFERENCES = List.of(
            new OfficialReference(
                    "1. IELTS Academic Sample Test Questions (Full 4 Skills)",
                    "IELTS.org",
                    "https://www.ielts.org/about-ielts/ielts-sample-test-questions/academic-sample-test-questions",
                    "Bộ đề thi mẫu IELTS Academic chính thức đủ 4 kỹ năng Listening, Reading, Writing, Speaking."),
            new OfficialReference(
                    "2. IELTS Academic Reading Sample Tasks",
                    "IELTS.org",
                    "https://www.ielts.org/about-ielts/ielts-sample-test-questions/academic-reading-sample-tasks",
                    "Đề mẫu chuyên sâu các dạng câu hỏi Academic Reading (T/F/NG, Matching Headings, Summary, MCQ)."),
            new OfficialReference(
                    "3. IELTS General Training Sample Test Questions",
                    "IELTS.org",
                    "https://www.ielts.org/about-ielts/ielts-sample-test-questions/general-training-sample-test-questions",
                    "Bộ đề mẫu chính thức cho hệ General Training (Reading & Writing Letter/Essay)."),
            new OfficialReference(
                    "4. IELTS Sample Test Questions Hub (EN-US)",
                    "IELTS.org",
                    "https://www.ielts.org/en-us/for-test-takers/sample-test-questions",
                    "Cổng tải đề mẫu và đáp án công khai trực tiếp từ tổ chức khảo thí IELTS."),
            new OfficialReference(
                    "5. IELTS Official Trial Test & Familiarisation",
                    "IELTS.org",
                    "https://www.ielts.org/for-test-takers/prepare-for-the-test/ielts-trial-test",
                    "Chương trình thi thử chuẩn điều kiện phòng thi thật của IELTS."),
            new OfficialReference(
                    "6. IELTS Test Format (Listening, Reading, Writing, Speaking)",
                    "IELTS.org",
                    "https://www.ielts.org/en-us/about-ielts/ielts-test-format",
                    "Quy chuẩn chính thức về thời lượng, số phần, số câu hỏi và các dạng câu hỏi của 4 kỹ năng."),
            new OfficialReference(
                    "7. IELTS Scoring in Detail & Band Conversion",
                    "IELTS.org",
                    "https://www.ielts.org/en-us/about-ielts/ielts-scoring-in-detail",
                    "Thang điểm 9 band, mốc quy đổi điểm Listening/Reading và 4 tiêu chí đánh giá Writing/Speaking."),
            new OfficialReference(
                    "8. IELTS Writing & Speaking Band Descriptors (Public Criteria)",
                    "IELTS.org & British Council",
                    "https://www.britishcouncil.vn/sites/default/files/ielts_speaking_band_descriptors.pdf",
                    "Bảng tiêu chí chấm công khai cho Speaking (FC, LR, GRA, Pronunciation) song song với Writing Band Descriptors tại https://www.ielts.org/about-ielts/guidance-for-organisations/writing-band-descriptors."),
            new OfficialReference(
                    "9. IELTS on Computer Familiarisation Test (L/R/W)",
                    "British Council (TakeIELTS)",
                    "https://takeielts.britishcouncil.org/take-ielts/prepare/ielts-on-computer-familiarisation-test",
                    "Bài thi thử mô phỏng trực tiếp giao diện thi trên máy tính chính thức."),
            new OfficialReference(
                    "10. Free IELTS Academic Practice & Mock Tests",
                    "British Council (TakeIELTS)",
                    "https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-practice-tests/academic",
                    "Đề luyện tập Academic miễn phí cho cả 4 kỹ năng trên cổng TakeIELTS."),
            new OfficialReference(
                    "11. Free IELTS Listening Practice Tests (Audio & Transcripts)",
                    "British Council (TakeIELTS)",
                    "https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-practice-tests/listening",
                    "Đề luyện Nghe có file âm thanh chuẩn và transcript đầy đủ."),
            new OfficialReference(
                    "12. Free IELTS General Training Reading Practice Tests",
                    "British Council (TakeIELTS)",
                    "https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-practice-tests/general-training/reading",
                    "Đề luyện Đọc General Training cho ngữ cảnh công việc và đời sống."),
            new OfficialReference(
                    "13. Free IELTS General Training Writing Practice Tests",
                    "British Council (TakeIELTS)",
                    "https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-practice-tests/general-training/writing",
                    "Đề luyện viết thư Task 1 và bài luận Task 2 General Training."),
            new OfficialReference(
                    "14. IDP IELTS Free Practice Tests & Computer Sample Test",
                    "IDP IELTS",
                    "https://www.ielts.idp.com/prepare/article/free-practice-tests",
                    "Bộ đề thi thử 4 kỹ năng miễn phí và làm quen thi máy chính thức từ IDP."),
            new OfficialReference(
                    "15. Cambridge English — IELTS Official Preparation & Sample Papers",
                    "Cambridge University Press & Assessment",
                    "https://www.cambridgeenglish.org/exams-and-tests/ielts/preparation/",
                    "Tài liệu ôn luyện và đề mẫu chính thức từ đơn vị biên soạn đề thi IELTS."));

    private static final List<SkillExamOverview> OVERVIEWS = List.of(
            new SkillExamOverview(
                    "LISTENING",
                    "30 phút nghe (+ 2 phút kiểm tra trên máy)",
                    "4 Parts · 40 câu (Part 1–2 giao tiếp xã hội, Part 3–4 thảo luận & bài giảng học thuật). Chỉ nghe 1 lần duy nhất.",
                    "1 điểm/câu đúng, không trừ điểm câu sai.",
                    List.of("Band 5.0: 16–17/40", "Band 6.0: 23–25/40", "Band 7.0: 30–31/40", "Band 8.0: 35–36/40"),
                    "IELTS.org · Test Format & Scoring",
                    "https://www.ielts.org/en-us/about-ielts/ielts-test-format"),
            new SkillExamOverview(
                    "READING",
                    "60 phút (không có giờ chuyển đáp án riêng)",
                    "3 Passages học thuật dài (2.150–2.750 từ) · 40 câu (T/F/NG, Y/N/NG, Matching Headings, Summary, MCQ).",
                    "1 điểm/câu đúng. Nên chia nhịp 15' – 20' – 25' cho 3 đoạn.",
                    List.of("Band 5.0: 15–18/40", "Band 6.0: 23–26/40", "Band 7.0: 30–32/40", "Band 8.0: 35–36/40"),
                    "IELTS.org · Academic Reading Format",
                    "https://www.ielts.org/en-us/about-ielts/ielts-test-format"),
            new SkillExamOverview(
                    "WRITING",
                    "60 phút · 2 bài bắt buộc",
                    "Task 1 (≥150 từ, ~20 phút, hệ số 1/3: biểu đồ/quy trình/bản đồ) + Task 2 (≥250 từ, ~40 phút, hệ số 2/3: nghị luận học thuật).",
                    "4 tiêu chí (mỗi tiêu chí 25%): TA/TR, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy.",
                    List.of("Task 1 bắt buộc có Overview tổng quát", "Task 2 phải trả lời trọn mọi vế câu hỏi & giữ lập trường xuyên suốt"),
                    "IELTS.org · Writing Band Descriptors",
                    "https://www.ielts.org/en-us/about-ielts/ielts-scoring-in-detail"),
            new SkillExamOverview(
                    "SPEAKING",
                    "11–14 phút vấn đáp trực tiếp 1-1",
                    "Part 1 (4–5': chủ đề quen thuộc) · Part 2 (1' chuẩn bị + 1–2' độc thoại Cue Card) · Part 3 (4–5': thảo luận trừu tượng).",
                    "4 tiêu chí (25% mỗi tiêu chí): Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, Pronunciation.",
                    List.of("Chuẩn IELTS: 4 tiêu chí trọng số bằng nhau (25%)", "Mốc đo cục bộ tham khảo: ~115–150 từ/phút & rõ âm cuối"),
                    "IELTS.org & British Council · Speaking Band Descriptors",
                    "https://www.britishcouncil.vn/sites/default/files/ielts_speaking_band_descriptors.pdf"));

    private static final List<IeltsLesson> LESSONS = List.of(
            // ================= LISTENING (4 LESSONS) =================
            new IeltsLesson(
                    "listen-01-distractors",
                    "LISTENING",
                    "Foundation → Band 7.0",
                    "Listening Part 1: Bắt bẫy tự sửa thông tin (Self-Correction) & Số liệu",
                    12,
                    "Part 1 (10 câu): Hội thoại đặt dịch vụ/đăng ký. Đáp án thường là tên đánh vần, ngày giờ, mã bưu chính và chi phí.",
                    List.of(
                            "Đọc giới hạn từ in hoa trước tiên (vd: ONE WORD AND/OR A NUMBER).",
                            "Gạch chân danh từ đứng ngay trước/sau ô trống để đoán loại thông tin (giá tiền, ngày, hay loại phòng).",
                            "Chờ người nói chốt câu xác nhận cuối cùng sau các từ chuyển hướng: 'actually', 'wait', 'sorry, I meant', 'no, that's full'."),
                    "Nghe thấy con số đầu tiên liền điền ngay và bỏ qua câu đính chính ngay phía sau (-teen vs -ty như 14 vs 40).",
                    new IeltsLesson.UpgradeExample(
                            "Thói quen dễ mất điểm",
                            "Nghe 'The room is £165...' → điền ngay 165 rồi nhìn sang câu 2.",
                            "Kỹ thuật giữ nhịp chuẩn",
                            "Nghe trọn câu '...£165 last term, actually £172 from September' → chốt 172.",
                            "Đề thi thật luôn đặt phương án nhiễu trước và thông tin hiệu lực ở mệnh đề sau."),
                    new IeltsLesson.QuickCheck(
                            "Audio: 'Let's book Tuesday the 14th — oh, the tutor is away then, so Thursday the 16th works.' Đáp án đúng cho ngày hẹn là gì?",
                            List.of("14th Tuesday", "16th Thursday", "Both days"),
                            1,
                            "Tuesday 14th bị hủy do giảng viên vắng mặt; ngày được chốt cuối cùng là Thursday 16th."),
                    "/practice/listening/listening-part1-accommodation",
                    "Luyện ngay Part 1 Accommodation"),
            new IeltsLesson(
                    "listen-02-maps",
                    "LISTENING",
                    "Band 6.0 → 7.5+",
                    "Listening Part 2: Định vị Bản đồ (Map/Plan Labelling) không bị lạc hướng",
                    15,
                    "Part 2 (10 câu): Độc thoại giới thiệu khuôn viên, bảo tàng, công viên. Thường gặp dạng gắn nhãn A–H lên sơ đồ.",
                    List.of(
                            "Trong 30 giây chuẩn bị, tìm ngay mũi tên 'You are here' / 'Main Entrance' và la bàn (North/South/East/West).",
                            "Đặt đầu bút/con trỏ tại điểm xuất phát và di chuyển theo từng cụm giới từ chỉ hướng.",
                            "Nắm chắc các cụm định vị chuẩn IELTS: 'just past', 'directly opposite', 'adjacent to', 'in the far north-east corner'."),
                    "Nhìn vào danh sách câu hỏi thay vì nhìn vào các mốc cố định (landmarks) đã in sẵn trên bản đồ.",
                    new IeltsLesson.UpgradeExample(
                            "Cách làm bị động",
                            "Đợi nghe tên phòng trong câu hỏi mới bắt đầu dò khắp bản đồ.",
                            "Cách làm chủ động",
                            "Đọc trước các mốc cố định trên hình (Reception, Pond, Café) để neo vị trí ngay khi băng đọc tới.",
                            "Băng ghi âm luôn mô tả đường đi dựa trên các mốc in sẵn trước khi nêu vị trí đáp án."),
                    new IeltsLesson.QuickCheck(
                            "Nếu bạn đang ở Main Gate nhìn về hướng Bắc, 'turn left and it is directly opposite the Science Hall' dẫn sang hướng nào?",
                            List.of("Hướng Đông (East)", "Hướng Tây (West), đối diện Science Hall", "Ngay phía sau Main Gate"),
                            1,
                            "Nhìn hướng Bắc rẽ trái là sang hướng Tây (West), vị trí nằm đối diện trực tiếp Science Hall."),
                    "/practice/exam/listening/campus-tour",
                    "Vào phòng Listening Campus Tour"),
            new IeltsLesson(
                    "listen-03-consensus",
                    "LISTENING",
                    "Band 6.5 → 8.0",
                    "Listening Part 3: Theo dõi sự đồng thuận (Agreement) trong thảo luận học thuật",
                    15,
                    "Part 3 (10 câu): 2 sinh viên và giảng viên bàn về đề tài nghiên cứu. Thường ra Multiple Choice dài và Matching A–C.",
                    List.of(
                            "Phân biệt rõ giọng của từng nhân vật (Nam/Nữ/Giảng viên) ngay 15 giây mở đầu.",
                            "Với câu hỏi 'What do the students agree to do?', chỉ chọn phương án được CẢ HAI xác nhận, không chọn ý kiến bị người kia phản biện.",
                            "Chú ý các cụm từ bác bỏ lịch sự: 'That sounds promising, although...', 'I see your point, yet time is tight'."),
                    "Nghe đúng từ khóa y hệt đáp án A (word-spotting) nhưng không nhận ra người thứ hai đã từ chối khéo phương án đó.",
                    new IeltsLesson.UpgradeExample(
                            "Nghe bắt từ đơn lẻ",
                            "Nghe chữ 'online questionnaire' → khoanh ngay đáp án Online questionnaires.",
                            "Nghe thái độ & kết luận",
                            "Nghe 'Online questionnaires had poor response rates last year, so let's run station interviews' → chọn Station interviews.",
                            "Part 3 kiểm tra khả năng hiểu lập luận và sự thay đổi quyết định giữa các người nói."),
                    new IeltsLesson.QuickCheck(
                            "Mina: 'Should we include 80 participants?' Owen: 'We won't finish transcribing; Dr Patel advised 35.' Mina: 'Fair enough.' Họ chốt bao nhiêu người?",
                            List.of("80 người", "35 người", "Chưa quyết định"),
                            1,
                            "'Fair enough' xác nhận Mina đồng ý chuyển từ đề xuất 80 xuống 35 người theo lời khuyên của giảng viên."),
                    "/practice/listening/listening-part3-research-design",
                    "Luyện ngay Part 3 Research Design"),
            new IeltsLesson(
                    "listen-04-lecture-signposts",
                    "LISTENING",
                    "Band 7.0 → 8.5+",
                    "Listening Part 4: Bắt từ nối chuyển ý (Signposting) & Paraphrase bài giảng",
                    14,
                    "Part 4 (10 câu liên tục không nghỉ giữa phần): Bài giảng đại học. Dạng phổ biến nhất là Note/Summary Completion (ONE WORD ONLY).",
                    List.of(
                            "Dùng tiêu đề in đậm trên tờ Note để định vị giảng viên đang nói ở đoạn nào.",
                            "Nghe các cụm signposting báo hiệu đáp án sắp xuất hiện: 'Turning now to...', 'A critical factor is...', 'What surprised researchers was...'.",
                            "Kiểm tra ngữ pháp sau khi điền: danh từ số ít hay số nhiều (xem mạo từ 'a/an' hoặc động từ chia số ít/nhiều phía sau)."),
                    "Điền từ sai số ít/số nhiều hoặc tự ý đổi từ loại so với từ gốc nghe được trong bài giảng.",
                    new IeltsLesson.UpgradeExample(
                            "Lỗi ngữ pháp đáng tiếc",
                            "Câu trên đề: 'reduces the risk of ____' → viết tính từ 'infectious' thay vì danh từ 'infection'.",
                            "Kiểm tra khe ngữ pháp",
                            "Sau giới từ 'of' cần danh từ → nghe rõ và giữ nguyên danh từ 'infection' trong bài giảng.",
                            "Trong Note Completion, từ điền vào bắt buộc vừa khớp chính tả vừa đúng ngữ pháp câu tóm tắt."),
                    new IeltsLesson.QuickCheck(
                            "Trên đề ghi: 'Short naps prevent sleep ____.' Trong băng đọc: '...without triggering sleep inertia.' Từ cần điền (ONE WORD ONLY) là gì?",
                            List.of("sleep inertia", "inertia", "triggering"),
                            1,
                            "Chữ 'sleep' đã có sẵn trước ô trống và giới hạn là ONE WORD ONLY, nên chỉ điền 'inertia'."),
                    "/practice/listening/listening-part4-sleep-consolidation",
                    "Luyện ngay Part 4 Lecture"),

            // ================= READING (4 LESSONS) =================
            new IeltsLesson(
                    "read-01-tfng",
                    "READING",
                    "Foundation → Band 7.5",
                    "Reading: Phân biệt sắc bén FALSE/NO và NOT GIVEN (Tránh bẫy suy diễn)",
                    15,
                    "True/False/Not Given (kiểm chứng sự kiện) & Yes/No/Not Given (kiểm chứng quan điểm tác giả) chiếm ~25–35% tổng số câu Reading.",
                    List.of(
                            "Tìm câu chứa từ khóa neo (tên riêng, mốc năm, thuật ngữ khoa học) vì dạng câu này luôn đi theo đúng thứ tự đoạn văn.",
                            "Tách câu hỏi thành mệnh đề + từ giới hạn (only, always, primarily, more than, first).",
                            "Chọn FALSE/NO khi bài đọc có thông tin TRÁI NGƯỢC trực tiếp; chọn NOT GIVEN khi bài có nhắc chủ đề nhưng KHÔNG xác nhận cũng KHÔNG bác bỏ mối quan hệ trong câu hỏi."),
                    "Dùng kiến thức thực tế bên ngoài để tự suy diễn từ 'không nhắc tới' thành FALSE.",
                    new IeltsLesson.UpgradeExample(
                            "Suy diễn sai",
                            "Đề: 'The university funded the seed trial.' Bài chỉ nói 'A trial ran on campus' → đoán FALSE vì nghĩ sinh viên tự trả.",
                            "Đối chiếu bằng chứng nghiêm ngặt",
                            "Bài hoàn toàn không đề cập nguồn tiền tài trợ → chọn NOT GIVEN.",
                            "Nếu bạn không thể gạch chân cụm từ chứng minh câu hỏi SAI, đáp án không thể là FALSE."),
                    new IeltsLesson.QuickCheck(
                            "Bài đọc: 'Reflective roofs reduced cooling demand by 18%.' Câu hỏi: 'Reflective roofs completely eliminated air-conditioning use.' Đáp án là gì?",
                            List.of("TRUE", "FALSE", "NOT GIVEN"),
                            1,
                            "Giảm 18% nhu cầu làm mát mâu thuẫn trực tiếp với 'completely eliminated' (loại bỏ hoàn toàn) → FALSE."),
                    "/practice/exam/reading",
                    "Thực hành T/F/NG cùng Én"),
            new IeltsLesson(
                    "read-02-headings",
                    "READING",
                    "Band 6.5 → 8.0+",
                    "Reading: Chiến thuật Matching Headings — Đọc trục ý chính, tránh bẫy lặp từ",
                    16,
                    "Matching Headings yêu cầu chọn tiêu đề bao quát toàn bộ 1 đoạn văn; số lượng tiêu đề luôn nhiều hơn số đoạn.",
                    List.of(
                            "Che danh sách tiêu đề đi trước! Đọc câu mở đoạn, câu chuyển hướng (however/yet) và câu kết đoạn để tự tóm tắt ý chính trong 5 từ.",
                            "Loại bỏ ngay các tiêu đề chỉ nhắc tới một ví dụ nhỏ hoặc một con số chi tiết nằm giữa đoạn.",
                            "Cảnh giác cao độ với tiêu đề chứa từ vựng giống hệt 100% từ trong đoạn — đáp án đúng hầu như luôn dùng từ đồng nghĩa (paraphrase)."),
                    "Thấy đoạn văn có chữ 'cost of watering' liền chọn ngay tiêu đề 'Financial failure of urban parks' dù cả đoạn đang nói về lợi ích giảm nhiệt.",
                    new IeltsLesson.UpgradeExample(
                            "Bẫy bắt chữ (Word-spotting)",
                            "Chọn tiêu đề vì thấy trùng đúng 2 danh từ với câu ví dụ ở dòng cuối.",
                            "Tổng hợp trục luận điểm",
                            "Xác định mục đích cả đoạn: 'Giới hạn của mái phản xạ nhiệt khi tách rời cây xanh' → khớp tiêu đề 'Why a single cooling measure is insufficient'.",
                            "Heading đại diện cho vai trò của cả đoạn trong bài báo, không phải chi tiết phụ."),
                    new IeltsLesson.QuickCheck(
                            "Một đoạn mở đầu bằng lợi ích của đồng hồ quả lắc trên đất liền, nhưng từ câu 2 trở đi dùng 'However, aboard pitching ships...' phân tích 3 lý do đồng hồ hỏng trên biển. Heading đúng là gì?",
                            List.of("How pendulum clocks were invented", "Why land-based clocks failed at sea", "The cost of brass and steel gears"),
                            1,
                            "Câu đầu chỉ làm nền dẫn nhập; trọng tâm sau 'However' là nguyên nhân đồng hồ quả lắc thất bại trên biển."),
                    "/practice/reading/reading-academic-chronometers",
                    "Đọc bài Marine Chronometers"),
            new IeltsLesson(
                    "read-03-summary",
                    "READING",
                    "Band 6.0 → 7.5",
                    "Reading: Summary & Sentence Completion — Khớp ngữ pháp & trường nghĩa",
                    14,
                    "Có 2 biến thể: điền từ nguyên gốc trích từ bài đọc (giới hạn số từ) và chọn từ trong hộp cho sẵn (A–J, thường là từ đồng nghĩa).",
                    List.of(
                            "Xác định từ loại cần điền vào chỗ trống (danh từ đếm được/không đếm được, phân từ quá khứ, tính từ...).",
                            "Dùng câu trước/sau chỗ trống để khoanh vùng đúng 1–2 đoạn văn chứa thông tin gốc.",
                            "Đọc lại toàn bộ câu sau khi điền để chắc chắn không bị lặp từ (ví dụ chữ 'the' hoặc giới từ đã in sẵn ngoài ô trống)."),
                    "Chọn đúng đoạn văn nhưng bốc nhầm danh từ chỉ tác nhân thay vì danh từ chỉ kết quả mà câu tóm tắt yêu cầu.",
                    new IeltsLesson.UpgradeExample(
                            "Điền vội không xét cấu trúc",
                            "Đề: 'Unlabelled tubes are placed in the ____ tray.' → điền 'red tray' (bị thừa chữ tray).",
                            "Khớp khít cú pháp câu",
                            "Chữ 'tray' đã nằm ngay sau ô trống → chỉ điền tính từ 'red'.",
                            "Kiểm tra từ đứng sát sau ô trống giúp tránh mất điểm oan ở câu dễ."),
                    new IeltsLesson.QuickCheck(
                            "Câu tóm tắt: 'Propeller redesign helps minimise ____.' Bài gốc: 're-profiling propeller blades to minimise cavitation'. Đáp án chuẩn nhất là gì?",
                            List.of("cavitation", "blades", "re-profiling"),
                            0,
                            "Động từ 'minimise' đứng ngay trước ô trống khớp trực tiếp với tân ngữ 'cavitation' trong bài gốc."),
                    "/practice/reading/reading-academic-marine-acoustics",
                    "Đọc bài Marine Bioacoustics"),
            new IeltsLesson(
                    "read-04-pacing",
                    "READING",
                    "Band 6.5 → 8.5",
                    "Reading: Quản trị 60 phút (Chiến thuật 15–20–25 & Parallel Scanning)",
                    12,
                    "3 Passages tăng dần độ trừu tượng từ mô tả thực tế (Passage 1) sang phân tích & tranh luận học thuật (Passage 3).",
                    List.of(
                            "Chia ngân sách thời gian cứng: Passage 1 tối đa 15 phút, Passage 2 tối đa 20 phút, dành trọn 25 phút cho Passage 3.",
                            "Làm song song (Parallel Reading): đọc câu hỏi đầu tiên của từng nhóm câu để gắn mốc từ khóa, sau đó vừa đọc đoạn 1 vừa giải quyết mọi câu liên quan đến đoạn 1.",
                            "Không bao giờ kẹt quá 90 giây ở một câu NOT GIVEN; gắn cờ (Flag) đánh dấu ước đoán hợp lý nhất rồi chuyển tiếp ngay."),
                    "Dành 28 phút quá kỹ cho Passage 1 dẫn đến việc 10 câu cuối Passage 3 phải khoanh bừa trong 5 phút cuối.",
                    new IeltsLesson.UpgradeExample(
                            "Đọc tuần tự tốn sức",
                            "Đọc hết 900 chữ từ đầu đến cuối rồi mới nhìn câu 1 → quên sạch chi tiết phải đọc lại từ đầu.",
                            "Parallel Scanning thông minh",
                            "Quét tiêu đề + câu hỏi neo trước → đọc từng đoạn một lần nhưng giải quyết dứt điểm cả Heading lẫn T/F/NG của đoạn đó.",
                            "Giảm một nửa số lần mắt phải quét lại văn bản dài."),
                    new IeltsLesson.QuickCheck(
                            "Trong bài thi IELTS trên máy tính (Computer-delivered), sau khi hết 60 phút Reading bạn có thêm bao nhiêu phút để chuyển đáp án?",
                            List.of("10 phút như thi giấy", "2 phút như Listening", "0 phút — hết 60 phút hệ thống tự thu bài ngay"),
                            2,
                            "Khác với thi giấy Listening, bài thi Reading (cả máy lẫn giấy) KHÔNG có thời gian cộng thêm sau 60 phút."),
                    "/practice/reading/reading-academic-urban-heat",
                    "Luyện bấm giờ Urban Microclimates"),

            // ================= WRITING (4 LESSONS) =================
            new IeltsLesson(
                    "write-01-task1-overview",
                    "WRITING",
                    "Band 6.0 → 7.5+",
                    "Writing Task 1: Cách viết đoạn Overview ăn trọn điểm Task Achievement (TA)",
                    16,
                    "Academic Task 1 (≥150 từ, 20 phút): Không có Overview rõ ràng, điểm Task Achievement bị khống chế ở mức Band 5.0–5.5 dù số liệu chi tiết đúng.",
                    List.of(
                            "Đặt đoạn Overview ngay đoạn 2 (sau câu Introduction paraphrase đề bài) để giám khảo thấy ngay dù bạn thiếu giờ ở cuối bài.",
                            "Trong Overview của biểu đồ số liệu: nêu 2–3 đặc điểm vĩ mô (xu hướng tăng/giảm tổng thể + nhóm cao nhất/biến động mạnh nhất), TUYỆT ĐỐI không liệt kê con số lẻ.",
                            "Trong Overview của Process (quy trình): nêu tổng số bước, điểm bắt đầu và sản phẩm/đầu ra cuối cùng."),
                    "Đưa ý kiến cá nhân hoặc tự suy đoán nguyên nhân ngoài biểu đồ (vd: 'Bus use rose because fuel became expensive').",
                    new IeltsLesson.UpgradeExample(
                            "Overview yếu (Band 5.5)",
                            "Overall, Denmark rose from 8% to 34%, Spain went to 22%, and Italy had 15% wind power.",
                            "Overview chuẩn học thuật (Band 7.5+)",
                            "Overall, wind and solar generation expanded markedly across all three nations over the twenty-year period, whereas hydroelectric output remained comparatively stable, with Denmark consistently leading in wind share.",
                            "Khái quát được bức tranh xu hướng + sự tương phản lớn mà không sa đà liệt kê số liệu (để dành số liệu cho Body 1 & 2)."),
                    new IeltsLesson.QuickCheck(
                            "Câu nào sau đây KHÔNG ĐƯỢC PHÉP xuất hiện trong IELTS Academic Writing Task 1?",
                            List.of(
                                    "Overall, rail travel accounted for the largest proportion of commuters in Tokyo.",
                                    "In my opinion, Los Angeles residents should switch from cars to public transit to cut pollution.",
                                    "By contrast, cycling represented nearly half of daily trips in Amsterdam."),
                            1,
                            "Academic Task 1 chỉ báo cáo khách quan dữ liệu trên hình; mọi lời khuyên hay quan điểm cá nhân đều sai yêu cầu đề."),
                    "/practice/writing",
                    "Viết thử Task 1 trong Phòng Writing"),
            new IeltsLesson(
                    "write-02-task2-tr",
                    "WRITING",
                    "Band 6.0 → 8.0",
                    "Writing Task 2: Phân tích 4 dạng đề & Khung phát triển đoạn văn PEEL (Task Response)",
                    18,
                    "Task 2 chiếm 2/3 tổng điểm Writing (≥250 từ, 40 phút). Tiêu chí đầu tiên là Task Response (TR) — đòi hỏi trả lời cân xứng mọi vế và phát triển sâu luận điểm.",
                    List.of(
                            "Xác định đúng dạng câu hỏi trước khi lập dàn ý 5 phút: (1) Opinion, (2) Discuss both views + opinion, (3) Causes & Solutions, (4) Advantages outweigh Disadvantages.",
                            "Mỗi đoạn thân bài giữ MỘT luận điểm trung tâm theo khung PEEL: Point (câu chủ đề rõ) → Explain (giải thích cơ chế vì sao/như thế nào) → Example (ví dụ thực tế cụ thể, không bịa số liệu khảo sát giả) → Link (gắn lại với câu hỏi).",
                            "Với đề 'Discuss both views and give your opinion': phân tích công bằng góc nhìn bạn ít đồng tình ở Body 1, sau đó phân tích góc nhìn bạn ủng hộ kèm lý do thuyết phục hơn ở Body 2."),
                    "Học thuộc lòng các câu khuôn sáo rỗng ('In this day and age, this is a controversial topic...') hoặc bịa đặt số liệu giả ('According to a Harvard study in 2024, 87.3%...').",
                    new IeltsLesson.UpgradeExample(
                            "Lập luận liệt kê nông (Band 6.0)",
                            "Congestion charges are good. Firstly, they reduce cars. Secondly, air becomes cleaner. Moreover, buses move faster.",
                            "Lập luận đào sâu chuỗi nhân quả (Band 7.5+)",
                            "Charging private motorists during peak hours directly discourages non-essential solo car trips, freeing road capacity for high-occupancy buses. When commuters observe faster, more reliable bus timetables, shifting away from private vehicles becomes practical rather than punitive.",
                            "Thay vì liệt kê 3 ý rời rạc kèm từ nối máy móc, đoạn văn giải thích rõ chuỗi tác động nhân quả từ phí giao thông đến hành vi đi lại."),
                    new IeltsLesson.QuickCheck(
                            "Với đề 'Discuss both views and give your opinion', nếu bạn chỉ viết về 2 lý do ủng hộ quan điểm của mình mà bỏ qua góc nhìn còn lại, tiêu chí nào bị trừ nặng nhất?",
                            List.of("Lexical Resource", "Task Response (chỉ giải quyết một phần đề bài)", "Spelling"),
                            1,
                            "Bỏ sót một vế của đề bài khiến Task Response bị giới hạn ở mức Band 5.0 ('addresses the task only partially')."),
                    "/practice/writing",
                    "Thực hành Task 2 trong Phòng Writing"),
            new IeltsLesson(
                    "write-03-cohesion",
                    "WRITING",
                    "Band 6.5 → 8.0+",
                    "Writing: Nâng cấp Coherence & Cohesion — Thay từ nối đầu câu bằng đại từ quy chiếu",
                    14,
                    "Giám khảo phân biệt rõ Band 6 (dùng từ nối cơ học 'Firstly, Moreover, Furthermore' đầu mỗi câu) với Band 7–8 (liên kết mạch ngầm bằng referencing & mệnh đề).",
                    List.of(
                            "Giới hạn tối đa 2 từ nối chuyển đoạn/câu hình thức trong một đoạn thân bài.",
                            "Dùng cụm danh từ quy chiếu ('This shift in commuting habits...', 'Such short-sighted policies...', 'Those digital distractions...') để móc nối tự nhiên câu sau vào câu trước.",
                            "Kiểm tra sự chuyển tiếp giữa các câu: thông tin đã biết (old information) đặt đầu câu, thông tin mới (new focus) đặt cuối câu."),
                    "Dùng sai nghĩa từ nối (ví dụ dùng 'On the other hand' khi không có sự đối lập, hoặc dùng 'Besides' trong văn viết học thuật trang trọng).",
                    new IeltsLesson.UpgradeExample(
                            "Lạm dụng linker máy móc",
                            "Students read short posts online. Furthermore, notifications interrupt them. Therefore, they lose deep focus.",
                            "Liên kết học thuật tự nhiên (Referencing)",
                            "Students increasingly consume fragmented social-media posts while constant notifications interrupt their study. Together, these habits erode the sustained attention required for complex academic texts.",
                            "Cụm 'Together, these habits' gom gọn cả hai nguyên nhân trước đó thành chủ ngữ mạch lạc mà không cần chuỗi linker khô cứng."),
                    new IeltsLesson.QuickCheck(
                            "Từ nối nào sau đây mang sắc thái khẩu ngữ (informal), nên TRÁNH dùng mở đầu câu luận điểm trong Academic Writing Task 2?",
                            List.of("Nevertheless,", "Besides, / Plus,", "Consequently,"),
                            1,
                            "'Besides' và 'Plus' mang văn phong nói chuyện hằng ngày; trong văn viết học thuật nên dùng 'In addition', 'Moreover' hoặc cấu trúc quy chiếu 'Beyond this financial benefit,...'."),
                    "/practice/exam/writing/task1-commute",
                    "Luyện viết trong Phòng thi ảo"),
            new IeltsLesson(
                    "write-04-grammar-lexical",
                    "WRITING",
                    "Band 6.5 → 8.0",
                    "Writing: Collocations học thuật & Đa dạng cấu trúc câu phức không mắc lỗi",
                    15,
                    "Band 7+ ở GRA đòi hỏi 'a variety of complex structures with frequent error-free sentences' — độ chính xác quan trọng ngang độ phức tạp.",
                    List.of(
                            "Ưu tiên 4 cấu trúc câu phức an toàn, hiệu quả cao: (1) Mệnh đề nhượng bộ 'Although/While X, Y', (2) Mệnh đề quan hệ '..., which in turn...', (3) Câu điều kiện loại 1/2 thực tế, (4) Cụm danh động từ/bị động cho quy trình.",
                            "Học từ vựng theo cụm Collocation (động từ + danh từ / tính từ + danh từ) thay vì nhồi từ đơn hiếm lạ sai ngữ cảnh.",
                            "Dành 3 phút cuối rà soát 3 lỗi kinh điển của người Việt: hòa hợp chủ ngữ - động từ (số ít/nhiều), thiếu mạo từ 'a/the', và câu cụt/dính câu (comma splice)."),
                    "Nối hai mệnh đề độc lập chỉ bằng một dấu phẩy (Comma splice: 'Public transport is cheap, many people use it').",
                    new IeltsLesson.UpgradeExample(
                            "Lỗi Comma Splice & từ chung chung",
                            "Libraries are good for poor students, they give free books and quiet rooms.",
                            "Câu phức chuẩn & Collocation chính xác",
                            "Public libraries play an indispensable role in narrowing educational inequality, as they grant low-income students free access to reference materials and distraction-free study spaces.",
                            "Sửa triệt để lỗi dấu phẩy nối câu và nâng cấp từ 'good / give free books' thành collocations chuẩn ('narrowing educational inequality', 'grant free access to')."),
                    new IeltsLesson.QuickCheck(
                            "Câu nào sau đây đúng ngữ pháp học thuật (KHÔNG bị lỗi Comma Splice)?",
                            List.of(
                                    "Online lectures offer flexibility, students can replay difficult concepts.",
                                    "Online lectures offer considerable flexibility, allowing students to replay complex concepts at their own pace.",
                                    "Although online lectures offer flexibility, but students miss peer interaction."),
                            1,
                            "Câu 1 bị comma splice; câu 3 thừa 'but' sau 'Although'; câu 2 dùng mệnh đề phân từ ', allowing...' hoàn toàn chuẩn xác."),
                    "/practice/writing",
                    "Mở bộ đề Writing 14 đề"),

            // ================= SPEAKING (4 LESSONS) =================
            new IeltsLesson(
                    "speak-01-part1-fluency",
                    "SPEAKING",
                    "Foundation → Band 7.5",
                    "Speaking Part 1: Công thức 3 bước trả lời tự nhiên (Direct + Reason + Micro-Example)",
                    12,
                    "Part 1 (4–5 phút, ~10–12 câu hỏi ngắn): Giám khảo kiểm tra phản xạ giao tiếp tự nhiên về bản thân, học tập, nơi ở, thói quen hằng ngày.",
                    List.of(
                            "Bước 1 (Direct Answer): Trả lời thẳng câu hỏi ngay câu đầu tiên bằng cách paraphrase nhẹ từ khóa của giám khảo.",
                            "Bước 2 (Reason/Contrast): Nối thêm 'because...' hoặc so sánh trước đây với hiện tại ('I used to..., whereas nowadays...').",
                            "Bước 3 (Micro-detail): Chốt bằng 1 chi tiết cụ thể trong đời thật (tên cuốn sách vừa đọc, quán quen gần trường) rồi dừng gọn ở câu thứ 3."),
                    "Trả lời cụt ngủn 3–4 chữ ('Yes, I like reading books') hoặc học thuộc lòng cả đoạn văn viết cứng nhắc dài 1 phút cho câu Part 1.",
                    new IeltsLesson.UpgradeExample(
                            "Trả lời quá cụt (Band 5.0)",
                            "Yes, I study better in the morning because it is quiet.",
                            "Phản xạ tự nhiên 3 câu (Band 7.5)",
                            "Definitely in the morning. My mind feels much sharper right after breakfast, before phone messages start piling up. Whenever I have a tough coding assignment or reading paper, I try to tackle it between seven and nine o'clock.",
                            "Mở đầu tự nhiên ('Definitely...'), có lý do thực tế ('piling up') và thói quen cụ thể mà không nghe như văn học thuộc."),
                    new IeltsLesson.QuickCheck(
                            "Độ dài lý tưởng cho mỗi câu trả lời trong IELTS Speaking Part 1 là bao nhiêu?",
                            List.of("1 câu ngắn dưới 5 từ", "Khoảng 2–4 câu tự nhiên (15–25 giây)", "Độc thoại dài 2 phút như Part 2"),
                            1,
                            "2–4 câu đủ khoe vốn từ, cấu trúc nối và ngữ điệu tự nhiên mà vẫn giữ đúng nhịp hỏi-đáp nhanh của Part 1."),
                    "/practice/speaking?part=PART_1",
                    "Ghi âm thử Part 1 ngay"),
            new IeltsLesson(
                    "speak-02-part2-cuecard",
                    "SPEAKING",
                    "Band 6.0 → 8.0",
                    "Speaking Part 2: Khai thác 1 phút nháp & Kể chuyện theo trục Thời gian (Past → Present → Reflection)",
                    15,
                    "Part 2: 1 phút chuẩn bị nháp + nói liên tục 1 phút 30 giây đến 2 phút. Đề bài luôn gồm câu chủ đề 'Describe a...' và 4 gợi ý nhỏ.",
                    List.of(
                            "Trong 60 giây chuẩn bị: KHÔNG viết cả câu dài! Kẻ 4 gạch đầu dòng, ghi tối đa 2–3 cụm danh từ/tính từ đắt giá (collocations) cho mỗi ý.",
                            "Đi nhanh phần giới thiệu bối cảnh Where/Who trong 20–25 giây đầu để dành trọn 60–75 giây giữa kể tình tiết cụ thể (chuyện gì xảy ra, cảm giác lúc đó).",
                            "Nếu lỡ hết ý ở phút 1:15, mở rộng bằng ý hệ quả đến hiện tại ('Looking back, that experience completely changed how I...') hoặc tình huống giả định ('If I hadn't gone there...')."),
                    "Đọc từng dòng trên Cue Card như điền biểu mẫu khô khan khiến bài nói đứt gãy sau 45 giây.",
                    new IeltsLesson.UpgradeExample(
                            "Liệt kê rời rạc (Hụt hơi sớm)",
                            "I like the city library. It is on Main Street. I go there twice a week. It is quiet. I like it because I can study.",
                            "Dẫn dắt theo mạch trải nghiệm",
                            "Whenever deadlines approach, my go-to sanctuary is the third-floor reading room of the municipal library downtown. I stumbled upon it during my first semester when my dorm was undergoing renovations, and I've been visiting every Tuesday and Thursday afternoon ever since...",
                            "Kết hợp tự nhiên thì hiện tại thường xuyên, quá khứ đơn và hiện tại hoàn thành tiếp diễn, tạo đà kể tiếp dễ dàng đủ 2 phút."),
                    new IeltsLesson.QuickCheck(
                            "Trong 1 phút chuẩn bị của Speaking Part 2, cách ghi nháp nào hiệu quả nhất?",
                            List.of(
                                    "Cố viết trọn vẹn 5–6 câu mở bài thật hoa mỹ",
                                    "Ghi từ khóa & cụm collocations theo 4 móc: Bối cảnh → Diễn biến → Lý do → Kết quả/Bài học",
                                    "Ngồi nhẩm thuộc lòng trong đầu không ghi gì cả"),
                            1,
                            "Viết cả câu sẽ chỉ đủ cho 15 giây nói đầu tiên; ghi từ khóa theo trục diễn biến giúp bạn nhìn lướt và nói trôi chảy suốt 2 phút."),
                    "/practice/exam/speaking/part2-quiet-place",
                    "Bấm giờ 1 phút chuẩn bị Part 2"),
            new IeltsLesson(
                    "speak-03-part3-abstract",
                    "SPEAKING",
                    "Band 6.5 → 8.0+",
                    "Speaking Part 3: Trả lời câu hỏi trừu tượng & Câu giờ tự nhiên không dùng 'Um, Uh'",
                    15,
                    "Part 3 (4–5 phút): Câu hỏi mở rộng về xã hội, chính sách, xu hướng tương lai (không còn hỏi cá nhân bạn thích gì mà hỏi 'Why do people in general...').",
                    List.of(
                            "Chuyển chủ ngữ từ 'I / my' sang góc nhìn xã hội khái quát: 'Young professionals...', 'From an urban planning perspective...', 'Across different age groups...'.",
                            "Khi gặp câu hỏi khó cần 2 giây suy nghĩ, dùng cụm đệm học thuật tự nhiên ('That's an interesting angle — I hadn't thought about it that way, but...', 'It largely depends on whether...') thay vì im lặng hoặc 'um... uh...'.",
                            "Dùng cấu trúc chia nhóm đối chiếu (Divide & Contrast): 'For university students, X is crucial; by contrast, for working parents, Y matters far more.'"),
                    "Trả lời câu hỏi xã hội Part 3 bằng câu chuyện cá nhân hẹp ('My brother likes libraries so I think libraries are good').",
                    new IeltsLesson.UpgradeExample(
                            "Ngập ngừng & bó hẹp cá nhân",
                            "Um... uh... yes, governments should fund libraries because... um... I borrow books there for free.",
                            "Phân tích đa chiều chuẩn Part 3",
                            "I strongly believe public funding remains essential, primarily because libraries serve as far more than book repositories today. In many neighbourhoods, they provide free broadband access and quiet study desks for students from crowded households who would otherwise fall behind.",
                            "Không dùng âm đệm 'um/uh', mở rộng vai trò xã hội của thư viện và giải thích rõ tác động công bằng giáo dục."),
                    new IeltsLesson.QuickCheck(
                            "Khi giám khảo hỏi câu khó ở Part 3, cách xử lý nào giữ điểm Fluency & Coherence tốt nhất?",
                            List.of(
                                    "Im lặng 4 giây để nghĩ câu tiếng Việt rồi dịch sang tiếng Anh",
                                    "Mở đầu bằng cụm câu giờ tự nhiên ('Well, there are two main sides to consider here...') rồi chia thành 2 nhóm đối tượng để phân tích",
                                    "Nói 'I don't know' rồi dừng lại"),
                            1,
                            "Cụm chuyển ý tự nhiên cho thấy bạn đang tư duy về ý tưởng (content hesitation) chứ không phải bí từ vựng cơ bản."),
                    "/practice/speaking?part=PART_3",
                    "Luyện câu hỏi Part 3 & đo từ đệm"),
            new IeltsLesson(
                    "speak-04-phonetics-prosody",
                    "SPEAKING",
                    "Band 6.0 → 8.0",
                    "Speaking Pronunciation: Âm cuối (Ending Sounds), Trọng âm câu & Ngữ điệu chống đều giọng",
                    16,
                    "Tiêu chí Pronunciation (25%) đánh giá độ dễ hiểu (intelligibility), trọng âm từ/câu, nối âm và ngữ điệu (intonation) — KHÔNG bắt buộc bạn phải giả giọng Anh-Anh hay Anh-Mỹ.",
                    List.of(
                            "Bật rõ phụ âm cuối mang nghĩa ngữ pháp (/s/, /z/, /t/, /d/, /k/, /v/): thiếu '/s/' hoặc '/d/' không chỉ giảm điểm Pronunciation mà còn làm mất điểm Grammar (số nhiều / thì quá khứ).",
                            "Nhấn trọng âm câu (Sentence Stress): đọc cao và dài hơn ở từ mang nội dung (danh từ, động từ chính, tính từ, từ phủ định), lướt nhẹ ở từ chức năng ('to -> /tə/', 'for -> /fə/', 'and -> /ən/').",
                            "Giữ biên độ cao độ (Pitch range) khoảng 6–12 bán cung: lên giọng nhẹ ở cuối mệnh đề phụ ('Although libraries are quiet ↗,') và hạ giọng dứt khoát ở cuối câu khẳng định ('they also host community events ↘.')."),
                    "Đọc từng chữ rời rạc đều chằn chặn như robot (monotone < 4 bán cung) hoặc thêm âm '/s/' bừa bãi vào mọi từ.",
                    new IeltsLesson.UpgradeExample(
                            "Đọc đều từng chữ & nuốt âm cuối",
                            "Last-week-I-visit-two-public-library-with-my-friend. (Thiếu /ɪd/ ở visited, thiếu /z/ ở libraries & friends, giọng phẳng)",
                            "Nhịp trọng âm & âm cuối rõ ràng",
                            "LAST week ↗, I VISited(/ɪd/) TWO PUBlic LIbraries(/z/) with my FRIENDS(/z/) ↘.",
                            "Rõ thì quá khứ, rõ số nhiều, có nhịp nhấn-lướt tự nhiên giúp người nghe hiểu ngay không cần đoán."),
                    new IeltsLesson.QuickCheck(
                            "Yếu tố nào quyết định điểm cao ở tiêu chí Pronunciation trong IELTS Speaking?",
                            List.of(
                                    "Phải nói giống hệt giọng bản xứ London hoặc California",
                                    "Nói càng nhanh trên 200 từ/phút càng tốt",
                                    "Phát âm rõ ràng dễ hiểu, đúng trọng âm từ/câu và có ngữ điệu lên xuống tự nhiên"),
                            2,
                            "Bảng mô tả Band Descriptors công khai khẳng định giọng địa phương (accent) không làm giảm điểm miễn là phát âm rõ và ngữ điệu tự nhiên."),
                    "/practice/speaking",
                    "Đo Pitch & kiểm tra IPA bằng micro"));

    public CurriculumResponse getCurriculum(String skillFilter) {
        if (skillFilter == null || skillFilter.isBlank() || "ALL".equalsIgnoreCase(skillFilter.trim())) {
            return new CurriculumResponse(OVERVIEWS, LESSONS, OFFICIAL_REFERENCES, PROVENANCE_NOTE);
        }
        String normalized = skillFilter.trim().toUpperCase(Locale.ROOT);
        return new CurriculumResponse(
                OVERVIEWS.stream().filter(o -> o.skill().equals(normalized)).toList(),
                LESSONS.stream().filter(l -> l.skill().equals(normalized)).toList(),
                OFFICIAL_REFERENCES,
                PROVENANCE_NOTE);
    }
}
