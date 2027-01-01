package com.ieltsaitutor.writing;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.ieltsaitutor.speaking.assessment.SpeakingGrammarAnalyzer;

/**
 * Deterministic IELTS Writing deep feedback builder:
 * 1) Non-overlapping inline grammar & mechanics annotations (LanguageTool + IELTS trap rules)
 * 2) Band 6 -> Band 8 academic lexical upgrade detector + topic collocation fallback
 * 3) Task-appropriate Band 8.0 reference model essay with takeaways
 */
final class WritingDeepFeedbackEngine {
    private static final int MAX_INLINE_ISSUES = 15;
    private static final int MAX_LEXICAL_UPGRADES = 8;

    private record TrapRule(Pattern pattern, String replacement, String message, String category) {}

    private record UpgradeRule(Pattern pattern, String original, String upgrade, String vietnameseNote, String bandLevel) {}

    private static final List<TrapRule> IELTS_TRAP_RULES = List.of(
            new TrapRule(Pattern.compile("\\bdepends\\s+of\\b", Pattern.CASE_INSENSITIVE),
                    "depends on", "Sai giới từ IELTS: dùng \"depend on\" thay vì \"depend of\".", "Preposition"),
            new TrapRule(Pattern.compile("\\bdepend\\s+of\\b", Pattern.CASE_INSENSITIVE),
                    "depend on", "Sai giới từ IELTS: dùng \"depend on\" thay vì \"depend of\".", "Preposition"),
            new TrapRule(Pattern.compile("\\bdiscuss\\s+about\\b", Pattern.CASE_INSENSITIVE),
                    "discuss", "Động từ \"discuss\" là ngoại động từ, không đi kèm giới từ \"about\".", "Preposition"),
            new TrapRule(Pattern.compile("\\bdiscussed\\s+about\\b", Pattern.CASE_INSENSITIVE),
                    "discussed", "Động từ \"discuss\" không dùng với \"about\".", "Preposition"),
            new TrapRule(Pattern.compile("\\binformations\\b", Pattern.CASE_INSENSITIVE),
                    "information", "\"Information\" là danh từ không đếm được trong tiếng Anh học thuật.", "Uncountable Noun"),
            new TrapRule(Pattern.compile("\\badvices\\b", Pattern.CASE_INSENSITIVE),
                    "advice", "\"Advice\" là danh từ không đếm được; dùng \"advice\" hoặc \"pieces of advice\".", "Uncountable Noun"),
            new TrapRule(Pattern.compile("\\bequipments\\b", Pattern.CASE_INSENSITIVE),
                    "equipment", "\"Equipment\" là danh từ không đếm được, không thêm \"-s\".", "Uncountable Noun"),
            new TrapRule(Pattern.compile("\\bresearches\\b", Pattern.CASE_INSENSITIVE),
                    "research", "\"Research\" là danh từ không đếm được; dùng \"research\" hoặc \"studies\".", "Uncountable Noun"),
            new TrapRule(Pattern.compile("\\bmore\\s+better\\b", Pattern.CASE_INSENSITIVE),
                    "much better", "Lỗi so sánh hơn kép: bỏ \"more\", dùng \"much better\" hoặc \"far superior\".", "Comparison"),
            new TrapRule(Pattern.compile("\\bmore\\s+easier\\b", Pattern.CASE_INSENSITIVE),
                    "much easier", "Lỗi so sánh hơn kép: dùng \"much easier\" hoặc \"far more straightforward\".", "Comparison"),
            new TrapRule(Pattern.compile("\\bpeoples\\b", Pattern.CASE_INSENSITIVE),
                    "people", "\"People\" đã ở dạng số nhiều; dùng \"people\" (hoặc \"individuals\").", "Plural Form"),
            new TrapRule(Pattern.compile("\\bdespite\\s+of\\b", Pattern.CASE_INSENSITIVE),
                    "despite", "Không dùng \"despite of\"; chọn \"despite + N/V-ing\" hoặc \"in spite of\".", "Preposition"),
            new TrapRule(Pattern.compile("\\bcan\\s+able\\s+to\\b", Pattern.CASE_INSENSITIVE),
                    "can", "Tránh lặp trợ động từ \"can able to\"; chỉ dùng \"can\" hoặc \"be able to\".", "Modal Verb"),
            new TrapRule(Pattern.compile("\\baccording\\s+to\\s+me\\b", Pattern.CASE_INSENSITIVE),
                    "In my opinion", "Tránh dùng \"according to me\" trong IELTS; thay bằng \"In my opinion\" hoặc \"From my perspective\".", "Register"),
            new TrapRule(Pattern.compile("\\bNowadays\\s+(?=[A-Za-z])"),
                    "Nowadays, ", "Nên đặt dấu phẩy sau trạng từ mở đầu câu \"Nowadays,\" để ngắt nhịp rõ hơn.", "Punctuation"),
            new TrapRule(Pattern.compile("\\bnowadays\\s+people\\b", Pattern.CASE_INSENSITIVE),
                    "Nowadays, people", "Nên viết hoa đầu câu và thêm dấu phẩy sau \"Nowadays,\".", "Punctuation"),
            new TrapRule(Pattern.compile("(?<=[.!?])\\s+([a-z])"),
                    null, "Chữ cái đầu câu mới cần được viết hoa.", "Capitalization"),
            new TrapRule(Pattern.compile("  +"),
                    " ", "Thừa khoảng trắng giữa các từ.", "Spacing"));

    private static final List<UpgradeRule> LEXICAL_UPGRADE_RULES = List.of(
            upgrade("\\bvery\\s+good\\b", "very good", "highly beneficial / remarkably effective",
                    "Tránh trạng từ 'very' trong IELTS Writing; dùng collocation học thuật nâng Band LR.", "Band 8.0"),
            upgrade("\\bvery\\s+bad\\b", "very bad", "severely detrimental / deeply adverse",
                    "Thay cụm phổ thông bằng tính từ học thuật diễn tả mức độ tiêu cực sắc nét hơn.", "Band 8.0"),
            upgrade("\\bvery\\s+important\\b", "very important", "indispensable / of paramount importance",
                    "Cụm 'of paramount importance' hoặc 'indispensable' thể hiện vốn từ Band 8.0 tự nhiên.", "Band 8.0"),
            upgrade("\\ba\\s+lot\\s+of\\b", "a lot of", "a substantial proportion of / a multitude of",
                    "'A lot of' mang sắc thái văn nói; nên chuyển sang lượng từ học thuật trong bài luận.", "Band 7.5"),
            upgrade("\\blots\\s+of\\b", "lots of", "numerous / a wide array of",
                    "Tránh 'lots of' trong Academic Writing; dùng 'numerous' hoặc 'a wide array of'.", "Band 7.5"),
            upgrade("\\bbig\\s+problem(s)?\\b", "big problem", "a pressing challenge / a formidable obstacle",
                    "'Pressing challenge' là collocation chuẩn học thuật thay cho 'big problem'.", "Band 8.0"),
            upgrade("\\bmany\\s+people\\s+think\\b", "many people think", "it is widely contended that / a prevalent view is that",
                    "Cấu trúc bị động khách quan giúp câu mở bài và chuyển ý học thuật hơn hẳn.", "Band 8.0"),
            upgrade("\\bmore\\s+and\\s+more\\b", "more and more", "an escalating number of / increasingly",
                    "'Increasingly' hoặc 'an escalating number of' súc tích và trang trọng hơn 'more and more'.", "Band 7.5"),
            upgrade("\\bgood\\s+for\\b", "good for", "conducive to / advantageous for",
                    "'Conducive to' đi với danh từ/V-ing rất ăn điểm Lexical Resource Band 8.0.", "Band 8.0"),
            upgrade("\\bbad\\s+for\\b", "bad for", "detrimental to / counterproductive for",
                    "'Detrimental to' chuẩn xác và học thuật hơn nhiều so với 'bad for'.", "Band 8.0"),
            upgrade("\\bbad\\s+effect(s)?\\b", "bad effect", "an adverse consequence / a deleterious impact",
                    "Cụm 'adverse consequence' nâng độ chính xác học thuật khi phân tích hệ quả.", "Band 8.5"),
            upgrade("\\bmake\\s+it\\s+better\\b", "make it better", "enhance / ameliorate",
                    "Động từ đơn học thuật như 'enhance' hoặc 'ameliorate' gọn và trang trọng hơn.", "Band 8.0"),
            upgrade("\\bhard\\s+to\\b", "hard to", "arduous to / considerably challenging to",
                    "Thay 'hard to' bằng 'considerably challenging to' giúp giọng văn học thuật hơn.", "Band 7.5"),
            upgrade("\\bnowadays\\b", "nowadays", "in the contemporary era / in modern society",
                    "'Nowadays' quá phổ biến ở Band 6; dùng 'in the contemporary era' hoặc mở trực tiếp vào chủ đề.", "Band 7.5"),
            upgrade("\\bget\\s+more\\b", "get more", "acquire greater / experience a surge in",
                    "Tránh động từ đa nghĩa 'get' trong văn viết học thuật.", "Band 7.5"),
            upgrade("\\bbecause\\s+of\\b", "because of", "owing to / attributable to",
                    "Đa dạng hóa từ nối nguyên nhân bằng 'owing to' hoặc 'attributable to'.", "Band 8.0"),
            upgrade("\\bin\\s+conclusion\\b", "in conclusion", "in light of the foregoing arguments, / to synthesise,",
                    "Kết bài đa dạng bằng 'In light of these considerations,' tạo dấu ấn tự nhiên hơn.", "Band 8.0"),
            upgrade("\\byoung\\s+people\\b", "young people", "adolescents and young adults / the younger demographic",
                    "Paraphrase chủ ngữ lặp giúp tăng điểm Lexical Resource rõ rệt.", "Band 7.5"),
            upgrade("\\bold\\s+people\\b", "old people", "senior citizens / the ageing population",
                    "Trang trọng, chính xác và phù hợp các chủ đề nhân khẩu học IELTS.", "Band 7.5"),
            upgrade("\\bhuge\\s+impact\\b", "huge impact", "a profound repercussion / a transformative influence",
                    "'Profound repercussion' hoặc 'transformative influence' đạt chuẩn Band 8.5.", "Band 8.5"));

    private WritingDeepFeedbackEngine() {}

    static List<WritingInlineIssue> buildInlineIssues(String text, SpeakingGrammarAnalyzer.GrammarReport grammarReport) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        List<WritingInlineIssue> candidates = new ArrayList<>();

        if (grammarReport != null && grammarReport.issues() != null) {
            for (SpeakingGrammarAnalyzer.GrammarIssue gi : grammarReport.issues()) {
                int from = gi.fromPos();
                int to = gi.toPos();
                if (from < 0 || to <= from || to > text.length()) {
                    continue;
                }
                String matched = text.substring(from, to);
                String replacement = gi.suggestions().isEmpty() ? "" : gi.suggestions().get(0);
                String category = gi.category() == null || gi.category().isBlank() ? "Grammar" : gi.category();
                candidates.add(new WritingInlineIssue(from, to, matched, gi.message(), replacement, category));
            }
        }

        for (TrapRule rule : IELTS_TRAP_RULES) {
            Matcher matcher = rule.pattern().matcher(text);
            int ruleHits = 0;
            while (matcher.find() && ruleHits < 3) {
                int from = matcher.start();
                int to = matcher.end();
                String matched = text.substring(from, to);
                String replacement = rule.replacement();
                if ("Capitalization".equals(rule.category()) && matcher.groupCount() >= 1) {
                    from = matcher.start(1);
                    to = matcher.end(1);
                    matched = text.substring(from, to);
                    replacement = matched.toUpperCase(Locale.ROOT);
                }
                if (to > from) {
                    candidates.add(new WritingInlineIssue(from, to, matched, rule.message(),
                            replacement == null ? "" : replacement, rule.category()));
                    ruleHits++;
                }
            }
        }

        candidates.sort(Comparator.comparingInt(WritingInlineIssue::fromPos)
                .thenComparingInt(issue -> issue.toPos() - issue.fromPos()));

        List<WritingInlineIssue> nonOverlapping = new ArrayList<>();
        int lastEnd = -1;
        for (WritingInlineIssue issue : candidates) {
            if (issue.fromPos() < lastEnd) {
                continue;
            }
            nonOverlapping.add(issue);
            lastEnd = issue.toPos();
            if (nonOverlapping.size() >= MAX_INLINE_ISSUES) {
                break;
            }
        }
        return List.copyOf(nonOverlapping);
    }

    static List<WritingLexicalUpgrade> buildLexicalUpgrades(String text, String promptText, boolean isTask1) {
        List<WritingLexicalUpgrade> upgrades = new ArrayList<>();
        Set<String> seenOriginals = new LinkedHashSet<>();

        if (text != null && !text.isBlank()) {
            for (UpgradeRule rule : LEXICAL_UPGRADE_RULES) {
                if (upgrades.size() >= MAX_LEXICAL_UPGRADES) break;
                Matcher matcher = rule.pattern().matcher(text);
                if (matcher.find() && seenOriginals.add(rule.original().toLowerCase(Locale.ROOT))) {
                    upgrades.add(new WritingLexicalUpgrade(
                            matcher.group(), rule.upgrade(), rule.vietnameseNote(), rule.bandLevel()));
                }
            }
        }

        if (upgrades.size() < 3) {
            List<WritingLexicalUpgrade> topicBank = topicCollocations(promptText, text, isTask1);
            for (WritingLexicalUpgrade candidate : topicBank) {
                if (upgrades.size() >= 4) break;
                if (seenOriginals.add(candidate.original().toLowerCase(Locale.ROOT))) {
                    upgrades.add(candidate);
                }
            }
        }
        return List.copyOf(upgrades);
    }

    static WritingBand8Sample buildBand8Sample(String taskId, String promptText, String essayText, boolean isTask1) {
        if (isTask1 || isTask1Prompt(taskId, promptText)) {
            return new WritingBand8Sample(
                    "Bài mẫu tham khảo IELTS Writing Task 1 (Academic Data Report)",
                    "Tham khảo Band 8.0",
                    """
                    The chart compares key shifts across the primary categories over the surveyed period, highlighting both overall growth patterns and structural contrasts between groups.

                    Overall, there was a pronounced upward trajectory in the leading category, whereas the traditional segment experienced a steady contraction before stabilising toward the end of the timeframe. Notably, the gap between the highest and lowest figures widened considerably over the period.

                    Looking at the rising categories in detail, the dominant group started from a modest baseline and climbed markedly during the first half of the period, overtaking its nearest counterpart midway through. Growth subsequently moderated, yet this category retained the largest overall share by the final year recorded.

                    By contrast, the declining category peaked at the outset before falling incrementally throughout the following years. Meanwhile, the remaining secondary group exhibited only marginal fluctuations, hovering around a relatively stable proportion across the entire timeline.
                    """.trim(),
                    List.of(
                            "Đoạn Overview tách riêng ngay sau mở bài, nêu 2 xu hướng nổi bật nhất mà không nhét số liệu vụn.",
                            "Dùng đa dạng động từ & cụm danh từ biến thiên (pronounced upward trajectory, steady contraction, marginal fluctuations).",
                            "So sánh tương đối giữa các nhóm (overtaking its nearest counterpart, widened considerably) thay vì liệt kê máy móc.",
                            "Tuyệt đối không suy đoán nguyên nhân ngoài biểu đồ để giữ trọn điểm Task Achievement."));
        }

        String topic = detectTopic(promptText, essayText);
        return switch (topic) {
            case "ENVIRONMENT" -> new WritingBand8Sample(
                    "Bài mẫu tham khảo Writing Task 2 · Môi trường & Chính sách bền vững",
                    "Tham khảo Band 8.0",
                    """
                    Whether environmental degradation is best curbed through state regulation or voluntary individual action remains a central debate in contemporary policy. While personal lifestyle choices play a meaningful supporting role, I firmly contend that binding governmental intervention is indispensable for achieving emissions reductions at the required scale.

                    Admittedly, individual habits—such as adopting energy-efficient appliances, minimising single-use plastics, and prioritising public transit—cultivate ecological awareness and gradually reshape consumer demand. When millions of households favour low-carbon goods, corporations face commercial incentives to redesign supply chains. However, voluntary action alone is inherently uneven, as greener alternatives frequently remain prohibitively expensive for lower-income families.

                    Conversely, decisive government policy addresses structural emissions that individuals cannot control directly. By imposing progressive carbon pricing on heavy industry, enforcing strict building insulation standards, and subsidising renewable grid infrastructure, states can decarbonise entire economic sectors simultaneously. Evidence from European cities that paired congestion charges with affordable electric bus networks demonstrates how fiscal policy translates swiftly into cleaner urban air and measurable declines in per-capita emissions.

                    In light of these considerations, individual responsibility and state legislation should be viewed as complementary rather than mutually exclusive; nevertheless, robust public regulation remains the primary lever capable of driving systemic environmental transition.
                    """.trim(),
                    List.of(
                            "Mở bài paraphrase mượt đề bài và chốt lập trường rõ ràng ngay câu Thesis (Task Response Band 8+).",
                            "Thân bài 1 nhượng bộ có kiểm soát (Admittedly... However...) trước khi phản biện bằng lý lẽ thực tế.",
                            "Thân bài 2 triển khai lập luận theo chuỗi Nguyên nhân -> Cơ chế -> Hệ quả kèm ví dụ cụ thể.",
                            "Từ vựng học thuật chính xác theo ngữ cảnh (carbon pricing, decarbonise, mutually exclusive, systemic transition)."));
            case "EDUCATION" -> new WritingBand8Sample(
                    "Bài mẫu tham khảo Writing Task 2 · Giáo dục & Kỹ năng học thuật",
                    "Tham khảo Band 8.0",
                    """
                    As labour markets undergo rapid technological transformation, educators increasingly debate whether universities should prioritise vocational employability or broader academic inquiry. Although career-oriented training offers tangible short-term advantages, I believe higher education serves society best when it balances practical competence with critical analytical foundations.

                    Proponents of job-specific curricula rightly observe that graduates face intense competition and rising tuition burdens. Integrating internships, data-literacy modules, and industry projects equips young adults to contribute productively immediately upon entering the workforce, thereby reducing structural youth unemployment.

                    Nevertheless, narrowing tertiary education exclusively to current technical procedures carries a significant long-term risk: specific software tools and occupational tasks often become obsolete within a decade. By contrast, rigorous training in critical reasoning, empirical research, and ethical communication enables graduates to retrain independently across multiple career transitions. Moreover, broad academic exposure fosters civic engagement and cross-disciplinary innovation that purely vocational courses rarely cultivate.

                    Ultimately, rather than treating employability and intellectual breadth as competing priorities, universities should embed applied projects within a rigorous analytical framework so graduates remain both immediately capable and resilient over the course of their working lives.
                    """.trim(),
                    List.of(
                            "Trả lời trọn vẹn cả 2 chiều quan điểm và nêu giải pháp tổng hợp thuyết phục ở kết bài.",
                            "Mỗi thân bài giữ đúng 1 trục ý chính, mở đầu bằng câu chủ đề (Topic Sentence) súc tích.",
                            "Sử dụng cấu trúc ngữ pháp đa dạng (nhượng bộ Although/Nevertheless, câu có dấu hai chấm giải thích, cụm phân từ).",
                            "Tránh lối viết tuyệt đối hóa nhờ các từ rào chắn học thuật (rightly observe, often, rarely)."));
            case "TECHNOLOGY" -> new WritingBand8Sample(
                    "Bài mẫu tham khảo Writing Task 2 · Công nghệ & Tác động xã hội",
                    "Tham khảo Band 8.0",
                    """
                    The rapid integration of automation and artificial intelligence into everyday work has sparked widespread debate over whether these innovations ultimately enrich human life or destabilise society. While unmanaged technological disruption poses real challenges to employment security, I contend that its net impact can be profoundly positive provided governments invest proactively in workforce adaptation.

                    On the one hand, critics legitimately warn that algorithmic tools can displace routine clerical and manufacturing roles faster than displaced workers can transition into new fields. Without targeted support, such shifts risk widening income inequality and eroding social cohesion, particularly in regions reliant on a single legacy industry.

                    On the other hand, automation liberates human talent from repetitive, hazardous tasks while accelerating breakthroughs in medical diagnostics, clean-energy modelling, and personalised education. Crucially, the social outcome of any technology depends less on the software itself than on institutional governance. Countries that combine digital infrastructure with lifelong retraining subsidies and transparent data-protection laws consistently capture productivity gains without leaving vulnerable workers behind.

                    In summary, artificial intelligence is neither an automatic panacea nor an inevitable threat; paired with forward-looking retraining and regulatory safeguards, it can markedly raise living standards across society.
                    """.trim(),
                    List.of(
                            "Cấu trúc lập luận cân bằng 2 mặt nhưng vẫn giữ rõ quan điểm chủ đạo xuyên suốt toàn bài.",
                            "Mạch liên kết tự nhiên (On the one hand / On the other hand / Crucially) không lạm dụng từ nối sáo rỗng.",
                            "Collocation sắc bén cho chủ đề công nghệ (algorithmic tools, social cohesion, institutional governance, regulatory safeguards).",
                            "Câu kết sắc gọn dùng cấu trúc song song 'neither... nor...' nâng mạnh điểm Grammatical Range."));
            default -> new WritingBand8Sample(
                    "Bài mẫu tham khảo Writing Task 2 · Lập luận Học thuật Chuẩn Cấu trúc",
                    "Tham khảo Band 8.0",
                    """
                    In contemporary societies, policymakers frequently confront the question of how limited public resources should be allocated to maximise long-term collective wellbeing. While short-term economic interventions often attract immediate public support, I firmly believe that sustained investment in foundational public services—such as education, preventive healthcare, and sustainable infrastructure—delivers far more durable societal returns.

                    Admittedly, immediate financial relief and short-horizon incentives can stabilise household budgets during periods of economic volatility. When families struggle with rising living costs, targeted subsidies provide essential breathing room and stimulate local consumption. However, relying exclusively on temporary measures treats symptoms rather than underlying structural bottlenecks.

                    By contrast, strategic funding for preventative systems compounds in value over decades. Improving early-childhood literacy and preventive healthcare not only lowers future hospital and welfare expenditure, but also cultivates a healthier, more adaptable workforce. Furthermore, transparent public investment builds institutional trust, encouraging private enterprises to commit long-term capital to innovation and sustainable regional development.

                    In light of these arguments, although temporary relief measures remain necessary during acute crises, prioritising long-term structural investment represents the most prudent and equitable strategy for enduring national prosperity.
                    """.trim(),
                    List.of(
                            "Độ dài chuẩn ~230–265 từ, chia đúng 4 đoạn mạch lạc (Mở bài – Thân bài 1 – Thân bài 2 – Kết bài).",
                            "Giữ văn phong trang trọng, khách quan, dùng hedging hợp lý (frequently, often, can) thay vì khẳng định 100%.",
                            "Đa dạng cấu trúc câu phức (While..., When..., Not only... but also..., Although...) để mở khóa Band 8.0 GRA.",
                            "Mỗi lập luận đều gắn hệ quả rõ ràng giúp đạt tối đa Task Response và Coherence & Cohesion."));
        };
    }

    private static List<WritingLexicalUpgrade> topicCollocations(String promptText, String essayText, boolean isTask1) {
        if (isTask1) {
            return List.of(
                    new WritingLexicalUpgrade("went up fast", "experienced a pronounced upward trajectory",
                            "Dùng cho Task 1 để miêu tả đường/cột tăng mạnh thay cho 'went up fast'.", "Band 8.0"),
                    new WritingLexicalUpgrade("stayed the same", "remained broadly stagnant / plateaued",
                            "Cụm diễn tả số liệu đi ngang rất chuẩn học thuật trong Task 1.", "Band 8.0"),
                    new WritingLexicalUpgrade("was higher than", "outstripped / surpassed by a notable margin",
                            "Nâng cấp câu so sánh hai đối tượng trong biểu đồ/bảng số liệu.", "Band 8.0"));
        }
        String topic = detectTopic(promptText, essayText);
        return switch (topic) {
            case "ENVIRONMENT" -> List.of(
                    new WritingLexicalUpgrade("reduce pollution", "curb carbon emissions / mitigate environmental degradation",
                            "Collocation trọng tâm chủ đề Môi trường giúp nâng điểm LR lên 8.0.", "Band 8.0"),
                    new WritingLexicalUpgrade("use green energy", "accelerate the transition to renewable energy",
                            "Cụm danh từ học thuật thay cho cách diễn đạt đơn giản.", "Band 8.0"),
                    new WritingLexicalUpgrade("strict laws", "binding regulatory frameworks",
                            "Cách gọi chính xác và trang trọng cho các chính sách môi trường.", "Band 8.5"));
            case "EDUCATION" -> List.of(
                    new WritingLexicalUpgrade("learn by heart", "rote memorisation",
                            "Thuật ngữ chuẩn IELTS chủ đề giáo dục.", "Band 8.0"),
                    new WritingLexicalUpgrade("fair education", "narrowing socioeconomic disparities in education",
                            "Collocation đắt giá cho bài luận về công bằng giáo dục.", "Band 8.5"),
                    new WritingLexicalUpgrade("useful skills", "transferable analytical competencies",
                            "Diễn đạt học thuật thay cho 'useful skills'.", "Band 8.0"));
            case "TECHNOLOGY" -> List.of(
                    new WritingLexicalUpgrade("replace jobs", "displace routine occupations",
                            "Động từ 'displace' + 'occupations' cực tự nhiên trong bài viết về AI/tự động hóa.", "Band 8.0"),
                    new WritingLexicalUpgrade("internet gap", "bridging the digital divide",
                            "Collocation kinh điển Band 8.0 chủ đề công nghệ xã hội.", "Band 8.0"),
                    new WritingLexicalUpgrade("protect privacy", "uphold data sovereignty and privacy safeguards",
                            "Cụm danh từ chuẩn xác cho các chủ đề dữ liệu số.", "Band 8.5"));
            default -> List.of(
                    new WritingLexicalUpgrade("help society grow", "foster sustainable socioeconomic prosperity",
                            "Collocation học thuật đa dụng cho nhiều đề Task 2 về xã hội & chính phủ.", "Band 8.0"),
                    new WritingLexicalUpgrade("solve root causes", "address underlying structural bottlenecks",
                            "Cụm diễn đạt phân tích nguyên nhân sâu xa rất được giám khảo đánh giá cao.", "Band 8.5"),
                    new WritingLexicalUpgrade("long-term benefit", "deliver durable societal returns",
                            "Cách diễn đạt lợi ích dài hạn gọn gàng, chuẩn Band 8.0.", "Band 8.0"));
        };
    }

    private static boolean isTask1Prompt(String taskId, String promptText) {
        if (taskId != null && taskId.toLowerCase(Locale.ROOT).startsWith("task-1")) {
            return true;
        }
        String p = promptText == null ? "" : promptText.toLowerCase(Locale.ROOT);
        return p.contains("bar chart") || p.contains("line graph") || p.contains("pie chart")
                || p.contains("table below") || p.contains("diagram below") || p.contains("summarise the information")
                || p.contains("summarize the information");
    }

    private static String detectTopic(String promptText, String essayText) {
        String combined = ((promptText == null ? "" : promptText) + " " + (essayText == null ? "" : essayText))
                .toLowerCase(Locale.ROOT);
        if (containsAny(combined, "climate", "environment", "pollution", "emission", "carbon", "transport", "energy", "plastic")) {
            return "ENVIRONMENT";
        }
        if (containsAny(combined, "education", "school", "university", "student", "curriculum", "teacher", "degree", "tuition")) {
            return "EDUCATION";
        }
        if (containsAny(combined, "technology", "artificial intelligence", "automation", "digital", "internet", "smartphone", "social media", "robot")) {
            return "TECHNOLOGY";
        }
        return "GENERAL";
    }

    private static boolean containsAny(String haystack, String... needles) {
        for (String needle : needles) {
            if (haystack.contains(needle)) return true;
        }
        return false;
    }

    private static UpgradeRule upgrade(String regex, String original, String upgrade, String note, String bandLevel) {
        return new UpgradeRule(Pattern.compile(regex, Pattern.CASE_INSENSITIVE), original, upgrade, note, bandLevel);
    }
}
