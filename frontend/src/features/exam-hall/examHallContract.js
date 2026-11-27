/** Shared exam-hall and research labels. Do not copy official IELTS band-descriptor text. */

export const ESTIMATE_DISCLAIMER =
  'Band ước lượng bởi AI — Không phải điểm thi IELTS chính thức.'

export const SYNTHETIC_SOURCE = 'SYNTHETIC'

export const RESEARCH_CONDITIONS = {
  LLM: 'LLM',
  LLM_RAG: 'LLM_RAG',
}

export const EXAM_STATIONS = [
  { id: 'listening', skill: 'LISTENING', label: 'Listening', order: 0 },
  { id: 'reading', skill: 'READING', label: 'Reading', order: 1 },
  { id: 'writing', skill: 'WRITING', label: 'Writing', order: 2 },
  { id: 'speaking', skill: 'SPEAKING', label: 'Speaking', order: 3 },
]

export const SAMPLE_LISTENING = {
  id: 'sample-listening-library',
  title: 'A study-room booking',
  source: SYNTHETIC_SOURCE,
  script: [
    'Receptionist: Good morning. City Library study rooms. How can I help?',
    'Student: Hello. I would like to book a quiet room for Thursday afternoon.',
    'Receptionist: Thursday the twelfth is free from two o’clock until four o’clock. The room is on level two, next to the language lab.',
    'Student: That suits me. My student number is four six zero one.',
    'Receptionist: Booked. Please arrive ten minutes early and bring your student card.',
  ],
  questions: [
    {
      id: 'q1',
      prompt: 'Which day is the room booked?',
      answer: 'Thursday',
    },
    {
      id: 'q2',
      prompt: 'What time does the booking start?',
      answer: '2',
    },
    {
      id: 'q3',
      prompt: 'Which level is the room on?',
      answer: '2',
    },
    {
      id: 'q4',
      prompt: 'What must the student bring?',
      answer: 'student card',
    },
  ],
}

export const SAMPLE_READING = {
  id: 'sample-reading-spaced-practice',
  title: 'Why short study sessions last longer',
  source: SYNTHETIC_SOURCE,
  paragraphs: [
    'A campus study of first-year language students compared one long weekly session with four short sessions of the same total length. After six weeks, the short-session group recalled more vocabulary on a delayed test.',
    'The researchers did not claim that short sessions replace careful reading. They noted that students still needed feedback, and that the result applied only to the vocabulary lists used in the study.',
    'A follow-up interview found that students in the short-session group were more likely to review mistakes the next day. Students in the long-session group often postponed review until the weekend.',
  ],
  questions: [
    {
      id: 'q1',
      prompt: 'The short-session group remembered more vocabulary on a delayed test. TRUE, FALSE, or NOT GIVEN?',
      answer: 'TRUE',
    },
    {
      id: 'q2',
      prompt: 'The study says short sessions can replace careful reading. TRUE, FALSE, or NOT GIVEN?',
      answer: 'FALSE',
    },
    {
      id: 'q3',
      prompt: 'The short-session group was more likely to review mistakes the next day. TRUE, FALSE, or NOT GIVEN?',
      answer: 'TRUE',
    },
    {
      id: 'q4',
      prompt: 'The passage states which campus department funded the study. TRUE, FALSE, or NOT GIVEN?',
      answer: 'NOT GIVEN',
    },
  ],
}

export const SAMPLE_WRITING_PROMPT = {
  id: 'task-2-sample-employability',
  taskType: 'TASK_2',
  prompt:
    'Some people believe that university education should focus on graduate employability, while others argue it should focus on academic theory. Discuss both views and give your opinion.',
  minimumWords: 250,
  source: SYNTHETIC_SOURCE,
}

export const SAMPLE_SPEAKING = {
  id: 'speaking-p2-sample-decision',
  part: 'PART_2',
  prompt:
    'Describe an important decision you made in your academic or professional life. You should say: what it was, when you made it, why you made it, and explain what the result was.',
  pronunciationNote:
    'Pronunciation chỉ là ghi chú tham khảo khi có tín hiệu âm thanh. Không tương đương giám khảo IELTS.',
  sttNote: 'Ghi âm trực tiếp bằng micro để nhận transcript cục bộ, kiểm tra ngữ pháp (LanguageTool) và phân tích ngữ âm (Praat).',
}
