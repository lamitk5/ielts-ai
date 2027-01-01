import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, test, vi } from 'vitest'
import App from '../App'
import SkillExamPage from '../pages/SkillExamPage'
import MockTestsPage from '../pages/MockTestsPage'
import * as mockTestApi from '../services/mockTestApi'

vi.mock('../services/mockTestApi', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    listMockTestCatalog: vi.fn().mockResolvedValue([]),
  }
})

afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.examMode
  document.documentElement.style.removeProperty('--exam-shell-offset')
  vi.clearAllMocks()
})

describe('Exam mode shell & lobbies', () => {
  test.each([
    '/practice/exam/reading',
    '/practice/exam/listening/campus-tour',
    '/practice/exam/shared/demo-1',
    '/practice/mock-test',
    '/practice/reading/set-1/attempt',
  ])('sets exam mode on %s with exit link', (route) => {
    render(
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>,
    )

    expect(document.documentElement.dataset.examMode).toBe('true')
    expect(document.documentElement.style.getPropertyValue('--exam-shell-offset')).toBe('48px')
    expect(screen.getByRole('link', { name: 'Thoát phòng thi' })).toBeInTheDocument()
  })

  test.each([
    '/',
    '/practice/exam',
    '/practice/exam/new',
    '/mock-tests',
  ])('keeps exam mode off on non-exam route %s', (route) => {
    render(
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>,
    )

    expect(document.documentElement.dataset.examMode).toBeUndefined()
    expect(screen.queryByRole('link', { name: 'Thoát phòng thi' })).not.toBeInTheDocument()
  })

  test('exam lobby supports search, type filtering, mock test strip, and rules panel', () => {
    render(
      <MemoryRouter initialEntries={['/practice/exam']}>
        <Routes>
          <Route path="/practice/exam" element={<SkillExamPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Thi thử toàn bài' })).toHaveAttribute('href', '/mock-tests')
    expect(screen.getByRole('link', { name: 'Thêm đề từ bài viết hoặc ảnh' })).toHaveAttribute('href', '/practice/exam/new')
    expect(screen.getByRole('heading', { name: 'Lưu ý trước khi bấm bắt đầu' })).toBeInTheDocument()

    const searchInput = screen.getByLabelText('Tìm đề Listening')
    fireEvent.change(searchInput, { target: { value: 'hotel' } })
    expect(screen.getByRole('link', { name: /A hotel booking/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /A campus tour/ })).not.toBeInTheDocument()
  })

  test('mock tests catalog handles offline error cleanly with retry and renders catalog cards', async () => {
    mockTestApi.listMockTestCatalog
      .mockRejectedValueOnce(new Error('Không kết nối được máy chủ'))
      .mockResolvedValueOnce([
        {
          id: 'mt-1',
          slug: 'academic-full-01',
          title: 'IELTS Academic Full Test 01',
          totalTimeLimitSeconds: 10200,
          sections: [
            { id: 's1', skill: 'LISTENING', timeLimitSeconds: 1800 },
            { id: 's2', skill: 'READING', timeLimitSeconds: 3600 },
            { id: 's3', skill: 'WRITING', timeLimitSeconds: 3600 },
            { id: 's4', skill: 'SPEAKING', timeLimitSeconds: 1200 },
          ],
        },
      ])

    render(
      <MemoryRouter initialEntries={['/mock-tests']}>
        <MockTestsPage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })
    expect(screen.queryByText(/Đang tải danh sách bài thi/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'IELTS Academic Full Test 01' })).toBeInTheDocument()
    })
    expect(screen.getByRole('link', { name: /Bắt đầu thi thử/ })).toHaveAttribute(
      'href',
      '/practice/mock-test?mockTestId=academic-full-01',
    )
    expect(screen.getByText('4 phần thi · 170 phút')).toBeInTheDocument()
  })
})
