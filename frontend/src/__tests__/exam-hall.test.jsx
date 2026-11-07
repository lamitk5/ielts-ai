import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import ExamHall from '../components/exam-hall/ExamHall'
import { ESTIMATE_DISCLAIMER } from '../features/exam-hall/examHallContract'

describe('ExamHall', () => {
  it('renders four station buttons and the virtual examiner', () => {
    render(
      <ExamHall skill="LISTENING" sectionIndex={0} sectionCount={4} onSelectStation={() => {}}>
        <div>Workspace</div>
      </ExamHall>
    )

    expect(screen.getByRole('region', { name: 'Phòng thi ảo' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Listening' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reading' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Writing' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Speaking' })).toBeInTheDocument()
    expect(screen.getByText('Giám khảo ảo')).toBeInTheDocument()
  })

  it('calls onSelectStation(2) when Writing is clicked', () => {
    const onSelectStation = vi.fn()
    render(
      <ExamHall skill="LISTENING" sectionIndex={0} sectionCount={4} onSelectStation={onSelectStation}>
        <div>Workspace</div>
      </ExamHall>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Writing' }))
    expect(onSelectStation).toHaveBeenCalledWith(2)
  })

  it('shows the synthetic listening script including City Library', () => {
    render(
      <ExamHall skill="LISTENING" sectionIndex={0} sectionCount={4} onSelectStation={() => {}}>
        <input placeholder="Nhập câu trả lời..." />
      </ExamHall>
    )

    expect(screen.getByText(/City Library/)).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Nhập câu trả lời...')).toBeInTheDocument()
  })

  it('shows the estimate disclaimer for writing', () => {
    render(
      <ExamHall skill="WRITING" sectionIndex={2} sectionCount={4} onSelectStation={() => {}}>
        <textarea />
      </ExamHall>
    )

    expect(screen.getByText(ESTIMATE_DISCLAIMER)).toBeInTheDocument()
  })
})
