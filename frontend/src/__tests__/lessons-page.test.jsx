import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, test, vi } from 'vitest'
import App from '../App'

describe('4-skill IELTS lessons and exam curriculum hub', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test('renders 4-skill exam benchmarks, filters by skill, and checks quick-quiz answers', async () => {
    render(
      <MemoryRouter initialEntries={['/lessons']}>
        <App />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: /Bài học & Chuẩn cấu trúc thi 4 kỹ năng/i })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Quy chuẩn cấu trúc đề thi IELTS' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Nguồn tham khảo chính thức và bản quyền nội dung' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /IELTS Test Format \(Listening, Reading, Writing, Speaking\)/i }))
      .toHaveAttribute('href', 'https://www.ielts.org/en-us/about-ielts/ielts-test-format')

    // Filter to Speaking only
    fireEvent.click(screen.getByRole('button', { name: 'Speaking' }))
    expect(screen.getByRole('heading', { name: /Speaking Pronunciation: Âm cuối/i })).toBeInTheDocument()

    // Answer the interactive quick check
    fireEvent.click(screen.getByRole('button', { name: /Phát âm rõ ràng dễ hiểu/i }))
    expect(screen.getByRole('status')).toHaveTextContent(/Chính xác!/i)
  })
})
