package com.ieltsaitutor.research;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;

/**
 * In-memory System Usability Scale.
 * Odd items are positive and even items are negative, matching Brooke's directions.
 * Contribution is {@code response - 1} for odd items and {@code 5 - response} for even items.
 * The SUS total is that sum multiplied by 2.5. The separate usefulness item is stored and is not added.
 */
@Service
public class SusSurveyService {
    private static final List<String> ITEM_TEXT = List.of(
            "Tôi nghĩ rằng tôi muốn sử dụng hệ thống này thường xuyên.",
            "Tôi thấy hệ thống này phức tạp một cách không cần thiết.",
            "Tôi thấy hệ thống này dễ sử dụng.",
            "Tôi nghĩ rằng tôi cần người có chuyên môn kỹ thuật hỗ trợ thì mới dùng được hệ thống này.",
            "Tôi thấy các chức năng của hệ thống này được gắn kết tốt với nhau.",
            "Tôi thấy hệ thống này có quá nhiều chỗ không nhất quán.",
            "Tôi hình dung hầu hết mọi người sẽ học cách dùng hệ thống này rất nhanh.",
            "Tôi thấy hệ thống này rất cồng kềnh khi sử dụng.",
            "Tôi cảm thấy tự tin khi sử dụng hệ thống này.",
            "Tôi phải học rất nhiều thứ trước khi bắt đầu dùng được hệ thống này.");

    private final List<StoredResponse> responses = new ArrayList<>();

    public SusSurveyService() {
        List<Integer> familiar = List.of(4, 2, 4, 2, 4, 2, 4, 2, 4, 2);
        List<Integer> confident = List.of(5, 1, 5, 1, 5, 1, 5, 1, 5, 1);
        for (int index = 0; index < 4; index++) {
            responses.add(stored(ResearchContract.SUS_SEEDED, familiar, 4));
            responses.add(stored(ResearchContract.SUS_SEEDED, confident, 5));
        }
    }

    public static double score(List<Integer> items) {
        validateItems(items);
        int sum = 0;
        for (int index = 0; index < items.size(); index++) {
            int response = items.get(index);
            boolean oddItem = index % 2 == 0;
            sum += oddItem ? response - 1 : 5 - response;
        }
        return sum * 2.5;
    }

    public synchronized SusSnapshot snapshot() {
        return describe(responses);
    }

    public synchronized SusSubmissionResult submit(List<Integer> items, int usefulness) {
        validateItems(items);
        validateUsefulness(usefulness);
        StoredResponse stored = stored(ResearchContract.SUS_USER, items, usefulness);
        responses.add(stored);
        return new SusSubmissionResult(stored.source(), stored.susScore(), stored.usefulness(), describe(responses));
    }

    public List<SusItem> items() {
        List<SusItem> items = new ArrayList<>();
        for (int index = 0; index < ITEM_TEXT.size(); index++) {
            items.add(new SusItem(index + 1, ITEM_TEXT.get(index), index % 2 == 0));
        }
        return List.copyOf(items);
    }

    private static StoredResponse stored(String source, List<Integer> items, int usefulness) {
        return new StoredResponse(source, List.copyOf(items), usefulness, score(items));
    }

    private SusSnapshot describe(List<StoredResponse> current) {
        int seeded = 0;
        double susTotal = 0;
        double usefulnessTotal = 0;
        for (StoredResponse response : current) {
            if (ResearchContract.SUS_SEEDED.equals(response.source())) seeded++;
            susTotal += response.susScore();
            usefulnessTotal += response.usefulness();
        }
        int count = current.size();
        double meanSus = count == 0 ? 0 : susTotal / count;
        double meanUsefulness = count == 0 ? 0 : usefulnessTotal / count;
        String description = count == 0
                ? "Chưa có phản hồi SUS."
                : String.format(Locale.US,
                "Điểm SUS trung bình là %.1f trên %d phản hồi, trong đó %d phản hồi mẫu được gieo sẵn. Câu hỏi về mức hữu ích được lưu riêng và không cộng vào điểm SUS.",
                meanSus, count, seeded);
        return new SusSnapshot(items(), count, seeded, count - seeded, meanSus, meanUsefulness, description);
    }

    private static void validateItems(List<Integer> items) {
        if (items == null || items.size() != 10) {
            throw new IllegalArgumentException("Cần đúng 10 câu trả lời từ 1 đến 5.");
        }
        for (Integer item : items) {
            if (item == null || item < 1 || item > 5) {
                throw new IllegalArgumentException("Cần đúng 10 câu trả lời từ 1 đến 5.");
            }
        }
    }

    private static void validateUsefulness(int usefulness) {
        if (usefulness < 1 || usefulness > 5) {
            throw new IllegalArgumentException("Mức hữu ích phải từ 1 đến 5.");
        }
    }

    private record StoredResponse(String source, List<Integer> items, int usefulness, double susScore) {}

    public record SusItem(int number, String text, boolean positive) {}

    public record SusSnapshot(
            List<SusItem> items,
            int responseCount,
            int seededCount,
            int userCount,
            double meanSus,
            double meanUsefulness,
            String description) {}

    public record SusSubmissionResult(String source, double susScore, int usefulness, SusSnapshot snapshot) {}
}
