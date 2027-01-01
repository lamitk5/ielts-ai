package com.ieltsaitutor.speaking.assessment;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Builds rich, deterministic IELTS Speaking coaching payloads:
 * - Non-overlapping inline grammar highlights (from LanguageTool offsets + spoken trap checks)
 * - Spoken filler highlights (um, uh, er, like, you know, actually, basically, sort of)
 * - Natural Band 7.5-8.5 spoken lexical & idiomatic upgrades
 * - Part 1 / Part 2 / Part 3 Band 8.0 sample answer + examiner tips
 */
final class SpeakingDeepCoachAnalyzer {
    private static final int MAX_GRAMMAR_HIGHLIGHTS = 12;
    private static final int MAX_FILLER_HIGHLIGHTS = 20;
    private static final int MAX_LEXICAL_UPGRADES = 6;

    private record SpokenGrammarTrap(Pattern pattern, String replacement, String message) {}

    private record SpokenUpgradeRule(Pattern pattern, String original, String upgrade, String vietnameseNote, String bandLevel) {}

    private static final List<SpokenGrammarTrap> SPOKEN_TRAPS = List.of(
            new SpokenGrammarTrap(Pattern.compile("\\bdepends\\s+of\\b", Pattern.CASE_INSENSITIVE),
                    "depends on", "Dùng \"depends on\" thay vì \"depends of\"."),
            new SpokenGrammarTrap(Pattern.compile("\\bdiscuss\\s+about\\b", Pattern.CASE_INSENSITIVE),
                    "discuss", "Động từ \"discuss\" không đi với giới từ \"about\"."),
            new SpokenGrammarTrap(Pattern.compile("\\binformations\\b", Pattern.CASE_INSENSITIVE),
                    "information", "\"Information\" là danh từ không đếm được."),
            new SpokenGrammarTrap(Pattern.compile("\\badvices\\b", Pattern.CASE_INSENSITIVE),
                    "advice", "\"Advice\" là danh từ không đếm được."),
            new SpokenGrammarTrap(Pattern.compile("\\bmore\\s+better\\b", Pattern.CASE_INSENSITIVE),
                    "much better", "Tránh so sánh hơn kép \"more better\"; dùng \"much better\"."),
            new SpokenGrammarTrap(Pattern.compile("\\bpeoples\\b", Pattern.CASE_INSENSITIVE),
                    "people", "\"People\" đã là số nhiều."),
            new SpokenGrammarTrap(Pattern.compile("\\bdespite\\s+of\\b", Pattern.CASE_INSENSITIVE),
                    "despite", "Dùng \"despite\" hoặc \"in spite of\", không dùng \"despite of\"."),
            new SpokenGrammarTrap(Pattern.compile("\\bI\\s+am\\s+agree\\b", Pattern.CASE_INSENSITIVE),
                    "I agree", "\"Agree\" là động từ thường, không dùng kèm \"am\"."),
            new SpokenGrammarTrap(Pattern.compile("\\bI\\s+very\\s+like\\b", Pattern.CASE_INSENSITIVE),
                    "I really enjoy", "Không đặt \"very\" trước động từ \"like\"; dùng \"really enjoy\" hoặc \"am really keen on\"."),
            new SpokenGrammarTrap(Pattern.compile("\\bcan\\s+able\\s+to\\b", Pattern.CASE_INSENSITIVE),
                    "can", "Chỉ dùng \"can\" hoặc \"be able to\", tránh ghép cả hai."));

    private static final Pattern CORE_FILLERS = Pattern.compile(
            "\\b(um+|uh+|er+|erm+|you\\s+know|actually|basically|sort\\s+of)\\b",
            Pattern.CASE_INSENSITIVE);

    // Match discourse-filler "like" (e.g. ", like,", "was like ", "so like ") without flagging verbs such as "I like reading".
    private static final Pattern DISCOURSE_LIKE = Pattern.compile(
            "(?:^|[,;.!?]\\s+|\\b(?:was|is|are|were|and|so|well|um|uh|er|just)\\s+)(like)(?=[,\\s.!?]|$)",
            Pattern.CASE_INSENSITIVE);

    private static final List<SpokenUpgradeRule> SPOKEN_UPGRADES = List.of(
            upgrade("\\bvery\\s+good\\b", "very good", "genuinely rewarding / top-notch",
                    "Trong Speaking Band 8.0, dùng tính từ giàu sắc thái thay vì lặp 'very good'.", "Band 8.0"),
            upgrade("\\bvery\\s+bad\\b", "very bad", "pretty dreadful / a real setback",
                    "Cách diễn đạt tự nhiên, giàu cảm xúc hơn khi kể trải nghiệm tiêu cực.", "Band 7.5"),
            upgrade("\\ba\\s+lot\\s+of\\b", "a lot of", "a fair amount of / loads of",
                    "Chuyển sang 'a fair amount of' giúp bài nói tự nhiên mà vẫn chuẩn Band 7.5+.", "Band 7.5"),
            upgrade("\\bvery\\s+tired\\b", "very tired", "completely worn out / drained",
                    "'Worn out' là phrasal adjective cực tự nhiên trong IELTS Speaking.", "Band 8.0"),
            upgrade("\\bvery\\s+happy\\b", "very happy", "over the moon / genuinely thrilled",
                    "Thành ngữ 'over the moon' dùng đúng ngữ cảnh giúp kéo điểm Lexical Resource.", "Band 8.0"),
            upgrade("\\bvery\\s+busy\\b", "very busy", "snowed under / up to my ears in work",
                    "Idiom tự nhiên khi nói về lịch học tập hoặc công việc bận rộn.", "Band 8.0"),
            upgrade("\\bvery\\s+important\\b", "very important", "a real game-changer / absolutely vital",
                    "'A game-changer' cực ăn điểm ở Part 2 và Part 3 khi đánh giá tầm quan trọng.", "Band 8.0"),
            upgrade("\\bfree\\s+time\\b", "free time", "spare time / downtime",
                    "'Unwind during my downtime' tạo độ tự nhiên rất cao cho Part 1.", "Band 7.5"),
            upgrade("\\bgood\\s+for\\b", "good for", "works wonders for / brilliant for",
                    "'Works wonders for my concentration' là collocation tự nhiên chuẩn Band 8.0.", "Band 8.0"),
            upgrade("\\bhard\\s+to\\b", "hard to", "tricky to / easier said than done",
                    "Thay 'hard to' bằng 'tricky to' hoặc idiom 'easier said than done'.", "Band 8.0"),
            upgrade("\\bevery\\s+day\\b", "every day", "on a daily basis / day in, day out",
                    "Biến hóa trạng ngữ tần suất giúp bài nói bớt đơn điệu.", "Band 7.5"),
            upgrade("\\blike\\s+(?:it\\s+)?very\\s+much\\b", "like very much", "be really keen on / have a soft spot for",
                    "'Have a soft spot for' là cụm idiomatic cực kỳ tự nhiên ở Speaking Part 1–2.", "Band 8.0"),
            upgrade("\\bbig\\s+problem\\b", "big problem", "a major headache / a pressing issue",
                    "Linh hoạt giữa 'a major headache' (Part 1–2) và 'a pressing issue' (Part 3).", "Band 8.0"),
            upgrade("\\bmany\\s+people\\b", "many people", "a growing number of folks / the vast majority of people",
                    "Giúp mở đầu câu phân tích ở Part 3 tự nhiên và có chiều sâu hơn.", "Band 7.5"),
            upgrade("\\bmake\\s+me\\s+happy\\b", "make me happy", "lift my spirits / put me in a great mood",
                    "Collocation 'lift my spirits' mang lại cảm giác ngôn ngữ tự nhiên Band 8.0.", "Band 8.0"),
            upgrade("\\brelax\\b", "relax", "unwind / recharge my batteries",
                    "'Recharge my batteries' là cụm nói tự nhiên được giám khảo IELTS đánh giá rất cao.", "Band 8.0"));

    private SpeakingDeepCoachAnalyzer() {}

    static List<SpeakingInlineGrammarHighlight> buildGrammarHighlights(
            String transcript, SpeakingGrammarAnalyzer.GrammarReport grammarReport) {
        if (transcript == null || transcript.isBlank()) {
            return List.of();
        }
        List<SpeakingInlineGrammarHighlight> candidates = new ArrayList<>();
        if (grammarReport != null && grammarReport.issues() != null) {
            for (SpeakingGrammarAnalyzer.GrammarIssue gi : grammarReport.issues()) {
                int from = gi.fromPos();
                int to = gi.toPos();
                if (from < 0 || to <= from || to > transcript.length()) {
                    continue;
                }
                String matched = transcript.substring(from, to);
                String replacement = gi.suggestions().isEmpty() ? "" : gi.suggestions().get(0);
                candidates.add(new SpeakingInlineGrammarHighlight(from, to, matched, gi.message(), replacement));
            }
        }

        for (SpokenGrammarTrap trap : SPOKEN_TRAPS) {
            Matcher matcher = trap.pattern().matcher(transcript);
            int hits = 0;
            while (matcher.find() && hits < 3) {
                candidates.add(new SpeakingInlineGrammarHighlight(
                        matcher.start(), matcher.end(), matcher.group(), trap.message(), trap.replacement()));
                hits++;
            }
        }

        candidates.sort(Comparator.comparingInt(SpeakingInlineGrammarHighlight::fromPos)
                .thenComparingInt(h -> h.toPos() - h.fromPos()));

        List<SpeakingInlineGrammarHighlight> result = new ArrayList<>();
        int lastEnd = -1;
        for (SpeakingInlineGrammarHighlight item : candidates) {
            if (item.fromPos() < lastEnd) continue;
            result.add(item);
            lastEnd = item.toPos();
            if (result.size() >= MAX_GRAMMAR_HIGHLIGHTS) break;
        }
        return List.copyOf(result);
    }

    static List<SpeakingFillerHighlight> buildFillerHighlights(String transcript) {
        if (transcript == null || transcript.isBlank()) {
            return List.of();
        }
        List<SpeakingFillerHighlight> candidates = new ArrayList<>();
        Matcher core = CORE_FILLERS.matcher(transcript);
        while (core.find()) {
            candidates.add(new SpeakingFillerHighlight(core.start(), core.end(), core.group()));
        }
        Matcher likeMatcher = DISCOURSE_LIKE.matcher(transcript);
        while (likeMatcher.find()) {
            int start = likeMatcher.start(1);
            int end = likeMatcher.end(1);
            if (start >= 0 && end > start) {
                candidates.add(new SpeakingFillerHighlight(start, end, transcript.substring(start, end)));
            }
        }

        candidates.sort(Comparator.comparingInt(SpeakingFillerHighlight::fromPos));
        List<SpeakingFillerHighlight> nonOverlapping = new ArrayList<>();
        int lastEnd = -1;
        for (SpeakingFillerHighlight item : candidates) {
            if (item.fromPos() < lastEnd) continue;
            nonOverlapping.add(item);
            lastEnd = item.toPos();
            if (nonOverlapping.size() >= MAX_FILLER_HIGHLIGHTS) break;
        }
        return List.copyOf(nonOverlapping);
    }

    static List<SpeakingLexicalUpgrade> buildLexicalUpgrades(String transcript, String prompt) {
        List<SpeakingLexicalUpgrade> upgrades = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();

        if (transcript != null && !transcript.isBlank()) {
            for (SpokenUpgradeRule rule : SPOKEN_UPGRADES) {
                if (upgrades.size() >= MAX_LEXICAL_UPGRADES) break;
                Matcher m = rule.pattern().matcher(transcript);
                if (m.find() && seen.add(rule.original().toLowerCase(Locale.ROOT))) {
                    upgrades.add(new SpeakingLexicalUpgrade(
                            m.group(), rule.upgrade(), rule.vietnameseNote(), rule.bandLevel()));
                }
            }
        }

        if (upgrades.size() < 3) {
            for (SpeakingLexicalUpgrade fallback : topicSpokenCollocations(prompt, transcript)) {
                if (upgrades.size() >= 4) break;
                if (seen.add(fallback.original().toLowerCase(Locale.ROOT))) {
                    upgrades.add(fallback);
                }
            }
        }
        return List.copyOf(upgrades);
    }

    static SpeakingModelAnswer buildModelAnswer(String part, String prompt, String transcript) {
        String resolvedPart = (part == null || part.isBlank())
                ? SpeakingContentScorer.inferPart(prompt)
                : part.trim().toUpperCase(Locale.ROOT);
        String topic = detectTopic(prompt, transcript);

        return switch (resolvedPart) {
            case "PART_2" -> new SpeakingModelAnswer(
                    "Gợi ý trả lời Band 8.0",
                    part2Sample(topic),
                    List.of(
                            "Mở đầu nhanh trong 10 giây bằng bối cảnh cụ thể (ở đâu, khi nào) rồi chuyển thẳng sang câu chuyện chính.",
                            "Lồng ghép cảm xúc thật và hệ quả (what changed afterwards) để bài nói có cao trào tự nhiên.",
                            "Dùng cụm dẫn tự nhiên như 'What really stood out to me was...' hoặc 'Looking back on it...' thay vì im lặng suy nghĩ."));
            case "PART_3" -> new SpeakingModelAnswer(
                    "Gợi ý trả lời Band 8.0",
                    part3Sample(topic),
                    List.of(
                            "Trả lời theo khung P-E-E-C: Quan điểm trực tiếp -> Giải thích cơ chế -> Ví dụ thực tế -> Góc nhìn tương phản.",
                            "Tránh nói chỉ về bản thân ('I always...'); Part 3 đòi hỏi mở rộng góc nhìn xã hội ('In urban communities...', 'From a policy standpoint...').",
                            "Chèn cụm câu giờ học thuật ('That's an intriguing point — I suppose it hinges on...') khi cần 2 giây sắp ý."));
            default -> new SpeakingModelAnswer(
                    "Gợi ý trả lời Band 8.0",
                    part1Sample(topic),
                    List.of(
                            "Giữ độ dài lý tưởng 3–4 câu (20–30 giây): trả lời thẳng + lý do cụ thể + 1 chi tiết đời sống ngắn.",
                            "Hạn chế lặp lại nguyên văn từ trong câu hỏi; hãy paraphrase nhẹ nhàng và tự nhiên.",
                            "Ưu tiên giọng nói đều nhịp, rõ phụ âm cuối và nhấn trọng âm vào các từ khóa mang nghĩa."));
        };
    }

    private static String part1Sample(String topic) {
        return switch (topic) {
            case "STUDY" -> "I'm quite particular about where I study, so I usually head to the municipal library near my neighbourhood. "
                    + "The calm atmosphere works wonders for my concentration, especially when I have dense reading material to get through. "
                    + "On top of that, seeing other people quietly focused around me keeps me accountable and stops me from scrolling on my phone.";
            case "CITY" -> "I have a real soft spot for green pockets tucked away inside busy cities. "
                    + "Whenever I'm feeling worn out after a hectic week, taking a slow stroll under the trees really helps me unwind and clear my head. "
                    + "Even a small riverside walkway can completely change the rhythm of a neighbourhood.";
            case "TECH" -> "To be honest, digital tools have become a double-edged sword in my daily routine. "
                    + "On the plus side, they streamline my study schedule and let me look up reliable references in seconds. "
                    + "That said, I try to switch off notifications after nine in the evening so I can actually recharge my batteries.";
            case "HEALTH" -> "I make a conscious effort to stay active, mostly by going for a brisk thirty-minute run three times a week. "
                    + "It's less about chasing fitness records and more about lifting my spirits after hours in front of a screen. "
                    + "Whenever I stick to that routine, my sleep quality improves almost straight away.";
            default -> "I'd say it plays a surprisingly meaningful part in my day-to-day routine. "
                    + "What appeals to me most is how it strikes a healthy balance between staying productive and genuinely enjoying the process. "
                    + "Even when my schedule gets hectic, carving out a little time for it always puts me in a much better frame of mind.";
        };
    }

    private static String part2Sample(String topic) {
        return switch (topic) {
            case "STUDY" -> "I'd like to talk about a quiet reading room on the top floor of my city library that completely transformed my study habits last year. "
                    + "I stumbled across it almost by accident while I was snowed under preparing for an important English exam. "
                    + "Unlike noisy cafés, it has tall windows overlooking a courtyard of mature trees and long wooden tables with plenty of natural light. "
                    + "What really stood out to me was the sense of shared purpose—everyone there was deeply absorbed in their work, which immediately lifted my focus. "
                    + "Spending two uninterrupted hours there every Saturday morning taught me how much our physical environment shapes our discipline, and looking back, it was a genuine game-changer for both my confidence and my results.";
            case "CITY" -> "One memorable place that immediately springs to mind is a coastal heritage town I visited during a short break last autumn. "
                    + "I went there with two close friends to escape the nonstop pace of city traffic, and we ended up exploring narrow lantern-lit lanes on bicycles. "
                    + "What made the trip truly unforgettable wasn't just the preserved architecture, but the unhurried warmth of the local shopkeepers who happily shared stories about the town's maritime history. "
                    + "Coming home from that trip, I realised how vital it is to slow down periodically and recharge my batteries rather than rushing from one deadline to the next.";
            default -> "A meaningful experience that immediately comes to mind happened about a year ago when I decided to push myself out of my comfort zone and tackle a demanding personal project. "
                    + "At first, juggling my regular schedule alongside learning new skills felt pretty overwhelming, and there were moments when I wondered whether I had bitten off more than I could chew. "
                    + "What kept me going was breaking the workload into manageable daily habits and asking a mentor for honest feedback whenever I got stuck. "
                    + "Ultimately, finishing that project didn't just sharpen my practical abilities—it also gave me lasting confidence that steady, deliberate effort really pays off.";
        };
    }

    private static String part3Sample(String topic) {
        return switch (topic) {
            case "TECH" -> "That's an intriguing question, and I suppose the answer hinges on how thoughtfully societies regulate new tools. "
                    + "On the one hand, digital platforms open up high-quality education and flexible remote careers to people who previously faced geographic barriers. "
                    + "On the other hand, if we let algorithms dictate our attention unchecked, it can quietly erode deep concentration and face-to-face community ties. "
                    + "So in the long run, digital literacy in schools will probably matter just as much as the technology itself.";
            case "STUDY" -> "From a broader perspective, I'd argue that lifelong learning is shifting from a personal hobby to an economic necessity. "
                    + "Because industries evolve so rapidly nowadays, a single university degree rarely covers everything a person needs over a forty-year career. "
                    + "That's why public libraries, affordable evening workshops, and employer-funded training are so valuable—they allow adults to adapt without carrying overwhelming financial pressure.";
            default -> "I think it really comes down to striking a sensible balance between individual initiative and supportive public infrastructure. "
                    + "While personal motivation certainly gets the ball rolling, long-term behavioural change tends to stall unless communities make the better choice convenient and affordable. "
                    + "For instance, when cities invest in reliable transit or accessible public spaces, people naturally adopt healthier, more sustainable habits without feeling forced into them.";
        };
    }

    private static List<SpeakingLexicalUpgrade> topicSpokenCollocations(String prompt, String transcript) {
        String topic = detectTopic(prompt, transcript);
        return switch (topic) {
            case "STUDY" -> List.of(
                    new SpeakingLexicalUpgrade("helps me focus", "works wonders for my concentration",
                            "Collocation cực tự nhiên cho chủ đề học tập & không gian yên tĩnh.", "Band 8.0"),
                    new SpeakingLexicalUpgrade("very busy studying", "snowed under with coursework",
                            "Idiom nói tự nhiên thay cho 'very busy studying'.", "Band 8.0"),
                    new SpeakingLexicalUpgrade("changed my habits", "was a genuine game-changer for my routine",
                            "Cách nhấn mạnh tác động tích cực rất ăn điểm ở Part 2.", "Band 8.0"));
            case "CITY" -> List.of(
                    new SpeakingLexicalUpgrade("busy city life", "the nonstop pace of city life",
                            "Cụm diễn đạt mượt và giàu hình ảnh hơn 'busy city life'.", "Band 8.0"),
                    new SpeakingLexicalUpgrade("nice quiet place", "a peaceful pocket tucked away from the crowds",
                            "Cách miêu tả không gian sống động cho Speaking Part 2.", "Band 8.5"),
                    new SpeakingLexicalUpgrade("relax there", "unwind and recharge my batteries",
                            "Phrasal/idiomatic collocation tự nhiên Band 8.0.", "Band 8.0"));
            case "TECH" -> List.of(
                    new SpeakingLexicalUpgrade("good and bad sides", "a double-edged sword",
                            "Thành ngữ kinh điển Band 8.0 khi đánh giá 2 mặt của công nghệ.", "Band 8.0"),
                    new SpeakingLexicalUpgrade("save time", "streamline my daily routine",
                            "Động từ 'streamline' sắc gọn, nâng mạnh điểm Lexical Resource.", "Band 8.0"),
                    new SpeakingLexicalUpgrade("stop using phone", "unplug and switch off notifications",
                            "Cách diễn đạt hiện đại và hoàn toàn tự nhiên trong văn nói.", "Band 7.5"));
            default -> List.of(
                    new SpeakingLexicalUpgrade("have a good balance", "strike a healthy balance",
                            "Collocation tự nhiên dùng được ở hầu hết chủ đề IELTS Speaking.", "Band 8.0"),
                    new SpeakingLexicalUpgrade("I immediately remember", "immediately springs to mind",
                            "Cụm mở bài Part 2 mượt và tự nhiên hơn 'I want to talk about...'.", "Band 8.0"),
                    new SpeakingLexicalUpgrade("in short", "to put it in a nutshell",
                            "Cụm tóm ý tự nhiên giúp chốt câu trả lời Part 3 gọn gàng.", "Band 8.0"));
        };
    }

    private static String detectTopic(String prompt, String transcript) {
        String combined = ((prompt == null ? "" : prompt) + " " + (transcript == null ? "" : transcript))
                .toLowerCase(Locale.ROOT);
        if (containsAny(combined, "study", "library", "book", "school", "university", "learn", "exam")) return "STUDY";
        if (containsAny(combined, "city", "park", "travel", "trip", "town", "place", "hometown", "museum")) return "CITY";
        if (containsAny(combined, "tech", "phone", "internet", "social media", "computer", "digital", "app", "ai")) return "TECH";
        if (containsAny(combined, "health", "sport", "exercise", "sleep", "food", "run", "gym")) return "HEALTH";
        return "GENERAL";
    }

    private static boolean containsAny(String haystack, String... needles) {
        for (String n : needles) {
            if (haystack.contains(n)) return true;
        }
        return false;
    }

    private static SpokenUpgradeRule upgrade(String regex, String original, String upgrade, String note, String bandLevel) {
        return new SpokenUpgradeRule(Pattern.compile(regex, Pattern.CASE_INSENSITIVE), original, upgrade, note, bandLevel);
    }
}
