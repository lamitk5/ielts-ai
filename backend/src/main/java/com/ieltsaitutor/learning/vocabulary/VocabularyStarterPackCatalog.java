package com.ieltsaitutor.learning.vocabulary;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

final class VocabularyStarterPackCatalog {
    record Entry(String word, String meaning, String exampleSentence, String skill) {
    }

    record PackDefinition(VocabularyStarterPack metadata, List<Entry> entries) {
    }

    private static final Map<String, PackDefinition> PACKS = buildPacks();

    private VocabularyStarterPackCatalog() {
    }

    static List<VocabularyStarterPack> list() {
        return PACKS.values().stream().map(PackDefinition::metadata).toList();
    }

    static Optional<PackDefinition> find(String packId) {
        String key = (packId == null || packId.isBlank()) ? "environment" : packId.trim().toLowerCase(Locale.ROOT);
        return Optional.ofNullable(PACKS.get(key));
    }

    private static Map<String, PackDefinition> buildPacks() {
        Map<String, PackDefinition> map = new LinkedHashMap<>();

        List<Entry> environment = List.of(
                new Entry("mitigate", "giảm thiểu, làm dịu bớt tác động tiêu cực",
                        "Targeted carbon pricing can mitigate the economic disruption of phasing out coal-fired power plants.",
                        "WRITING"),
                new Entry("biodiversity loss", "sự suy giảm đa dạng sinh học",
                        "Unchecked deforestation in tropical basins has accelerated biodiversity loss across fragile river ecosystems.",
                        "READING"),
                new Entry("ecological resilience", "khả năng phục hồi của hệ sinh thái",
                        "Restoring coastal mangroves strengthens ecological resilience against intensifying storm surges.",
                        "READING"),
                new Entry("carbon-intensive", "phát thải nhiều khí carbon",
                        "Subsidising public rail networks encourages commuters to abandon carbon-intensive private vehicles.",
                        "WRITING"),
                new Entry("irreversible degradation", "sự suy thoái không thể đảo ngược",
                        "Without stricter soil-conservation policies, semi-arid farmlands face irreversible degradation within decades.",
                        "WRITING"),
                new Entry("renewable transition", "quá trình chuyển dịch sang năng lượng tái tạo",
                        "Governments should invest in grid-scale battery storage to make the renewable transition reliable for rural regions.",
                        "SPEAKING"));
        map.put("environment", new PackDefinition(
                new VocabularyStarterPack("environment", "Môi trường & Khí hậu", "Band 7.0–8.5",
                        "6 từ vựng và collocation học thuật về biến đổi khí hậu, sinh thái và phát triển bền vững.",
                        environment.size()),
                environment));

        List<Entry> education = List.of(
                new Entry("critical inquiry", "tư duy phản biện và đặt câu hỏi học thuật",
                        "Universities should prioritise critical inquiry over rote memorisation so graduates can solve unfamiliar problems.",
                        "WRITING"),
                new Entry("pedagogical approach", "phương pháp sư phạm",
                        "The longitudinal study compared how a project-based pedagogical approach improved adolescent engagement.",
                        "READING"),
                new Entry("socioeconomic disparity", "chênh lệch kinh tế – xã hội",
                        "Early childhood funding is widely regarded as an effective policy for narrowing socioeconomic disparity in literacy.",
                        "WRITING"),
                new Entry("lifelong learning", "học tập suốt đời",
                        "Because workplace automation evolves rapidly, lifelong learning has become essential rather than optional.",
                        "SPEAKING"),
                new Entry("curriculum reform", "cải cách chương trình giảng dạy",
                        "Advocates of curriculum reform argue that financial literacy deserves equal prominence alongside traditional sciences.",
                        "READING"),
                new Entry("cognitive retention", "khả năng ghi nhớ và lưu giữ kiến thức",
                        "Spaced repetition has been shown to markedly strengthen long-term cognitive retention in language learners.",
                        "READING"));
        map.put("education", new PackDefinition(
                new VocabularyStarterPack("education", "Giáo dục & Tư duy học thuật", "Band 7.0–8.5",
                        "6 cụm từ học thuật đắt giá cho các đề bài IELTS về giáo dục đại học, cải cách và kỹ năng.",
                        education.size()),
                education));

        List<Entry> technology = List.of(
                new Entry("algorithmic bias", "thiên kiến thuật toán",
                        "Independent audits are necessary to prevent algorithmic bias from distorting automated hiring decisions.",
                        "WRITING"),
                new Entry("digital divide", "khoảng cách số (chênh lệch tiếp cận công nghệ)",
                        "Expanding high-speed broadband to remote provinces is vital for bridging the digital divide.",
                        "WRITING"),
                new Entry("ubiquitous connectivity", "kết nối internet hiện diện khắp nơi",
                        "While ubiquitous connectivity streamlines remote collaboration, it also blurs the boundary between work and rest.",
                        "READING"),
                new Entry("planned obsolescence", "sự lỗi thời có chủ đích của thiết bị",
                        "Consumer advocates frequently criticise electronics manufacturers for designing hardware with planned obsolescence.",
                        "READING"),
                new Entry("data sovereignty", "chủ quyền và quyền kiểm soát dữ liệu",
                        "Cross-border cloud platforms must comply with stricter data sovereignty regulations to protect citizens' privacy.",
                        "WRITING"),
                new Entry("technological disruption", "sự chuyển dịch đột phá do công nghệ",
                        "Rather than fearing technological disruption, organisations should retrain staff for higher-value analytical roles.",
                        "SPEAKING"));
        map.put("technology", new PackDefinition(
                new VocabularyStarterPack("technology", "Công nghệ & Xã hội số", "Band 7.0–8.5",
                        "6 thuật ngữ và collocation sắc bén về AI, tự động hóa, quyền riêng tư và chuyển đổi số.",
                        technology.size()),
                technology));

        List<Entry> health = List.of(
                new Entry("preventive healthcare", "y tế dự phòng",
                        "Allocating a larger share of national budgets to preventive healthcare reduces long-term hospital expenditure.",
                        "WRITING"),
                new Entry("sedentary lifestyle", "lối sống ít vận động",
                        "A sedentary lifestyle combined with ultra-processed foods has driven rising rates of metabolic disease.",
                        "SPEAKING"),
                new Entry("public health intervention", "biện pháp can thiệp y tế công cộng",
                        "Plain packaging for tobacco products proved to be a highly cost-effective public health intervention.",
                        "READING"),
                new Entry("chronic ailment", "bệnh lý mãn tính",
                        "Early screening programmes allow clinicians to manage chronic ailments before costly complications emerge.",
                        "READING"),
                new Entry("mental wellbeing", "sức khỏe tinh thần",
                        "Access to walkable green parks plays a measurable role in safeguarding urban mental wellbeing.",
                        "SPEAKING"),
                new Entry("nutritional literacy", "hiểu biết về dinh dưỡng",
                        "Improving nutritional literacy in secondary schools equips teenagers to evaluate misleading food marketing.",
                        "WRITING"));
        map.put("health", new PackDefinition(
                new VocabularyStarterPack("health", "Sức khỏe & Chính sách cộng đồng", "Band 7.0–8.5",
                        "6 cụm từ chuẩn Band 8.0 cho chủ đề y tế cộng đồng, dinh dưỡng và sức khỏe tinh thần.",
                        health.size()),
                health));

        return Collections.unmodifiableMap(map);
    }
}
