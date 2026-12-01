import {
  SAMPLE_LISTENING,
  SAMPLE_READING,
  SAMPLE_SPEAKING,
  SAMPLE_WRITING_PROMPT,
} from './examHallContract'
import { BANK_EXAMS, BANK_NOTE } from './questionBank'

function fold(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[’‘ʼ]/g, "'").replace(/\s+/g, ' ')
}

function words(value) {
  const text = String(value ?? '').trim()
  return text ? text.split(/\s+/).length : 0
}

function answerWords(text) {
  return text ? text.split(' ').filter(Boolean) : []
}

function bookingThursday(text) {
  const words = answerWords(text)
  if (!words.includes('thursday')) return false
  return words.every((word) => word === 'thursday' || word === 'the' || word === 'twelfth' || word === 'afternoon')
}

function articlePhrase(text, phrase) {
  const padded = ` ${text} `
  const marker = ` ${phrase} `
  const at = padded.indexOf(marker)
  if (at < 0) return false
  const rest = `${padded.slice(0, at)} ${padded.slice(at + marker.length)}`.trim()
  if (!rest) return true
  return rest.split(/\s+/).every((word) => word === 'a' || word === 'an' || word === 'the')
}

function listeningCorrect(id, value) {
  const text = fold(value)
  if (id === 'q1') return bookingThursday(text)
  if (id === 'q2') return ['2', 'two', "two o'clock", '2:00', "2 o'clock", '14:00'].includes(text)
  if (id === 'q3') return ['2', 'two', 'level 2', 'level two'].includes(text)
  if (id === 'q4') return articlePhrase(text, 'student card')
  return false
}

function readingCorrect(id, value) {
  const expected = { q1: 'true', q2: 'false', q3: 'true', q4: 'not given' }[id]
  return fold(value) === expected
}

const LISTENING_TEACHING = {
  q1: {
    span: 'Thursday the twelfth',
    point: 'Ngày được đặt là Thursday. Các thứ khác không được lễ tân xác nhận.',
    answer: 'Thursday',
  },
  q2: {
    span: 'from two',
    point: 'Two o’clock là giờ bắt đầu. Four o’clock là giờ kết thúc, không phải giờ đặt.',
    answer: 'two o’clock',
  },
  q3: {
    span: 'level two',
    point: 'Phòng nằm ở level two. Language lab chỉ là mốc bên cạnh.',
    answer: 'level two',
  },
  q4: {
    span: 'student card',
    point: 'Thí sinh phải mang student card. Đến sớm là yêu cầu thêm, không phải đồ cần mang.',
    answer: 'student card',
  },
}

const READING_TEACHING = {
  q1: {
    span: 'recalled more vocabulary',
    point: 'Câu này có trong đoạn. Recalled more nghĩa là nhớ nhiều hơn, nên đáp án là TRUE.',
    answer: 'TRUE',
  },
  q2: {
    span: 'did not claim',
    point: 'Đoạn nói các nhà nghiên cứu không cho rằng buổi ngắn thay thế việc đọc kỹ. Đáp án là FALSE.',
    answer: 'FALSE',
  },
  q3: {
    span: 'review mistakes the next day',
    point: 'Nhóm buổi ngắn ôn lại lỗi vào ngày hôm sau. Đáp án là TRUE.',
    answer: 'TRUE',
  },
  q4: {
    span: null,
    point: 'Đoạn không nói khoa nào cấp tiền. Én không gạch một câu nào, vì không được suy ra.',
    answer: 'NOT GIVEN',
  },
}

function gradeObjective(question, value, teaching, isCorrect) {
  const lesson = teaching[question.id]
  const written = String(value ?? '').trim() || '(để trống)'
  const correct = isCorrect(question.id, value)
  return {
    correct,
    span: lesson.span,
    written,
    answer: lesson.answer,
    note: correct
      ? `Đúng. Én gạch “${lesson.span || lesson.answer}”. ${lesson.point}`
      : `Bạn viết ${written}. ${lesson.point} Đáp án: ${lesson.answer}.`,
  }
}

function gradeWritingFor(firstSide, secondSide) {
  return (value) => {
    const text = String(value ?? '')
    const count = words(text)
    const lower = fold(text)
    const bothViews = firstSide.test(lower) && secondSide.test(lower)
    const opinion = /i believe|i think|in my opinion|i agree|my view/.test(lower)
    const correct = count >= SAMPLE_WRITING_PROMPT.minimumWords && bothViews && opinion
    const span = !bothViews ? 'Discuss both views' : !opinion ? 'give your opinion' : 'Discuss both views'
    return {
      correct,
      span,
      written: `${count} từ`,
      answer: span,
      note: correct
        ? 'Đủ cả hai phía và có ý kiến. Én gạch yêu cầu này trên đề.'
        : `Bài đang có ${count} từ. ${bothViews ? '' : 'Thiếu một phía. '}${opinion ? '' : 'Chưa có ý kiến của người viết. '}Én gạch đúng yêu cầu còn thiếu. Đây không phải điểm thi chính thức.`,
    }
  }
}

const gradeWriting = gradeWritingFor(/employ|job|work/, /theor|academic|knowledge/)
const gradeCitiesWriting = gradeWritingFor(/park|green|garden|tree|recreation|nature/, /road|traffic|transport|highway|street|car|driv/)

function gradeSpeaking(value) {
  const text = String(value ?? '').trim()
  if (!text) {
    return {
      correct: false,
      span: 'what it was',
      written: '(trống)',
      answer: 'what it was',
      note: `${SAMPLE_SPEAKING.sttNote} Én gạch ý còn thiếu trên cue card. ${SAMPLE_SPEAKING.pronunciationNote}`,
    }
  }
  const lower = fold(text)
  const hasDecision = words(text) >= 20
  const hasReason = /because|so that|reason|in order to/.test(lower)
  const hasResult = /result|so now|after that|in the end|consequently/.test(lower)
  const correct = hasDecision && hasReason && hasResult
  const span = !hasDecision ? 'what it was' : !hasReason ? 'why you made it' : 'what the result was'
  return {
    correct,
    span,
    written: `${words(text)} từ`,
    answer: span,
    note: correct
      ? 'Đủ quyết định, lý do và kết quả. Én gạch cả ba ý trên cue card.'
      : `Còn thiếu ý “${span}”. ${SAMPLE_SPEAKING.pronunciationNote}`,
  }
}

function objectiveExam(skill, title, minutes, sourceQuestions, teaching, isCorrect, intro, paperId = 'seed') {
  return {
    id: skill.toLowerCase(),
    paperId,
    skill,
    title,
    minutes,
    intro,
    questions: sourceQuestions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      grade(value) {
        return gradeObjective(question, value, teaching, isCorrect)
      },
    })),
  }
}

export const SKILL_EXAMS = [
  objectiveExam(
    'LISTENING',
    'Listening',
    30,
    SAMPLE_LISTENING.questions,
    LISTENING_TEACHING,
    listeningCorrect,
    {
      heading: SAMPLE_LISTENING.title,
      note: 'Lời thoại in trên màn hình, không có file ghi âm. Phòng này chỉ có Listening.',
      script: SAMPLE_LISTENING.script,
    },
  ),
  objectiveExam(
    'READING',
    'Reading',
    60,
    SAMPLE_READING.questions,
    READING_TEACHING,
    readingCorrect,
    {
      heading: SAMPLE_READING.title,
      note: 'Đọc đoạn dưới đây rồi trả lời. Phòng này chỉ có Reading.',
      paragraphs: SAMPLE_READING.paragraphs,
    },
  ),
  {
    id: 'writing',
    paperId: 'seed',
    skill: 'WRITING',
    title: 'Writing',
    minutes: 40,
    intro: {
      heading: 'Writing Task 2',
      note: 'Phòng này chỉ có Writing. Én gạch yêu cầu còn thiếu ngay trên đề.',
      prompt: SAMPLE_WRITING_PROMPT.prompt,
    },
    questions: [
      {
        id: 'essay',
        prompt: SAMPLE_WRITING_PROMPT.prompt,
        long: true,
        grade: gradeWriting,
      },
    ],
  },
  {
    id: 'speaking',
    paperId: 'seed',
    skill: 'SPEAKING',
    title: 'Speaking',
    minutes: 4,
    intro: {
      heading: 'Speaking Part 2',
      note: SAMPLE_SPEAKING.sttNote,
      prompt: SAMPLE_SPEAKING.prompt,
    },
    questions: [
      {
        id: 'transcript',
        prompt: SAMPLE_SPEAKING.prompt,
        long: true,
        grade: gradeSpeaking,
      },
    ],
  },
]

export function findSkillExam(skill) {
  const key = String(skill ?? '').toLowerCase()
  return SKILL_EXAMS.find((exam) => exam.id === key || exam.skill.toLowerCase() === key) ?? null
}

export function papersFor(skill) {
  const exam = findSkillExam(skill)
  if (!exam) return []
  return [exam, ...(EXTRA_EXAMS[exam.skill] ?? []), ...(BANK_EXAMS[exam.skill] ?? [])]
}

export function findPaper(skill, paperId) {
  return papersFor(skill).find((item) => item.paperId === paperId) ?? null
}

export { BANK_NOTE }

const MUSEUM_TEACHING = {
  q1: { span: 'Saturday', point: 'Vé được hỏi cho Saturday.', answer: 'Saturday' },
  q2: { span: 'ten o’clock', point: 'Mười giờ là giờ mở cửa.', answer: 'ten o’clock' },
  q3: { span: 'eight pounds', point: 'Giá vé là eight pounds.', answer: 'eight pounds' },
  q4: { span: 'photo card', point: 'Khách phải mang photo card.', answer: 'photo card' },
}

const OTHER_MUSEUM_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'sunday']

function allowedWords(text, allowed, required) {
  const words = answerWords(text)
  if (!words.length) return false
  return words.every((word) => allowed.includes(word)) && words.some((word) => required.includes(word))
}

function museumCorrect(id, value) {
  const text = fold(value)
  if (id === 'q1') {
    const words = answerWords(text)
    if (!words.includes('saturday')) return false
    if (words.some((word) => OTHER_MUSEUM_DAYS.includes(word))) return false
    return words.every((word) => word === 'saturday' || word === 'morning')
  }
  if (id === 'q2') return allowedWords(text, ['ten', '10', "o'clock"], ['ten', '10'])
  if (id === 'q3') return allowedWords(text, ['eight', '8', 'pounds'], ['eight', '8'])
  if (id === 'q4') return articlePhrase(text, 'photo card')
  return false
}

const MUSEUM_SCRIPT = [
  'Clerk: Welcome to the city museum desk.',
  'Visitor: I need a ticket for Saturday morning.',
  'Clerk: Saturday opens at ten o’clock. A full ticket is eight pounds.',
  'Visitor: Can I pay by card?',
  'Clerk: Yes. Please also bring a photo card.',
]

const GARDEN_PARAGRAPHS = [
  'A campus garden trial gave one group of students a weekly hour among the beds and another group the same hour in a classroom. After eight weeks, the garden group reported better focus on evening study.',
  'The report did not say that gardens replace lectures. It only compared where the extra hour was spent.',
  'Students in the garden group were also more likely to arrive on time the next morning. The classroom group kept the same timetable.',
]

const GARDEN_TEACHING = {
  q1: { span: 'better focus', point: 'Nhóm vườn tập trung buổi tối tốt hơn. Đáp án TRUE.', answer: 'TRUE' },
  q2: { span: 'did not say', point: 'Báo cáo không nói vườn thay thế bài giảng. Đáp án FALSE.', answer: 'FALSE' },
  q3: { span: 'arrive on time', point: 'Nhóm vườn đến đúng giờ hơn vào sáng hôm sau. Đáp án TRUE.', answer: 'TRUE' },
  q4: { span: null, point: 'Đoạn không nói ai trả tiền hạt giống. Không được suy ra. Đáp án NOT GIVEN.', answer: 'NOT GIVEN' },
}

function gardenCorrect(id, value) {
  const expected = { q1: 'true', q2: 'false', q3: 'true', q4: 'not given' }[id]
  return fold(value) === expected
}

const EXTRA_EXAMS = {
  LISTENING: [
    objectiveExam('LISTENING', 'Listening', 30, [
      { id: 'q1', prompt: 'Which day is the ticket for?' },
      { id: 'q2', prompt: 'What time does the museum open?' },
      { id: 'q3', prompt: 'How much is a full ticket?' },
      { id: 'q4', prompt: 'What must the visitor bring?' },
    ], MUSEUM_TEACHING, museumCorrect, {
      heading: 'A museum ticket',
      note: 'Đề sinh tự động. Phòng này vẫn chỉ có Listening.',
      script: MUSEUM_SCRIPT,
    }, 'museum'),
  ],
  READING: [
    objectiveExam('READING', 'Reading', 60, [
      { id: 'q1', prompt: 'The garden group focused better in the evening. TRUE, FALSE, or NOT GIVEN?' },
      { id: 'q2', prompt: 'The report says gardens can replace lectures. TRUE, FALSE, or NOT GIVEN?' },
      { id: 'q3', prompt: 'The garden group was more likely to arrive on time. TRUE, FALSE, or NOT GIVEN?' },
      { id: 'q4', prompt: 'The passage names who paid for the seeds. TRUE, FALSE, or NOT GIVEN?' },
    ], GARDEN_TEACHING, gardenCorrect, {
      heading: 'A campus garden hour',
      note: 'Đề sinh tự động. Phòng này vẫn chỉ có Reading.',
      paragraphs: GARDEN_PARAGRAPHS,
    }, 'garden'),
  ],
  WRITING: [
    {
      id: 'writing',
      paperId: 'cities',
      skill: 'WRITING',
      title: 'Writing',
      minutes: 40,
      intro: {
        heading: 'Writing Task 2',
        note: 'Đề sinh tự động. Én gạch yêu cầu còn thiếu ngay trên đề.',
        prompt: 'Some people think cities should invest in public parks, while others prefer better roads. Discuss both views and give your opinion.',
      },
      questions: [
        {
          id: 'essay',
          prompt: 'Some people think cities should invest in public parks, while others prefer better roads. Discuss both views and give your opinion.',
          long: true,
          grade: gradeCitiesWriting,
        },
      ],
    },
  ],
  SPEAKING: [
    {
      id: 'speaking',
      paperId: 'journey',
      skill: 'SPEAKING',
      title: 'Speaking',
      minutes: 4,
      intro: {
        heading: 'Speaking Part 2',
        note: SAMPLE_SPEAKING.sttNote,
        prompt: 'Describe a journey that changed your routine. You should say: what it was, when it took place, why you made it, and explain what the result was.',
      },
      questions: [
        {
          id: 'transcript',
          prompt: 'Describe a journey that changed your routine. You should say: what it was, when it took place, why you made it, and explain what the result was.',
          long: true,
          grade: gradeSpeaking,
        },
      ],
    },
  ],
}

export function cycleExam(exam) {
  const family = papersFor(exam.skill)
  const index = family.findIndex((item) => item.paperId === exam.paperId)
  return family[(Math.max(index, 0) + 1) % family.length]
}

export const TEACHER_ACTIONS = [
  { id: 'grade', label: 'Chấm câu này' },
  { id: 'board', label: 'Gạch lỗi' },
  { id: 'next', label: 'Câu tiếp theo' },
]
