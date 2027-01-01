import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PracticeAttemptStatus from '../components/practice/PracticeAttemptStatus'
import PracticeErrorState from '../components/practice/PracticeErrorState'
import { SplitLearningWorkspace } from '../components/workspace/SplitLearningWorkspace'
import { ReadingPassagePane } from '../components/workspace/ReadingPassagePane'
import { inferIeltsInstruction } from '../components/workspace/ReadingQuestionPane'
import { getPracticeSet } from '../services/practiceCatalogApi'
import { saveAttemptAnswers, startAttempt } from '../services/attemptsApi'
import { submitListeningAttempt, submitReadingAttempt } from '../features/reading/practiceApi'
import '../components/workspace/workspace.css'

const PLAYBACK_RATES = [0.85, 1, 1.15, 1.25]
const TEXT_SCALES = [0.9, 1, 1.1, 1.2]

function formatClock(totalSeconds) {
  const safe = Math.max(0, totalSeconds)
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function PracticeAttemptPage() {
  const { skill, setId } = useParams()
  const navigate = useNavigate()
  const normalizedSkill = String(skill ?? 'reading').toLowerCase()
  const isListening = normalizedSkill === 'listening'
  const defaultDuration = isListening ? 30 * 60 : 60 * 60

  const [practiceSet, setPracticeSet] = useState(null)
  const [attempt, setAttempt] = useState(null)
  const [answers, setAnswers] = useState({})
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [flaggedIds, setFlaggedIds] = useState(() => new Set())
  const [activeIndex, setActiveIndex] = useState(0)
  const [remainingSeconds, setRemainingSeconds] = useState(defaultDuration)
  const [timerPaused, setTimerPaused] = useState(false)
  const [textScaleIndex, setTextScaleIndex] = useState(1)
  const [highlightEnabled, setHighlightEnabled] = useState(true)
  const [showNotes, setShowNotes] = useState(false)
  const [notes, setNotes] = useState('')
  const [showReviewPopover, setShowReviewPopover] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const audioRef = useRef(null)

  const questions = useMemo(() => practiceSet?.questions ?? [], [practiceSet])
  const textScale = TEXT_SCALES[textScaleIndex] ?? 1

  useEffect(() => {
    let active = true
    Promise.all([getPracticeSet(skill, setId), startAttempt({ practiceId: setId, skill })])
      .then(([set, started]) => {
        if (active) {
          setPracticeSet(set)
          setAttempt(started)
          setAnswers(started.answers ?? {})
        }
      })
      .catch((err) => active && setError(err.message))
    return () => { active = false }
  }, [skill, setId])

  useEffect(() => {
    if (!practiceSet || !attempt || submitted || timerPaused) return undefined
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => window.clearInterval(interval)
  }, [practiceSet, attempt, submitted, timerPaused])

  useEffect(() => {
    if (!questions.length) return undefined
    const onKeyDown = (event) => {
      const tag = event.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === '[') {
        event.preventDefault()
        jumpToIndex(Math.max(0, activeIndex - 1))
      } else if (event.key === ']') {
        event.preventDefault()
        jumpToIndex(Math.min(questions.length - 1, activeIndex + 1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIndex, questions])

  async function choose(questionId, value, index) {
    if (typeof index === 'number') setActiveIndex(index)
    const next = { ...answers, [questionId]: value }
    setAnswers(next)
    if (!attempt?.id) return
    try { setAttempt(await saveAttemptAnswers(attempt.id, next)) } catch (err) { setError(err.message) }
  }

  function toggleFlag(questionId) {
    setFlaggedIds((current) => {
      const next = new Set(current)
      if (next.has(questionId)) next.delete(questionId)
      else next.add(questionId)
      return next
    })
  }

  function jumpToIndex(index) {
    const bounded = Math.max(0, Math.min(questions.length - 1, index))
    setActiveIndex(bounded)
    setShowReviewPopover(false)
    const targetQuestion = questions[bounded]
    if (targetQuestion) {
      document.getElementById(`attempt-question-${targetQuestion.id}`)?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'nearest',
      })
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!attempt?.id) return
    try {
      const submitObjectiveAttempt = isListening ? submitListeningAttempt : submitReadingAttempt
      const idempotencyKey = attempt.idempotencyKey ?? `attempt-${setId}`
      const result = await submitObjectiveAttempt(normalizedSkill, setId, attempt.id, answers, idempotencyKey)
      setAttempt(result)
      setSubmitted(true)
      if (result.status === 'FEEDBACK_READY') navigate(`/practice/results/${result.id}`)
    } catch (err) { setError(err.message) }
  }

  const seekAudio = (delta) => {
    const el = audioRef.current
    if (!el || !Number.isFinite(el.currentTime)) return
    const duration = Number.isFinite(el.duration) ? el.duration : Infinity
    el.currentTime = Math.max(0, Math.min(duration, el.currentTime + delta))
  }

  const changeRate = (rate) => {
    setPlaybackRate(rate)
    if (audioRef.current) audioRef.current.playbackRate = rate
  }

  if (error) return <PracticeErrorState message={error} />
  if (!practiceSet || !attempt) {
    return (
      <section className="attempt-room attempt-room-loading">
        <p role="status">Đang chuẩn bị lượt luyện tập…</p>
      </section>
    )
  }

  const title = practiceSet.title ?? practiceSet.name ?? 'Lượt luyện tập'
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length
  const unansweredItems = questions
    .map((q, index) => ({ id: q.id, number: index + 1, index }))
    .filter((item) => !answers[item.id])
  const flaggedItems = questions
    .map((q, index) => ({ id: q.id, number: index + 1, index }))
    .filter((item) => flaggedIds.has(item.id))
  const timerUrgency = remainingSeconds <= 60 ? 'is-danger' : remainingSeconds <= 300 ? 'is-warn' : ''
  const instructionText = inferIeltsInstruction(questions, questions[activeIndex] ?? questions[0], normalizedSkill)

  const leftPane = (
    <div className="attempt-left-pane">
      {practiceSet.audioUrl ? (
        <div className="listening-audio-dock" role="region" aria-label="Khu vực phát audio bài nghe">
          <div className="listening-audio-dock-head">
            <span className="exam-badge">AUDIO BÀI NGHE</span>
            <strong>Audio bài nghe</strong>
          </div>
          <audio
            ref={audioRef}
            controls
            preload="metadata"
            src={practiceSet.audioUrl}
            aria-label="Trình phát audio bài nghe"
            className="listening-native-audio"
          />
          <div className="listening-audio-controls-row">
            <div className="listening-seek-group" role="group" aria-label="Điều chỉnh vị trí phát">
              <button type="button" className="exam-tool-chip" onClick={() => seekAudio(-5)}>−5s</button>
              <button type="button" className="exam-tool-chip" onClick={() => seekAudio(5)}>+5s</button>
            </div>
            <div className="listening-rate-group" role="group" aria-label="Tốc độ phát">
              {PLAYBACK_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  className={`exam-tool-chip${playbackRate === rate ? ' is-active' : ''}`}
                  aria-pressed={playbackRate === rate}
                  onClick={() => changeRate(rate)}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {Array.isArray(practiceSet.attachments) && practiceSet.attachments.length > 0 ? (
        <div className="listening-attachments-card">
          <p className="reading-pane-kicker">TÀI LIỆU ĐÍNH KÈM</p>
          <div className="listening-attachments-list">
            {practiceSet.attachments.map((att) => (
              <a key={att.url} href={att.url} target="_blank" rel="noreferrer" className="exam-secondary-link">
                {att.label}
              </a>
            ))}
          </div>
        </div>
      ) : null}

      {practiceSet.passage?.paragraphs?.length > 0 || typeof practiceSet.passage === 'string' || practiceSet.passage?.text ? (
        <ReadingPassagePane
          practiceSet={practiceSet}
          highlightEnabled={highlightEnabled}
          onToggleHighlight={setHighlightEnabled}
          showTools={!isListening}
        />
      ) : (
        <div className="attempt-left-empty">
          <p className="reading-pane-kicker">{String(skill).toUpperCase()} · HƯỚNG DẪN</p>
          <h2 className="font-display">{title}</h2>
          <p>{practiceSet.description || 'Hoàn thành các câu hỏi ở khung bên cạnh và bấm Nộp bài khi hoàn tất.'}</p>
        </div>
      )}
    </div>
  )

  const rightPane = (
    <div className="attempt-questions-pane">
      <div className="exam-instruction-block" role="note" aria-label="Hướng dẫn dạng câu hỏi IELTS">
        <span className="exam-instruction-kicker">HƯỚNG DẪN IELTS</span>
        <p>{instructionText}</p>
      </div>
      <div className="attempt-question-stack">
        {questions.map((question, index) => {
          const flagged = flaggedIds.has(question.id)
          const answered = Boolean(answers[question.id])
          return (
            <article
              id={`attempt-question-${question.id}`}
              key={question.id}
              className={`practice-question exam-question-card${activeIndex === index ? ' is-active' : ''}`}
              onClick={() => setActiveIndex(index)}
            >
              <div className="exam-question-card-head">
                <div className="reading-question-meta-row">
                  <p className="practice-question-number">CÂU {index + 1}</p>
                  {answered ? <span className="exam-status-chip is-answered">Đã trả lời</span> : null}
                </div>
                <button
                  type="button"
                  className={`exam-flag-btn${flagged ? ' is-flagged' : ''}`}
                  aria-pressed={flagged}
                  onClick={(event) => {
                    event.stopPropagation()
                    toggleFlag(question.id)
                  }}
                >
                  {flagged ? '⚑ Đã đánh dấu' : 'Đánh dấu'}
                </button>
              </div>
              <h2>{question.prompt}</h2>
              <div className="practice-options exam-option-list" role="radiogroup" aria-label={`Đáp án cho câu ${index + 1}`}>
                {question.options.map((option, optionIndex) => {
                  const value = String.fromCharCode(65 + optionIndex)
                  const selected = answers[question.id] === value
                  return (
                    <label key={value} className={`practice-option exam-option-card${selected ? ' is-selected' : ''}`}>
                      <input
                        aria-label={value}
                        type="radio"
                        name={question.id}
                        value={value}
                        checked={selected}
                        onChange={() => choose(question.id, value, index)}
                      />
                      <span className="exam-option-letter" data-letter={value} aria-hidden="true" />
                      <span className="exam-option-text">{value}. {option}</span>
                    </label>
                  )
                })}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )

  const mobileMiniBar = questions.length > 0 ? (
    <div className="attempt-mobile-mini-pills" aria-label="Chuyển nhanh câu hỏi">
      {questions.map((q, index) => {
        const answered = Boolean(answers[q.id])
        const flagged = flaggedIds.has(q.id)
        const current = index === activeIndex
        return (
          <button
            key={q.id}
            type="button"
            className={`exam-q-pill exam-q-pill-sm${answered ? ' is-answered' : ''}${flagged ? ' is-flagged' : ''}${current ? ' is-current' : ''}`}
            onClick={() => jumpToIndex(index)}
          >
            {index + 1}
          </button>
        )
      })}
    </div>
  ) : null

  return (
    <section className="practice-attempt-page attempt-room" aria-labelledby="practice-attempt-title">
      <header className="attempt-room-topbar">
        <div className="attempt-topbar-identity">
          <span className="exam-badge">{String(skill).toUpperCase()}</span>
          <div className="attempt-topbar-title-wrap">
            <h1 id="practice-attempt-title" className="font-display" title={title}>{title}</h1>
            <div className="attempt-topbar-status">
              <PracticeAttemptStatus status={submitted ? attempt.status : 'IN_PROGRESS'} />
            </div>
          </div>
        </div>

        <div className="attempt-topbar-controls">
          <div className={`exam-timer-pill ${timerUrgency}`} role="timer" aria-label="Thời gian còn lại">
            <span className="exam-timer-digits">{formatClock(remainingSeconds)}</span>
            <button
              type="button"
              className="exam-timer-toggle"
              aria-pressed={timerPaused}
              onClick={() => setTimerPaused((paused) => !paused)}
            >
              {timerPaused ? 'Tiếp tục' : 'Tạm dừng'}
            </button>
          </div>

          <span className="exam-progress-pill" aria-live="polite">
            Đã trả lời <strong>{answeredCount}/{questions.length}</strong>
          </span>

          <div className="exam-tools-group" role="group" aria-label="Công cụ phòng luyện">
            <button
              type="button"
              className="exam-tool-chip"
              aria-label="Giảm cỡ chữ"
              disabled={textScaleIndex === 0}
              onClick={() => setTextScaleIndex((i) => Math.max(0, i - 1))}
            >
              A−
            </button>
            <button
              type="button"
              className="exam-tool-chip"
              aria-label="Tăng cỡ chữ"
              disabled={textScaleIndex === TEXT_SCALES.length - 1}
              onClick={() => setTextScaleIndex((i) => Math.min(TEXT_SCALES.length - 1, i + 1))}
            >
              A+
            </button>
            {!isListening ? (
              <button
                type="button"
                className={`exam-tool-chip${highlightEnabled ? ' is-active' : ''}`}
                aria-pressed={highlightEnabled}
                onClick={() => setHighlightEnabled((v) => !v)}
              >
                Highlight
              </button>
            ) : null}
            <button
              type="button"
              className={`exam-tool-chip${showNotes ? ' is-active' : ''}`}
              aria-expanded={showNotes}
              onClick={() => setShowNotes((v) => !v)}
            >
              Ghi chú
            </button>
          </div>
        </div>

        {showNotes ? (
          <div className="exam-notes-popover" role="region" aria-label="Ghi chú nhanh">
            <div className="exam-popover-head">
              <strong>Ghi chú bài làm</strong>
              <button type="button" className="exam-tool-chip" onClick={() => setShowNotes(false)}>Đóng</button>
            </div>
            <textarea
              className="exam-notes-textarea"
              rows={4}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Ghi lại từ khóa, đoạn văn chứa đáp án hoặc câu cần kiểm tra lại…"
            />
          </div>
        ) : null}
      </header>

      <form onSubmit={submit} className="practice-attempt-form attempt-room-form">
        <div className="attempt-room-body">
          <SplitLearningWorkspace
            workspace={isListening ? 'listening' : 'reading'}
            leftLabel={isListening ? 'Đề bài & Audio' : 'Đề bài'}
            rightLabel="Câu hỏi"
            left={leftPane}
            right={rightPane}
            examMode
            textScale={textScale}
            mobileMiniBar={mobileMiniBar}
          />
        </div>

        <footer className="attempt-room-bottombar">
          {showReviewPopover ? (
            <div className="exam-review-popover" role="region" aria-label="Kiểm tra câu chưa trả lời và đã đánh dấu">
              <div className="exam-popover-head">
                <strong>Kiểm tra trước khi nộp ({answeredCount}/{questions.length} đã làm)</strong>
                <button type="button" className="exam-tool-chip" onClick={() => setShowReviewPopover(false)}>Đóng</button>
              </div>
              {unansweredItems.length > 0 ? (
                <div className="exam-review-group">
                  <span>Chưa trả lời ({unansweredItems.length}):</span>
                  <div className="exam-review-chips">
                    {unansweredItems.map((item) => (
                      <button key={item.id} type="button" className="exam-q-pill" onClick={() => jumpToIndex(item.index)}>
                        Câu {item.number}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="exam-review-complete">Bạn đã trả lời tất cả câu hỏi.</p>
              )}
              {flaggedItems.length > 0 ? (
                <div className="exam-review-group">
                  <span>Đã đánh dấu ({flaggedItems.length}):</span>
                  <div className="exam-review-chips">
                    {flaggedItems.map((item) => (
                      <button key={item.id} type="button" className="exam-q-pill is-flagged" onClick={() => jumpToIndex(item.index)}>
                        ⚑ Câu {item.number}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="attempt-bottom-pills" role="navigation" aria-label="Danh sách câu hỏi">
            {questions.map((q, index) => {
              const answered = Boolean(answers[q.id])
              const flagged = flaggedIds.has(q.id)
              const current = index === activeIndex
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`exam-q-pill${answered ? ' is-answered' : ''}${flagged ? ' is-flagged' : ''}${current ? ' is-current' : ''}`}
                  aria-current={current ? 'step' : undefined}
                  aria-label={`Câu ${index + 1}, ${answered ? 'Đã trả lời' : 'Chưa trả lời'}${flagged ? ', Đã đánh dấu' : ''}`}
                  onClick={() => jumpToIndex(index)}
                >
                  {index + 1}
                  {flagged ? <span className="exam-pill-flag" aria-hidden="true">⚑</span> : null}
                </button>
              )
            })}
          </div>

          <div className="attempt-bottom-actions">
            <div className="attempt-prev-next">
              <button
                type="button"
                className="exam-nav-btn"
                disabled={activeIndex <= 0}
                onClick={() => jumpToIndex(activeIndex - 1)}
              >
                Trước
              </button>
              <button
                type="button"
                className="exam-nav-btn"
                disabled={activeIndex >= questions.length - 1}
                onClick={() => jumpToIndex(activeIndex + 1)}
              >
                Tiếp
              </button>
            </div>

            {unansweredItems.length > 0 || flaggedItems.length > 0 ? (
              <button
                type="button"
                className="exam-tool-chip exam-review-trigger"
                aria-expanded={showReviewPopover}
                onClick={() => setShowReviewPopover((v) => !v)}
              >
                {unansweredItems.length > 0 ? `Còn ${unansweredItems.length} câu chưa làm` : `Xem ${flaggedItems.length} câu đánh dấu`}
              </button>
            ) : null}

            <button className="button button-primary exam-submit-btn" type="submit">Nộp bài</button>
            <Link className="button button-secondary exam-exit-btn" to={`/practice/${skill}`}>Thoát</Link>
          </div>
        </footer>
      </form>
    </section>
  )
}

export default PracticeAttemptPage
