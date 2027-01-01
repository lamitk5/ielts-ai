import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import Footer from './Footer'
import Navbar from './Navbar'
import AmbientGoldenParticles from '../common/AmbientGoldenParticles'
import CursorStyleLayer from '../common/CursorStyleLayer'
import '../../styles/atelier-redesign.css'
import '../../styles/exam-mode.css'

const AMBIENT_PARTICLE_ROUTES = new Set(['/', '/login', '/register'])
const EXAM_SHELL_OFFSET = '48px'

function isExamRoute(pathname = '') {
  const clean = String(pathname).replace(/\/+$/, '') || '/'
  if (/^\/practice\/exam\/new$/.test(clean)) return false
  if (/^\/practice\/(reading|listening|writing)$/.test(clean)) return true
  if (/^\/practice\/exam\/shared\/[^/]+$/.test(clean)) return true
  if (/^\/practice\/exam\/[^/]+(?:\/[^/]+)?$/.test(clean)) return true
  if (/^\/practice\/mock-test(?:\/[^/]+)?$/.test(clean)) return true
  if (/^\/practice\/[^/]+\/[^/]+\/attempt$/.test(clean)) return true
  return false
}

function isPracticeRoomRoute(pathname = '') {
  const clean = String(pathname).replace(/\/+$/, '') || '/'
  return /^\/practice\/(reading|listening|writing)$/.test(clean)
}

function getExamExitTarget(pathname = '') {
  const clean = String(pathname).replace(/\/+$/, '') || '/'
  if (/^\/practice\/(reading|listening|writing)$/.test(clean)) return '/practice'
  if (/^\/practice\/mock-test(?:\/[^/]+)?$/.test(clean)) return '/mock-tests'
  if (/^\/practice\/[^/]+\/[^/]+\/attempt$/.test(clean)) return '/practice'
  return '/practice/exam'
}

function AppLayout() {
  const location = useLocation()
  const examMode = isExamRoute(location.pathname)
  const practiceRoom = isPracticeRoomRoute(location.pathname)
  const showAmbientParticles = !examMode && AMBIENT_PARTICLE_ROUTES.has(location.pathname)
  const examExitTarget = getExamExitTarget(location.pathname)

  useEffect(() => {
    const root = document.documentElement
    if (examMode) {
      root.dataset.examMode = 'true'
      root.style.setProperty('--exam-shell-offset', EXAM_SHELL_OFFSET)
      if (practiceRoom) {
        root.dataset.practiceRoom = 'true'
      } else {
        delete root.dataset.practiceRoom
      }
    } else {
      delete root.dataset.examMode
      delete root.dataset.practiceRoom
      root.style.removeProperty('--exam-shell-offset')
    }
    return () => {
      delete root.dataset.examMode
      delete root.dataset.practiceRoom
      root.style.removeProperty('--exam-shell-offset')
    }
  }, [examMode, practiceRoom])

  return (
    <div className="app-shell">
      {showAmbientParticles ? <AmbientGoldenParticles /> : null}
      <CursorStyleLayer />
      <a className="skip-link" href="#main-content">Bỏ qua đến nội dung chính</a>
      <Navbar />
      {examMode ? (
        <Link className="exam-mode-exit-link" to={examExitTarget}>
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Thoát phòng thi</span>
        </Link>
      ) : null}
      <main id="main-content" className="page-main" tabIndex="-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

export default AppLayout
