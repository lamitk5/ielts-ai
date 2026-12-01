export const practiceFixtures = {
  reading: {
    name: 'Reading',
    description: 'Synthetic practice set · luyện xác định ý chính và chi tiết.',
    setId: 'reading-foundation-01',
    passage: {
      title: 'Learning Through Spaced Practice',
      paragraphs: [
        { id: 'reading-foundation-01-p1', text: 'Researchers tested spaced retrieval practice with students. Instead of replacing teachers or reducing reading, the method asked learners to revisit key ideas at intervals. Its main purpose was to improve recall.' },
        { id: 'reading-foundation-01-p2', text: 'After two weeks, researchers compared written summaries. Participants who used spaced retrieval produced more accurate summaries than those who reread the text only once.' },
      ],
    },
    questions: [
      { id: 'reading-q1', prompt: 'The passage describes a new study method. What is its main purpose?', options: ['To replace teachers', 'To improve recall', 'To reduce reading', 'To test speed'] },
      { id: 'reading-q2', prompt: 'Which result did the researchers observe?', options: ['More accurate summaries', 'Longer exams', 'Fewer participants', 'Higher costs'] },
    ],
  },
  listening: {
    name: 'Listening',
    description: 'Synthetic practice set · câu hỏi luyện tập với audio chưa được cấu hình.',
    setId: 'listening-foundation-01',
    passage: {
      title: 'Library Orientation — Opening Hours & Room Booking',
      paragraphs: [
        { id: 'listening-foundation-01-p1', text: 'Librarian: Good morning and welcome to the campus library desk. From Monday to Friday, the main reading hall opens at 8:00, although the front cafe starts serving half an hour earlier at 7:30.' },
        { id: 'listening-foundation-01-p2', text: 'Student: Thanks! We booked a quiet seminar room for our first-year study group. Librarian: Let me check the timetable — Room 4 is under maintenance today, so Room 6 is reserved for your group on the second floor.' },
      ],
    },
    questions: [
      { id: 'listening-q1', prompt: 'What time does the library open?', options: ['7:30', '8:00', '8:30', '9:00'] },
      { id: 'listening-q2', prompt: 'Which room is reserved?', options: ['Room 2', 'Room 4', 'Room 6', 'Room 8'] },
    ],
  },
}
