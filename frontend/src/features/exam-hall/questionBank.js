/**
 * Kho đề luyện tập tự viết theo cấu trúc công khai của IELTS Academic
 * (Listening 4 phần, Reading nhiều dạng câu, Writing 2 task, Speaking 3 phần).
 * Không chép đề, đoạn văn hay transcript từ đề thi chính thức.
 */

function fold(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[’‘ʼ]/g, "'").replace(/\s+/g, ' ')
}

const INCLUDES_EXTRAS = new Set([
  'a', 'an', 'the', 'at', 'on', 'in', 'of', 'to', 'for',
  "o'clock", 'pounds', 'hours', 'minutes', 'floor', 'level', 'room',
  'one', 'morning', 'afternoon', 'evening', 'night',
])

function words(value) {
  const text = String(value ?? '').trim()
  return text ? text.split(/\s+/).length : 0
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function answerWords(text) {
  return text ? text.split(' ').filter(Boolean) : []
}

export function matchesIncludes(answer, token) {
  const text = fold(answer)
  const expected = fold(token)
  if (!expected) return false
  if (expected.includes(' ')) {
    const phrase = expected.split(' ').map(escapeRegExp).join('\\s+')
    return new RegExp(`\\b${phrase}\\b`).test(text)
  }
  if (/^\d+$/.test(expected)) {
    if (!new RegExp(`(?<!\\d)${expected}(?!\\d)`).test(text)) return false
    const time = new RegExp(`^${expected}:\\d{2}$`)
    return answerWords(text).every((word) => word === expected || time.test(word) || INCLUDES_EXTRAS.has(word))
  }
  if (!new RegExp(`\\b${escapeRegExp(expected)}\\b`).test(text)) return false
  return answerWords(text).every((word) => word === expected || INCLUDES_EXTRAS.has(word))
}

function gradeKeyed(question, value) {
  const text = fold(value)
  const correct = (question.accept ?? []).some((answer) => (
    question.match === 'includes' ? matchesIncludes(text, answer) : text === answer
  ))
  const written = String(value ?? '').trim() || '(để trống)'
  return {
    correct,
    span: question.span,
    written,
    answer: question.answer,
    note: correct
      ? `Đúng. Én gạch “${question.span || question.answer}”. ${question.point}`
      : `Bạn viết ${written}. ${question.point} Đáp án: ${question.answer}.`,
  }
}

function exam(spec) {
  return {
    id: spec.skill.toLowerCase(),
    paperId: spec.paperId,
    skill: spec.skill,
    title: spec.title,
    minutes: spec.minutes,
    format: spec.format,
    intro: {
      heading: spec.heading,
      note: spec.note,
      script: spec.script,
      paragraphs: spec.paragraphs,
      prompt: spec.prompt,
    },
    questions: spec.questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      part: question.part,
      long: Boolean(question.long),
      grade(value) {
        return question.grade ? question.grade(value) : gradeKeyed(question, value)
      },
    })),
  }
}

function gradeChart(value) {
  const text = fold(value)
  const count = words(value)
  const hasTrend = /increase|decrease|rise|fall|higher|lower/.test(text)
  const hasBoth = text.includes('40') && text.includes('65')
  const correct = count >= 80 && hasTrend && hasBoth
  return {
    correct,
    span: '40 to 65',
    written: `${count} từ`,
    answer: '40 to 65',
    note: correct
      ? 'Bài đã nêu xu hướng và hai mốc 40 và 65. Én gạch mốc chính trên đề.'
      : `Bài có ${count} từ. Hãy nêu xu hướng và nhắc cả 40 lẫn 65. Đây là bài luyện Task 1, không phải điểm thi chính thức.`,
  }
}

function gradeLetter(value) {
  const text = fold(value)
  const count = words(value)
  const hasRequest = /request|ask|could you|i would like/.test(text)
  const hasReason = /because|since|as /.test(text)
  const correct = count >= 80 && hasRequest && hasReason
  return {
    correct,
    span: 'Write a letter',
    written: `${count} từ`,
    answer: 'write a letter',
    note: correct
      ? 'Thư đã có yêu cầu và lý do.'
      : `Thư có ${count} từ. Cần một lời yêu cầu và một lý do bắt đầu bằng because.`,
  }
}

function gradeTalk(minWords) {
  return function grade(value) {
    const count = words(value)
    const correct = count >= minWords
    return {
      correct,
      span: null,
      written: `${count} từ`,
      answer: `${minWords} từ`,
      note: correct
        ? 'Én đã nhận bản nháp. Câu trả lời đủ dài để luyện mạch nói.'
        : `Bản nháp mới có ${count} từ. Hãy mở rộng thêm cho đủ khoảng ${minWords} từ hoặc dùng nút Ghi âm trực tiếp.`,
    }
  }
}

function talkSet(paperId, format, heading, note, prompts, minWords) {
  return exam({
    paperId,
    skill: 'SPEAKING',
    title: 'Speaking',
    minutes: format.startsWith('Part 2') ? 4 : 5,
    format,
    heading,
    note,
    prompt: prompts[0],
    questions: prompts.map((text, index) => ({
      id: `q${index + 1}`,
      prompt: text,
      long: true,
      grade: gradeTalk(minWords),
    })),
  })
}

export const BANK_EXAMS = {
  LISTENING: [
    exam({
      paperId: 'campus-tour',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 2 · monologue · short answer',
      heading: 'A campus tour',
      note: 'Dạng Part 2: một người nói về tiện ích trong khuôn viên. Đề tự viết.',
      script: [
        'Guide: Welcome to the afternoon campus tour.',
        'Guide: We start at the north gate, then walk to the science hall.',
        'Guide: The quiet study room is on floor three, beside the map room.',
        'Guide: Tours leave again at four o’clock. Please wear your visitor badge.',
      ],
      questions: [
        { id: 'q1', prompt: 'Where does the tour start?', span: 'north gate', accept: ['north gate'], answer: 'north gate', point: 'Đoạn nói start at the north gate.' },
        { id: 'q2', prompt: 'Which building comes next?', span: 'science hall', accept: ['science hall'], answer: 'science hall', point: 'Điểm kế tiếp là science hall.' },
        { id: 'q3', prompt: 'Which floor is the quiet study room on?', span: 'floor three', accept: ['3', 'three', 'floor three'], match: 'includes', answer: 'floor three', point: 'Phòng học yên tĩnh ở floor three.' },
        { id: 'q4', prompt: 'What must visitors wear?', span: 'visitor badge', accept: ['visitor badge', 'badge'], match: 'includes', answer: 'visitor badge', point: 'Khách phải đeo visitor badge.' },
      ],
    }),
    exam({
      paperId: 'seminar-matching',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 3 · conversation · matching',
      heading: 'A study seminar',
      note: 'Dạng Part 3: hai sinh viên trao đổi. Chọn A, B hoặc C. Đề tự viết.',
      script: [
        'Mina: I will bring the survey results to the seminar.',
        'Owen: I can book the room, but I will not print the slides.',
        'Mina: Then I will print the slides after the survey.',
        'Owen: Professor Lang will only introduce the topic.',
      ],
      questions: [
        { id: 'q1', prompt: 'Who brings the survey? A Mina, B Owen, C Professor Lang.', span: 'bring the survey', accept: ['a', 'mina'], answer: 'A', point: 'Mina nói I will bring the survey results.' },
        { id: 'q2', prompt: 'Who books the room? A Mina, B Owen, C Professor Lang.', span: 'book the room', accept: ['b', 'owen'], answer: 'B', point: 'Owen nói I can book the room.' },
        { id: 'q3', prompt: 'Who prints the slides? A Mina, B Owen, C Professor Lang.', span: 'print the slides', accept: ['a', 'mina'], answer: 'A', point: 'Owen không in. Mina sẽ print the slides.' },
        { id: 'q4', prompt: 'Who introduces the topic? A Mina, B Owen, C Professor Lang.', span: 'introduce the topic', accept: ['c', 'professor lang', 'lang'], answer: 'C', point: 'Professor Lang will only introduce the topic.' },
      ],
    }),
    exam({
      paperId: 'lecture-notes',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 4 · lecture · sentence completion',
      heading: 'A short lecture on sleep',
      note: 'Dạng Part 4: một bài giảng. Điền từ có trong bài. Đề tự viết.',
      script: [
        'Lecturer: Today we look at sleep and memory.',
        'Lecturer: Students who slept seven hours recalled more words than those who slept five.',
        'Lecturer: A short nap of twenty minutes helped attention, but not long-term memory.',
        'Lecturer: The study was limited to one campus and one week.',
      ],
      questions: [
        { id: 'q1', prompt: 'The lecture connects sleep and ____.', span: 'memory', accept: ['memory'], answer: 'memory', point: 'Câu mở: sleep and memory.' },
        { id: 'q2', prompt: 'The stronger group slept ____ hours.', span: 'seven hours', accept: ['seven', '7'], match: 'includes', answer: 'seven', point: 'Nhóm nhớ nhiều hơn ngủ seven hours.' },
        { id: 'q3', prompt: 'A useful nap lasted ____ minutes.', span: 'twenty minutes', accept: ['twenty', '20'], match: 'includes', answer: 'twenty', point: 'Giấc ngủ ngắn là twenty minutes.' },
        { id: 'q4', prompt: 'The study lasted one ____.', span: 'one week', accept: ['week'], match: 'includes', answer: 'week', point: 'Giới hạn là one week, không phải một năm.' },
      ],
    }),
    exam({
      paperId: 'hotel-booking',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 1 · conversation · form',
      heading: 'A hotel booking',
      note: 'Part 1: hội thoại đặt phòng. Điền đúng từ trong băng. Đề tự viết.',
      script: [
        'Receptionist: Good evening. Harbour Hotel.',
        'Guest: I would like a double room for Friday night.',
        'Receptionist: Friday is free. The rate is ninety pounds, including breakfast.',
        'Guest: My name is Elena Marlow.',
        'Receptionist: Please arrive before six o’clock and bring a photo card.',
      ],
      questions: [
        { id: 'q1', prompt: 'Which night is the room for?', span: 'Friday night', accept: ['friday'], match: 'includes', answer: 'Friday', point: 'Khách nói for Friday night.' },
        { id: 'q2', prompt: 'What kind of room is requested?', span: 'double room', accept: ['double'], match: 'includes', answer: 'double', point: 'Loại phòng là double room.' },
        { id: 'q3', prompt: 'How much is the room?', span: 'ninety pounds', accept: ['ninety', '90'], match: 'includes', answer: 'ninety pounds', point: 'Giá là ninety pounds.' },
        { id: 'q4', prompt: 'What must the guest bring?', span: 'photo card', accept: ['photo card'], match: 'includes', answer: 'photo card', point: 'Lễ tân yêu cầu bring a photo card.' },
      ],
    }),
    exam({
      paperId: 'course-enrolment',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 1 · conversation · form',
      heading: 'A course enrolment',
      note: 'Part 1: đăng ký lớp học. Đề tự viết.',
      script: [
        'Clerk: Language Centre. How can I help?',
        'Student: I want to join the evening writing class on Wednesday.',
        'Clerk: Wednesday starts at seven o’clock in room twelve.',
        'Student: Is there a fee?',
        'Clerk: Yes, forty pounds. Bring your student card to the first class.',
      ],
      questions: [
        { id: 'q1', prompt: 'Which day is the class?', span: 'Wednesday', accept: ['wednesday'], answer: 'Wednesday', point: 'Lớp học vào Wednesday.' },
        { id: 'q2', prompt: 'What time does it start?', span: 'seven o’clock', accept: ['seven', '7'], match: 'includes', answer: 'seven', point: 'Giờ bắt đầu là seven o’clock.' },
        { id: 'q3', prompt: 'Which room is used?', span: 'room twelve', accept: ['twelve', '12'], match: 'includes', answer: 'twelve', point: 'Phòng là room twelve.' },
        { id: 'q4', prompt: 'What is the fee?', span: 'forty pounds', accept: ['forty', '40'], match: 'includes', answer: 'forty pounds', point: 'Học phí là forty pounds.' },
      ],
    }),
    exam({
      paperId: 'sports-centre',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 2 · monologue · short answer',
      heading: 'A sports centre talk',
      note: 'Part 2: một người giới thiệu trung tâm. Đề tự viết.',
      script: [
        'Manager: Welcome to the Riverside Sports Centre.',
        'Manager: The pool is on level one and the gym is on level two.',
        'Manager: Beginner classes meet on Saturday morning.',
        'Manager: Please leave bags in the blue lockers and wear soft shoes.',
      ],
      questions: [
        { id: 'q1', prompt: 'Where is the pool?', span: 'level one', accept: ['one', '1', 'level one'], match: 'includes', answer: 'level one', point: 'Hồ bơi ở level one.' },
        { id: 'q2', prompt: 'Where is the gym?', span: 'level two', accept: ['two', '2', 'level two'], match: 'includes', answer: 'level two', point: 'Phòng gym ở level two.' },
        { id: 'q3', prompt: 'When do beginner classes meet?', span: 'Saturday morning', accept: ['saturday'], match: 'includes', answer: 'Saturday', point: 'Lớp người mới vào Saturday morning.' },
        { id: 'q4', prompt: 'What should people wear?', span: 'soft shoes', accept: ['soft shoes', 'shoes'], match: 'includes', answer: 'soft shoes', point: 'Cần wear soft shoes.' },
      ],
    }),
    exam({
      paperId: 'city-festival',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 2 · monologue · notes',
      heading: 'A city festival',
      note: 'Part 2: thông báo lễ hội. Đề tự viết.',
      script: [
        'Host: The river festival opens on Sunday at the old bridge.',
        'Host: Music starts at three o’clock and food stalls close at nine.',
        'Host: Families can collect a free map from the green tent.',
        'Host: Please do not bring glass bottles.',
      ],
      questions: [
        { id: 'q1', prompt: 'Which day does the festival open?', span: 'Sunday', accept: ['sunday'], answer: 'Sunday', point: 'Lễ hội mở vào Sunday.' },
        { id: 'q2', prompt: 'Where does it open?', span: 'old bridge', accept: ['old bridge', 'bridge'], match: 'includes', answer: 'old bridge', point: 'Địa điểm là the old bridge.' },
        { id: 'q3', prompt: 'What time does the music start?', span: 'three o’clock', accept: ['three', '3'], match: 'includes', answer: 'three', point: 'Nhạc bắt đầu lúc three o’clock.' },
        { id: 'q4', prompt: 'Where is the free map?', span: 'green tent', accept: ['green tent', 'green'], match: 'includes', answer: 'green tent', point: 'Bản đồ ở the green tent.' },
      ],
    }),
    exam({
      paperId: 'group-project',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 3 · discussion · matching',
      heading: 'A group project',
      note: 'Part 3: sinh viên chia việc. Chọn A, B hoặc C. Đề tự viết.',
      script: [
        'Ada: I will write the survey questions tonight.',
        'Ben: I can interview ten students, but I cannot draw the chart.',
        'Ada: Then I will draw the chart after the interviews.',
        'Cara: I will only check the references.',
      ],
      questions: [
        { id: 'q1', prompt: 'Who writes the survey? A Ada, B Ben, C Cara.', span: 'survey questions', accept: ['a', 'ada'], answer: 'A', point: 'Ada viết survey questions.' },
        { id: 'q2', prompt: 'Who interviews students? A Ada, B Ben, C Cara.', span: 'interview ten', accept: ['b', 'ben'], answer: 'B', point: 'Ben interview ten students.' },
        { id: 'q3', prompt: 'Who draws the chart? A Ada, B Ben, C Cara.', span: 'draw the chart', accept: ['a', 'ada'], answer: 'A', point: 'Ben không vẽ. Ada will draw the chart.' },
        { id: 'q4', prompt: 'Who checks the references? A Ada, B Ben, C Cara.', span: 'check the references', accept: ['c', 'cara'], answer: 'C', point: 'Cara will only check the references.' },
      ],
    }),
    exam({
      paperId: 'urban-trees',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 4 · lecture · sentence completion',
      heading: 'A lecture on urban trees',
      note: 'Part 4: bài giảng. Điền từ có trong bài. Đề tự viết.',
      script: [
        'Lecturer: Street trees can lower the summer temperature of a pavement.',
        'Lecturer: In one study, shaded stops were four degrees cooler at noon.',
        'Lecturer: The main cost was watering during the first three years.',
        'Lecturer: The lecture ends by asking cities to plant native species.',
      ],
      questions: [
        { id: 'q1', prompt: 'Trees can lower the summer ____ of a pavement.', span: 'temperature', accept: ['temperature'], answer: 'temperature', point: 'Câu mở nói lower the summer temperature.' },
        { id: 'q2', prompt: 'Shaded stops were ____ degrees cooler.', span: 'four degrees', accept: ['four', '4'], match: 'includes', answer: 'four', point: 'Mức giảm là four degrees.' },
        { id: 'q3', prompt: 'Watering mattered in the first ____ years.', span: 'three years', accept: ['three', '3'], match: 'includes', answer: 'three', point: 'Chi phí tưới trong first three years.' },
        { id: 'q4', prompt: 'Cities are asked to plant ____ species.', span: 'native species', accept: ['native'], match: 'includes', answer: 'native', point: 'Kết bài: plant native species.' },
      ],
    }),
    exam({
      paperId: 'map-library-layout',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 2 · monologue · map/plan labelling',
      heading: 'Central Library Floor Plan',
      note: 'Part 2 chuẩn IELTS: định vị sơ đồ tầng trệt thư viện dựa theo hướng đi từ Main Entrance. Đề tự viết.',
      script: [
        'Librarian: Welcome to the refurbished ground floor of Central Library, starting here at the south Main Entrance.',
        'Librarian: Directly opposite the entrance across the lobby is the Self-Service Return Desk.',
        'Librarian: If you turn left into the west wing, the Audio-Visual Studio is the first room past the stairs.',
        'Librarian: Over in the quiet east wing, just beyond the Courtyard Café, you will find the Rare Archives Room.',
      ],
      questions: [
        { id: 'q1', prompt: 'Which facility is directly opposite the Main Entrance?', span: 'Self-Service Return Desk', accept: ['self-service return desk', 'return desk'], match: 'includes', answer: 'Self-Service Return Desk', point: 'Đối diện trực tiếp lối vào chính là Self-Service Return Desk.' },
        { id: 'q2', prompt: 'Which wing contains the Audio-Visual Studio?', span: 'west wing', accept: ['west', 'west wing'], match: 'includes', answer: 'west wing', point: 'Rẽ trái vào west wing là tới Audio-Visual Studio.' },
        { id: 'q3', prompt: 'What landmark is right before the Audio-Visual Studio?', span: 'past the stairs', accept: ['stairs', 'the stairs'], match: 'includes', answer: 'the stairs', point: 'Phòng nằm ngay sau cầu thang (first room past the stairs).' },
        { id: 'q4', prompt: 'Which room lies beyond the Courtyard Café in the east wing?', span: 'Rare Archives Room', accept: ['rare archives room', 'rare archives', 'archives'], match: 'includes', answer: 'Rare Archives Room', point: 'Đi qua Courtyard Café ở cánh Đông là Rare Archives Room.' },
      ],
    }),
    exam({
      paperId: 'cycling-club-form',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 1 · conversation · form completion',
      heading: 'Harbour Cycling Club Membership',
      note: 'Part 1 chuẩn IELTS: luyện bắt phí hội viên, bẫy đổi lịch, tên đường và trang bị bắt buộc. Đề tự viết.',
      script: [
        'Secretary: Harbour Cycling Club. Let me note your details.',
        'Caller: I would like the weekend group package. Is it thirty-five pounds a year?',
        'Secretary: That was last season; from April the annual fee is forty-two pounds.',
        'Secretary: Our intermediate ride meets on Sunday at seven thirty outside Bridge Street Station.',
        'Secretary: A helmet and a rear red light are compulsory for every rider.',
      ],
      questions: [
        { id: 'q1', prompt: 'What is the current annual fee from April?', span: 'forty-two pounds', accept: ['42', 'forty-two', 'forty two', '42 pounds'], match: 'includes', answer: 'forty-two pounds', point: '35 pounds là mức cũ mùa trước; phí mới từ tháng Tư là 42 pounds.' },
        { id: 'q2', prompt: 'Which day does the intermediate ride meet?', span: 'Sunday', accept: ['sunday'], answer: 'Sunday', point: 'Nhóm trung cấp tập trung vào Sunday.' },
        { id: 'q3', prompt: 'Where do riders gather?', span: 'Bridge Street Station', accept: ['bridge street station', 'bridge street'], match: 'includes', answer: 'Bridge Street Station', point: 'Điểm hẹn là bên ngoài Bridge Street Station.' },
        { id: 'q4', prompt: 'Besides a helmet, what item is compulsory?', span: 'rear red light', accept: ['rear red light', 'red light', 'light'], match: 'includes', answer: 'rear red light', point: 'Bắt buộc có mũ bảo hiểm và đèn hậu đỏ (rear red light).' },
      ],
    }),
    exam({
      paperId: 'dissertation-mcq',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 3 · academic tutorial · multiple choice',
      heading: 'Dissertation Literature Review',
      note: 'Part 3 chuẩn IELTS: theo dõi sự đồng thuận giữa hai sinh viên và giảng viên hướng dẫn. Chọn A, B hoặc C. Đề tự viết.',
      script: [
        'Tutor: Have you narrowed down your dissertation scope on battery recycling?',
        'Hannah: I wanted to compare five European countries, though Liam noticed the census data is incomplete for two of them.',
        'Liam: So we agreed to focus deeply on two port cities instead, using municipal waste logs.',
        'Tutor: Wise choice. Just make sure you finish ethics clearance before contacting plant managers.',
      ],
      questions: [
        { id: 'q1', prompt: 'Why did they reject comparing five countries? A Too expensive · B Incomplete data · C Too few batteries', span: 'census data is incomplete', accept: ['b'], answer: 'B', point: 'Liam phát hiện dữ liệu thống kê ở hai nước bị thiếu (incomplete).' },
        { id: 'q2', prompt: 'What scope did Hannah and Liam agree on? A Two port cities · B Five capitals · C One island', span: 'two port cities', accept: ['a'], answer: 'A', point: 'Cả hai chốt tập trung sâu vào two port cities.' },
        { id: 'q3', prompt: 'What must they complete before contacting plant managers? A A budget audit · B Ethics clearance · C A slide deck', span: 'ethics clearance', accept: ['b'], answer: 'B', point: 'Giảng viên yêu cầu hoàn thành ethics clearance trước khi liên hệ.' },
      ],
    }),
    exam({
      paperId: 'lecture-monsoon-trade',
      skill: 'LISTENING',
      title: 'Listening',
      minutes: 30,
      format: 'Part 4 · academic lecture · note completion',
      heading: 'Monsoon Maritime Trade Networks',
      note: 'Part 4 chuẩn IELTS: bài giảng đại học, điền ONE WORD ONLY trích trực tiếp từ bài giảng. Đề tự viết.',
      script: [
        'Lecturer: Ancient Indian Ocean commerce depended on seasonal monsoon winds that reversed direction twice each year.',
        'Lecturer: Because organic cargoes such as pepper and silk decay quickly, archaeologists trace ancient routes mainly through pottery shards.',
        'Lecturer: Coastal ports also functioned as centres of astronomy where captains exchanged star charts and compass readings.',
      ],
      questions: [
        { id: 'q1', prompt: 'Two-way voyages relied on reversing seasonal ____ winds.', span: 'monsoon winds', accept: ['monsoon'], answer: 'monsoon', point: 'Gió mùa đảo chiều theo mùa là monsoon winds.' },
        { id: 'q2', prompt: 'Archaeologists track maritime routes chiefly via durable ____ shards.', span: 'pottery shards', accept: ['pottery'], answer: 'pottery', point: 'Gia vị và lụa phân hủy nhanh, còn mảnh gốm (pottery shards) tồn tại lâu dài.' },
        { id: 'q3', prompt: 'Captains met in ports to exchange star ____ and compass readings.', span: 'star charts', accept: ['charts'], answer: 'charts', point: 'Các thuyền trưởng trao đổi bản đồ sao (star charts).' },
      ],
    }),
  ],
  READING: [
    exam({
      paperId: 'matching-researchers-nudges',
      skill: 'READING',
      title: 'Reading',
      minutes: 60,
      format: 'Matching Features (Researchers A–C)',
      heading: 'Choice Architecture & Policy Nudges',
      note: 'Dạng Matching Features chuẩn IELTS Academic Passage 3: nối nhận định với đúng chuyên gia A, B hoặc C. Đề tự viết.',
      paragraphs: [
        'Dr Elena Vance argues that automatic pension enrolment succeeds mainly because pre-set defaults bypass paperwork fatigue while preserving an easy opt-out.',
        'By contrast, Professor Tariq Mansour warns that governments often overstate small behavioural nudges, using them to delay harder structural rules such as carbon pricing.',
        'Sociologist Mei-Ling Cho notes in field trials that transparent disclosure—telling citizens why a default was chosen—rarely weakens the nudge and increases public trust.',
      ],
      questions: [
        { id: 'q1', prompt: 'Who warns that light-touch nudges may delay deeper structural reforms? A Dr Vance · B Prof Mansour · C Mei-Ling Cho', span: 'delay harder structural rules', accept: ['b'], answer: 'B', point: 'Professor Tariq Mansour cảnh báo chính phủ dùng nudge để trì hoãn cải cách cấu trúc.' },
        { id: 'q2', prompt: 'Who found that openly explaining defaults boosts public trust? A Dr Vance · B Prof Mansour · C Mei-Ling Cho', span: 'increases public trust', accept: ['c'], answer: 'C', point: 'Mei-Ling Cho chỉ ra việc công khai lý do mặc định giúp tăng niềm tin công chúng.' },
        { id: 'q3', prompt: 'Who links automatic pension enrolment to overcoming paperwork fatigue? A Dr Vance · B Prof Mansour · C Mei-Ling Cho', span: 'bypass paperwork fatigue', accept: ['a'], answer: 'A', point: 'Dr Elena Vance giải thích mặc định giúp vượt qua sự ngại làm thủ tục.' },
      ],
    }),
    exam({
      paperId: 'tfng-venetian-glass',
      skill: 'READING',
      title: 'Reading',
      minutes: 60,
      format: 'True / False / Not Given',
      heading: 'Murano Glass & Early Optical Lenses',
      note: 'Dạng True/False/Not Given chuẩn IELTS Academic: đối chiếu chặt bằng chứng, tránh suy diễn ngoài bài. Đề tự viết.',
      paragraphs: [
        'In 1291, Venice moved all glass furnaces to the island of Murano to lower fire hazards among timber houses and to keep guild formulas secret.',
        'During the fifteenth century, Angelo Barovier produced clear cristallo glass by washing Levantine plant ash and adding manganese oxide to counter green iron tints.',
        'Clear, bubble-free glass later enabled Italian and Dutch lens makers to craft microscopes and refracting telescopes.',
      ],
      questions: [
        { id: 'q1', prompt: 'Fire prevention was one reason Venice moved kilns to Murano. TRUE, FALSE, or NOT GIVEN?', span: 'lower fire hazards', accept: ['true'], answer: 'TRUE', point: 'Đoạn 1 nêu rõ hai lý do: giảm nguy cơ cháy nổ và bảo mật công thức.' },
        { id: 'q2', prompt: 'Manganese oxide was added to give cristallo glass a green colour. TRUE, FALSE, or NOT GIVEN?', span: 'counter green iron tints', accept: ['false'], answer: 'FALSE', point: 'Trái ngược trực tiếp: manganese được thêm để KHỬ sắc xanh do tạp chất sắt.' },
        { id: 'q3', prompt: 'Angelo Barovier personally invented the first Dutch telescope. TRUE, FALSE, or NOT GIVEN?', span: null, accept: ['not given'], answer: 'NOT GIVEN', point: 'Đoạn chỉ nói thủy tinh trong giúp thợ mài kính sau này chế tạo kính viễn vọng, không khẳng định hay phủ nhận Barovier chế tạo.' },
      ],
    }),
    exam({
      paperId: 'short-answer-pollinators',
      skill: 'READING',
      title: 'Reading',
      minutes: 60,
      format: 'Short-answer questions (NO MORE THAN THREE WORDS)',
      heading: 'Urban Wildflower Corridors',
      note: 'Dạng Short-Answer chuẩn IELTS Academic: trả lời tối đa 3 từ trích chính xác từ đoạn đọc. Đề tự viết.',
      paragraphs: [
        'Closely mown city turfgrass acts as a nutritional desert for wild bees because plants seldom bloom long enough to yield nectar.',
        'A four-city study showed that replacing one-third of mown grass with perennial wildflowers increased bee diversity by forty percent while cutting municipal groundskeeping costs by a quarter.',
        'Mowing a neat border beside wildflower plots provides what ecologists call cues to care, helping residents see meadows as intentional stewardship.',
      ],
      questions: [
        { id: 'q1', prompt: 'What do plants in closely mown lawns seldom bloom long enough to yield?', span: 'yield nectar', accept: ['nectar'], answer: 'nectar', point: 'Cỏ cắt sát liên tục khiến hoa không kịp nở tạo mật hoa (nectar).' },
        { id: 'q2', prompt: 'By what fraction did councils cut groundskeeping costs?', span: 'a quarter', accept: ['a quarter', 'quarter', 'one quarter'], match: 'includes', answer: 'a quarter', point: 'Chi phí bảo dưỡng giảm một phần tư (a quarter).' },
        { id: 'q3', prompt: 'What three-word concept describes neat borders that signal intentional care? (NO MORE THAN THREE WORDS)', span: 'cues to care', accept: ['cues to care'], answer: 'cues to care', point: 'Thuật ngữ sinh thái học trong bài là cues to care.' },
      ],
    }),
    exam({
      paperId: 'matching-headings-roofs',
      skill: 'READING',
      title: 'Reading',
      minutes: 60,
      format: 'Matching Headings (A–C)',
      heading: 'Urban Cool Roofs & Street Shade',
      note: 'Dạng Matching Headings chuẩn IELTS Academic: chọn tiêu đề A, B hoặc C khớp ý chính cả đoạn. Đề tự viết.',
      paragraphs: [
        'Paragraph 1: Downtown districts often remain four to six degrees warmer than surrounding countryside at night because dark asphalt and concrete store daytime solar heat and release it slowly after dusk.',
        'Paragraph 2: Warehouse trials in Melbourne showed that high-reflectance roof coatings lowered peak attic temperatures by 4.5 degrees Celsius and cut afternoon cooling electricity use by nearly one fifth.',
        'Paragraph 3: However, rooftop coatings alone cool upper storeys far more than street-level pavements, and in cold high-latitude cities they can slightly raise winter heating demand unless combined with deciduous street trees.',
      ],
      questions: [
        { id: 'q1', prompt: 'Paragraph 1 matches which heading? A Measurable energy savings from reflective roofs · B Why city centres retain heat overnight · C Limitations of rooftop cooling alone', span: 'release it slowly after dusk', accept: ['b'], answer: 'B', point: 'Đoạn 1 giải thích cơ chế vật liệu hấp thụ và nhả nhiệt ban đêm ở trung tâm thành phố.' },
        { id: 'q2', prompt: 'Paragraph 2 matches which heading? A Measurable energy savings from reflective roofs · B Why city centres retain heat overnight · C Limitations of rooftop cooling alone', span: 'cut afternoon cooling electricity', accept: ['a'], answer: 'A', point: 'Đoạn 2 nêu kết quả thực nghiệm giảm 4.5°C và tiết kiệm gần 1/5 điện làm mát.' },
        { id: 'q3', prompt: 'Paragraph 3 matches which heading? A Measurable energy savings from reflective roofs · B Funding municipal tree programmes · C Limitations of rooftop cooling alone', span: 'However, rooftop coatings alone', accept: ['c'], answer: 'C', point: 'Đoạn 3 chuyển hướng bằng However để chỉ rõ hai giới hạn khi dùng mái phản xạ đơn lẻ.' },
      ],
    }),
    exam({
      paperId: 'summary-marine-sound',
      skill: 'READING',
      title: 'Reading',
      minutes: 60,
      format: 'Summary completion (ONE WORD ONLY)',
      heading: 'Underwater Shipping Noise',
      note: 'Dạng Summary Completion (ONE WORD ONLY) chuẩn IELTS Academic: trích đúng 1 từ từ đoạn đọc. Đề tự viết.',
      paragraphs: [
        'Because sunlight fades within two hundred metres of the ocean surface, baleen whales rely on low-frequency sound to communicate across entire basins.',
        'Commercial cargo vessels generate low-frequency noise mainly through propeller cavitation—the rapid collapse of tiny vapour bubbles. Naval engineers found that reshaping propeller blades and slowing cruising speed by ten percent can halve underwater noise while saving fuel.',
      ],
      questions: [
        { id: 'q1', prompt: 'Whales depend on low-frequency ____ because light cannot travel far underwater.', span: 'low-frequency sound', accept: ['sound'], answer: 'sound', point: 'Từ đứng sau low-frequency trong đoạn 1 là sound.' },
        { id: 'q2', prompt: 'Ship noise is largely caused by vapour bubbles collapsing during propeller ____.', span: 'propeller cavitation', accept: ['cavitation'], answer: 'cavitation', point: 'Hiện tượng vỡ bọt khí chân vịt được gọi là cavitation.' },
        { id: 'q3', prompt: 'Redesigning blades and reducing cruising speed also lowers ____ consumption.', span: 'saving fuel', accept: ['fuel'], answer: 'fuel', point: 'Tiết kiệm nhiên liệu (saving fuel → fuel consumption).' },
      ],
    }),
    exam({
      paperId: 'library-hours',
      skill: 'READING',
      title: 'Reading',
      minutes: 60,
      format: 'Yes / No / Not Given',
      heading: 'Should the library stay open later?',
      note: 'Dạng nhận định của người viết: Yes, No hoặc Not Given. Đề tự viết.',
      paragraphs: [
        'The writer argues that a campus library should close at midnight on weeknights. She claims later hours help students who work in the evening.',
        'She does not accept the view that later hours waste electricity. She says motion lights already cut the cost.',
        'The article never states whether weekend hours should change.',
      ],
      questions: [
        { id: 'q1', prompt: 'The writer supports midnight closing on weeknights. YES, NO, or NOT GIVEN?', span: 'close at midnight', accept: ['yes'], answer: 'YES', point: 'Người viết cho rằng thư viện nên đóng lúc midnight.' },
        { id: 'q2', prompt: 'The writer believes later hours waste electricity. YES, NO, or NOT GIVEN?', span: 'does not accept', accept: ['no'], answer: 'NO', point: 'Bà không chấp nhận ý đèn bị lãng phí.' },
        { id: 'q3', prompt: 'The writer says motion lights reduce cost. YES, NO, or NOT GIVEN?', span: 'motion lights', accept: ['yes'], answer: 'YES', point: 'Bà nói motion lights already cut the cost.' },
        { id: 'q4', prompt: 'The writer wants shorter weekend hours. YES, NO, or NOT GIVEN?', span: null, accept: ['not given'], answer: 'NOT GIVEN', point: 'Bài không nói giờ cuối tuần. Không được suy ra.' },
      ],
    }),
    exam({
      paperId: 'sentence-lab',
      skill: 'READING',
      title: 'Reading',
      minutes: 60,
      format: 'Sentence completion',
      heading: 'A student lab notebook',
      note: 'Dạng điền từ lấy từ bài. Không đổi dạng từ. Đề tự viết.',
      paragraphs: [
        'The lab notebook says each pair must label the sample before heating it. Unlabelled samples are stored in the red tray.',
        'Students record the temperature in the blue column and the time in the green column.',
      ],
      questions: [
        { id: 'q1', prompt: 'Samples must be labelled before ____.', span: 'before heating', accept: ['heating'], match: 'includes', answer: 'heating', point: 'Thứ tự là label before heating.' },
        { id: 'q2', prompt: 'Unlabelled samples go in the ____ tray.', span: 'red tray', accept: ['red'], match: 'includes', answer: 'red', point: 'Khay dành cho mẫu không nhãn là red tray.' },
        { id: 'q3', prompt: 'Temperature is written in the ____ column.', span: 'blue column', accept: ['blue'], match: 'includes', answer: 'blue', point: 'Nhiệt độ nằm ở blue column.' },
        { id: 'q4', prompt: 'Time is written in the ____ column.', span: 'green column', accept: ['green'], match: 'includes', answer: 'green', point: 'Thời gian nằm ở green column.' },
      ],
    }),
    exam({
      paperId: 'mcq-shuttle',
      skill: 'READING',
      title: 'Reading',
      minutes: 60,
      format: 'Multiple choice',
      heading: 'The evening shuttle',
      note: 'Dạng trắc nghiệm một đáp án. Đề tự viết.',
      paragraphs: [
        'The evening shuttle leaves the north stop at 18:10 and reaches the station at 18:40. It does not stop at the market.',
        'Riders may bring one small bag. Bicycles are not allowed on this service.',
      ],
      questions: [
        { id: 'q1', prompt: 'The shuttle leaves at A 18:10, B 18:40, C the market.', span: '18:10', accept: ['a', '18:10'], answer: 'A', point: 'Giờ đi là 18:10. 18:40 là giờ đến.' },
        { id: 'q2', prompt: 'The shuttle reaches the station at A 18:10, B 18:40, C the market.', span: '18:40', accept: ['b', '18:40'], answer: 'B', point: 'Giờ đến bến là 18:40.' },
        { id: 'q3', prompt: 'The shuttle stops at the market. A True, B False.', span: 'does not stop', accept: ['b', 'false'], answer: 'B', point: 'Bài nói does not stop at the market.' },
        { id: 'q4', prompt: 'Riders may bring A a bicycle, B one small bag.', span: 'one small bag', accept: ['b', 'one small bag', 'bag'], answer: 'B', point: 'Được mang one small bag. Xe đạp không được phép.' },
      ],
    }),
  ],
  WRITING: [
    exam({
      paperId: 'task1-commute',
      skill: 'WRITING',
      title: 'Writing',
      minutes: 20,
      format: 'Academic Task 1 · chart',
      heading: 'Writing Task 1',
      note: 'Task 1: mô tả số liệu. Viết ít nhất 150 từ trong bài thật; bài luyện này chấp nhận từ 80 từ nếu đã nêu xu hướng. Đề tự viết.',
      prompt: 'The table shows student trips per week in a small college. Bus trips rose from 40 to 65. Bicycle trips fell from 30 to 18. Describe the main change in your own words.',
      questions: [
        {
          id: 'essay',
          prompt: 'The table shows student trips per week in a small college. Bus trips rose from 40 to 65. Bicycle trips fell from 30 to 18. Describe the main change in your own words.',
          long: true,
          grade: gradeChart,
        },
      ],
    }),
    exam({
      paperId: 'task1-letter',
      skill: 'WRITING',
      title: 'Writing',
      minutes: 20,
      format: 'General Training Task 1 · letter',
      heading: 'Writing Task 1 letter',
      note: 'Dạng thư General Training, để luyện song song với Academic. Đề tự viết.',
      prompt: 'You study in a shared flat. The heater has been broken for a week. Write a letter to the manager to explain the problem and request a repair.',
      questions: [
        {
          id: 'essay',
          prompt: 'You study in a shared flat. The heater has been broken for a week. Write a letter to the manager to explain the problem and request a repair.',
          long: true,
          grade: gradeLetter,
        },
      ],
    }),
    exam({
      paperId: 'task1-process-rainwater',
      skill: 'WRITING',
      title: 'Writing',
      minutes: 20,
      format: 'Process Diagram · Task 1',
      heading: 'Rainwater Filtration Process',
      note: 'Academic Task 1 dạng quy trình (Process): nhớ viết Overview nêu tổng số bước (6 giai đoạn) và dùng câu bị động + từ nối trình tự. Đề tự viết.',
      prompt: 'The diagram shows a six-stage municipal rainwater harvesting process: (1) roof gutter collection, (2) leaf-screen filter, (3) underground settling tank, (4) sand-and-carbon filter, (5) UV disinfection unit, and (6) household non-drinking supply. Summarise the main stages in at least 150 words.',
      questions: [
        {
          id: 'essay',
          prompt: 'Summarise the six-stage rainwater harvesting and filtration process, highlighting the overview and sequence of stages.',
          long: true,
          grade(value) {
            const text = fold(value)
            const count = words(value)
            const hasOverview = /overall|six stages|six-stage|begins with|starts with/.test(text)
            const hasPassive = /is collected|are filtered|is stored|passes through|is treated|disinfected/.test(text)
            const correct = count >= 120 && hasOverview && hasPassive
            return {
              correct,
              span: 'six-stage',
              written: `${count} từ`,
              answer: 'Overview + câu bị động mô tả quy trình',
              note: correct
                ? 'Bài viết đã có Overview tổng quát và cấu trúc bị động chuẩn Process Task 1.'
                : `Bài có ${count} từ. ${hasOverview ? '' : 'Cần thêm câu Overview (Overall, the process consists of six stages...). '}${hasPassive ? '' : 'Hãy dùng thì hiện tại bị động (is collected, is filtered...). '}`,
            }
          },
        },
      ],
    }),
    exam({
      paperId: 'task2-congestion-charge',
      skill: 'WRITING',
      title: 'Writing',
      minutes: 40,
      format: 'Academic Task 2 · agree or disagree',
      heading: 'Writing Task 2 · Urban Congestion Pricing',
      note: 'Academic Task 2 dạng Opinion (Agree/Disagree): giữ lập trường rõ ràng từ mở bài đến kết bài, tối thiểu 250 từ. Đề tự viết.',
      prompt: 'Charging private cars a daily fee to enter city centres during rush hours is the most effective way to reduce traffic congestion and pollution. To what extent do you agree or disagree?',
      questions: [
        {
          id: 'essay',
          prompt: 'Charging private cars a daily fee to enter city centres during rush hours is the most effective way to reduce traffic congestion and pollution. To what extent do you agree or disagree?',
          long: true,
          grade(value) {
            const text = fold(value)
            const count = words(value)
            const hasStance = /agree|disagree|believe|argue|effective|alternative|public transport/.test(text)
            const hasReasoning = /because|therefore|consequently|for instance|for example|whereas|although/.test(text)
            const correct = count >= 200 && hasStance && hasReasoning
            return {
              correct,
              span: 'To what extent do you agree or disagree',
              written: `${count} từ`,
              answer: 'Lập trường rõ ràng + lập luận phát triển ≥ 250 từ',
              note: correct
                ? 'Bài viết thể hiện rõ mức độ đồng tình và có từ nối lập luận/ví dụ.'
                : `Bài có ${count} từ (chuẩn thi thật ≥ 250 từ). Hãy nêu rõ mức độ đồng tình ngay mở bài và phát triển ví dụ thực tế (vd: hệ thống tàu điện/xe buýt đi kèm).`,
            }
          },
        },
      ],
    }),
    exam({
      paperId: 'task1-cycle-salmon',
      skill: 'WRITING',
      title: 'Writing',
      minutes: 20,
      format: 'Natural Life Cycle · Task 1',
      heading: 'Life Cycle of the Atlantic Salmon',
      note: 'Dạng quy trình tự nhiên kinh điển của IELTS Academic Task 1: dùng thì hiện tại đơn chủ động/bị động linh hoạt và nêu rõ sự chuyển đổi môi trường nước ngọt ↔ nước mặn. Đề tự viết.',
      prompt: 'The diagram shows the five-stage life cycle of the Atlantic salmon: (1) eggs beneath pebbles in upper freshwater streams (5–6 months), (2) fry in slow river pools, (3) smolt (12–15 cm) migrating to estuaries, (4) adult salmon growing in open ocean for 2–4 years (70–76 cm), and (5) spawning upstream in natal rivers. Summarise the main stages in at least 150 words.',
      questions: [
        {
          id: 'essay',
          prompt: 'Summarise the five-stage natural life cycle of the Atlantic salmon, including an overview of its habitats and growth stages.',
          long: true,
          grade(value) {
            const text = fold(value)
            const count = words(value)
            const hasOverview = /overall|five stages|cycle|freshwater|ocean|sea/.test(text)
            const hasStages = /fry|smolt/.test(text) && /adult|spawn/.test(text)
            const correct = count >= 120 && hasOverview && hasStages
            return {
              correct,
              span: 'five-stage life cycle',
              written: `${count} từ`,
              answer: 'Overview vòng đời + đủ giai đoạn fry/smolt/adult',
              note: correct
                ? 'Bài đã có Overview vòng đời và chuyển tiếp đủ các giai đoạn phát triển chính.'
                : `Bài có ${count} từ. Hãy thêm câu Overview (Overall, the salmon completes a five-stage cyclical migration between freshwater rivers and the open ocean) và nhắc rõ các giai đoạn fry, smolt, adult.`,
            }
          },
        },
      ],
    }),
    exam({
      paperId: 'task2-two-part-housing',
      skill: 'WRITING',
      title: 'Writing',
      minutes: 40,
      format: 'Two-Part Question · Task 2',
      heading: 'Delayed Homeownership in Major Cities',
      note: 'Dạng Two-Part Question chuẩn IELTS Academic Task 2: nhớ trả lời cân xứng CẢ HAI câu hỏi (Body 1: nguyên nhân; Body 2: tác động tích cực hay tiêu cực). Đề tự viết.',
      prompt: 'In many major cities, young adults are buying their first home much later than previous generations or renting long-term. Why is this happening, and is it a positive or negative development?',
      questions: [
        {
          id: 'essay',
          prompt: 'In many major cities, young adults are buying their first home much later than previous generations or renting long-term. Why is this happening, and is it a positive or negative development?',
          long: true,
          grade(value) {
            const text = fold(value)
            const count = words(value)
            const hasCauses = /price|cost|income|salary|mortgage|deposit|afford/.test(text)
            const hasEval = /positive|negative|benefit|drawback|mobility|security|stability/.test(text)
            const correct = count >= 200 && hasCauses && hasEval
            return {
              correct,
              span: 'Why is this happening, and is it a positive or negative development',
              written: `${count} từ`,
              answer: 'Trả lời đủ 2 vế (Nguyên nhân + Đánh giá tích/tiêu cực)',
              note: correct
                ? 'Bài đã giải quyết đủ cả nguyên nhân lẫn đánh giá tích cực/tiêu cực.'
                : `Bài có ${count} từ. ${hasCauses ? '' : 'Cần nêu nguyên nhân kinh tế (giá nhà, tiền đặt cọc, thu nhập). '}${hasEval ? '' : 'Cần trả lời rõ vế thứ hai: đây là xu hướng tích cực hay tiêu cực.'}`,
            }
          },
        },
      ],
    }),
  ],
  SPEAKING: [
    exam({
      paperId: 'part1-study',
      skill: 'SPEAKING',
      title: 'Speaking',
      minutes: 5,
      format: 'Part 1 · interview',
      heading: 'Speaking Part 1',
      note: 'Part 1: câu hỏi quen thuộc. Ghi âm trực tiếp để nhận điểm ước lượng cục bộ. Đề tự viết.',
      prompt: 'Answer in a few sentences. Topics: home, study, and free time.',
      questions: [
        { id: 'q1', prompt: 'Where do you study at the moment?', long: true, grade: gradeTalk(8) },
        { id: 'q2', prompt: 'What do you enjoy doing after class?', long: true, grade: gradeTalk(8) },
        { id: 'q3', prompt: 'Do you prefer mornings or evenings for study?', long: true, grade: gradeTalk(8) },
      ],
    }),
    exam({
      paperId: 'part3-cities',
      skill: 'SPEAKING',
      title: 'Speaking',
      minutes: 5,
      format: 'Part 3 · discussion',
      heading: 'Speaking Part 3',
      note: 'Part 3: câu hỏi rộng hơn cue card. Nêu lý do, không chỉ một từ. Đề tự viết.',
      prompt: 'Discuss study habits and city life. Give a reason, not only a yes or no.',
      questions: [
        { id: 'q1', prompt: 'Why do some students prefer to study in public libraries?', long: true, grade: gradeTalk(20) },
        { id: 'q2', prompt: 'Should cities keep more quiet study spaces? Why?', long: true, grade: gradeTalk(20) },
      ],
    }),
    talkSet('part1-hometown', 'Part 1 · interview', 'Hometown', 'Part 1 về nơi ở. Trả lời bằng vài câu. Đề tự viết.', [
      'Do you live in a house or a flat?',
      'What do you like about your neighbourhood?',
      'Would you like to live in another city later?',
    ], 8),
    talkSet('part1-food', 'Part 1 · interview', 'Food', 'Part 1 về ăn uống. Đề tự viết.', [
      'What did you eat for breakfast today?',
      'Do you prefer eating at home or in a cafe?',
      'Is there a dish you want to learn to cook?',
    ], 8),
    talkSet('part1-technology', 'Part 1 · interview', 'Technology', 'Part 1 về công nghệ hằng ngày. Đề tự viết.', [
      'How often do you use a phone for study?',
      'Do you prefer reading on paper or on a screen?',
      'Is there an app you could stop using?',
    ], 8),
    talkSet('part1-music', 'Part 1 · interview', 'Music', 'Part 1 về âm nhạc. Đề tự viết.', [
      'Do you listen to music while you study?',
      'Which kind of music do you play most often?',
      'Have you ever learned a musical instrument?',
    ], 8),
    talkSet('part1-transport', 'Part 1 · interview', 'Transport', 'Part 1 về đi lại. Đề tự viết.', [
      'How do you travel to your class or work?',
      'Do you like travelling by bus?',
      'Is there a journey you make every week?',
    ], 8),
    talkSet('part2-quiet-place', 'Part 2 · long turn', 'A quiet place', 'Part 2: 1 phút chuẩn bị và nói 1–2 phút. Đề tự viết.', [
      'Describe a quiet place you like. You should say: where it is, why it is quiet, what you do there, and explain why it helps you focus.',
    ], 40),
    talkSet('part2-skill', 'Part 2 · long turn', 'A skill you learned', 'Part 2: 1 phút chuẩn bị và nói 1–2 phút. Đề tự viết.', [
      'Describe a skill you taught yourself. You should say: what it was, when you started learning it, how you practised it, and explain why the result mattered to you.',
    ], 40),
    talkSet('part2-app', 'Part 2 · long turn', 'A useful app', 'Part 2: 1 phút chuẩn bị và nói 1–2 phút. Đề tự viết.', [
      'Describe an app you use often. You should say: what it is, how long you have used it, what tasks it helps with, and explain why it changed a daily habit.',
    ], 40),
    talkSet('part2-teacher', 'Part 2 · long turn', 'A teacher you remember', 'Part 2: 1 phút chuẩn bị và nói 1–2 phút. Đề tự viết.', [
      'Describe a teacher you remember well. You should say: who they were, what subject they taught, how they encouraged you, and explain why you still remember them.',
    ], 40),
    talkSet('part2-meal', 'Part 2 · long turn', 'A meal for someone', 'Part 2: 1 phút chuẩn bị và nói 1–2 phút. Đề tự viết.', [
      'Describe a meal you made for someone special. You should say: what dish you cooked, who you prepared it for, how you learned the recipe, and explain how they reacted.',
    ], 40),
    talkSet('part3-learning', 'Part 3 · discussion', 'Learning alone', 'Part 3: bàn về tự học. Cần lý do, không chỉ yes hoặc no. Đề tự viết.', [
      'Why do some people learn a skill alone instead of in a class?',
      'Is a teacher still necessary when lessons are online?',
    ], 20),
    talkSet('part3-technology', 'Part 3 · discussion', 'Screens and study', 'Part 3: bàn về màn hình và việc học. Đề tự viết.', [
      'Do phones help students or distract them more?',
      'Should schools limit phone use during lessons?',
    ], 20),
    talkSet('part3-food', 'Part 3 · discussion', 'Food and cities', 'Part 3: bàn về ăn uống ở thành phố. Đề tự viết.', [
      'Why do many people eat outside the home during the week?',
      'Should cities support cheaper healthy food?',
    ], 20),
    exam({
      paperId: 'full-study-interview',
      skill: 'SPEAKING',
      title: 'Speaking',
      minutes: 14,
      format: 'Full speaking · Parts 1–3',
      heading: 'Study interview',
      note: 'Cả ba phần, Part 3 đi tiếp chủ đề nơi học của Part 2. Én là giám khảo trên màn hình, không phải người chấm thi thật. Đề tự viết.',
      prompt: 'Where do you usually study?',
      questions: [
        { id: 'q1', part: 'PART_1', prompt: 'Where do you usually study?', long: true, grade: gradeTalk(8) },
        { id: 'q2', part: 'PART_1', prompt: 'Do you study better in the morning or at night?', long: true, grade: gradeTalk(8) },
        { id: 'q3', part: 'PART_2', prompt: 'Describe a quiet place where you like to study. You should say: where it is, how often you go there, what you do there, and explain why it helps you focus.', long: true, grade: gradeTalk(40) },
        { id: 'q4', part: 'PART_3', prompt: 'Why do some students prefer public libraries to studying at home?', long: true, grade: gradeTalk(20) },
        { id: 'q5', part: 'PART_3', prompt: 'Should cities provide more quiet study spaces? Why?', long: true, grade: gradeTalk(20) },
      ],
    }),
    exam({
      paperId: 'full-technology-interview',
      skill: 'SPEAKING',
      title: 'Speaking',
      minutes: 14,
      format: 'Full speaking · Parts 1–3',
      heading: 'Technology & Critical Thinking Interview',
      note: 'Bài thi đầy đủ 3 phần nối tiếp chủ đề Công nghệ & Tư duy độc lập. Ghi âm trực tiếp và nhận điểm ước lượng cục bộ.',
      prompt: 'Which digital app helps you organise your day?',
      questions: [
        { id: 'q1', part: 'PART_1', prompt: 'Which digital app or tool helps you organise your daily tasks?', long: true, grade: gradeTalk(10) },
        { id: 'q2', part: 'PART_1', prompt: 'Do you prefer reading long articles on paper or on a digital screen? Why?', long: true, grade: gradeTalk(10) },
        { id: 'q3', part: 'PART_2', prompt: 'Describe a piece of technology (not a smartphone) that made your study or work easier. You should say: what it is, when you started using it, how it changed your routine, and explain why you would recommend it.', long: true, grade: gradeTalk(45) },
        { id: 'q4', part: 'PART_3', prompt: 'In what ways can over-reliance on automated tools weaken students’ critical thinking?', long: true, grade: gradeTalk(25) },
        { id: 'q5', part: 'PART_3', prompt: 'Should universities restrict laptops and tablets during seminar discussions? Why or why not?', long: true, grade: gradeTalk(25) },
      ],
    }),
    exam({
      paperId: 'full-health-interview',
      skill: 'SPEAKING',
      title: 'Speaking',
      minutes: 14,
      format: 'Full speaking · Parts 1–3',
      heading: 'Health & Active Lifestyle Interview',
      note: 'Bài thi nói đầy đủ 3 phần nối tiếp chủ đề Sức khỏe & Thói quen vận động. Ghi âm trực tiếp và chấm cục bộ.',
      prompt: 'What physical exercise do you do regularly?',
      questions: [
        { id: 'q1', part: 'PART_1', prompt: 'What kind of physical exercise or sport do you do regularly to stay healthy?', long: true, grade: gradeTalk(10) },
        { id: 'q2', part: 'PART_1', prompt: 'Did you enjoy sports classes when you were at school?', long: true, grade: gradeTalk(10) },
        { id: 'q3', part: 'PART_2', prompt: 'Describe a healthy daily habit you adopted recently. You should say: what the habit is, what motivated you to start, how you maintained consistency, and explain how it improved your energy or mood.', long: true, grade: gradeTalk(45) },
        { id: 'q4', part: 'PART_3', prompt: 'Should public health campaigns focus more on educating individuals or on improving urban walking and cycling infrastructure?', long: true, grade: gradeTalk(25) },
        { id: 'q5', part: 'PART_3', prompt: 'Why do many adults struggle to maintain regular exercise despite knowing its health benefits?', long: true, grade: gradeTalk(25) },
      ],
    }),
    exam({
      paperId: 'full-career-interview',
      skill: 'SPEAKING',
      title: 'Speaking',
      minutes: 14,
      format: 'Full speaking · Parts 1–3',
      heading: 'Work, Skills & Future Careers Interview',
      note: 'Bài thi nói đầy đủ 3 phần nối tiếp chủ đề Nghề nghiệp & Kỹ năng tương lai. Ghi âm trực tiếp và chấm cục bộ.',
      prompt: 'What kind of work environment helps you stay productive?',
      questions: [
        { id: 'q1', part: 'PART_1', prompt: 'What kind of work or study environment helps you stay most productive?', long: true, grade: gradeTalk(10) },
        { id: 'q2', part: 'PART_1', prompt: 'Do you prefer collaborating in a team or completing complex tasks independently?', long: true, grade: gradeTalk(10) },
        { id: 'q3', part: 'PART_2', prompt: 'Describe a job or profession you find admirable. You should say: what the job involves, what skills or qualities it requires, how you learned about it, and explain why you respect people who do this work.', long: true, grade: gradeTalk(45) },
        { id: 'q4', part: 'PART_3', prompt: 'Which human capabilities are most likely to remain valuable as routine workplace tasks become automated?', long: true, grade: gradeTalk(25) },
        { id: 'q5', part: 'PART_3', prompt: 'Should universities prioritise practical vocational training over broad theoretical education?', long: true, grade: gradeTalk(25) },
      ],
    }),
  ],
}

export const BANK_NOTE = 'Kho đề tự viết theo dạng IELTS Academic công khai. Không phải đề thi chính thức và không chép tài liệu có bản quyền.'
