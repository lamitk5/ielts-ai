import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import SkillExamRoom from '../components/exam-hall/SkillExamRoom'
import { examFromGenerated, gradeGenerated } from '../features/exam-hall/userPaper'

describe('User generated paper', () => {
  it('grades from the answer found in the learner material', () => {
    const result = gradeGenerated({
      span: 'Thursday',
      accept: ['thursday'],
      match: 'includes',
      answer: 'Thursday',
      point: 'Ngày nằm trong bài.',
    }, 'Friday')

    expect(result.correct).toBe(false)
    expect(result.note).toMatch(/Friday/)
    expect(result.note).toMatch(/Thursday/)
  })

  it('underlines the generated span inside the learner text', () => {
    const exam = examFromGenerated({
      exam: {
        id: 'reading',
        paperId: 'user-1',
        skill: 'READING',
        title: 'Reading',
        minutes: 60,
        intro: {
          heading: 'My notes',
          note: 'Đề từ tài liệu của bạn.',
          paragraphs: ['The campus library opens on Thursday at nine.'],
        },
        questions: [{
          id: 'q1',
          prompt: 'Which day does the library open?',
          span: 'Thursday',
          accept: ['thursday'],
          match: 'includes',
          answer: 'Thursday',
          point: 'Ngày nằm trong bài.',
        }],
      },
    })

    render(<MemoryRouter><SkillExamRoom exam={exam} /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText(/Which day does the library open/), { target: { value: 'Friday' } })
    fireEvent.click(screen.getByRole('button', { name: 'Nộp cho Én' }))

    expect(screen.getByRole('mark')).toHaveTextContent('Thursday')
    expect(screen.getByText(/Bạn viết Friday/)).toBeInTheDocument()
  })
})
