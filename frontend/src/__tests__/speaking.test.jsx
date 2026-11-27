import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, test, vi } from 'vitest'
import App from '../App'

describe('speaking practice boundary', () => {
  test('renders the prompt picker and a recording studio instead of a typed answer box', () => {
    render(
      <MemoryRouter initialEntries={['/practice/speaking']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Speaking practice' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Speaking practice' }).closest('.speaking-page')).toHaveClass('speaking-page-editorial')
    expect(screen.getByRole('group', { name: 'Chọn đề Speaking' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ghi âm' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Lưu câu trả lời' })).not.toBeInTheDocument()
    expect(screen.getByText(/không cần mô hình AI bên thứ ba/i)).toBeInTheDocument()
  })

  test('shows persisted speaking history for an authenticated member', async () => {
    localStorage.setItem('ielts-ai-tutor.session', JSON.stringify({
      token: 'member-token',
      user: { id: 'user-1', email: 'student@example.com', firstName: 'Mai', role: 'CUSTOMER' },
    }))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ promptId: 'speaking-p1-01', status: 'STT_NOT_CONFIGURED', createdAt: '2026-09-22T10:00:00Z' }],
    }))

    render(
      <MemoryRouter initialEntries={['/practice/speaking']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Lịch sử Speaking' })).toBeInTheDocument()
    expect(screen.getByText(/STT_NOT_CONFIGURED/i)).toBeInTheDocument()
  })
})
