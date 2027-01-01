import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, test } from 'vitest'
import App from '../App'

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
})

describe('Atelier header and homepage experience', () => {
  test('declutters the top header to 5 clear entries and groups study routes in the dropdown', async () => {
    const user = userEvent.setup()
    renderHome()

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    expect(within(nav).getByRole('link', { name: 'Trang chủ' })).toHaveAttribute('href', '/')
    expect(within(nav).getByRole('link', { name: 'Từ vựng' })).toHaveAttribute('href', '/vocabulary')
    expect(within(nav).getByRole('link', { name: 'Tiến độ' })).toHaveAttribute('href', '/analytics')
    expect(within(nav).getByRole('link', { name: 'Giáo viên Én' })).toHaveAttribute('href', '/#teacher')

    const trigger = within(nav).getByRole('button', { name: 'Học & Thi' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('menu', { name: 'Danh mục Học và Thi' })
    expect(within(menu).getByRole('menuitem', { name: /Phòng thi ảo/ })).toHaveAttribute('href', '/practice/exam')
    expect(within(menu).getByRole('menuitem', { name: /Mock Test toàn phần/ })).toHaveAttribute('href', '/mock-tests')
    expect(within(menu).getByRole('menuitem', { name: /Lộ trình nâng Band/ })).toHaveAttribute('href', '/study-plan')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu', { name: 'Danh mục Học và Thi' })).not.toBeInTheDocument()
  })

  test('toggles light and dark themes directly from the header utility bar', async () => {
    const user = userEvent.setup()
    renderHome()

    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
    await user.click(screen.getByRole('button', { name: 'Chuyển sang giao diện Tối' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')

    await user.click(screen.getByRole('button', { name: 'Chuyển sang giao diện Sáng' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  })

  test('lets learners flip and mark topic vocabulary cards right on the homepage teacher desk', async () => {
    const user = userEvent.setup()
    renderHome()

    const desk = screen.getByRole('region', { name: 'Bàn học hôm nay' })
    expect(within(desk).getByText('mitigate')).toBeInTheDocument()

    await user.click(within(desk).getByRole('button', { name: 'Lật thẻ' }))
    expect(within(desk).getByText(/giảm thiểu tác động tiêu cực/)).toBeInTheDocument()

    await user.click(within(desk).getByRole('button', { name: 'Đã nhớ' }))
    expect(within(desk).getByText('1/24 từ đã nhớ')).toBeInTheDocument()
    expect(within(desk).getByText('biodiversity loss')).toBeInTheDocument()
  })
})
