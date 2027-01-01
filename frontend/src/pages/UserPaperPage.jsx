import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Button from '../components/common/Button'
import GlassCard from '../components/common/GlassCard'
import SkillExamRoom from '../components/exam-hall/SkillExamRoom'
import { admitUserPaper, examFromGenerated, generateUserPaper } from '../features/exam-hall/userPaper'
import '../styles/skill-exam.css'

const SKILLS = [
  ['LISTENING', 'Listening'],
  ['READING', 'Reading'],
  ['WRITING', 'Writing'],
  ['SPEAKING', 'Speaking'],
]

export default function UserPaperPage() {
  const [skill, setSkill] = useState('READING')
  const [sourceText, setSourceText] = useState('')
  const [image, setImage] = useState(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [paper, setPaper] = useState(null)
  const [saved, setSaved] = useState('')
  const fileInputRef = useRef(null)

  function handleClearImage() {
    setImage(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      const generated = await generateUserPaper({ skill, sourceText, image })
      setSaved('')
      setPaper({
        meta: generated,
        exam: examFromGenerated(generated),
      })
    } catch (cause) {
      setPaper(null)
      setError(cause.message)
    } finally {
      setPending(false)
    }
  }

  if (paper) {
    const needsLogin = /đăng nhập|401|unauthorized/i.test(error)
    return (
      <div className="skill-exam-lobby">
        <p className="skill-exam-kicker">{paper.meta.disclaimer}</p>
        <p style={{ margin: 0, color: 'var(--text-secondary, #b7c0cf)', fontSize: '0.9rem' }}>
          Cách sinh: {paper.meta.generator}. Nguồn: {paper.meta.sourceKind}.
        </p>
        <div className="user-paper-toolbar">
          <Button type="button" variant="secondary" size="sm" onClick={() => setPaper(null)}>Tạo đề khác</Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              setError('')
              admitUserPaper(paper.meta)
                .then((savedPaper) => setSaved(`Đã cho vào kho. Nguồn: ${savedPaper.contributorName}.`))
                .catch((cause) => setError(cause.message))
            }}
          >
            Cho vào kho đề
          </Button>
          {needsLogin ? (
            <Link to="/login" className="button button-secondary button-sm">Đăng nhập ngay</Link>
          ) : null}
          <Link to="/practice/exam" className="button button-secondary button-sm">
            Về kho đề
          </Link>
        </div>
        {saved ? <p role="status" className="user-paper-status">{saved}</p> : null}
        {error ? <p role="alert" className="user-paper-alert">{error}</p> : null}
        <SkillExamRoom exam={paper.exam} />
      </div>
    )
  }

  return (
    <section className="skill-exam-lobby" aria-labelledby="user-paper-title">
      <div className="search-page-header" style={{ marginBottom: 0 }}>
        <p className="eyebrow">Đề của bạn</p>
        <h1 id="user-paper-title" className="font-display" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', marginBlock: '0.2rem' }}>
          Sinh đề từ bài viết hoặc ảnh
        </h1>
        <p className="foundation-copy" style={{ marginBottom: 0 }}>
          Dán bài đọc, hội thoại hoặc đề bài tiếng Anh (dòng đầu có thể làm tiêu đề). Nội dung không phải đề sẽ bị từ chối ngay; đề hợp lệ có thể lưu vào kho chung.
        </p>
      </div>
      <GlassCard className="user-paper-form-card" style={{ padding: 'clamp(1.15rem, 2.5vw, 1.5rem)' }}>
        <form className="skill-exam-question" onSubmit={submit}>
          <div className="user-paper-toolbar" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <label htmlFor="user-paper-skill" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>Kỹ năng</span>
              <select
                id="user-paper-skill"
                className="kho-de-select"
                value={skill}
                onChange={(event) => setSkill(event.target.value)}
                style={{
                  padding: '0.5rem 0.75rem',
                  borderRadius: '0.6rem',
                  border: '1px solid var(--border, rgba(229, 201, 130, 0.35))',
                  background: 'var(--surface-raised, #17253d)',
                  color: 'var(--text, #f5f7fa)',
                }}
              >
                {SKILLS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <div className="user-paper-file-picker" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
              <input
                ref={fileInputRef}
                id="user-paper-image"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(event) => setImage(event.target.files?.[0] ?? null)}
              />
              <label
                htmlFor="user-paper-image"
                className="button button-secondary button-sm"
                style={{
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  border: '1px dashed var(--border-strong, rgba(229, 201, 130, 0.55))',
                  background: 'var(--surface-raised, rgba(23, 37, 61, 0.72))',
                }}
              >
                <span>Chọn ảnh đề bài (PNG/JPEG/WEBP)</span>
              </label>
              {image ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span
                    className="status-pill"
                    style={{
                      padding: '0.28rem 0.65rem',
                      borderRadius: '999px',
                      border: '1px solid var(--border, rgba(229, 201, 130, 0.35))',
                      background: 'var(--surface-raised, #17253d)',
                      color: 'var(--gold-light, #e5c982)',
                      fontSize: '0.84rem',
                      maxWidth: '220px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={image.name}
                  >
                    {image.name}
                  </span>
                  <button
                    type="button"
                    className="button button-secondary button-sm"
                    onClick={handleClearImage}
                    aria-label="Xóa ảnh đã chọn"
                  >
                    Xóa ảnh
                  </button>
                </div>
              ) : null}
            </div>
          </div>
          <label htmlFor="user-paper-text">Bài viết hoặc hội thoại</label>
          <textarea
            id="user-paper-text"
            rows={4}
            value={sourceText}
            onChange={(event) => setSourceText(event.target.value)}
            placeholder="Dán đoạn tiếng Anh bạn muốn biến thành đề (dòng đầu có thể là tiêu đề)..."
            style={{
              border: '1px solid var(--border, rgba(207, 174, 103, 0.35))',
              background: 'var(--surface-raised, rgba(23, 37, 61, 0.65))',
              color: 'var(--text, #f5f7fa)',
              borderRadius: '0.75rem',
              padding: '0.75rem 0.9rem',
            }}
          />
          {error ? <p role="alert" className="user-paper-alert">{error}</p> : null}
          <div className="user-paper-toolbar">
            <Button type="submit" disabled={pending}>{pending ? 'Đang sinh đề...' : 'Sinh đề và chấm'}</Button>
            <Link to="/practice/exam" className="button button-secondary button-sm">
              Về kho đề có sẵn
            </Link>
          </div>
        </form>
      </GlassCard>
    </section>
  )
}

export function SharedPaperPage() {
  const { id } = useParams()
  const [exam, setExam] = useState(null)
  const [credit, setCredit] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetch(`/api/practice/papers/bank/${id}`, { headers: { Accept: 'application/json' } })
      .then(async (response) => {
        const body = await response.json().catch(() => null)
        if (!response.ok) throw new Error(body?.message ?? 'Không tìm thấy đề.')
        if (!active) return
        setCredit(body.contributorName)
        setExam(examFromGenerated(body.paper))
      })
      .catch((cause) => {
        if (active) setError(cause.message)
      })
    return () => { active = false }
  }, [id])

  if (error) return <p role="alert">{error}</p>
  if (!exam) return <p role="status">Đang mở đề đã nhận...</p>
  return (
    <div className="skill-exam-lobby">
      <p>Nguồn: {credit}</p>
      <SkillExamRoom exam={exam} />
    </div>
  )
}
