package com.ieltsaitutor.research;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

/**
 * Twenty-four original scripts for the sample scorer.
 * Reference bands are synthetic targets, not lecturer marks. {@code referenceSource} is always SYNTHETIC.
 */
@Component
public class SyntheticWritingCorpus {
    private final List<SyntheticEssay> essays;

    public SyntheticWritingCorpus() {
        List<SyntheticEssay> built = new ArrayList<>();
        built.add(essay("W01", "TASK_1", 4.0, 4.0, 3.5, 4.5, 4.0,
                "The bar chart shows weekly hours that students at a small college spent on study, paid work, and sport in 2018 and 2024.",
                """
                The chart show hours of study, work and sport in 2018 and 2024. Study is the big bar in 2018 and study is the big bar in 2024 too. Work is smaller in 2018 but work is bigger in 2024. Sport is the small bar and sport is still the small bar. I think study is important and work become more for the students. The chart is about hours in a week, not about days. People spend hours on study, people spend hours on work, and people spend hours on sport. The main thing is study stay high and work go up, while sport do not go up. I see this pattern two times. The bars is easy to see but my words is simple, so I repeat study and work because I want the idea clear for the reader of this description.
                """));
        built.add(essay("W02", "TASK_2", 4.0, 4.5, 4.0, 3.5, 4.0,
                "Some people think schools should teach students how to repair everyday objects. Discuss both views and give your own opinion.",
                """
                I think school should teach repair. Repair is useful. Students can fix a lamp or a chair at home. Some people say repair is not for school. They say school is for books and exams only. I not agree all. Books is important but hands is important too. If a student learn repair, the student save money and the student help family. Family is happy when a small thing work again. Some parents think repair class is waste time. They want more maths. Maths is good. Repair is also good. My idea is school can do both, a little maths and a little repair. Then student is more ready for normal life, not only for a test paper at the end of the year.
                """));
        built.add(essay("W03", "TASK_1", 4.0, 3.5, 4.0, 4.0, 4.5,
                "The diagram shows how a campus bottle-return machine sorts glass, plastic, and cans.",
                """
                The machine take bottles from students. First the student put the bottle in a hole. Then the machine look at the bottle. Glass go one way. Plastic go other way. Cans go other way too. After that the bottle fall in a box. The box is for glass or the box is for plastic or the box is for cans. I think this is the process. The picture show steps from the start to the end. A ticket come out if the bottle is accepted. If the bottle is wrong, the bottle come back. I repeat the steps because the picture is a process, not a chart of numbers. The campus use this machine so students return bottles and the bottles is not left on the floor near the canteen.
                """));
        built.add(essay("W04", "TASK_2", 5.0, 5.0, 5.5, 4.5, 5.0,
                "In many cities, libraries now lend tools as well as books. Is this a positive development?",
                """
                Libraries that lend tools can help people who do not want to buy a drill for one afternoon. This is positive for students and for families with a small budget. A person can borrow a tool, finish a job, and return it for the next person. There is also a problem. Tools can break, and staff need time to check them. Some readers may think a library should stay quiet and only keep books. I understand that view, but a library can still be a calm place if the tool desk is near the door. In my city a shelf of shared tools would be useful because many people live in small flats. They do not have space for every object. So I believe this change is mostly positive when the rules are clear and broken tools are repaired quickly.
                """));
        built.add(essay("W05", "TASK_1", 5.0, 4.5, 5.0, 5.5, 5.0,
                "The maps show a library garden before and after a small redesign.",
                """
                The two maps show the same garden beside a library, first before the work and then after it. Before, there was a straight path and a large area of grass. A few benches sat near the wall. After the redesign, the path curves around two new flower beds, and a pond is in the middle. The benches have moved closer to the pond. The entrance from the library door stays in the same place. The biggest change is the pond and the curved path. The grass is smaller than before. I think the garden is now more for sitting than for walking across quickly. The maps do not give the size in metres, so I only compare the positions. Overall, the garden gained water and flowers, while the door and the outer wall did not move.
                """));
        built.add(essay("W06", "TASK_2", 5.0, 5.5, 5.0, 5.0, 4.5,
                "Should local councils limit the number of delivery vans in residential streets during the day?",
                """
                Delivery vans are common now because people order many things to their homes. In a quiet street this can be a problem. Vans stop in the road, and children have less space to cross. A limit during the day could make the street safer. However, some families need deliveries when they are at work, and small shops also depend on vans. If the council bans too many vans, those people will have trouble. I think a limit is a good idea, but it should not be a full ban. For example, vans could use the street in two short periods, morning and late afternoon. Residents would know the times, and drivers could plan. This is better than a street that is blocked all day. The rule must be simple so everyone can follow it.
                """));
        built.add(essay("W07", "TASK_1", 5.5, 5.5, 5.0, 6.0, 5.5,
                "The table shows weekday water use in two student houses, measured in litres.",
                """
                The table compares water use in House A and House B on weekdays. House A uses more water for showers, while House B uses more for cooking and washing clothes. Both houses use a similar amount for drinking. The largest number in the table is the shower row for House A. The smallest is drinking water, which stays low in both houses.

                Overall, House A has the higher total because of showers. House B looks more balanced across the rows. The table does not say how many students live in each house, so the difference might be about people, not only habits. Even so, the main contrast is clear: one house is shower-heavy and the other spends more water on kitchen and laundry tasks. A reader should look at those two rows before the smaller drinking figures.
                """));
        built.add(essay("W08", "TASK_2", 5.5, 6.0, 5.5, 5.0, 5.5,
                "Some people believe university clubs should be graded. Others say clubs must stay voluntary. Discuss both views and give your opinion.",
                """
                Some students think a club should give a grade because they spend many hours on it. A grade could make that effort visible to an employer. It could also push members to attend, so the club does not collapse in the middle of term. I can see why this view is popular when time feels short.

                Other people say a grade would change the club into another class. Students might join only for the mark, not because they enjoy the activity. The atmosphere could become competitive. In my opinion clubs should stay voluntary. A short note from the organiser is enough if a student wants to show commitment. A formal grade would add pressure and might reduce the reason the club exists. Universities already have many assessed tasks, and a club works better as a place to practise without that weight.
                """));
        built.add(essay("W09", "TASK_1", 5.5, 5.0, 5.5, 5.5, 6.0,
                "The line graph shows monthly visits to a campus repair desk over one year.",
                """
                The line graph shows how many visits the campus repair desk received each month. The line starts quite low in the first month and rises toward the middle of the year. There is a clear peak just before the summer break, and then the line falls. At the start of the next term it climbs again, though it does not reach the summer peak.

                The overall pattern is a rise, a sharp drop, and a second smaller rise. Quiet months are at both ends of the holiday. The graph does not explain the causes, but the shape matches times when students move rooms or prepare for travel. I would report the peak and the two low points rather than every small wiggle. The vertical axis is visits, so the comparison is about frequency, not about the cost of the repairs.
                """));
        built.add(essay("W10", "TASK_2", 6.0, 6.0, 6.5, 5.5, 6.0,
                "A growing number of students record lectures on their phones. Do you think this is helpful?",
                """
                Recording a lecture can help a student who misses a detail the first time. They can listen again while they tidy their notes, and they can pause at a definition that was too fast in the room. For students who are writing in a second language, a short recording is often more useful than a page of half-finished sentences.

                There are reasons to be careful. A phone on the desk can distract the owner and the people nearby. Some lecturers also share unpublished examples that they do not want stored. If everyone records every session, discussion may feel less open. I think recording is helpful when the lecturer agrees and the file stays private. It should support revision, not replace attention in the room. A student who only collects files, and never reviews them, gains very little from the habit.
                """));
        built.add(essay("W11", "TASK_1", 6.0, 6.5, 6.0, 6.0, 5.5,
                "The pie charts show how a student society spent its grant in two different years.",
                """
                The pie charts compare the grant spending of a student society in two years. In the first year, events take the largest share, and equipment is the next slice. Travel and printing are smaller. In the second year, equipment becomes the biggest share, while events shrink. Printing stays almost the same, and travel grows a little.

                The main change is a shift from running events toward buying equipment. The society still spends on every category, so this is not a complete change of purpose. Because the charts show shares rather than exact money, a larger slice does not prove that the grant itself grew. I would mention that limit in the overview. Overall, the society moved its money toward things it can keep, and it spent a smaller part of the grant on one-day events.
                """));
        built.add(essay("W12", "TASK_2", 6.0, 5.5, 6.0, 6.5, 6.0,
                "Some people think public parks should charge a small entry fee for maintenance. Discuss both views and give your opinion.",
                """
                A small fee could pay for safer paths, working lights, and bins that are actually emptied. Parks that rely only on a tight council budget often look tired by the end of summer. People who use the park every week might accept a low charge if they can see the repairs.

                On the other hand, a fee changes who feels welcome. A parent with several children, or a student between classes, may stop coming. A park also cools the street and gives people a place to sit without buying anything. If the gate is closed to them, the city loses that quiet benefit. I think daily entry should stay free. Councils can raise a modest charge for large private events held on the grass, and they can ask local firms to fund a bench or a path. That keeps the gate open while the maintenance still has a source of money.
                """));
        built.add(essay("W13", "TASK_1", 6.5, 6.5, 6.0, 7.0, 6.5,
                "The map shows changes to a riverside cycle path between a station and a campus.",
                """
                The map compares a cycle path along a river before and after it was rebuilt. In the earlier plan the path runs in a straight line beside the water, with one bridge near the station and no shelter. Cyclists share a short section with people walking to the market.

                After the rebuild, the path bends inland for part of the route and a second bridge appears closer to the campus. A covered stand for bicycles is added by the library gate. The shared section by the market is removed, and walkers keep a separate pavement. The river itself and the station entrance stay where they were.

                Overall, the route becomes slightly longer but clearer. The new bridge and the stand matter more than the small change in shape. The map suggests the designers wanted fewer conflicts between bikes and people on foot, especially near the market, while the two ends of the journey remain fixed.
                """));
        built.add(essay("W14", "TASK_2", 6.5, 7.0, 6.5, 6.0, 6.5,
                "Should schools replace one written exam each year with a practical group project?",
                """
                Replacing one written exam with a group project would show skills that a silent paper hides. Students would have to divide work, keep a schedule, and explain a result out loud. Those habits matter in laboratories, studios, and offices. A project can also let a student who thinks slowly on paper show careful work over several weeks.

                Written exams still have a use. They check whether each person understands the material, not only the strongest member of a team. If a project is the only measure, a quiet student may be carried by the others, or a single argument may sink the grade. Marking projects is also less even, because teachers see different products.

                I would replace one exam, not the whole set. The project should have a short individual note so each student explains their own part. That keeps the practical task and still shows personal understanding. One change a year is enough to learn collaboration without losing a clear check of knowledge.
                """));
        built.add(essay("W15", "TASK_1", 6.5, 6.0, 6.5, 6.5, 7.0,
                "The chart shows the share of group-project time spent on planning, research, drafting, and rehearsal.",
                """
                The chart divides group-project time into four stages. Planning takes a modest share at the start. Research is the largest block, well ahead of the others. Drafting comes next, and rehearsal is the smallest slice, although it is still visible.

                A useful overview is that the groups spend most of their time finding and shaping material, and much less time practising the final delivery. The gap between research and rehearsal is the clearest contrast. Planning is not tiny, so the groups do not begin the research with no direction, but it is not the main cost in hours.

                Because the chart shows shares of time, it does not say whether the projects were long or short in days. Two groups could have the same slices and very different workloads. Even with that limit, the pattern is stable enough to report: research dominates, drafting is substantial, and rehearsal is the stage most likely to be squeezed.
                """));
        built.add(essay("W16", "TASK_2", 7.0, 7.0, 7.5, 6.5, 7.0,
                "Should every new flat include a shared work room for the residents?",
                """
                A shared work room in a new block of flats can solve a problem that many small homes now have. When a kitchen table is also a desk, it is hard to concentrate, and harder still to leave the work behind at night. A quiet room on the ground floor, with a few desks and reliable power, would give residents a place to study without renting a separate office.

                The idea is not free of friction. Shared rooms become untidy when nobody feels responsible, and a video call in an open space disturbs everyone else. Some residents would rarely use the room but would still pay for it through a higher service charge. Designers would need a booking rule, a lockable cupboard, and hours that protect sleep.

                I support the room when the flats themselves are very small, and when use stays optional. It should not replace a desk in the flat for people who want privacy. A modest shared room, clearly managed, is a practical answer to crowded housing. It is a poor answer if it is only a selling point with no plan for noise or cleaning.
                """));
        built.add(essay("W17", "TASK_1", 7.0, 6.5, 7.0, 7.0, 7.5,
                "The diagram shows how rainwater is collected and reused inside a teaching building.",
                """
                The diagram follows rainwater from the roof of a teaching building to three uses inside it. Water first runs off the roof into a filter, which removes leaves and grit. It then collects in a storage tank at the side of the building. A pump lifts the water to a smaller header tank under the roof.

                From that header tank the flow splits. One pipe feeds the toilets on each floor. A second pipe supplies a garden tap beside the entrance. A third, after a further filter, refills the tanks used to water indoor plants in the entrance hall. Drinking taps are not connected to this system. They remain on the mains supply, which is shown as a separate line.

                The process is therefore a loop of collection, storage, and limited reuse. The key point is that the building saves mains water for flushing and plants, while drinking water is kept apart. Any blockage at the first filter would stop the whole chain, which is why that stage sits before the storage tank.
                """));
        built.add(essay("W18", "TASK_2", 7.0, 7.5, 7.0, 7.0, 6.5,
                "Is it better for young employees to change teams often, or to stay with one team for several years?",
                """
                Moving between teams can teach a young employee how different parts of an organisation actually work. A person who has sat with both the design group and the support group is less likely to make requests that ignore the other side's limits. Regular moves also stop a role from becoming so narrow that the employee cannot imagine another one.

                Staying for several years has a different value. Skill often deepens only after the easy mistakes are finished. Colleagues trust someone who has already seen a full cycle of a project, and that trust is hard to build in a few months. Constant movement can look busy while leaving every task half learned.

                For most young employees I would choose a middle path: stay long enough to finish two complete pieces of work, then move once with a clear reason. Changing for its own sake wastes the patience of the team. Refusing every change wastes the chance to see the organisation clearly. The better habit is deliberate depth, followed by one well-timed move.
                """));
        built.add(essay("W19", "TASK_1", 7.5, 7.5, 7.0, 8.0, 7.5,
                "The table shows attendance at four lunchtime talks held at a college over one term.",
                """
                The table records attendance at four lunchtime talks across one term. The careers talk draws the largest audience in every month listed, although its lead narrows slightly by the final month. The research talk starts as the smallest and then rises steadily, finishing close to the careers figures. The writing-skills talk stays in the middle, with only a mild dip halfway through the term. The wellbeing talk is uneven: it peaks in the second month and falls back afterwards.

                Taken together, the college keeps a strong audience for practical job advice, while curiosity about research grows rather than fades. The wellbeing numbers suggest a burst of interest that is not sustained. Because the table counts people at the door, it cannot show whether the same students returned or whether each talk attracted a new group.

                The overview I would give is selective. Careers remains first, research is the clearest upward movement, and the other two talks hold or lose ground. Those three observations cover the table without turning every cell into a sentence.
                """));
        built.add(essay("W20", "TASK_2", 7.5, 8.0, 7.5, 7.0, 7.5,
                "Some people want cities to plant fruit trees along ordinary streets. Others worry about mess and pests. Discuss both views and give your opinion.",
                """
                Fruit trees on ordinary streets sound generous. They shade the pavement, they mark the seasons, and a passer-by can take an apple that would otherwise be bought in plastic. In a neighbourhood with few shops, that small supply is not only decorative. It also gives children a reason to learn which trees belong to the street rather than to a private garden.

                The objections are practical and they deserve a straight answer. Fallen fruit attracts wasps, stains stone, and becomes slippery after rain. Roots can lift paving. Someone has to prune the trees and collect what drops, and that work is easy to praise and easy to underfund. If the council plants the trees and then leaves them, the street will confirm the critics within a year.

                I would still plant them, but not on every pavement and not as a random mix of soft fruit. Hardy trees, placed where a crew already cleans the street, with a budget line for picking up windfalls, keep the benefit and limit the mess. A pilot on two roads is more honest than a citywide promise. The disagreement is less about fruit itself than about whether the city will look after what it plants.
                """));
        built.add(essay("W21", "TASK_1", 7.5, 7.0, 7.5, 7.5, 8.0,
                "The diagram shows the stages by which a study workshop turns rough notes into a one-page brief.",
                """
                The diagram sets out five stages in a study workshop that turns rough notes into a one-page brief. Students begin by emptying their notes onto a shared table, without editing. They then mark only the claims that the group can support with a source. Unsupported lines are set aside in a margin box rather than deleted, so they can be checked later.

                In the third stage the group sorts the supported claims into three headings written on a single sheet. The fourth stage cuts each heading down to two sentences and one example. A tutor does not rewrite the page. The tutor only asks which sentence could be removed without losing the question the brief is meant to answer. The last stage is a timed read-aloud. If the page takes more than two minutes, the group returns to the cutting stage once.

                The process is therefore a funnel: collect widely, test the evidence, group, cut, and hear the result. The decision to keep rejected lines in a box is important, because the diagram treats them as paused, not as rubbish. The brief is finished only when it can be spoken cleanly, which stops the workshop from ending on a crowded page.
                """));
        built.add(essay("W22", "TASK_2", 8.0, 8.0, 7.5, 8.0, 8.5,
                "Should train companies provide a quiet carriage for students during exam months?",
                """
                A quiet carriage during exam months answers a real constraint. Many students revise on trains because the journey is the only unbroken hour they have. A carriage where phone calls are discouraged, and where seats are not treated as meeting rooms, would make that hour usable. It would also reduce the friction that appears when one passenger's call sits next to another passenger's textbook.

                The case against is about fairness and enforcement, not about comfort. Exam months are busy for everyone, including people travelling to clinics and job interviews. If the quiet carriage becomes a students-only zone, it sorts passengers by status rather than by need for silence. Staff would then have to check cards at the door, which is a poor use of their time and an easy source of argument. A rule that nobody can police will be ignored within a week, and the sign on the glass will only advertise the failure.

                I would run the carriage as a quiet carriage for any passenger, advertised more strongly in exam months, rather than as a student privilege. The company can add a few more seats in that carriage at peak revision weekends and can move the refreshment trolley elsewhere. Silence is the service. Restricting it to one group makes the idea smaller and harder to defend. Offered to anyone who wants to sit without a call, the same carriage is both practical and fair.
                """));
        built.add(essay("W23", "TASK_1", 8.0, 7.5, 8.0, 8.5, 8.0,
                "The charts compare the number of bicycles parked at three campus stations on a teaching day and on a public holiday.",
                """
                The charts compare bicycles parked at the library, the science block, and the station gate on a teaching day and on a public holiday. On the teaching day the library holds the most bicycles, the science block is close behind, and the station gate has roughly half the library figure. The holiday chart reverses the emphasis. The station gate becomes the busiest of the three, the library falls sharply, and the science block is nearly empty.

                The contrast says more than a simple rise or fall. Term-time parking clusters around places where classes happen. On the holiday, the bicycles that remain are gathered where people arrive and leave, which fits a day of travel rather than a day of lectures. The library does not drop to zero, so some use continues, but it is no longer the centre of the pattern.

                I would lead with that switch of centre, then give the two library figures and the two station-gate figures as the evidence. The science block matters mainly as the steepest decline. The charts count parked bicycles, not journeys, so a bicycle left all day is indistinguishable from one that stayed for an hour. Within that limit, the change of location is still the point a reader needs.
                """));
        built.add(essay("W24", "TASK_2", 8.0, 8.5, 8.0, 7.5, 8.0,
                "Some people argue that museums should close one day each week so staff can do quiet research. Do you agree?",
                """
                Closing a museum for one day can look, at first, like a loss to the public. The better description is a change in what the institution is for. Objects do not explain themselves. Labels, dates, and the decision to show one sketch rather than another all depend on staff who have time to read, compare, and sometimes admit that an older caption was wrong. A weekly day without visitors is a plain way to protect that work from the pressure of the gallery floor.

                Visitors have a fair reply. A closed door is expensive for people who travelled, and for schools that booked a slot. If the closed day wanders, or if it is announced only on the website, the policy punishes the least flexible visitors. Research can also become a private habit that never returns to the rooms the public actually sees. A day gained for staff is hard to defend when the galleries stay the same for years.

                I agree with the closure on two conditions. The day should be fixed, published, and paired with at least one later opening so that a school can still come. And the research should leave a trace: a corrected label, a short note, or a choice of objects that a visitor can notice. Used that way, the closed day is not a withdrawal from the public. It is the maintenance that keeps the open days worth walking into.
                """));
        this.essays = List.copyOf(built);
    }

    public List<SyntheticEssay> essays() {
        return essays;
    }

    private static SyntheticEssay essay(
            String id,
            String taskType,
            double overall,
            double first,
            double second,
            double third,
            double fourth,
            String prompt,
            String response) {
        String[] keys = "TASK_2".equals(taskType) ? ResearchContract.TASK2_CRITERIA : ResearchContract.TASK1_CRITERIA;
        double[] bands = {first, second, third, fourth};
        Map<String, Double> criteria = new LinkedHashMap<>();
        for (int index = 0; index < keys.length; index++) {
            if (Math.abs(bands[index] - overall) > 1.0) {
                throw new IllegalArgumentException(id + " criterion drifts from the overall band");
            }
            criteria.put(keys[index], bands[index]);
        }
        String body = response.strip();
        int words = body.isBlank() ? 0 : body.split("\\s+").length;
        if (words < 80) throw new IllegalArgumentException(id + " has only " + words + " words");
        return new SyntheticEssay(id, taskType, prompt.strip(), body, overall, Map.copyOf(criteria), ResearchContract.SYNTHETIC_SOURCE);
    }
}
