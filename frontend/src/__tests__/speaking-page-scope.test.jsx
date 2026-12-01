import { afterEach, describe, expect, test, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../features/auth/AuthProvider'
import SpeakingPage from '../pages/SpeakingPage'

function signIn() {
  localStorage.setItem('ielts-ai-tutor.session', JSON.stringify({
    token: 'member-token',
    user: { id: 'user-1', email: 'student@example.com', firstName: 'Mai', role: 'CUSTOMER' },
  }))
}

function renderPage(path = '/practice/speaking') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <SpeakingPage />
      </AuthProvider>
    </MemoryRouter>,
  )
}

function jsonResponse(body, ok = true) {
  return { ok, json: async () => body }
}

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('speaking practice page scope', () => {
  test('keeps the offline prompt bank when the prompt API is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    renderPage()

    expect(screen.getByRole('tab', { name: /Part 1 · Phỏng vấn \(1\)/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'Do you enjoy reading in your free time?' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Lịch sử Speaking' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /Part 2 · Cue Card/ }))
    expect(screen.getByRole('tab', { name: /Part 2 · Cue Card \(1\)/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'Describe a place where you like to study.' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bắt đầu 1 phút chuẩn bị' })).toBeInTheDocument()
  })

  test('opens the part named in the URL and swaps prompts inside that part', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (String(url).includes('/prompts')) {
        return jsonResponse([
          { id: 'speaking-p3-01', part: 'PART_3', prompt: 'How can cities support lifelong learning?' },
          { id: 'speaking-p3-02', part: 'PART_3', prompt: 'Why is a new skill harder for adults?' },
        ])
      }
      return jsonResponse([])
    }))
    renderPage('/practice/speaking?part=3')

    expect(await screen.findByRole('tab', { name: /Part 3 · Thảo luận \(2\)/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'How can cities support lifelong learning?' })).toBeInTheDocument()
    expect(screen.getByRole('timer', { name: 'Đang nói' })).toHaveTextContent('01:00')

    fireEvent.click(screen.getByRole('button', { name: /Why is a new skill harder for adults/ }))
    expect(screen.getByRole('heading', { name: 'Why is a new skill harder for adults?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Why is a new skill harder for adults/ })).toHaveAttribute('aria-pressed', 'true')
  })

  test('shows an empty history, a saved band, and a history error for a signed-in learner', async () => {
    signIn()
    const fetchMock = vi.fn(async (url) => {
      const target = String(url)
      if (target.includes('/prompts')) return jsonResponse([{ id: 'speaking-p1-01', part: 'PART_1', prompt: 'Do you enjoy reading?' }])
      if (target.includes('/attempts')) return jsonResponse([])
      return jsonResponse({}, false)
    })
    vi.stubGlobal('fetch', fetchMock)
    const view = renderPage()

    expect(await screen.findByText('Chưa có câu trả lời đã lưu.')).toBeInTheDocument()
    view.unmount()

    fetchMock.mockImplementation(async (url) => {
      const target = String(url)
      if (target.includes('/prompts')) return jsonResponse([{ id: 'speaking-p1-01', part: 'PART_1', prompt: 'Do you enjoy reading?' }])
      if (target.includes('/attempts')) {
        return jsonResponse([{ promptId: 'speaking-p1-01', overallBandEstimate: 6.5, status: 'RECORDED', createdAt: '2026-12-01T02:00:00Z' }])
      }
      return jsonResponse({}, false)
    })
    renderPage()
    expect(await screen.findByText('Band ước lượng 6.5')).toBeInTheDocument()
    expect(screen.getByText('RECORDED')).toBeInTheDocument()
    cleanup()

    fetchMock.mockImplementation(async (url) => {
      if (String(url).includes('/prompts')) return jsonResponse([{ id: 'speaking-p1-01', part: 'PART_1', prompt: 'Do you enjoy reading?' }])
      throw new Error('history down')
    })
    renderPage('/practice/speaking?part=1')
    expect(await screen.findByText('Chưa thể tải lịch sử lúc này.')).toBeInTheDocument()
  })

  test('a late prompt list keeps the part in the URL instead of the first bank item', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (String(url).includes('/prompts')) {
        return jsonResponse([
          { id: 'new-p1', part: 'PART_1', prompt: 'Do you like tea?' },
          { id: 'new-p3', part: 'PART_3', prompt: 'Should cities fund libraries?' },
        ])
      }
      return jsonResponse([])
    }))
    renderPage('/practice/speaking?part=3')

    expect(await screen.findByRole('heading', { name: 'Should cities fund libraries?' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Do you like tea?' })).not.toBeInTheDocument()
  })

  test('a slower history response cannot erase the attempt that was just saved', async () => {
    signIn()
    let releaseFirstHistory
    let historyCalls = 0
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }) },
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

    vi.stubGlobal('fetch', vi.fn(async (url) => {
      const target = String(url)
      if (target.includes('/prompts')) {
        return jsonResponse([{ id: 'speaking-p1-01', part: 'PART_1', prompt: 'Do you enjoy reading?' }])
      }
      if (target.includes('/assess')) {
        return jsonResponse({
          status: 'HEARD',
          attemptId: 'attempt-new',
          contentBand: 6,
          transcript: 'I enjoy reading.',
          disclaimer: 'Band ước lượng',
          contentNotes: [],
        })
      }
      if (target.includes('/attempts')) {
        historyCalls += 1
        if (historyCalls === 1) {
          return new Promise((resolve) => {
            releaseFirstHistory = () => resolve(jsonResponse([]))
          })
        }
        return jsonResponse([{
          id: 'attempt-new',
          promptId: 'speaking-p1-01',
          overallBandEstimate: 6,
          status: 'RECORDED',
          createdAt: '2026-12-01T03:00:00Z',
        }])
      }
      return jsonResponse({}, false)
    }))

    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Ghi âm' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Dừng ghi âm' }))
    fireEvent.click(screen.getByRole('button', { name: 'Nộp lượt nói' }))

    expect(await screen.findByText('Band ước lượng 6')).toBeInTheDocument()
    releaseFirstHistory()
    await act(async () => {
      await Promise.resolve()
    })
    expect(screen.getByText('Band ước lượng 6')).toBeInTheDocument()
    expect(screen.queryByText('Chưa có câu trả lời đã lưu.')).not.toBeInTheDocument()
  })
})
