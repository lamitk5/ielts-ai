import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import SkillExamPage from '../pages/SkillExamPage'

function renderExam(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/practice/exam" element={<SkillExamPage />} />
        <Route path="/practice/exam/:skill/:paperId" element={<SkillExamPage />} />
        <Route path="/practice/exam/:skill" element={<SkillExamPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Single-skill exam rooms', () => {
  it('lists four separate rooms and does not start a combined paper', () => {
    renderExam('/practice/exam')

    expect(screen.getByRole('heading', { name: 'Chọn một kỹ năng' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Vào phòng Listening' })).toHaveAttribute('href', '/practice/exam/listening')
    expect(screen.getByRole('link', { name: 'Vào phòng Reading' })).toHaveAttribute('href', '/practice/exam/reading')
    expect(screen.getByRole('link', { name: 'Vào phòng Writing' })).toHaveAttribute('href', '/practice/exam/writing')
    expect(screen.getByRole('link', { name: 'Vào phòng Speaking' })).toHaveAttribute('href', '/practice/exam/speaking')
    expect(screen.queryByRole('button', { name: 'Reading' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /A campus tour/ })).toHaveAttribute('href', '/practice/exam/listening/campus-tour')
    expect(screen.getByRole('link', { name: /Academic Task 1/ })).toHaveAttribute('href', '/practice/exam/writing/task1-commute')
    expect(screen.getByRole('link', { name: /Speaking Part 1/ })).toHaveAttribute('href', '/practice/exam/speaking/part1-study')
    expect(screen.getByRole('link', { name: /A hotel booking/ })).toHaveAttribute('href', '/practice/exam/listening/hotel-booking')
    expect(screen.getByRole('link', { name: /A quiet place/ })).toHaveAttribute('href', '/practice/exam/speaking/part2-quiet-place')
  })

  it('opens one bank paper without leaving that skill', () => {
    renderExam('/practice/exam/listening/campus-tour')

    expect(screen.getByRole('heading', { name: 'A campus tour' })).toBeInTheDocument()
    expect(screen.getByText(/north gate/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reading' })).not.toBeInTheDocument()
  })

  it('keeps a listening room on listening only', () => {
    renderExam('/practice/exam/listening')

    expect(screen.getByRole('heading', { name: 'Listening' })).toBeInTheDocument()
    expect(screen.getByText(/Phòng này không gộp kỹ năng khác/)).toBeInTheDocument()
    expect(screen.getByText(/City Library/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reading' })).not.toBeInTheDocument()
  })

  it('underlines the evidence in the script when the answer is wrong', () => {
    renderExam('/practice/exam/listening')

    fireEvent.change(screen.getByLabelText(/Which day is the room booked/), { target: { value: 'Friday' } })
    fireEvent.click(screen.getByRole('button', { name: 'Nộp cho Én' }))

    expect(screen.getByRole('mark')).toHaveTextContent('Thursday the twelfth')
    expect(screen.getByText(/Bạn viết Friday/)).toBeInTheDocument()
    expect(screen.getByText(/Đáp án: Thursday/)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Bảng của giáo viên' })).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Which day is the room booked/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('accepts the clock time copied from the script apostrophe', () => {
    renderExam('/practice/exam/listening')

    fireEvent.change(screen.getByLabelText(/Which day is the room booked/), { target: { value: 'Thursday' } })
    fireEvent.click(screen.getByRole('button', { name: 'Nộp cho Én' }))
    fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp theo' }))
    fireEvent.change(screen.getByLabelText(/What time does the booking start/), { target: { value: 'two o’clock' } })
    fireEvent.click(screen.getByRole('button', { name: 'Nộp cho Én' }))

    expect(screen.getByText(/Đúng/)).toBeInTheDocument()
  })

  it('accepts Thursday the twelfth on the booking day', () => {
    renderExam('/practice/exam/listening')

    fireEvent.change(screen.getByLabelText(/Which day is the room booked/), { target: { value: 'Thursday the twelfth' } })
    fireEvent.click(screen.getByRole('button', { name: 'Nộp cho Én' }))

    expect(screen.getByText(/Đúng/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Which day is the room booked/)).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('gives Part 2 one minute to prepare before recording', () => {
    renderExam('/practice/exam/speaking/part2-quiet-place')

    expect(screen.getByRole('button', { name: 'Bắt đầu 1 phút chuẩn bị' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Describe a quiet place/ })).toBeInTheDocument()
    expect(screen.getByRole('timer', { name: 'Chuẩn bị' })).toHaveTextContent('01:00')
    expect(screen.queryByRole('button', { name: 'Ghi âm' })).not.toBeInTheDocument()
    expect(screen.queryByPlaceholderText('Nhập transcript bài nói...')).not.toBeInTheDocument()
  })

  it('keeps a full speaking interview on one study theme', () => {
    renderExam('/practice/exam/speaking/full-study-interview')

    expect(screen.getByRole('heading', { name: /Where do you usually study/ })).toBeInTheDocument()
    expect(screen.getByText(/Part 3 đi tiếp chủ đề/)).toBeInTheDocument()
  })

  it('replaces the paper when a new prompt is generated', () => {
    renderExam('/practice/exam/listening')

    fireEvent.click(screen.getByRole('button', { name: 'Sinh đề mới' }))

    expect(screen.getByRole('heading', { name: 'A museum ticket' })).toBeInTheDocument()
    expect(screen.queryByText(/City Library/)).not.toBeInTheDocument()
    expect(screen.getByText(/Phòng này không gộp kỹ năng khác/)).toBeInTheDocument()
  })
})
