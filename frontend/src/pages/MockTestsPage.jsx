import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Headphones,
  Mic,
  PenTool,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import Icon from '../components/common/Icon'
import GlassCard from '../components/common/GlassCard'
import { listMockTestCatalog } from '../services/mockTestApi'
import '../styles/exam-lobby.css'

const SECTION_LABELS = {
  LISTENING: { label: 'Listening', icon: Headphones },
  READING: { label: 'Reading', icon: BookOpen },
  WRITING: { label: 'Writing', icon: PenTool },
  SPEAKING: { label: 'Speaking', icon: Mic },
}

const PREPARATION_CHECKLIST = [
  {
    icon: 'headphones',
    title: 'Tai nghe ổn định',
    desc: 'Kiểm tra âm lượng trước khi vào phần Listening.',
  },
  {
    icon: 'microphone',
    title: 'Micro hoạt động',
    desc: 'Cấp quyền micro cho trình duyệt để thi phần Speaking.',
  },
  {
    icon: Clock3,
    title: 'Quỹ thời gian liên tục',
    desc: 'Dành khoảng 165–180 phút trong không gian yên tĩnh.',
  },
  {
    icon: ShieldCheck,
    title: 'Tự động lưu tiến độ',
    desc: 'Bài làm được lưu nháp liên tục và có thể tạm dừng nếu cần.',
  },
]

function formatSectionLabel(section) {
  const key = String(section?.skill ?? section ?? '').toUpperCase()
  return SECTION_LABELS[key] ?? { label: key || 'Phần thi', icon: ClipboardCheck }
}

export default function MockTestsPage() {
  const [tests, setTests] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadNonce, setReloadNonce] = useState(0)

  const handleRetry = useCallback(() => {
    setLoading(true)
    setError('')
    setReloadNonce((n) => n + 1)
  }, [])

  useEffect(() => {
    let active = true
    Promise.resolve(listMockTestCatalog())
      .then((data) => {
        if (!active) return
        setTests(Array.isArray(data) ? data : [])
        setError('')
      })
      .catch((cause) => {
        if (!active) return
        setError(cause?.message || 'Không thể tải danh sách bài thi thử.')
        setTests(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [reloadNonce])

  return (
    <section className="mock-catalog-page" aria-labelledby="mock-tests-title">
      <GlassCard className="exam-centre-card exam-centre-hero">
        <header className="exam-centre-hero-head">
          <p className="eyebrow">FULL IELTS MOCK TEST</p>
          <h1 id="mock-tests-title">Thi thử IELTS toàn bài</h1>
          <p className="exam-centre-lead">
            Làm Listening, Reading, Writing và Speaking trong một phiên có thời gian thật, lưu tiến độ và xem lại kết quả sau khi nộp. Điểm số là ước lượng tham khảo.
          </p>
        </header>

        <div className="exam-centre-steps" aria-label="Chuẩn bị trước khi thi thử">
          {PREPARATION_CHECKLIST.map((item) => {
            const StepIcon = item.icon
            return (
              <div key={item.title} className="exam-centre-step">
                <span className="exam-centre-step-icon" aria-hidden="true">
                  {typeof StepIcon === 'string' ? <Icon name={StepIcon} size={16} /> : <StepIcon size={16} />}
                </span>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.desc}</span>
                </div>
              </div>
            )
          })}
        </div>
      </GlassCard>

      {loading ? (
        <GlassCard className="exam-centre-card mock-state-card">
          <p role="status" className="mock-catalog-meta">
            Đang tải danh sách bài thi…
          </p>
        </GlassCard>
      ) : error ? (
        <GlassCard className="exam-centre-card mock-state-card is-error" role="alert">
          <p className="eyebrow">TẠM THỜI MẤT KẾT NỐI</p>
          <h2>Không thể tải danh sách bài thi thử</h2>
          <p>{error}</p>
          <div className="mock-state-actions">
            <button type="button" className="exam-lobby-btn" onClick={handleRetry}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>Thử lại</span>
            </button>
            <Link to="/practice/exam" className="exam-lobby-btn exam-lobby-btn-secondary">
              <span>Vào phòng thi từng kỹ năng</span>
              <ChevronRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </GlassCard>
      ) : !tests || tests.length === 0 ? (
        <GlassCard className="exam-centre-card mock-state-card">
          <ClipboardCheck size={28} aria-hidden="true" style={{ color: 'var(--exam-accent)' }} />
          <h2>Hiện chưa có bài thi thử được xuất bản</h2>
          <p>Bạn có thể luyện từng kỹ năng trong phòng thi ảo hoặc kho đề luyện tập.</p>
          <div className="mock-state-actions">
            <Link to="/practice" className="exam-lobby-btn">
              <span>Luyện từng kỹ năng trước</span>
            </Link>
            <Link to="/practice/exam" className="exam-lobby-btn exam-lobby-btn-secondary">
              <span>Mở phòng thi từng kỹ năng</span>
            </Link>
          </div>
        </GlassCard>
      ) : (
        <div className="mock-catalog-grid">
          {tests.map((test) => {
            const sections = Array.isArray(test.sections) ? test.sections : []
            const totalMinutes = Math.round((test.totalTimeLimitSeconds || 0) / 60)

            return (
              <GlassCard key={test.id} className="exam-centre-card mock-catalog-card">
                <div className="exam-skill-card-head">
                  <p className="eyebrow">MOCK TEST</p>
                  <span className="exam-meta-pill exam-meta-pill-accent">
                    <Clock3 size={12} aria-hidden="true" />
                    Có thể lưu tiến độ
                  </span>
                </div>

                <h2>{test.title}</h2>
                <p className="mock-catalog-meta">
                  {sections.length} phần thi · {totalMinutes} phút
                </p>

                <ul className="mock-section-pills" aria-label="Các phần thi">
                  {sections.map((section, idx) => {
                    const info = formatSectionLabel(section)
                    const SecIcon = info.icon
                    const mins = section?.timeLimitSeconds ? ` · ${Math.round(section.timeLimitSeconds / 60)}'` : ''
                    return (
                      <li key={section?.id ?? `${test.id}-${idx}`} className="mock-section-pill">
                        <SecIcon size={13} aria-hidden="true" />
                        <span>{info.label}{mins}</span>
                      </li>
                    )
                  })}
                </ul>

                <div className="mock-prepare-box">
                  <strong>Cần chuẩn bị</strong>
                  <span>Tai nghe (Listening), micro (Speaking) và không gian yên tĩnh trong {totalMinutes} phút.</span>
                </div>

                <div className="mock-catalog-footer">
                  <Link
                    to={`/practice/mock-test?mockTestId=${encodeURIComponent(test.slug)}`}
                    className="exam-lobby-btn"
                  >
                    <span>Bắt đầu thi thử</span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}
    </section>
  )
}
