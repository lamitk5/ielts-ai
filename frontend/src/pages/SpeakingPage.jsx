import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import GlassCard from '../components/common/GlassCard'
import { useAuth } from '../features/auth/AuthProvider'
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
  const activePartRef = useRef(activePart)
  const historyGeneration = useRef(0)
  activePartRef.current = activePart

  useEffect(() => {
    window.scrollTo?.(0, 0)
  }, [searchParams])

  useEffect(() => {
    const urlPart = searchParams.get('part')
    if (!urlPart) return
    const normalized = normalizePart(urlPart)
    setActivePart(normalized)
    setPromptId((current) => {
      const stillVisible = prompts.some((item) => item.part === normalized && item.id === current)
      if (stillVisible) return current
      return prompts.find((item) => item.part === normalized)?.id ?? current
    })
  }, [searchParams, prompts])

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(getSpeakingPrompts)
      .then((items) => {
        const usable = items.filter((item) => item.id && item.part && item.prompt)
        if (active && usable.length > 0) {
          const part = activePartRef.current
          setPrompts(usable)
          setPromptId((current) => {
            if (usable.some((item) => item.id === current && item.part === part)) return current
            return usable.find((item) => item.part === part)?.id ?? usable[0].id
          })
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const loadHistory = useCallback(() => {
    const generation = ++historyGeneration.current
    if (!isAuthenticated) {
      setHistory({ status: 'idle', items: [] })
      return
    }
    setHistory((current) => ({ status: current.items.length ? 'ready' : 'loading', items: current.items }))
    getSpeakingAttempts()
      .then((items) => {
        if (generation !== historyGeneration.current) return
        setHistory({ status: 'ready', items: Array.isArray(items) ? items : [] })
      })
      .catch(() => {
        if (generation !== historyGeneration.current) return
        setHistory((current) => ({ status: 'error', items: current.items }))
      })
  }, [isAuthenticated])

  useEffect(() => {
    loadHistory()
    return () => { historyGeneration.current += 1 }
  }, [loadHistory])

  const filteredPrompts = prompts.filter((item) => item.part === activePart)
  const visiblePrompts = filteredPrompts.length > 0 ? filteredPrompts : prompts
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
        <p className="eyebrow" style={{ marginBottom: '0.5rem' }}>
          ĐỔI ĐỀ TRONG {PART_LABELS[activePart]?.toUpperCase()} ({visiblePrompts.length} ĐỀ)
        </p>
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
              <strong>{PART_LABELS[item.part] ?? item.part} · #{idx + 1}</strong> {item.prompt}
            </button>
          ))}
        </div>
      </div>

      {isAuthenticated ? (
        <GlassCard className="practice-history" aria-labelledby="speaking-history-title">
          <div className="practice-history-heading">
            <div>
              <p className="progress-card-kicker">CÂU TRẢ LỜI ĐÃ LƯU</p>
              <h2 id="speaking-history-title" className="font-display">Lịch sử Speaking</h2>
            </div>
          </div>
          {history.status === 'loading' && history.items.length === 0 ? <p className="practice-history-muted">Đang tải lịch sử…</p> : null}
          {history.status === 'error' ? <p className="practice-history-muted" role="status">Chưa thể tải lịch sử lúc này.</p> : null}
          {history.status === 'ready' && history.items.length === 0 ? <p className="practice-history-muted">Chưa có câu trả lời đã lưu.</p> : null}
          {(history.status === 'ready' || history.status === 'error') && history.items.length > 0 ? (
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
