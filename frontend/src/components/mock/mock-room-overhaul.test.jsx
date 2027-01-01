import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import MockTestPage from '../../pages/MockTestPage'
import MockTestResult from './MockTestResult'
import * as mockTestApi from '../../services/mockTestApi'

vi.mock('../../services/mockTestApi')

const SAMPLE_SESSION = {
  id: 'sess-overhaul-01',
  mockTestId: 'mock-academic-full',
  status: 'IN_PROGRESS',
  totalTimeLimitSeconds: 10200,
  elapsedSeconds: 0,
  currentSectionIndex: 0,
  sections: [
    { id: 's0', sectionOrder: 0, skill: 'LISTENING', timeLimitSeconds: 1800, status: 'IN_PROGRESS' },
    { id: 's1', sectionOrder: 1, skill: 'READING', timeLimitSeconds: 3600, status: 'NOT_STARTED' },
    { id: 's2', sectionOrder: 2, skill: 'WRITING', timeLimitSeconds: 3600, status: 'NOT_STARTED' },
    { id: 's3', sectionOrder: 3, skill: 'SPEAKING', timeLimitSeconds: 1200, status: 'NOT_STARTED' },
  ],
}

function renderMockPage(initialEntry = '/practice/mock-test') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/practice/mock-test" element={<MockTestPage />} />
        <Route path="/practice/mock-test/:sessionId" element={<MockTestPage />} />
        <Route path="/mock-tests" element={<div>Mock Catalog Route</div>} />
        <Route path="/practice/exam" element={<div>Skill Exam Lobby</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('MockTestPage Overhaul UX & Resilience', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockTestApi.autosaveMockSectionDraft.mockResolvedValue({ revision: 1 })
  })

  it('shows calm error state with working Thử lại retry button when backend is down', async () => {
    mockTestApi.startOrResumeMockSession
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValueOnce(SAMPLE_SESSION)

    renderMockPage()

    await waitFor(() => {
      expect(screen.getByText('Không thể bắt đầu bài thi')).toBeInTheDocument()
    })

    const retryBtn = screen.getByRole('button', { name: 'Thử lại' })
    expect(retryBtn).toBeInTheDocument()

    fireEvent.click(retryBtn)

    await waitFor(() => {
      expect(screen.getByText('IELTS Listening Section')).toBeInTheDocument()
    })
    expect(mockTestApi.startOrResumeMockSession).toHaveBeenCalledTimes(2)
  })

  it('displays briefing screen via ?briefing=1 and enters room on Bắt đầu bài thi', async () => {
    mockTestApi.startOrResumeMockSession.mockResolvedValue(SAMPLE_SESSION)

    renderMockPage('/practice/mock-test?briefing=1')

    await waitFor(() => {
      expect(screen.getByText('Hướng dẫn trước khi vào phòng thi')).toBeInTheDocument()
    })
    expect(screen.getAllByText('Ước lượng tham khảo').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu bài thi' }))

    await waitFor(() => {
      expect(screen.getByText('IELTS Listening Section')).toBeInTheDocument()
    })
  })

  it('supports flagging, bottom navigator, review dialog with jump links, and section transition', async () => {
    mockTestApi.startOrResumeMockSession.mockResolvedValue(SAMPLE_SESSION)
    mockTestApi.executeMockCommand.mockResolvedValue({
      ...SAMPLE_SESSION,
      currentSectionIndex: 1,
    })

    renderMockPage()

    await waitFor(() => {
      expect(screen.getByText('IELTS Listening Section')).toBeInTheDocument()
    })

    // Answer Q1 and flag Q2
    const inputs = screen.getAllByPlaceholderText('Nhập câu trả lời...')
    fireEvent.change(inputs[0], { target: { value: 'Thursday' } })
    fireEvent.click(screen.getByRole('button', { name: 'Đánh dấu xem lại câu 2' }))

    // Open review dialog via bottom navigator Nộp phần thi
    fireEvent.click(screen.getByRole('button', { name: 'Nộp phần thi' }))
    expect(screen.getByText(/Rà soát phần thi Listening/i)).toBeInTheDocument()
    expect(screen.getByText(/Câu chưa trả lời/i)).toBeInTheDocument()
    expect(screen.getByText(/Câu đã gắn cờ xem lại/i)).toBeInTheDocument()

    // Confirm -> clean section transition screen -> proceed to Reading
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận chuyển phần tiếp theo' }))
    expect(screen.getByText('IELTS Reading Section')).toBeInTheDocument()
    expect(screen.getByText(/Đã lưu phần thi trước/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu Reading/i }))
    await waitFor(() => {
      expect(mockTestApi.executeMockCommand).toHaveBeenCalledWith('sess-overhaul-01', 'NEXT_SECTION')
    })
    expect(screen.getByText('Reading Passage 1 · Academic Text')).toBeInTheDocument()
  })

  it('supports A-/A+ text scaling and exit confirmation dialog', async () => {
    mockTestApi.startOrResumeMockSession.mockResolvedValue(SAMPLE_SESSION)

    const { container } = renderMockPage()

    await waitFor(() => {
      expect(screen.getByText('IELTS Listening Section')).toBeInTheDocument()
    })

    const rootEl = container.querySelector('.mock-exam-root')
    expect(rootEl.style.getPropertyValue('--exam-text-scale')).toBe('1')

    fireEvent.click(screen.getByRole('button', { name: 'Tăng cỡ chữ' }))
    expect(rootEl.style.getPropertyValue('--exam-text-scale')).toBe('1.1')

    fireEvent.click(screen.getByRole('button', { name: 'Giảm cỡ chữ' }))
    expect(rootEl.style.getPropertyValue('--exam-text-scale')).toBe('1')

    // Exit confirmation dialog
    fireEvent.click(screen.getByRole('button', { name: 'Thoát bài thi' }))
    expect(screen.getByText('Thoát khỏi bài thi thử hiện tại?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận thoát' }))

    await waitFor(() => {
      expect(screen.getByText('Mock Catalog Route')).toBeInTheDocument()
    })
  })

  it('labels estimated bands as Ước lượng tham khảo in MockTestResult', () => {
    render(
      <MockTestResult
        result={{
          sessionId: 'sess-r1',
          mockTestId: 'mock-academic-full',
          resultStatus: 'READY',
          estimatedOverallBand: 7.5,
          totalDurationSeconds: 10200,
          sectionResults: [
            {
              sectionOrder: 0,
              skill: 'LISTENING',
              practiceId: 'p-lis',
              submissionId: 'sub-lis',
              sectionStatus: 'COMPLETED',
              learnerResult: { score: 34, total: 40, estimatedBand: 7.5 },
            },
          ],
        }}
      />
    )

    expect(screen.getAllByText('Ước lượng tham khảo').length).toBeGreaterThan(0)
  })
})
