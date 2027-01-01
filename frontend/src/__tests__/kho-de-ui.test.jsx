import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { AuthProvider } from '../features/auth/AuthProvider'
import { PreferenceProvider } from '../features/preferences/PreferenceProvider'
import PracticePage from '../pages/PracticePage'
import PracticeCatalogPage from '../pages/PracticeCatalogPage'

afterEach(() => {
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

describe('kho-de integration UI', () => {
  test('renders real HTML5 audio player and attachment links on Listening sets with audioUrl', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (url === '/api/practice/listening/sets') {
        return {
          ok: true,
          json: async () => [
            {
              id: 'listening-foundation-01',
              skill: 'Listening',
              title: 'Listening foundation',
              description: 'Base synthetic set',
              questions: [{ id: 'lq1', prompt: 'Base question?', options: ['A', 'B'] }],
            },
            {
              id: 'khode-bbc-microplastics',
              skill: 'Listening',
              title: 'BBC 6 Minute English · Are microplastics harming us?',
              description: 'Audio thật BBC Learning English',
              audioUrl: '/api/practice/kho-de/media/listening/BBC/audio.mp3',
              attachments: [{ label: 'Worksheet PDF', url: '/api/practice/kho-de/media/listening/BBC/worksheet.pdf', kind: 'worksheet_pdf' }],
              questions: [{ id: 'bq1', prompt: 'Which study?', options: ['Nylon factories', 'Celluloid factories', 'Wood mills'] }],
            },
          ],
        }
      }
      return { ok: true, json: async () => [] }
    }))

    render(
      <AuthProvider>
        <PreferenceProvider>
          <MemoryRouter initialEntries={['/practice/listening']}>
            <Routes>
              <Route path="/practice/:skill" element={<PracticePage />} />
            </Routes>
          </MemoryRouter>
        </PreferenceProvider>
      </AuthProvider>,
    )

    const picker = await screen.findByLabelText('Chọn bộ đề trong kho')
    await user.selectOptions(picker, 'khode-bbc-microplastics')

    await waitFor(() => expect(screen.getByText('Audio bài nghe đã sẵn sàng')).toBeInTheDocument())
    const audio = screen.getByLabelText('Trình phát audio bài nghe')
    expect(audio).toHaveAttribute('src', '/api/practice/kho-de/media/listening/BBC/audio.mp3')
    expect(screen.getByRole('link', { name: 'Worksheet PDF' })).toHaveAttribute(
      'href',
      '/api/practice/kho-de/media/listening/BBC/worksheet.pdf',
    )
    expect(screen.getByRole('heading', { name: 'Which study?' })).toBeInTheDocument()
  })

  test('renders kho-de sets section inside PracticeCatalogPage with audio/PDF badges', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (url === '/api/practice/reading/sets') {
        return {
          ok: true,
          json: async () => [
            { id: 'khode-reading-academic-2025-p1', skill: 'reading', title: 'Rags to Riches', description: 'Passage 1', questions: [{ id: 'q1' }] },
          ],
        }
      }
      if (url === '/api/practice/listening/sets') {
        return {
          ok: true,
          json: async () => [
            { id: 'khode-bbc-sleep', skill: 'listening', title: 'BBC Sleep', description: 'BBC 6min', audioUrl: '/api/practice/kho-de/media/a.mp3', questions: [{ id: 'q1' }] },
          ],
        }
      }
      return { ok: true, json: async () => [] }
    }))

    render(<MemoryRouter><PracticeCatalogPage /></MemoryRouter>)

    await waitFor(() => expect(screen.getByText(/Bộ đề Reading & Listening có Audio \/ PDF/i)).toBeInTheDocument())
    expect(screen.getAllByText('BBC Sleep').length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText('Rags to Riches').length).toBeGreaterThanOrEqual(2)
  })
})
