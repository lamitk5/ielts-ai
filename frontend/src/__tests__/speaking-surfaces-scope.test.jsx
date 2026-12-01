import { afterEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import SkillExamPage from '../pages/SkillExamPage'
import MockTestPage from '../pages/MockTestPage'
import * as mockTestApi from '../services/mockTestApi'

vi.mock('../services/mockTestApi', () => ({
  startOrResumeMockSession: vi.fn(),
  getMockSession: vi.fn(),
  executeMockCommand: vi.fn(),
  autosaveMockSectionDraft: vi.fn(),
  getMockTestResult: vi.fn(),
}))

vi.mock('../features/speaking/speakingAssessmentApi', () => ({
  assessSpeaking: vi.fn(),
  getSpeakingPrompts: vi.fn(),
}))

import { assessSpeaking } from '../features/speaking/speakingAssessmentApi'

function renderExam(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/practice/exam/:skill/:paperId" element={<SkillExamPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function installMedia() {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }),
    },
  })
  class MediaRecorder {
    constructor() {
      this.state = 'inactive'
      this.mimeType = 'audio/webm'
    }

    start() { this.state = 'recording' }

    stop() {
      this.state = 'inactive'
      this.ondataavailable?.({ data: { size: 4 } })
      this.onstop?.()
    }
  }
  vi.stubGlobal('MediaRecorder', MediaRecorder)
  if (typeof URL.createObjectURL !== 'function') URL.createObjectURL = () => 'blob:speaking'
  if (typeof URL.revokeObjectURL !== 'function') URL.revokeObjectURL = () => {}
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:speaking')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('speaking surfaces outside the practice page', () => {
  test('a full speaking interview stays in one room and advances only to the next speaking turn', async () => {
    installMedia()
    assessSpeaking.mockResolvedValue({
      status: 'HEARD',
      disclaimer: 'Band ước lượng từ transcript',
      contentBand: 6,
      fluencyAndCoherence: 6,
      lexicalResource: 6,
      grammaticalRangeAndAccuracy: 6,
      contentNotes: [],
      transcript: 'I usually study in a quiet library.',
    })
    renderExam('/practice/exam/speaking/full-study-interview')

    expect(screen.getByRole('navigation', { name: 'Tiến độ các phần Speaking' })).toBeInTheDocument()
    expect(screen.getByText('Part 1 · Câu 1')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByRole('timer', { name: 'Đang nói' })).toHaveTextContent('00:45')
    expect(screen.getByText(/Part 3 đi tiếp chủ đề/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Dừng ghi âm' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Nộp lượt nói' }))
    expect(await screen.findByText('Band nội dung: 6')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp theo' }))

    expect(screen.getByRole('heading', { name: 'Do you study better in the morning or at night?' })).toBeInTheDocument()
    expect(screen.getByText('Part 1 · Câu 2')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText(/câu\s+2\/5/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reading' })).not.toBeInTheDocument()
  })

  test('the mock speaking room records into the transcript the grader reads', async () => {
    mockTestApi.startOrResumeMockSession.mockResolvedValue({
      id: 'sess-speaking',
      mockTestId: 'mock-academic-01',
      status: 'IN_PROGRESS',
      totalTimeLimitSeconds: 7200,
      elapsedSeconds: 0,
      currentSectionIndex: 3,
      sections: [
        { id: 'sec-1', skill: 'LISTENING', timeLimitSeconds: 1800, status: 'COMPLETED' },
        { id: 'sec-2', skill: 'READING', timeLimitSeconds: 3600, status: 'COMPLETED' },
        { id: 'sec-3', skill: 'WRITING', timeLimitSeconds: 3600, status: 'COMPLETED' },
        { id: 'sec-4', skill: 'SPEAKING', timeLimitSeconds: 900, status: 'IN_PROGRESS' },
      ],
    })
    mockTestApi.autosaveMockSectionDraft.mockResolvedValue({ revision: 1 })
    assessSpeaking.mockResolvedValue({
      status: 'HEARD',
      contentBand: 6,
      transcript: 'I chose to study architecture because I enjoy designing public libraries.',
      disclaimer: 'Band ước lượng từ transcript',
      contentNotes: [],
    })
    installMedia()

    render(
      <MemoryRouter initialEntries={['/practice/mock-test']}>
        <Routes>
          <Route path="/practice/mock-test" element={<MockTestPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'IELTS Speaking Section' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Describe an important decision you made in your academic or professional life.' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bắt đầu 1 phút chuẩn bị' })).toBeInTheDocument()
    expect(screen.getByLabelText('Transcript luyện tập / Ghi chú trả lời')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu 1 phút chuẩn bị' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm ngay' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Dừng ghi âm' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Nộp lượt nói' }))

    expect(await screen.findByLabelText('Transcript luyện tập / Ghi chú trả lời')).toHaveValue(
      'I chose to study architecture because I enjoy designing public libraries.',
    )
  })
})
