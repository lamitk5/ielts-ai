import { describe, expect, it } from 'vitest'
import { BANK_EXAMS, matchesIncludes } from '../features/exam-hall/questionBank'
import { findPaper } from '../features/exam-hall/skillLessons'

function graded(paperId, id, value) {
  const paper = BANK_EXAMS.LISTENING.find((item) => item.paperId === paperId)
  return paper.questions.find((question) => question.id === id).grade(value).correct
}

function lessonGrade(paperId, id, value) {
  const paper = findPaper('listening', paperId)
  return paper.questions.find((question) => question.id === id).grade(value).correct
}

describe('listening includes matcher', () => {
  it('does not treat a short token as a raw substring', () => {
    expect(matchesIncludes('190', '90')).toBe(false)
    expect(matchesIncludes('13', '3')).toBe(false)
    expect(matchesIncludes('green bottle', 'green')).toBe(false)
    expect(matchesIncludes('green bottle', 'green tent')).toBe(false)
    expect(matchesIncludes('weekend', 'week')).toBe(false)
    expect(matchesIncludes('seventeen', 'seven')).toBe(false)
    expect(matchesIncludes('17', '7')).toBe(false)
    expect(matchesIncludes('70', '7')).toBe(false)
    expect(matchesIncludes('17:00', '7')).toBe(false)
    expect(matchesIncludes('daylight', 'day')).toBe(false)
    expect(matchesIncludes('seven pizza', 'seven')).toBe(false)
    expect(matchesIncludes('21', '1')).toBe(false)
    expect(matchesIncludes('northwest', 'west')).toBe(false)
    expect(matchesIncludes('name badge', 'badge')).toBe(false)
    expect(matchesIncludes('name badge', 'visitor badge')).toBe(false)
    expect(matchesIncludes('thirteen', 'three')).toBe(false)

    expect(matchesIncludes('90', '90')).toBe(true)
    expect(matchesIncludes('ninety pounds', 'ninety')).toBe(true)
    expect(matchesIncludes('green tent', 'green tent')).toBe(true)
    expect(matchesIncludes('green', 'green')).toBe(true)
    expect(matchesIncludes('one week', 'week')).toBe(true)
    expect(matchesIncludes('week', 'week')).toBe(true)
    expect(matchesIncludes('seven hours', 'seven')).toBe(true)
    expect(matchesIncludes('7', '7')).toBe(true)
    expect(matchesIncludes('7:00', '7')).toBe(true)
    expect(matchesIncludes('visitor badge', 'visitor badge')).toBe(true)
    expect(matchesIncludes('level 1', '1')).toBe(true)
  })

  it('grades bank answers with the same includes rule', () => {
    expect(graded('hotel-booking', 'q3', '190')).toBe(false)
    expect(graded('campus-tour', 'q3', '13')).toBe(false)
    expect(graded('city-festival', 'q4', 'green bottle')).toBe(false)
    expect(graded('lecture-notes', 'q4', 'weekend')).toBe(false)
    expect(graded('lecture-notes', 'q2', 'seventeen')).toBe(false)
    expect(graded('lecture-notes', 'q2', '17')).toBe(false)
    expect(graded('lecture-notes', 'q2', '70')).toBe(false)
    expect(graded('lecture-notes', 'q2', '17:00')).toBe(false)
    expect(graded('sports-centre', 'q1', '21')).toBe(false)
    expect(graded('map-library-layout', 'q2', 'northwest')).toBe(false)
    expect(graded('campus-tour', 'q4', 'name badge')).toBe(false)
    expect(graded('city-festival', 'q3', 'thirteen')).toBe(false)

    expect(graded('hotel-booking', 'q3', '90')).toBe(true)
    expect(graded('hotel-booking', 'q3', 'ninety pounds')).toBe(true)
    expect(graded('city-festival', 'q4', 'green tent')).toBe(true)
    expect(graded('city-festival', 'q4', 'green')).toBe(true)
    expect(graded('lecture-notes', 'q4', 'one week')).toBe(true)
    expect(graded('lecture-notes', 'q4', 'week')).toBe(true)
    expect(graded('lecture-notes', 'q2', 'seven hours')).toBe(true)
    expect(graded('lecture-notes', 'q2', '7:00')).toBe(true)
    expect(graded('campus-tour', 'q4', 'visitor badge')).toBe(true)
    expect(graded('sports-centre', 'q1', 'level one')).toBe(true)
    expect(graded('sports-centre', 'q3', 'Saturday morning')).toBe(true)
    expect(graded('course-enrolment', 'q2', 'seven o’clock')).toBe(true)
  })
})

describe('sample listening decisions', () => {
  it('accepts the booking day phrases and rejects nearby card wording', () => {
    expect(lessonGrade('seed', 'q1', 'Thursday')).toBe(true)
    expect(lessonGrade('seed', 'q1', 'Thursday the twelfth')).toBe(true)
    expect(lessonGrade('seed', 'q1', 'Thursday afternoon')).toBe(true)
    expect(lessonGrade('seed', 'q1', 'Friday')).toBe(false)
    expect(lessonGrade('seed', 'q1', 'not Thursday')).toBe(false)
    expect(lessonGrade('seed', 'q2', 'two o’clock')).toBe(true)
    expect(lessonGrade('seed', 'q2', '2:00')).toBe(true)
    expect(lessonGrade('seed', 'q3', '2')).toBe(true)
    expect(lessonGrade('seed', 'q3', 'two')).toBe(true)
    expect(lessonGrade('seed', 'q3', 'level 2')).toBe(true)
    expect(lessonGrade('seed', 'q3', 'level two')).toBe(true)
    expect(lessonGrade('seed', 'q3', 'two o\'clock')).toBe(false)
    expect(lessonGrade('seed', 'q3', '12:00')).toBe(false)
    expect(lessonGrade('seed', 'q4', 'student card')).toBe(true)
    expect(lessonGrade('seed', 'q4', 'a student card')).toBe(true)
    expect(lessonGrade('seed', 'q4', 'student card number')).toBe(false)
    expect(lessonGrade('seed', 'q4', 'student cardigan')).toBe(false)
  })

  it('accepts the museum ticket answers without substring traps', () => {
    expect(lessonGrade('museum', 'q1', 'Saturday')).toBe(true)
    expect(lessonGrade('museum', 'q1', 'Saturday morning')).toBe(true)
    expect(lessonGrade('museum', 'q1', 'Friday')).toBe(false)
    expect(lessonGrade('museum', 'q1', 'Sunday')).toBe(false)
    expect(lessonGrade('museum', 'q2', 'ten')).toBe(true)
    expect(lessonGrade('museum', 'q2', '10')).toBe(true)
    expect(lessonGrade('museum', 'q2', 'ten o’clock')).toBe(true)
    expect(lessonGrade('museum', 'q2', 'often')).toBe(false)
    expect(lessonGrade('museum', 'q2', 'listen')).toBe(false)
    expect(lessonGrade('museum', 'q3', 'eight')).toBe(true)
    expect(lessonGrade('museum', 'q3', '8')).toBe(true)
    expect(lessonGrade('museum', 'q3', 'eight pounds')).toBe(true)
    expect(lessonGrade('museum', 'q3', 'eighteen')).toBe(false)
    expect(lessonGrade('museum', 'q3', 'eighty')).toBe(false)
    expect(lessonGrade('museum', 'q4', 'photo card')).toBe(true)
    expect(lessonGrade('museum', 'q4', 'photo cardigan')).toBe(false)
  })
})
