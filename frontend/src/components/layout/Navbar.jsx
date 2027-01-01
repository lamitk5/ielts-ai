import {
  ChevronDown,
  ClipboardCheck,
  Compass,
  FlaskConical,
  GraduationCap,
  Layers,
  Library,
  Shield,
  Sparkles,
  TrendingUp,
  UserCircle,
} from 'lucide-react'
import Icon from '../common/Icon'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthProvider'
import { AUTH_PAUSED } from '../../features/auth/authConfig'
import { PreferenceProvider, applyPreferenceTokens, useOptionalPreferences } from '../../features/preferences/PreferenceProvider'
import { DEFAULT_PREFERENCES } from '../../features/preferences/preferenceDefaults'
import SettingsButton from '../settings/SettingsButton'
import SettingsDrawer from '../settings/SettingsDrawer'
import LumenLogo from './LumenLogo'

const primaryLinks = [
  { key: 'navHome', label: 'Trang chủ', to: '/' },
  { key: 'navVocabulary', label: 'Từ vựng', to: '/vocabulary' },
  { key: 'navProgress', label: 'Tiến độ', to: '/analytics' },
  { key: 'navTeacher', label: 'Giáo viên Én', to: '/#teacher', className: 'nav-link-teacher' },
]

const studyMenuGroups = [
  {
    title: 'Luyện kỹ năng',
    items: [
      {
        label: '4 kỹ năng IELTS',
        description: 'Reading, Listening, Writing và Speaking',
        to: '/#skills',
        icon: Layers,
      },
      {
        label: 'Kho đề luyện tập',
        description: 'Bộ đề theo kỹ năng và học liệu tích hợp',
        to: '/practice',
        icon: Library,
      },
      {
        label: 'Bài học nền tảng',
        description: 'Chiến lược làm bài và kiến thức cốt lõi',
        to: '/lessons',
        icon: 'book-open',
      },
    ],
  },
  {
    title: 'Thi thử & Kế hoạch',
    items: [
      {
        label: 'Phòng thi ảo',
        description: 'Làm đề chuẩn thi máy tách riêng từng vùng',
        to: '/practice/exam',
        icon: GraduationCap,
      },
      {
        label: 'Mock Test toàn phần',
        description: 'Đề thi thử trọn vẹn có bấm giờ',
        to: '/mock-tests',
        icon: ClipboardCheck,
      },
      {
        label: 'Lộ trình nâng Band',
        description: 'Kế hoạch 3 giai đoạn theo mục tiêu và ngày thi',
        to: '/study-plan',
        icon: Compass,
      },
      {
        label: 'Thí nghiệm học thuật',
        description: 'Không gian thử nghiệm công cụ mới',
        to: '/research',
        icon: FlaskConical,
      },
    ],
  },
]

const STUDY_PATHS = ['/practice', '/lessons', '/mock-tests', '/study-plan', '/research']

function isLinkActive(to, location) {
  const [path, hash] = to.split('#')
  if (hash) return location.pathname === path && location.hash === `#${hash}`
  if (path === '/') return location.pathname === '/' && !location.hash
  return location.pathname === path || location.pathname.startsWith(`${path}/`)
}

function isStudyMenuActive(location) {
  if (location.pathname === '/' && location.hash === '#skills') return true
  return STUDY_PATHS.some((prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`))
}

function resolveActiveTheme(preferenceContext) {
  const mode = preferenceContext?.preferences?.themeMode
  if (mode === 'light' || mode === 'dark') return mode
  if (typeof document !== 'undefined' && document.documentElement.dataset.theme) {
    return document.documentElement.dataset.theme
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isStudyOpen, setIsStudyOpen] = useState(false)
  const [isAccountOpen, setIsAccountOpen] = useState(false)
  const [settingsRoute, setSettingsRoute] = useState(null)
  const [isScrolled, setIsScrolled] = useState(() => window.scrollY > 12)
  const settingsOpenerRef = useRef(null)
  const studyMenuRef = useRef(null)
  const accountMenuRef = useRef(null)
  const { isAuthenticated, user, logout } = useAuth()
  const preferenceContext = useOptionalPreferences()
  const translate = preferenceContext?.translate ?? ((_key, fallback) => fallback)
  const location = useLocation()
  const isSettingsOpen = settingsRoute === location.key
  const activeTheme = resolveActiveTheme(preferenceContext)

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12)
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const closeAllMenus = () => {
    setIsMenuOpen(false)
    setIsStudyOpen(false)
    setIsAccountOpen(false)
  }

  useEffect(() => {
    closeAllMenus()
  }, [location.pathname, location.hash])

  useEffect(() => {
    if (!isMenuOpen && !isStudyOpen && !isAccountOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeAllMenus()
    }
    const handlePointerDown = (event) => {
      if (isStudyOpen && studyMenuRef.current && !studyMenuRef.current.contains(event.target)) {
        setIsStudyOpen(false)
      }
      if (isAccountOpen && accountMenuRef.current && !accountMenuRef.current.contains(event.target)) {
        setIsAccountOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [isMenuOpen, isStudyOpen, isAccountOpen])

  const handleToggleTheme = () => {
    const nextTheme = activeTheme === 'dark' ? 'light' : 'dark'
    if (preferenceContext?.updatePreference) {
      preferenceContext.updatePreference('themeMode', nextTheme)
    } else {
      applyPreferenceTokens({ ...DEFAULT_PREFERENCES, themeMode: nextTheme })
    }
  }

  const handleLogout = async () => {
    closeAllMenus()
    try {
      await logout()
    } finally {
      applyPreferenceTokens(DEFAULT_PREFERENCES)
    }
  }

  const homeLink = primaryLinks[0]
  const trailingLinks = primaryLinks.slice(1)
  const studyActive = isStudyMenuActive(location)

  return (
    <header className={`site-header site-header-glass site-header-atelier ${isScrolled ? 'site-header-scrolled' : ''}`.trim()}>
      <nav className="site-nav" aria-label="Primary navigation" data-menu-open={isMenuOpen ? 'true' : 'false'}>
        <NavLink className="brand brand-interactive" to="/" aria-label="LUMEN IELTS AI Tutor" onClick={closeAllMenus}>
          <LumenLogo />
        </NavLink>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={isMenuOpen}
          aria-controls="primary-navigation"
          aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <Icon name="menu-v2" active={isMenuOpen} />
        </button>

        <div
          id="primary-navigation"
          className={`nav-content ${isMenuOpen ? 'nav-content-open' : ''}`.trim()}
        >
          <div className="nav-links nav-links-atelier">
            <Link
              className={`nav-link ${isLinkActive(homeLink.to, location) ? 'nav-link-active' : ''}`.trim()}
              aria-current={isLinkActive(homeLink.to, location) ? 'page' : undefined}
              to={homeLink.to}
              onClick={closeAllMenus}
            >
              <span className="nav-link-text">{translate(homeLink.key, homeLink.label)}</span>
            </Link>

            <div className="nav-dropdown" ref={studyMenuRef}>
              <button
                type="button"
                className={`nav-link nav-dropdown-trigger ${studyActive || isStudyOpen ? 'nav-link-active' : ''}`.trim()}
                aria-expanded={isStudyOpen}
                aria-haspopup="menu"
                aria-controls="study-mega-menu"
                onClick={() => setIsStudyOpen((open) => !open)}
              >
                <span className="nav-link-text">Học &amp; Thi</span>
                <ChevronDown size={14} aria-hidden="true" className={`nav-dropdown-chevron ${isStudyOpen ? 'is-open' : ''}`.trim()} />
              </button>

              {isStudyOpen ? (
                <div id="study-mega-menu" className="nav-mega-panel" role="menu" aria-label="Danh mục Học và Thi">
                  {studyMenuGroups.map((group) => (
                    <div className="nav-mega-group" key={group.title}>
                      <p className="nav-mega-heading">{group.title}</p>
                      <div className="nav-mega-list">
                        {group.items.map((item) => {
                          const ItemIcon = item.icon
                          return (
                            <Link
                              key={item.to}
                              role="menuitem"
                              className={`nav-mega-item ${isLinkActive(item.to, location) ? 'nav-mega-item-active' : ''}`.trim()}
                              to={item.to}
                              onClick={closeAllMenus}
                            >
                              <span className="nav-mega-icon" aria-hidden="true">
                                {ItemIcon === 'book-open' ? <Icon name="book-open" size={16} /> : <ItemIcon size={16} strokeWidth={1.75} />}
                              </span>
                              <span className="nav-mega-copy">
                                <strong>{item.label}</strong>
                                <small>{item.description}</small>
                              </span>
                            </Link>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {trailingLinks.map((link) => {
              const active = isLinkActive(link.to, location)
              return (
                <Link
                  key={link.to}
                  className={`nav-link ${link.className || ''} ${active ? 'nav-link-active' : ''}`.trim()}
                  aria-current={active ? 'page' : undefined}
                  to={link.to}
                  onClick={closeAllMenus}
                >
                  {link.className === 'nav-link-teacher' ? <Sparkles size={14} aria-hidden="true" className="nav-teacher-sparkle" /> : null}
                  <span className="nav-link-text">{translate(link.key, link.label)}</span>
                </Link>
              )
            })}
          </div>

          <div className="nav-mobile-study-groups" aria-label="Lối tắt Học và Thi">
            {studyMenuGroups.map((group) => (
              <div className="nav-mobile-group" key={group.title}>
                <p className="nav-mega-heading">{group.title}</p>
                <div className="nav-mobile-group-links">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon
                    return (
                      <Link
                        key={item.to}
                        className={`nav-mobile-shortcut ${isLinkActive(item.to, location) ? 'is-active' : ''}`.trim()}
                        to={item.to}
                        onClick={closeAllMenus}
                      >
                        {ItemIcon === 'book-open' ? <Icon name="book-open" size={15} /> : <ItemIcon size={15} aria-hidden="true" />}
                        <span>{item.label}</span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="nav-utilities">
            <button
              type="button"
              className="theme-quick-toggle"
              aria-label={activeTheme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              title={activeTheme === 'dark' ? 'Giao diện Sáng' : 'Giao diện Tối'}
              onClick={handleToggleTheme}
            >
              {activeTheme === 'dark' ? <Icon name="sun" size={16} /> : <Icon name="moon" size={16} />}
            </button>

            <div className="nav-settings">
              <SettingsButton
                openerRef={settingsOpenerRef}
                expanded={isSettingsOpen}
                onClick={() => { closeAllMenus(); setSettingsRoute(location.key) }}
              />
            </div>

            {user?.role === 'ADMIN' ? (
              <Link className="nav-link admin-nav-entry" to="/admin" onClick={closeAllMenus}>
                <Shield size={14} aria-hidden="true" className="nav-link-icon" />
                <span className="nav-link-text">Quản trị</span>
              </Link>
            ) : null}

            {isAuthenticated ? (
              <div className="account-menu" ref={accountMenuRef}>
                <button
                  type="button"
                  className="account-trigger"
                  aria-expanded={isAccountOpen}
                  aria-haspopup="menu"
                  aria-label="Mở menu tài khoản"
                  onClick={() => setIsAccountOpen((open) => !open)}
                >
                  <UserCircle aria-hidden="true" />
                  <span>{translate('account', 'Tài khoản')}</span>
                  <ChevronDown aria-hidden="true" className={isAccountOpen ? 'account-chevron-open' : ''} />
                </button>
                {isAccountOpen ? (
                  <div className="account-panel" role="menu" aria-label="Menu tài khoản">
                    <span className="account-email" role="presentation">Tài khoản học tập</span>
                    <Link className="account-menu-item" role="menuitem" to="/profile" onClick={closeAllMenus}>
                      Hồ sơ cá nhân
                    </Link>
                    <Link className="account-menu-item" role="menuitem" to="/practice/saved" onClick={closeAllMenus}>
                      Bài đã lưu
                    </Link>
                    {user?.role === 'ADMIN' ? (
                      <Link className="account-menu-item" role="menuitem" to="/admin" onClick={closeAllMenus}>
                        Quản trị
                      </Link>
                    ) : null}
                    <button className="account-menu-item" role="menuitem" type="button" onClick={handleLogout}>
                      Đăng xuất
                    </button>
                  </div>
                ) : null}
              </div>
            ) : AUTH_PAUSED ? (
              <span className="signin-link guest-mode-pill">
                <TrendingUp size={14} aria-hidden="true" className="nav-link-icon" />
                <span>Chế độ khách</span>
              </span>
            ) : (
              <NavLink className="signin-link" to="/login" onClick={closeAllMenus}>
                <Icon name="log-in" size={14} className="nav-link-icon" />
                <span>{translate('signIn', 'Đăng nhập')}</span>
              </NavLink>
            )}
          </div>
        </div>
      </nav>

      {isSettingsOpen ? (
        <PreferenceProvider>
          <SettingsDrawer open onClose={() => setSettingsRoute(null)} openerRef={settingsOpenerRef} />
        </PreferenceProvider>
      ) : null}
    </header>
  )
}

export default Navbar
