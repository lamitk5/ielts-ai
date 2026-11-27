package com.ieltsaitutor.speaking.assessment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class SpeakingGrammarAndPitchTest {

    @Test
    void languageToolDetectsRealSpokenGrammarErrorsOffline() {
        SpeakingGrammarAnalyzer analyzer = new SpeakingGrammarAnalyzer();
        SpeakingGrammarAnalyzer.GrammarReport broken = analyzer.analyze(
                "He have three dog and she don't likes reading books at the library.");
        SpeakingGrammarAnalyzer.GrammarReport clean = analyzer.analyze(
                "Yesterday I went to the city library with my two friends because it is quiet and helps us focus.");

        assertNotNull(broken);
        assertNotNull(clean);
        assertTrue(broken.errorCount() >= 3, "Expected >=3 errors, got " + broken.errorCount());
        assertTrue(broken.issues().stream().noneMatch(i -> i.message().contains("<suggestion>")));
        assertTrue(broken.accuracyScore() < clean.accuracyScore());
        assertEquals(SpeakingGrammarAnalyzer.ENGINE, broken.engine());

        SpeakingContentScorer.ContentScore brokenScore = SpeakingContentScorer.score(
                "PART_1", "Where do you study?", "He have three dog and she don't likes reading books at the library.", null, broken);
        SpeakingContentScorer.ContentScore cleanScore = SpeakingContentScorer.score(
                "PART_1", "Where do you study?", "Yesterday I went to the city library with my two friends because it is quiet and helps us focus.", null, clean);
        assertTrue(brokenScore.grammaticalRangeAndAccuracy() <= 4.0, "Heavy grammar errors should score <= 4.0, got " + brokenScore.grammaticalRangeAndAccuracy());
        assertTrue(cleanScore.grammaticalRangeAndAccuracy() > brokenScore.grammaticalRangeAndAccuracy());
        assertTrue(cleanScore.notes().stream().anyMatch(n -> n.contains("LanguageTool")));

        // Spoken STT compound sentences without written commas must NOT trigger false-positive punctuation errors
        SpeakingGrammarAnalyzer.GrammarReport spokenCompound = analyzer.analyze(
                "Yesterday I watched a football match with my brother and we ate pizza at home while cheering.");
        assertEquals(0, spokenCompound.errorCount(), "Spoken compound sentence should have 0 punctuation false positives");

        // Capitalized Vietnamese proper nouns like Dalat & British IELTS spellings must NOT be flagged as English errors
        SpeakingGrammarAnalyzer.GrammarReport properNoun = analyzer.analyze(
                "Last summer I travelled to Dalat and universities should prioritise academic rigour and labour programmes with careful judgement.");
        assertEquals(0, properNoun.errorCount(), "Proper noun Dalat and UK IELTS spellings should not be flagged as errors");

        // Long transcript with >10 errors must preserve true total errorCount while displaying at most 10 issues
        String manyErrors = "He have three dog and she don't likes books. ".repeat(5);
        SpeakingGrammarAnalyzer.GrammarReport longBroken = analyzer.analyze(manyErrors);
        assertNotNull(longBroken);
        assertTrue(longBroken.errorCount() > 10, "Expected true errorCount > 10, got " + longBroken.errorCount());
        assertEquals(10, longBroken.issues().size());
    }

    @Test
    void offTopicAnswerCapsContentBandAt5AndAudioHeaderRejectsSpoofedText() {
        SpeakingContentScorer.ContentScore offTopic = SpeakingContentScorer.score(
                "PART_3", "How can cities support lifelong learning?",
                "Yesterday I watched a football match and ate pizza with my cousin while shouting at the screen for ninety minutes.");
        assertTrue(offTopic.topicRelevanceScore() < 20.0);
        assertTrue(offTopic.overall() <= 5.0, "Off-topic answer must be capped <= 5.0, got " + offTopic.overall());

        // Regression: "a" and "to" must NEVER prefix-match "architecture" / "tourist" in travel cluster
        SpeakingContentScorer.ContentScore cakeForTravel = SpeakingContentScorer.score(
                "PART_2", "Describe a memorable journey you took. You should say where you went and why.",
                "To bake a delicious chocolate cake, you need a bowl, butter, sugar, flour, and cocoa powder. "
                        + "First, mix the ingredients slowly to create a smooth batter and pour it into a warm oven for thirty minutes.");
        assertTrue(cakeForTravel.topicRelevanceScore() < 20.0,
                "Off-topic cake recipe for travel prompt must score <20% topicRelevance, got " + cakeForTravel.topicRelevanceScore());
        assertTrue(cakeForTravel.overall() <= 5.0,
                "Off-topic cake recipe must cap overall <= 5.0, got " + cakeForTravel.overall());

        // Simple A1-A2 repetitive Part 3 answer with only 1 structure (if) must NOT get GRA 7.5 or Band 7.0
        String simpleRepetitive = "I think technology is very good. Technology is very good for people. "
                + "If people use technology, people are happy. People use technology every day and technology is good for everyone.";
        SpeakingGrammarAnalyzer.GrammarReport cleanSimple = new SpeakingGrammarAnalyzer().analyze(simpleRepetitive);
        SpeakingContentScorer.ContentScore simpleScore = SpeakingContentScorer.score(
                "PART_3", "How does technology affect daily life?", simpleRepetitive, null, cleanSimple);
        assertTrue(simpleScore.grammaticalRangeAndAccuracy() <= 5.5,
                "Single-structure simple answer must cap GRA <= 5.5, got " + simpleScore.grammaticalRangeAndAccuracy());
        assertTrue(simpleScore.lexicalResource() <= 5.5,
                "Repetitive A1-A2 answer must cap LR <= 5.5, got " + simpleScore.lexicalResource());
        assertTrue(simpleScore.overall() <= 5.5,
                "Simple repetitive Part 3 answer must score <= 5.5, got " + simpleScore.overall());

        // Strong C1 Part 2 (~90 words) using 'rather than' / 'ultimately' must NOT be falsely capped at FC 6.0
        String strongC1Part2 = "Last year I worked closely with a senior literature mentor who taught me how to structure persuasive academic essays. "
                + "Rather than memorizing fixed templates, she encouraged me to question every assumption and compare multiple viewpoints across peer-reviewed studies. "
                + "Every Thursday afternoon we reviewed early drafts together in the university library, focusing on lexical precision, clear transitions, and logical progression. "
                + "Moreover, she always asked thought-provoking follow-up questions that pushed me to refine weak arguments. "
                + "Ultimately, her mentorship transformed my writing style and boosted my confidence during seminars, which shaped how I approach complex research projects today.";
        SpeakingContentScorer.ContentScore c1Score = SpeakingContentScorer.score(
                "PART_2", "Describe a teacher who inspired you.", strongC1Part2, null,
                new SpeakingGrammarAnalyzer().analyze(strongC1Part2));
        assertTrue(c1Score.fluencyAndCoherence() >= 6.5,
                "Strong C1 Part 2 should score FC >= 6.5, got " + c1Score.fluencyAndCoherence());
        assertTrue(c1Score.notes().stream().noneMatch(n -> n.contains("thiếu lý do") || n.contains("thiếu kết quả")));

        com.ieltsaitutor.speaking.SpeakingAudioValidator validator = new com.ieltsaitutor.speaking.SpeakingAudioValidator();
        org.junit.jupiter.api.Assertions.assertThrows(IllegalArgumentException.class,
                () -> validator.validateAudioHeader("hello this is plain text".getBytes()));
        org.junit.jupiter.api.Assertions.assertDoesNotThrow(
                () -> validator.validateAudioHeader(new byte[] {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'A', 'V', 'E'}));
        org.junit.jupiter.api.Assertions.assertThrows(IllegalArgumentException.class,
                () -> validator.validateAudioHeader(new byte[] {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'}));
        org.junit.jupiter.api.Assertions.assertDoesNotThrow(
                () -> validator.validateAudioHeader(new byte[] {0x1A, 0x45, (byte) 0xDF, (byte) 0xA3, 0, 0}));
    }

    @Test
    void topicRelevanceScoresSynonymsHigherThanOffTopicSpeech() {
        double onTopic = SpeakingContentScorer.score(
                "PART_2", "Describe a quiet place where you like to study.",
                "My favourite quiet spot is the university library where I read books and prepare for exams.").topicRelevanceScore();
        double offTopic = SpeakingContentScorer.score(
                "PART_2", "Describe a quiet place where you like to study.",
                "Yesterday I watched a football match and ate pizza with my cousin while shouting at the screen.").topicRelevanceScore();

        assertTrue(onTopic >= 70.0, "Expected >=70 on-topic, got " + onTopic);
        assertTrue(offTopic < 20.0, "Expected <20 off-topic, got " + offTopic);
    }

    @Test
    void localPraatParserReadsPerWordPitchContour() {
        String json = """
                {
                  "status": "READY",
                  "provider": "local-praat-phoneme",
                  "phonemeEngine": "praat-dsp + cmudict-acoustic",
                  "prosodyScore": 80.0,
                  "accuracyScore": 85.0,
                  "pronunciationBandEstimate": 7.0,
                  "pitchRangeSemitones": 9.2,
                  "intensityRangeDb": 12.0,
                  "monotone": false,
                  "wordIssues": [],
                  "wordPitches": [
                    {"word": "quiet", "pitchHz": 182.4, "relativeSemitones": 2.6, "stressLevel": "HIGH"},
                    {"word": "library", "pitchHz": 141.0, "relativeSemitones": -1.8, "stressLevel": "NORMAL"}
                  ],
                  "notes": [],
                  "note": "Ước lượng cục bộ."
                }
                """;
        PronunciationAssessment parsed = LocalPraatPhonemeAssessor.parse(json).orElseThrow();
        assertEquals(2, parsed.wordPitches().size());
        assertEquals("HIGH", parsed.wordPitches().get(0).stressLevel());
        assertEquals(182.4, parsed.wordPitches().get(0).pitchHz());
    }
}
