import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import GlassCard from '../components/common/GlassCard'
import { useAuth } from '../features/auth/AuthProvider'
import { AUTH_PAUSED } from '../features/auth/authConfig'
import { getSpeakingAttempts } from '../features/speaking/speakingApi'
import { getSpeakingPrompts } from '../features/speaking/speakingAssessmentApi'
import FloatingTutor from '../components/tutor/FloatingTutor'
import SpeakingStudio from '../components/speaking/SpeakingStudio'

const PART_TABS = [
  { id: 'PART_1', label: 'Part 1 · Phỏng vấn' },
  { id: 'PART_2', label: 'Part 2 · Cue Card' },
  { id: 'PART_3', label: 'Part 3 · Thảo luận' },
]

const PART_LABELS = { PART_1: 'Part 1', PART_2: 'Part 2', PART_3: 'Part 3' }

// Used only when the prompt API is unreachable; the backend bank is the source of truth.
const FALLBACK_PROMPTS = [
  { id: 'speaking-p1-01', part: 'PART_1', prompt: 'Do you enjoy reading in your free time?' },
  { id: 'speaking-p2-01', part: 'PART_2', prompt: 'Describe a place where you like to study. You should say: where it is, how often you go there, what makes it suitable, and explain why you focus better there.' },
  { id: 'speaking-p3-01', part: 'PART_3', prompt: 'How can cities support lifelong learning?' },
].map((item) => ({ ...item, promptId: item.id }))

function partLabel(promptId) {
  if (promptId?.includes('p2')) return 'Part 2'
  if (promptId?.includes('p3')) return 'Part 3'
  return 'Part 1'
}

function normalizePart(value) {
  const cleaned = String(value ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_')
  if (cleaned === '1' || cleaned === 'PART1' || cleaned === 'PART_1') return 'PART_1'
  if (cleaned === '2' || cleaned === 'PART2' || cleaned === 'PART_2') return 'PART_2'
  if (cleaned === '3' || cleaned === 'PART3' || cleaned === 'PART_3') return 'PART_3'
  return 'PART_1'
}

function formatSpeakingPreview(prompt, maxLength = 120) {
  const cleaned = String(prompt ?? '')
    .replace(/\*\*|__|`/g, '')
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return ''

  const segments = cleaned
    .split(/\s*\|\s*/)
    .map((segment) => segment.trim())
    .filter(Boolean)
  const primary = segments[0] ?? cleaned
  const preview = segments.length > 1 && primary.length < maxLength - 12
    ? `${primary} (+${segments.length - 1} câu)`
    : primary

  if (preview.length <= maxLength) return preview
  const slice = preview.slice(0, maxLength - 1)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > Math.floor(maxLength * 0.6) ? slice.slice(0, lastSpace) : slice
  return `${cut.replace(/[\s,;:|·-]+$/, '')}…`
}

function SpeakingPage() {
  const { isAuthenticated } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [activePart, setActivePart] = useState(() => normalizePart(searchParams.get('part')))
  const [prompts, setPrompts] = useState(FALLBACK_PROMPTS)
  const [promptId, setPromptId] = useState(() => {
    const initialPart = normalizePart(searchParams.get('part'))
    return FALLBACK_PROMPTS.find((item) => item.part === initialPart)?.id ?? FALLBACK_PROMPTS[0].id
  })
  const [history, setHistory] = useState({ status: 'idle', items: [] })
  const [topicQuery, setTopicQuery] = useState('')

  useEffect(() => {
    window.scrollTo?.(0, 0)
  }, [searchParams])

  useEffect(() => {
    const urlPart = searchParams.get('part')
    if (urlPart) {
      const normalized = normalizePart(urlPart)
      setActivePart(normalized)
      const firstInPart = prompts.find((item) => item.part === normalized)
      if (firstInPart) setPromptId(firstInPart.id)
    }
  }, [searchParams, prompts])

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(getSpeakingPrompts)
      .then((items) => {
        const usable = items.filter((item) => item.id && item.part && item.prompt)
        if (active && usable.length > 0) {
          setPrompts(usable)
          setPromptId((current) => (usable.some((item) => item.id === current) ? current : usable[0].id))
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const canUseHistory = isAuthenticated || AUTH_PAUSED

  const loadHistory = useCallback(() => {
    if (!canUseHistory) {
      setHistory({ status: 'idle', items: [] })
      return () => {}
    }
    let active = true
    setHistory((current) => ({ status: current.items.length ? 'ready' : 'loading', items: current.items }))
    getSpeakingAttempts()
      .then((items) => active && setHistory({ status: 'ready', items: Array.isArray(items) ? items : [] }))
      .catch(() => active && setHistory({ status: 'error', items: [] }))
    return () => { active = false }
  }, [canUseHistory])

  useEffect(() => loadHistory(), [loadHistory])

  const filteredPrompts = prompts.filter((item) => {
    if (item.part !== activePart) return false
    if (!topicQuery.trim()) return true
    return item.prompt.toLowerCase().includes(topicQuery.trim().toLowerCase())
  })
  const partPrompts = prompts.filter((item) => item.part === activePart)
  const visiblePrompts = filteredPrompts.length > 0 ? filteredPrompts : (partPrompts.length > 0 ? partPrompts : prompts)
  const question = visiblePrompts.find((item) => item.id === promptId) ?? visiblePrompts[0]

  function handleSelectPart(part) {
    setActivePart(part)
    const first = prompts.find((item) => item.part === part)
    if (first) setPromptId(first.id)
    setSearchParams(part === 'PART_1' ? {} : { part }, { replace: true })
  }

  return (
    <section
      className="speaking-page speaking-page-editorial"
      aria-labelledby="speaking-title"
      style={{ paddingBottom: '5rem' }}
    >
      <div className="speaking-page-header" style={{ textAlign: 'left' }}>
        <p className="eyebrow">LUYỆN TẬP SPEAKING</p>
        <h1 id="speaking-title" className="font-display">Speaking practice</h1>
        <p className="foundation-copy" style={{ marginLeft: 0 }}>
          Ghi âm câu trả lời, nhận transcript, lỗi ngữ pháp (LanguageTool) và phân tích ngữ âm (Praat). Chấm 100% cục bộ, không cần mô hình AI bên thứ ba.
        </p>
      </div>

      {/* Part Filter Tabs — keeps selection compact so Studio stays above the fold */}
      <div role="tablist" aria-label="Chọn phần thi Speaking" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
        {PART_TABS.map((tab) => {
          const selected = tab.id === activePart
          const count = prompts.filter((item) => item.part === tab.id).length
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className="speaking-prompt-option"
              style={{
                padding: '0.5rem 0.9rem',
                borderColor: selected ? 'var(--gold, #cfae67)' : undefined,
                color: selected ? 'var(--text-primary, #f5f7fa)' : undefined,
              }}
              onClick={() => handleSelectPart(tab.id)}
            >
              <strong>{tab.label}</strong> ({count})
            </button>
          )
        })}
      </div>

      {/* Studio placed immediately above the compact prompt drawer so Recording is visible without scrolling */}
      <SpeakingStudio
        key={question.id}
        question={question}
        isLast
        onAssessed={(assessed) => { if (assessed?.attemptId) loadHistory() }}
      />

      <div style={{ marginTop: '1.25rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <p className="eyebrow" style={{ margin: 0 }}>
            ĐỔI ĐỀ TRONG {PART_LABELS[activePart]?.toUpperCase()} ({filteredPrompts.length} ĐỀ)
          </p>
          <input
            type="search"
            className="kho-de-search-input"
            aria-label="Tìm chủ đề Speaking"
            placeholder="Tìm chủ đề (vd: photos, history, 🔥)..."
            value={topicQuery}
            onChange={(event) => {
              const next = event.target.value
              setTopicQuery(next)
              const matched = prompts.find((item) => item.part === activePart && item.prompt.toLowerCase().includes(next.trim().toLowerCase()))
              if (matched) setPromptId(matched.id)
            }}
            style={{
              padding: '0.5rem 0.75rem',
              borderRadius: '0.6rem',
              border: '1px solid var(--border, rgba(229, 201, 130, 0.28))',
              background: 'var(--surface-raised, #17253d)',
              color: 'var(--text, #f5f7fa)',
              width: 'min(100%, 360px)',
              minWidth: 'min(100%, 300px)',
            }}
          />
        </div>
        <div
          className="speaking-prompt-picker"
          role="group"
          aria-label="Chọn đề Speaking"
          style={{ maxHeight: '240px', overflowY: 'auto', paddingRight: '0.25rem', marginBlock: 0 }}
        >
          {visiblePrompts.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className="speaking-prompt-option"
              aria-pressed={item.id === question.id}
              onClick={() => setPromptId(item.id)}
            >
              <strong>{PART_LABELS[item.part] ?? item.part} · #{idx + 1}</strong> {formatSpeakingPreview(item.prompt)}
            </button>
          ))}
        </div>
      </div>

      {canUseHistory ? (
        <GlassCard className="practice-history" aria-labelledby="speaking-history-title">
          <div className="practice-history-heading">
            <div>
              <p className="progress-card-kicker">CÂU TRẢ LỜI ĐÃ LƯU</p>
              <h2 id="speaking-history-title" className="font-display">Lịch sử Speaking</h2>
            </div>
          </div>
          {history.status === 'loading' ? <p className="practice-history-muted">Đang tải lịch sử…</p> : null}
          {history.status === 'error' ? <p className="practice-history-muted" role="status">Chưa thể tải lịch sử lúc này.</p> : null}
          {history.status === 'ready' && history.items.length === 0 ? <p className="practice-history-muted">Chưa có câu trả lời đã lưu.</p> : null}
          {history.status === 'ready' && history.items.length > 0 ? (
            <ul className="practice-history-list">
              {history.items.map((item, index) => (
                <li key={`${item.promptId}-${item.createdAt ?? index}`}>
                  <div>
                    <strong>{partLabel(item.promptId)}</strong>
                    <span>{item.overallBandEstimate != null ? `Band ước lượng ${item.overallBandEstimate}` : item.transcript ? `${item.transcript.length} ký tự` : 'Chưa có transcript'}</span>
                  </div>
                  <span>{item.status ?? 'Đã lưu'}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </GlassCard>
      ) : null}

      <FloatingTutor context={{
        skill: 'SPEAKING',
        exerciseId: question.id,
        promptId: question.id,
      }} />
    </section>
  )
}

export default SpeakingPage
