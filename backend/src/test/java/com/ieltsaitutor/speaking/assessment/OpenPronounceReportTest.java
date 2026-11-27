package com.ieltsaitutor.speaking.assessment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class OpenPronounceReportTest {
    @Test
    void readsProsodyWithoutTreatingItAsAnExaminerBand() {
        OpenPronounceReport report = OpenPronounceReport.parse("""
                {"score":70,"scores":{"accuracy":80,"fluency":60,"prosodic":55},"transcription":"I like quiet rooms",
                 "mispronounced":[{"word":"quiet","expected":"/ˈkwaɪət/","heard":"/kwɪt/"}]}
                """);
        assertEquals(OpenPronounceReport.READY, report.status());
        assertEquals(55.0, report.prosodyReference());
        assertTrue(report.corrections().get(0).contains("quiet"));
        assertTrue(report.note().toLowerCase().contains("không phải band"));
    }

    @Test
    void missingToolDoesNotInventAScore() {
        OpenPronounceReport report = new OpenPronounceRunner(null).assess(null, "Hello");
        assertEquals(OpenPronounceReport.NOT_INSTALLED, report.status());
        assertEquals(null, report.prosodyReference());
    }
}
