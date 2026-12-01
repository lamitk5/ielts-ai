package com.ieltsaitutor.practice;

import java.util.List;

import jakarta.annotation.PostConstruct;

import org.springframework.stereotype.Component;

import com.ieltsaitutor.practice.repository.DatabasePracticeCatalogStore;

/**
 * Seeds exam-standard Reading and Listening practice sets into {@link DatabasePracticeCatalogStore}
 * at application startup. Original project-created passages and scripts following public IELTS
 * Academic format rules; keeps unit tests on {@link SyntheticPracticeCatalog} untouched.
 */
@Component
public class PracticeCatalogSeeder {
    private final DatabasePracticeCatalogStore store;

    public PracticeCatalogSeeder(DatabasePracticeCatalogStore store) {
        this.store = store;
    }

    @PostConstruct
    public void seed() {
        for (PracticeSet set : standardSets()) {
            if (store.findById(set.id()).isEmpty()) {
                store.save(set);
            }
        }
    }

    public static List<PracticeSet> standardSets() {
        return List.of(
                new PracticeSet(
                        "reading-academic-urban-heat",
                        "Reading",
                        "Academic Passage 1 · Urban Microclimates & Cool Roofs",
                        "Đoạn đọc học thuật theo chuẩn IELTS Academic Passage 1 (Multiple Choice & True/False logic): hiệu ứng đảo nhiệt đô thị và giải pháp mái phản xạ nhiệt.",
                        List.of(
                                new PracticeQuestion(
                                        "uh-q1",
                                        "According to Paragraph A, why do dense city centres remain warmer than rural areas after sunset?",
                                        List.of(
                                                "Vehicle engines run continuously at night",
                                                "Building materials release heat absorbed during the day",
                                                "Wind speeds increase between tall towers",
                                                "Subway tunnels pump warm air to street level"),
                                        "B",
                                        "Paragraph A states that concrete and asphalt store solar radiation and release it slowly overnight."),
                                new PracticeQuestion(
                                        "uh-q2",
                                        "What did the Melbourne field trial reveal about high-albedo roof coatings?",
                                        List.of(
                                                "They eliminated the need for air conditioning completely",
                                                "They worked equally well in winter and summer",
                                                "They lowered peak attic temperatures by up to 4.5 degrees Celsius",
                                                "They damaged older clay roof tiles"),
                                        "C",
                                        "Paragraph B reports a peak attic reduction of up to 4.5°C during heatwaves."),
                                new PracticeQuestion(
                                        "uh-q3",
                                        "Why do researchers recommend pairing reflective roofs with street-level tree canopies?",
                                        List.of(
                                                "Reflective roofs mainly cool upper floors rather than pedestrians",
                                                "Trees prevent dust from settling on white roofs",
                                                "Tree canopies cost less than roof paint",
                                                "City councils ban reflective paint on historic streets"),
                                        "A",
                                        "Paragraph C notes that rooftop coatings have a modest effect at pedestrian height unless combined with shade trees."),
                                new PracticeQuestion(
                                        "uh-q4",
                                        "Which limitation of cool roofs in cold-winter climates is mentioned in Paragraph C?",
                                        List.of(
                                                "Snow makes reflective paint peel off",
                                                "Reduced solar heat gain can slightly increase winter heating demand",
                                                "Local birds avoid white rooftops",
                                                "Rainwater runoff becomes more acidic"),
                                        "B",
                                        "Paragraph C mentions a minor 'winter heating penalty' where less winter sun is absorbed.")),
                        new PracticePassage(
                                "Mitigating the Urban Heat Island Effect",
                                List.of(
                                        new PracticeParagraph(
                                                "uh-p1",
                                                "Paragraph A: Across rapidly expanding metropolitan regions, surface temperatures in downtown districts routinely exceed those of surrounding farmland by three to seven degrees Celsius. Whereas soil and vegetation cool rapidly through evapotranspiration, dark asphalt roads and dense concrete facades absorb solar radiation throughout the afternoon and re-emit that stored thermal energy long after sunset."),
                                        new PracticeParagraph(
                                                "uh-p2",
                                                "Paragraph B: One widely tested intervention is the 'cool roof'—a high-albedo coating engineered to reflect more than seventy percent of incoming sunlight. In a twelve-month field trial across commercial warehouses in Melbourne, buildings retrofitted with reflective elastomeric coatings recorded peak attic temperatures up to 4.5 degrees Celsius lower during summer heatwaves, cutting afternoon cooling electricity demand by nearly eighteen percent."),
                                        new PracticeParagraph(
                                                "uh-p3",
                                                "Paragraph C: Nevertheless, urban climatologists caution against treating cool roofs as a standalone remedy. Because rooftop reflection occurs tens of metres above pavements, its cooling benefit at pedestrian level is relatively modest unless paired with street-level tree canopies and permeable paving. Furthermore, in high-latitude cities with long winters, reflecting weak winter sunlight can create a slight heating penalty, making climate-specific modelling essential before city-wide mandates are introduced.")))),
                new PracticeSet(
                        "reading-academic-marine-acoustics",
                        "Reading",
                        "Academic Passage 2 · Marine Bioacoustics & Ocean Noise",
                        "Đoạn đọc học thuật chuẩn IELTS Academic Passage 2: giao tiếp âm thanh dưới đại dương và tác động của tiếng ồn tàu biển.",
                        List.of(
                                new PracticeQuestion(
                                        "ma-q1",
                                        "Why is sound more reliable than light for long-distance communication among marine mammals?",
                                        List.of(
                                                "Seawater absorbs light within a few hundred metres while sound travels kilometres",
                                                "Marine mammals lack colour vision",
                                                "Ocean currents bend light upward",
                                                "Sound waves move slower in water than in air"),
                                        "A",
                                        "Paragraph A explains that sunlight fades rapidly with depth whereas low-frequency sound propagates across entire ocean basins."),
                                new PracticeQuestion(
                                        "ma-q2",
                                        "What happened during the temporary slowdown of commercial shipping in the Bay of Fundy?",
                                        List.of(
                                                "Whales migrated out of the bay",
                                                "Low-frequency background noise dropped and whale stress hormones decreased",
                                                "Fish populations doubled within two weeks",
                                                "Sonar equipment stopped functioning"),
                                        "B",
                                        "Paragraph B links quieter shipping lanes directly to lower stress-related hormone metabolites in North Atlantic right whales."),
                                new PracticeQuestion(
                                        "ma-q3",
                                        "Which engineering measure is highlighted in Paragraph C as immediately practical for cargo vessels?",
                                        List.of(
                                                "Replacing steel hulls with carbon fibre",
                                                "Redesigning propellers to reduce cavitation bubbles and moderating cruising speed",
                                                "Operating ships only during daylight hours",
                                                "Installing underwater loudspeakers"),
                                        "B",
                                        "Paragraph C identifies cavitation-reducing propeller blades and modest speed reductions as cost-effective solutions.")),
                        new PracticePassage(
                                "The Acoustic Commons Beneath the Waves",
                                List.of(
                                        new PracticeParagraph(
                                                "ma-p1",
                                                "Paragraph A: In the marine environment, sunlight penetrates barely two hundred metres below the surface, rendering vision ineffective over long distances. Evolution has therefore favoured acoustic signalling: sound travels roughly four times faster in seawater than in air, allowing baleen whales to exchange low-frequency calls across tens or even hundreds of kilometres."),
                                        new PracticeParagraph(
                                                "ma-p2",
                                                "Paragraph B: Over the past half-century, however, commercial shipping has raised ambient low-frequency noise in major sea lanes by an estimated ten to twelve decibels, overlapping the exact frequency band used by whales to locate mates and foraging grounds. When vessel traffic in Canada's Bay of Fundy briefly declined, hydrophones recorded a six-decibel drop in low-frequency noise accompanied by a measurable reduction in stress-hormone levels among resident right whales."),
                                        new PracticeParagraph(
                                                "ma-p3",
                                                "Paragraph C: Unlike chemical pollutants that linger for decades, underwater noise disappears the moment its source ceases. Naval architects have demonstrated that re-profiling propeller blades to minimise cavitation—the collapse of tiny vapour bubbles—alongside a ten-percent reduction in cruising speed can halve acoustic output while simultaneously lowering fuel consumption.")))),
                new PracticeSet(
                        "reading-academic-chronometers",
                        "Reading",
                        "Academic Passage 3 · Longitude & Marine Chronometers",
                        "Đoạn đọc học thuật chuẩn IELTS Academic Passage 3: bài toán kinh độ hàng hải thế kỷ 18 và đồng hồ cơ học chính xác.",
                        List.of(
                                new PracticeQuestion(
                                        "ch-q1",
                                        "Why could eighteenth-century sailors determine latitude far more easily than longitude?",
                                        List.of(
                                                "Latitude could be measured directly from the height of the sun or pole star",
                                                "Compasses pointed only north and south",
                                                "Maps did not show vertical lines",
                                                "Clouds blocked the horizon at night"),
                                        "A",
                                        "Paragraph A contrasts latitude—observable from solar altitude—with longitude, which required knowing exact reference-port time."),
                                new PracticeQuestion(
                                        "ch-q2",
                                        "What caused conventional pendulum clocks to fail aboard ocean-going ships?",
                                        List.of(
                                                "Wooden cases swelled in sea air",
                                                "Rolling waves, temperature swings, and humidity disrupted pendulum motion",
                                                "Sailors forgot to wind them daily",
                                                "Magnetic rocks altered iron gears"),
                                        "B",
                                        "Paragraph B details how pitch, roll, and thermal expansion ruined pendulum timekeeping at sea."),
                                new PracticeQuestion(
                                        "ch-q3",
                                        "What distinguished John Harrison's H4 timepiece from his earlier sea clocks?",
                                        List.of(
                                                "It used astronomical tables instead of springs",
                                                "It was a compact pocket-watch design with a fast-beating balance wheel",
                                                "It weighed more than thirty kilograms",
                                                "It required saltwater batteries"),
                                        "B",
                                        "Paragraph C notes that H4 abandoned heavy counter-balanced beams in favour of a large pocket-watch architecture.")),
                        new PracticePassage(
                                "Measuring Time to Map the Sea",
                                List.of(
                                        new PracticeParagraph(
                                                "ch-p1",
                                                "Paragraph A: For centuries, ocean navigators could calculate their latitude with reasonable confidence by measuring the angle of the noon sun or the pole star above the horizon. Determining east–west longitude, however, posed a stubborn mathematical hurdle: because Earth rotates fifteen degrees every hour, knowing one's longitude at sea required comparing local solar noon with the exact simultaneous time at a reference meridian."),
                                        new PracticeParagraph(
                                                "ch-p2",
                                                "Paragraph B: Pendulum clocks perfected on land during the seventeenth century proved useless on pitching decks. Constant wave motion disturbed the swing of the pendulum, while abrupt shifts from frigid North Atlantic gales to humid tropical calms caused brass and steel components to expand and contract, introducing errors of several minutes per week."),
                                        new PracticeParagraph(
                                                "ch-p3",
                                                "Paragraph C: Whereas prominent astronomers favoured complex lunar-distance calculations, English carpenter and clockmaker John Harrison pursued a purely mechanical answer. After building three heavy sea clocks compensated by bimetallic strips, Harrison astonished the Board of Longitude with H4—a thirteen-centimetre watch regulated by a high-frequency balance wheel and diamond pallets, which lost barely five seconds across an eighty-one-day voyage to Jamaica.")))),
                new PracticeSet(
                        "listening-part1-accommodation",
                        "Listening",
                        "Listening Part 1 · University Hall Accommodation Enquiry",
                        "Hội thoại đời sống học đường chuẩn IELTS Listening Part 1: sinh viên năm nhất đăng ký ký túc xá và xác nhận chi phí, bữa ăn, ngày nhận phòng.",
                        List.of(
                                new PracticeQuestion(
                                        "lp1-q1",
                                        "Which residence is assigned?",
                                        List.of("Oak House", "Cedar Hall", "Maple Court", "River Wing"),
                                        "B",
                                        "Oak House is a distractor (fully booked); the confirmed placement is Cedar Hall."),
                                new PracticeQuestion(
                                        "lp1-q2",
                                        "What is the current weekly rent?",
                                        List.of("£160", "£165", "£172", "£185"),
                                        "C",
                                        "Classic IELTS self-correction trap: £165 is last year's rate; £172 is the current rate."),
                                new PracticeQuestion(
                                        "lp1-q3",
                                        "When can international students collect keys?",
                                        List.of("10 September", "12 September", "14 September", "16 September"),
                                        "B",
                                        "14 September is standard check-in; international students can collect keys earlier on 12 September.")),
                        new PracticePassage(
                                "University Hall Accommodation Enquiry",
                                List.of(
                                        new PracticeParagraph(
                                                "lp1-p1",
                                                "The officer says 'Oak House is fully booked, so we have placed you in Cedar Hall.'"),
                                        new PracticeParagraph(
                                                "lp1-p2",
                                                "Weekly rent is £165, wait—that was last year's rate; from September it is £172 including utilities."),
                                        new PracticeParagraph(
                                                "lp1-p3",
                                                "Check-in desks open on 14 September, though international students may collect keys from 12 September.")))),
                new PracticeSet(
                        "listening-part3-research-design",
                        "Listening",
                        "Listening Part 3 · Fieldwork Methodology Tutorial",
                        "Thảo luận học thuật chuẩn IELTS Listening Part 3: hai sinh viên và giảng viên hướng dẫn thống nhất cỡ mẫu và công cụ khảo sát.",
                        List.of(
                                new PracticeQuestion(
                                        "lp3-q1",
                                        "What sample size do they agree on?",
                                        List.of("20 commuters", "35 commuters", "50 commuters", "80 commuters"),
                                        "B",
                                        "80 was Leo's initial proposal before Dr Patel guided the team to 35 in-depth interviews."),
                                new PracticeQuestion(
                                        "lp3-q2",
                                        "Which data collection method will they use?",
                                        List.of("Online questionnaires", "Telephone polls", "Face-to-face station intercepts", "Postal surveys"),
                                        "C",
                                        "Online questionnaires are mentioned and rejected due to low response rates."),
                                new PracticeQuestion(
                                        "lp3-q3",
                                        "Who is responsible for drafting the ethics consent sheet?",
                                        List.of("Leo", "Maya", "Dr Patel", "The station manager"),
                                        "B",
                                        "Leo handles recorders while Maya drafts the ethics consent sheet.")),
                        new PracticePassage(
                                "Fieldwork Methodology Tutorial",
                                List.of(
                                        new PracticeParagraph(
                                                "lp3-p1",
                                                "Leo suggests interviewing 80 commuters, Maya worries about transcription time, and Dr Patel advises focusing on 35 in-depth interviews."),
                                        new PracticeParagraph(
                                                "lp3-p2",
                                                "Maya says 'Online forms had low response rates in previous cohorts, so we'll conduct face-to-face station intercepts.'"),
                                        new PracticeParagraph(
                                                "lp3-p3",
                                                "Leo: 'I'll calibrate the audio recorders if Maya drafts the consent sheet.'")))),
                new PracticeSet(
                        "listening-part4-sleep-consolidation",
                        "Listening",
                        "Listening Part 4 · Academic Lecture on Memory Consolidation",
                        "Bài giảng đại học chuẩn IELTS Listening Part 4: vai trò của giấc ngủ sóng chậm đối với trí nhớ dài hạn.",
                        List.of(
                                new PracticeQuestion(
                                        "lp4-q1",
                                        "Where are memories transferred for long-term storage?",
                                        List.of("The amygdala", "The neocortex", "The optic nerve", "The brainstem"),
                                        "B",
                                        "The hippocampus replays sequences toward the neocortex for permanent storage."),
                                new PracticeQuestion(
                                        "lp4-q2",
                                        "What was reduced?",
                                        List.of("Total waking vocabulary", "Deep-sleep duration", "Morning appetite", "Room temperature sensitivity"),
                                        "B",
                                        "Falling asleep on schedule did not prevent a reduction in deep-sleep duration."),
                                new PracticeQuestion(
                                        "lp4-q3",
                                        "Why keep naps around 20 minutes?",
                                        List.of("To avoid sleep inertia", "To replace nighttime sleep", "To lower blood pressure permanently", "To induce lucid dreams"),
                                        "A",
                                        "Short 20-minute naps restore alertness before deep-stage sleep inertia sets in.")),
                        new PracticePassage(
                                "Academic Lecture on Memory Consolidation",
                                List.of(
                                        new PracticeParagraph(
                                                "lp4-p1",
                                                "During slow-wave sleep, the hippocampus replays newly encoded sequences to the neocortex for long-term storage."),
                                        new PracticeParagraph(
                                                "lp4-p2",
                                                "Caffeine consumed within six hours of bedtime reduced deep-sleep duration even when subjects fell asleep on schedule."),
                                        new PracticeParagraph(
                                                "lp4-p3",
                                                "Brief daytime naps of 20 minutes sharpen alertness without triggering sleep inertia—the grogginess linked to waking from deeper stages.")))),
                new PracticeSet(
                        "reading-academic-glass-optics",
                        "Reading",
                        "Academic Passage 4 · Glassmaking & Early Optical Lenses",
                        "Đoạn đọc học thuật chuẩn IELTS Academic (History of Technology): sự phát triển của thủy tinh trong suốt tại Venice và bước ngoặt chế tạo thấu kính khoa học.",
                        List.of(
                                new PracticeQuestion(
                                        "gl-q1",
                                        "Why did Venetian authorities relocate glass furnaces to the island of Murano in 1291?",
                                        List.of(
                                                "To reduce fire risk in wooden city districts and guard craft secrets",
                                                "Because Murano possessed large quartz mines",
                                                "To bring furnaces closer to inland railway depots",
                                                "Because guilds demanded higher maritime taxes"),
                                        "A",
                                        "Paragraph A cites both urban fire prevention and protecting proprietary glassmaking techniques."),
                                new PracticeQuestion(
                                        "gl-q2",
                                        "What technical breakthrough enabled Angelo Barovier's 'cristallo' glass?",
                                        List.of(
                                                "Replacing silica sand with melted volcanic rock",
                                                "Purifying plant-ash flux and adding manganese to neutralise green tints",
                                                "Cooling glass sheets inside seawater tanks",
                                                "Coating lenses with silver powder"),
                                        "B",
                                        "Paragraph B notes that purified ash flux plus manganese decoloriser removed iron-induced green tones."),
                                new PracticeQuestion(
                                        "gl-q3",
                                        "How did clearer glass accelerate seventeenth-century empirical science?",
                                        List.of(
                                                "It replaced Latin manuscripts in universities",
                                                "It made precision spectacles, microscopes, and refracting telescopes feasible",
                                                "It lowered the cost of iron shipbuilding",
                                                "It allowed astronomers to observe without darkness"),
                                        "B",
                                        "Paragraph C connects bubble-free transparent glass directly to the precision lenses of microscopes and telescopes.")),
                        new PracticePassage(
                                "From Furnace Craft to Scientific Vision",
                                List.of(
                                        new PracticeParagraph(
                                                "gl-p1",
                                                "Paragraph A: Early medieval window glass was thick, bubbly, and clouded by iron impurities that cast a dull green hue. In 1291, Venice ordered all glassmakers to move their kilns to the lagoon island of Murano—officially to prevent devastating fires among densely packed timber houses, and strategically to prevent master artisans from carrying trade formulas abroad."),
                                        new PracticeParagraph(
                                                "gl-p2",
                                                "Paragraph B: Working on Murano in the mid-fifteenth century, Angelo Barovier refined a remarkably clear soda-lime glass known as cristallo. By repeatedly washing plant ash imported from the Levant to remove dark mineral residues and adding trace amounts of manganese oxide as a decoloriser, Venetian workshops produced thin vessels that rivalled natural rock crystal."),
                                        new PracticeParagraph(
                                                "gl-p3",
                                                "Paragraph C: Although initially prized for luxury goblets and mirrors, optical-grade clarity soon reshaped European science. Lens grinders in Italy and the Dutch Republic discovered that homogeneous, bubble-free glass could be ground to exacting curvatures, giving rise to reading spectacles, compound microscopes that revealed living cells, and refracting telescopes that transformed astronomy.")))),
                new PracticeSet(
                        "reading-academic-urban-pollinators",
                        "Reading",
                        "Academic Passage 5 · Urban Meadows & Native Pollinators",
                        "Đoạn đọc học thuật chuẩn IELTS Academic (Ecology & Urban Design): chuyển đổi bãi cỏ cắt ngắn thành thảm hoa bản địa và hành lang thụ phấn đô thị.",
                        List.of(
                                new PracticeQuestion(
                                        "up-q1",
                                        "According to Paragraph A, why do conventionally mown city lawns support relatively few insect pollinators?",
                                        List.of(
                                                "Frequent mowing prevents grasses and wildflowers from blooming and setting nectar",
                                                "Lawn soils contain no rainwater",
                                                "Urban birds consume all flower seeds before spring",
                                                "Pollinators cannot fly higher than two metres"),
                                        "A",
                                        "Paragraph A explains that close weekly mowing creates 'green deserts' lacking continuous floral nectar and pollen."),
                                new PracticeQuestion(
                                        "up-q2",
                                        "What key finding emerged from the four-city British urban meadow survey in Paragraph B?",
                                        List.of(
                                                "Cities always host fewer bee species than intensive farmland",
                                                "Wildflower corridors increased bee richness while trimming municipal mowing costs",
                                                "Only honeybees benefited from roadside flowers",
                                                "Residents opposed all wildflower strips"),
                                        "B",
                                        "Paragraph B highlights both higher wild-bee diversity and lower council maintenance spending."),
                                new PracticeQuestion(
                                        "up-q3",
                                        "Why do landscape ecologists recommend mowing a neat border along paths beside wildflower plots?",
                                        List.of(
                                                "To signal intentional care so residents view meadows as designed rather than neglected",
                                                "To stop trees from growing across benches",
                                                "To double fertiliser runoff into flower beds",
                                                "To satisfy historic monument rules"),
                                        "A",
                                        "Paragraph C introduces 'cues to care'—mown edges and signage shift public perception positively.")),
                        new PracticePassage(
                                "Rewilding Verges for Urban Pollinators",
                                List.of(
                                        new PracticeParagraph(
                                                "up-p1",
                                                "Paragraph A: For much of the twentieth century, municipal parks favoured close-cropped turfgrass mown every week from spring through autumn. While visually tidy, short monoculture lawns function as nutritional deserts for solitary bees, hoverflies, and butterflies because flowering plants rarely survive long enough to produce nectar or pollen."),
                                        new PracticeParagraph(
                                                "up-p2",
                                                "Paragraph B: A multi-year study comparing parks, allotments, and road verges across four British cities found that replacing just one-third of mown turf with native perennial wildflower strips raised wild-bee species richness by more than forty percent. Equally appealing to cash-strapped councils, cutting mowing frequency from twelve visits per year to two reduced annual groundskeeping expenses by roughly a quarter."),
                                        new PracticeParagraph(
                                                "up-p3",
                                                "Paragraph C: Public acceptance, however, depends heavily on visible design intent. Ecologists refer to mowed pedestrian borders, timber edging, and brief explanatory plaques as 'cues to care': when passers-by recognise a meadow as deliberate urban stewardship rather than budget neglect, community support rises sharply.")))),
                new PracticeSet(
                        "reading-academic-choice-architecture",
                        "Reading",
                        "Academic Passage 6 · Behavioural Economics & Choice Architecture",
                        "Đoạn đọc học thuật chuẩn IELTS Academic Passage 3 (Psychology & Public Policy): thiết kế mặc định (default nudges) và giới hạn đạo đức trong chính sách công.",
                        List.of(
                                new PracticeQuestion(
                                        "ca-q1",
                                        "What distinguishes a behavioural 'nudge' from a traditional financial tax or legal ban?",
                                        List.of(
                                                "It alters how choices are presented while preserving full freedom to opt out",
                                                "It relies exclusively on televised advertising",
                                                "It doubles prices for unhealthy items",
                                                "It removes all consumer options except one"),
                                        "A",
                                        "Paragraph A defines nudges as environment-level framing shifts that avoid bans or steep financial penalties."),
                                new PracticeQuestion(
                                        "ca-q2",
                                        "Why did automatic pension enrolment succeed in raising worker participation rates?",
                                        List.of(
                                                "Workers received immediate cash bonuses",
                                                "People tend to stay with pre-selected defaults due to inertia and decision fatigue",
                                                "Employers banned opting out of retirement schemes",
                                                "Tax offices filled in forms on weekends"),
                                        "B",
                                        "Paragraph B links high retention under opt-out defaults to status-quo bias and administrative inertia."),
                                new PracticeQuestion(
                                        "ca-q3",
                                        "What caution do policy critics raise in Paragraph C regarding over-reliance on nudges?",
                                        List.of(
                                                "Nudges cannot be tested in controlled trials",
                                                "Small behavioural tweaks may distract governments from deeper structural reforms",
                                                "Defaults only work in online banking",
                                                "Citizens always reverse default settings within a day"),
                                        "B",
                                        "Paragraph C warns that modest nudges can create the illusion of action when systemic structural regulation is needed.")),
                        new PracticePassage(
                                "Designing Everyday Decisions",
                                List.of(
                                        new PracticeParagraph(
                                                "ca-p1",
                                                "Paragraph A: Classical economic models assumed that citizens weigh every available option rationally before acting. Behavioural economists, by contrast, emphasize 'choice architecture'—the subtle ways menus, forms, and default settings steer real-world decisions. A policy nudge reshapes that decision environment without forbidding alternatives or imposing heavy financial penalties."),
                                        new PracticeParagraph(
                                                "ca-p2",
                                                "Paragraph B: Perhaps the most documented illustration is automatic enrolment in workplace retirement savings. When employees had to submit paperwork to opt in, enrolment hovered below fifty percent; once new hires were enrolled by default with a simple one-click opt-out, participation climbed past eighty-five percent, illustrating how strongly inertia and decision fatigue govern routine choices."),
                                        new PracticeParagraph(
                                                "ca-p3",
                                                "Paragraph C: Yet recent meta-analyses urge modesty. While default nudges excel at simplifying low-friction administrative steps, critics argue that governments risk treating light-touch behavioural tweaks as substitutes for structural policies—such as carbon pricing or infrastructure investment—needed to solve large-scale collective problems.")))),
                new PracticeSet(
                        "listening-part1-sports-membership",
                        "Listening",
                        "Listening Part 1 · Community Aquatics & Sports Club Registration",
                        "Hội thoại đăng ký hội viên chuẩn IELTS Listening Part 1: luyện bắt thông tin gói hội viên, ngày ưu đãi, bẫy tự sửa giá và yêu cầu mang theo.",
                        List.of(
                                new PracticeQuestion(
                                        "ls1-q1",
                                        "What is the monthly fee?",
                                        List.of("£25", "£31", "£40", "£48"),
                                        "B",
                                        "£48 is peak membership; the caller selects the £31 off-peak option."),
                                new PracticeQuestion(
                                        "ls1-q2",
                                        "When is this week's induction?",
                                        List.of("Monday 10:15", "Tuesday 10:15", "Wednesday 10:15", "Friday 10:15"),
                                        "C",
                                        "Monday is the usual schedule, overridden for this week by Wednesday at 10:15."),
                                new PracticeQuestion(
                                        "ls1-q3",
                                        "What must the new member bring?",
                                        List.of("A beach towel", "A locker padlock and clean indoor trainers", "A swimming cap only", "A printed bank statement"),
                                        "B",
                                        "Towels are provided free; a padlock and clean indoor trainers are required.")),
                        new PracticePassage(
                                "Community Aquatics & Sports Club Registration",
                                List.of(
                                        new PracticeParagraph(
                                                "ls1-p1",
                                                "Full peak membership is £48 a month, whereas off-peak—before 4 p.m. on weekdays—is £31. The caller works evenings and picks off-peak."),
                                        new PracticeParagraph(
                                                "ls1-p2",
                                                "Our induction sessions normally run on Mondays, except this week we moved it to Wednesday at 10:15."),
                                        new PracticeParagraph(
                                                "ls1-p3",
                                                "We provide towels free of charge, so just bring a padlock for the locker and clean indoor trainers.")))),
                new PracticeSet(
                        "listening-part2-botanical-conservatory",
                        "Listening",
                        "Listening Part 2 · Botanical Conservatory Orientation Talk",
                        "Độc thoại hướng dẫn tham quan chuẩn IELTS Listening Part 2: nắm lộ trình khu nhà kính, giờ đóng cửa từng khu và quy định chụp ảnh.",
                        List.of(
                                new PracticeQuestion(
                                        "ls2-q1",
                                        "When does the Cloud Forest Dome close?",
                                        List.of("4:00", "4:30", "5:30", "6:00"),
                                        "B",
                                        "6:00 is the outer gardens' closing time; the Cloud Forest Dome closes at 4:30."),
                                new PracticeQuestion(
                                        "ls2-q2",
                                        "When are tripods allowed?",
                                        List.of("Every afternoon", "Tuesday mornings only", "Weekends only", "Never permitted"),
                                        "B",
                                        "Tripods are limited to Tuesday mornings to avoid blocking narrow paths."),
                                new PracticeQuestion(
                                        "ls2-q3",
                                        "Where is the Alpine Pavilion?",
                                        List.of("Inside the gift shop", "Behind the herb terrace", "Before the lily pond", "At the car park gate"),
                                        "B",
                                        "The speaker explicitly places the Alpine Pavilion directly behind the herb terrace.")),
                        new PracticePassage(
                                "Botanical Conservatory Orientation Talk",
                                List.of(
                                        new PracticeParagraph(
                                                "ls2-p1",
                                                "The Cloud Forest Dome closes early at 4:30 for misting maintenance, though the main gardens stay open until 6:00."),
                                        new PracticeParagraph(
                                                "ls2-p2",
                                                "Handheld cameras are welcome throughout the glasshouse, but tripods are restricted to Tuesday mornings so walkways stay clear."),
                                        new PracticeParagraph(
                                                "ls2-p3",
                                                "Follow the gravel path past the lily pond; the Alpine Pavilion sits directly behind the herb terrace.")))),
                new PracticeSet(
                        "listening-part4-ancient-trade",
                        "Listening",
                        "Listening Part 4 · Lecture on Monsoon Maritime Trade Routes",
                        "Bài giảng khảo cổ học chuẩn IELTS Listening Part 4: hiểu vai trò gió mùa Ấn Độ Dương, bằng chứng gốm sứ và từ khóa học thuật.",
                        List.of(
                                new PracticeQuestion(
                                        "ls4-q1",
                                        "What enabled two-way voyages?",
                                        List.of("Steam engines", "Seasonal reversing monsoon winds", "Undersea currents only", "Coastal lighthouses"),
                                        "B",
                                        "Twice-yearly monsoon wind reversals powered outbound summer and return winter crossings."),
                                new PracticeQuestion(
                                        "ls4-q2",
                                        "Which artefact survives best?",
                                        List.of("Silk robes", "Peppercorns", "Pottery shards", "Wooden sails"),
                                        "C",
                                        "Spices and textiles decompose, leaving ceramic/pottery shards as primary durable evidence."),
                                new PracticeQuestion(
                                        "ls4-q3",
                                        "What else was exchanged besides cargo?",
                                        List.of("Navigational charts and astronomical knowledge", "Steel railway tracks", "Printed newspapers", "Coal reserves"),
                                        "A",
                                        "Ports facilitated intellectual exchange of charts and astronomy alongside commercial goods.")),
                        new PracticePassage(
                                "Lecture on Monsoon Maritime Trade Routes",
                                List.of(
                                        new PracticeParagraph(
                                                "ls4-p1",
                                                "Predictable seasonal monsoon winds reversed twice a year, letting wooden dhows sail east in summer and return west in winter."),
                                        new PracticeParagraph(
                                                "ls4-p2",
                                                "Because spices and textiles decay rapidly in humid soil, archaeologists trace maritime networks primarily through durable pottery shards."),
                                        new PracticeParagraph(
                                                "ls4-p3",
                                                "Harbour towns acted not merely as warehouses, but as cosmopolitan hubs where navigational charts and astronomical methods were exchanged.")))));
    }
}
