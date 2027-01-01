import { BookmarkPlus, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Button from '../components/common/Button'
import GlassCard from '../components/common/GlassCard'
import PlaceholderPage from './PlaceholderPage'
import { useAuth } from '../features/auth/AuthProvider'
import { AUTH_PAUSED } from '../features/auth/authConfig'
import { practiceFixtures } from '../features/reading/practiceFixtures'
import {
  fetchPracticeSets,
  savePracticeAnswers,
  startPracticeAttempt,
  submitListeningAttempt,
  submitPracticeAttempt,
  submitReadingAttempt,
} from '../features/reading/practiceApi'
import { createVocabularyItem } from '../services/vocabularyApi'
import FloatingTutor from '../components/tutor/FloatingTutor'
import { SplitLearningWorkspace } from '../components/workspace/SplitLearningWorkspace'
import { ReadingPassagePane } from '../components/workspace/ReadingPassagePane'
import { ReadingQuestionPane } from '../components/workspace/ReadingQuestionPane'
import { saveSessionSnapshot, loadSessionSnapshot } from '../features/session/sessionStorage'
import { validateSessionSnapshot } from '../features/session/sessionContinuity'
import { usePreferences } from '../features/preferences/PreferenceProvider'
import ListeningPracticeWorkspace from '../components/listening/ListeningPracticeWorkspace'
import '../components/workspace/workspace.css'

const TEXT_SCALES = [0.9, 1, 1.1, 1.2]

function estimateBand(score, total) {
  if (!total || total <= 0) return null
  const pct = score / total
  const raw = 4.0 + pct * 4.5
  return (Math.round(raw * 2) / 2).toFixed(1)
}

function PracticeSkillSession({ skill, fixture }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [availableSets, setAvailableSets] = useState([fixture])
  const [setQuery, setSetQuery] = useState('')
  const requestedSetId = searchParams.get('setId')

  useEffect(() => {
    let active = true
    fetchPracticeSets(skill)
      .then((sets) => {
        if (active && Array.isArray(sets) && sets.length > 0) setAvailableSets(sets)
      })
      .catch(() => {})
    return () => { active = false }
  }, [skill])

  const practiceSet = (requestedSetId && availableSets.find((s) => (s.setId ?? s.id) === requestedSetId))
    ?? availableSets[0]
    ?? fixture
  const setId = practiceSet.setId ?? practiceSet.id
  const questionIdentity = practiceSet.questions?.map(({ id, prompt, options }) => [id, prompt, options]) ?? []
  const filteredSets = setQuery.trim()
    ? availableSets.filter((s) => `${s.title ?? ''} ${s.description ?? ''}`.toLowerCase().includes(setQuery.trim().toLowerCase()))
    : availableSets

  function selectSet(nextId) {
    setSearchParams(nextId ? { setId: nextId } : {}, { replace: true })
  }

  return (
    <PracticeSetSession
      key={JSON.stringify([setId, questionIdentity])}
      skill={skill}
      practiceSet={practiceSet}
      availableSets={availableSets}
      filteredSets={filteredSets}
      setQuery={setQuery}
      onSearchQueryChange={setSetQuery}
      onSelectSet={selectSet}
    />
  )
}

function PracticeSetSession({
  skill,
  practiceSet,
  availableSets = [],
  filteredSets = [],
  setQuery = '',
  onSearchQueryChange,
  onSelectSet,
}) {
  const { user, isAuthenticated } = useAuth()
  const { preferences } = usePreferences()
  const setId = practiceSet.setId ?? practiceSet.id
  const questions = practiceSet.questions ?? []

  const [answers, setAnswers] = useState({})
  const [currentQuestionId, setCurrentQuestionId] = useState(() => {
    if (user?.id) {
      const loaded = loadSessionSnapshot(user.id)
      const validated = validateSessionSnapshot(loaded, { validSetIds: [setId] })
      if (validated?.currentQuestionId && questions.some((q) => q.id === validated.currentQuestionId)) {
        return validated.currentQuestionId
      }
    }
    return practiceSet.questions?.[0]?.id ?? null
  })
  const [result, setResult] = useState(null)
  const [durableAttempt, setDurableAttempt] = useState(null)
  const [error, setError] = useState('')
  const [flaggedIds, setFlaggedIds] = useState(() => new Set())
  const [reviewedIds, setReviewedIds] = useState(() => new Set())
  const [remainingSeconds, setRemainingSeconds] = useState(60 * 60)
  const [timerExpired, setTimerExpired] = useState(false)
  const [timerPaused, setTimerPaused] = useState(false)
  const [textScaleIndex, setTextScaleIndex] = useState(1)
  const [highlightEnabled, setHighlightEnabled] = useState(true)
  const [showUnansweredReview, setShowUnansweredReview] = useState(false)
  const [savedReviewIds, setSavedReviewIds] = useState(() => new Set())
  const [savingReviewId, setSavingReviewId] = useState('')
  const textScale = TEXT_SCALES[textScaleIndex] ?? 1

  useEffect(() => {
    if (!isAuthenticated || !['reading', 'listening'].includes(skill)) return undefined
    let active = true
    const idempotencyKey = `${skill}:${setId}`
    startPracticeAttempt(skill, setId, `${setId}:v1`, idempotencyKey)
      .then((attempt) => {
        if (!active || !attempt?.id) return
        setDurableAttempt(attempt)
        if (attempt.answers && Object.keys(attempt.answers).length) setAnswers(attempt.answers)
      })
      .catch(() => {})
    return () => { active = false }
  }, [isAuthenticated, skill, setId])

  useEffect(() => {
    if (skill !== 'reading' || !preferences.timerDefaultEnabled || timerPaused) return undefined
    const startedAt = durableAttempt?.startedAt ? Date.parse(durableAttempt.startedAt) : Date.now()
    const update = () => {
      const next = Math.max(0, 60 * 60 - Math.floor((Date.now() - startedAt) / 1000))
      setRemainingSeconds(next)
      setTimerExpired(next === 0)
    }
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [durableAttempt?.startedAt, preferences.timerDefaultEnabled, skill, timerPaused])

  const activeQuestionId = questions.some((question) => question.id === currentQuestionId)
    ? currentQuestionId
    : questions[0]?.id ?? null

  const handleSelectQuestion = (newId) => {
    setCurrentQuestionId(newId)
    if (user?.id) {
      saveSessionSnapshot(user.id, {
        skill,
        setId,
        currentQuestionId: newId,
      })
    }
  }

  const toggleId = (setter, id) => setter((current) => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setResult(null)
    if (!isAuthenticated && !AUTH_PAUSED) {
      setError('Đăng nhập để lưu kết quả luyện tập.')
      return
    }
    if (timerExpired) {
      setError('Thời gian luyện tập đã hết. Hãy xem lại kết quả đã lưu của bạn.')
      return
    }
    try {
      if (skill === 'reading' && durableAttempt?.id) {
        const submitted = await submitReadingAttempt(skill, setId, durableAttempt.id, answers, `${skill}:${setId}`)
        setResult({ ...submitted, attemptId: submitted.id })
      } else if (skill === 'listening' && durableAttempt?.id) {
        const submitted = await submitListeningAttempt(skill, setId, durableAttempt.id, answers, `${skill}:${setId}`)
        setResult({ ...submitted, attemptId: submitted.id })
      } else {
        setResult(await submitPracticeAttempt(skill, setId, answers))
      }
    } catch (submissionError) {
      setError(submissionError.message)
    }
  }

  async function handleSaveReviewVocab(item, index) {
    const key = item.questionId || `q-${index}`
    setSavingReviewId(key)
    const rawPhrase = String(item.evidenceQuote || item.explanation || item.prompt || '').trim()
    const word = rawPhrase.split(/[.,;:!?]/)[0].trim().slice(0, 68) || `Câu ${index + 1} (${skill.toUpperCase()})`
    try {
      await createVocabularyItem({
        word,
        meaning: item.explanation || `Đáp án chuẩn: ${item.answerKey}`,
        exampleSentence: item.evidenceQuote || item.prompt || '',
        note: `${skill.toUpperCase()} · ${practiceSet.title ?? practiceSet.name}`,
        source: skill.toLowerCase(),
      })
      setSavedReviewIds((current) => new Set(current).add(key))
    } catch {
      // keep review intact if offline
    } finally {
      setSavingReviewId('')
    }
  }

  const reviewItems = Array.isArray(result?.review) ? result.review : []
  const estimatedBand = result ? estimateBand(result.score, result.total) : null
  const resultAttemptId = result?.attemptId ?? result?.id
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length
  const unansweredItems = questions
    .map((q, idx) => ({ id: q.id, number: idx + 1 }))
    .filter((item) => !answers[item.id])
  const flaggedItems = questions
    .map((q, idx) => ({ id: q.id, number: idx + 1 }))
    .filter((item) => flaggedIds.has(item.id))
  const timerUrgency = remainingSeconds <= 60 ? 'is-danger' : remainingSeconds <= 300 ? 'is-warn' : ''

  const jumpToQuestion = (questionId) => {
    handleSelectQuestion(questionId)
    setShowUnansweredReview(false)
    if (skill === 'listening') {
      document.getElementById(`listening-question-${questionId}`)?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'nearest',
      })
    }
  }

  return (
    <section
      className={`practice-page practice-page-editorial practice-room-shell${skill === 'reading' ? ' practice-page-reading' : ''}${skill === 'listening' ? ' practice-page-listening' : ''}`}
      aria-labelledby="practice-title"
    >
      <div className="practice-page-header practice-room-header">
        <div className="practice-room-header-main">
          <p className="eyebrow">LUYỆN TẬP {practiceSet.name.toUpperCase()}</p>
          <h1 id="practice-title" className="font-display">{practiceSet.name} practice</h1>
          {practiceSet.title && practiceSet.title !== practiceSet.name ? (
            <p className="practice-active-set-title">{practiceSet.title}</p>
          ) : null}
          <p className="foundation-copy">{practiceSet.description}</p>
        </div>
        {availableSets.length > 1 ? (
          <div className="practice-set-picker-bar">
            <label htmlFor="practice-set-picker" className="eyebrow">
              KHO ĐỀ ({availableSets.length}):
            </label>
            <input
              type="search"
              className="kho-de-search-input exam-input"
              aria-label="Lọc đề trong kho"
              placeholder="Lọc tên đề (vd: BBC, Rags, Reith)..."
              value={setQuery}
              onChange={(event) => onSearchQueryChange?.(event.target.value)}
            />
            <select
              id="practice-set-picker"
              className="kho-de-select exam-select"
              aria-label="Chọn bộ đề trong kho"
              value={setId}
              onChange={(event) => onSelectSet?.(event.target.value)}
            >
              {(filteredSets.length > 0 ? filteredSets : availableSets).map((item) => {
                const itemId = item.setId ?? item.id
                return (
                  <option key={itemId} value={itemId}>
                    {`${(item.title ?? item.name ?? '').trim()} (${item.questions?.length ?? 0} câu)`}
                  </option>
                )
              })}
            </select>
          </div>
        ) : null}
      </div>

      <form className="practice-form practice-room-form" onSubmit={handleSubmit}>
        <div className="practice-room-bar" role="region" aria-label="Thanh công cụ luyện tập">
          <div className="practice-room-bar-left">
            <span className="exam-progress-pill" aria-live="polite">
              Đã trả lời {answeredCount}/{questions.length}
            </span>
            {flaggedItems.length > 0 ? (
              <span className="exam-flag-summary-pill">⚑ {flaggedItems.length} đánh dấu</span>
            ) : null}
          </div>

          <div className="practice-room-bar-right">
            {skill === 'reading' && preferences.timerDefaultEnabled ? (
              <div className={`practice-timer exam-timer-pill ${timerUrgency}`} role="timer" aria-label="Thời gian còn lại">
                <span className="exam-timer-label">THỜI GIAN CÒN LẠI</span>
                <strong className="exam-timer-digits">
                  {timerExpired ? 'Hết giờ' : `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`}
                </strong>
                {!timerExpired ? (
                  <button
                    type="button"
                    className="exam-timer-toggle"
                    aria-pressed={timerPaused}
                    onClick={() => setTimerPaused((p) => !p)}
                  >
                    {timerPaused ? 'Tiếp tục' : 'Tạm dừng'}
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className="exam-tools-group" role="group" aria-label="Tùy chỉnh hiển thị">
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
            </div>
          </div>
        </div>

        {skill === 'listening' ? (
          <ListeningPracticeWorkspace
            questions={questions}
            answers={answers}
            audioUrl={practiceSet.audioUrl}
            attachments={practiceSet.attachments}
            passage={practiceSet.passage}
            flaggedIds={flaggedIds}
            textScale={textScale}
            onToggleFlag={(id) => toggleId(setFlaggedIds, id)}
            onAnswer={(id, value) => {
              handleSelectQuestion(id)
              setAnswers((current) => {
                const next = { ...current, [id]: value }
                if (durableAttempt?.id) void savePracticeAnswers(durableAttempt.id, next).catch(() => {})
                return next
              })
            }}
          />
        ) : null}

        {skill === 'reading' && Array.isArray(practiceSet.attachments) && practiceSet.attachments.length > 0 ? (
          <div className="listening-attachments-list">
            {practiceSet.attachments.map((att) => (
              <a key={att.url} href={att.url} target="_blank" rel="noreferrer" className="exam-secondary-link">
                {att.label}
              </a>
            ))}
          </div>
        ) : null}

        {skill === 'reading' ? (
          <SplitLearningWorkspace
            workspace="reading"
            leftLabel="Nội dung"
            rightLabel="Câu hỏi"
            textScale={textScale}
            left={
              <ReadingPassagePane
                practiceSet={practiceSet}
                highlightEnabled={highlightEnabled}
                onToggleHighlight={setHighlightEnabled}
              />
            }
            right={
              <ReadingQuestionPane
                questions={questions}
                currentQuestionId={activeQuestionId}
                answers={answers}
                flaggedIds={flaggedIds}
                reviewedIds={reviewedIds}
                onSelect={handleSelectQuestion}
                onAnswer={(id, value) => {
                  handleSelectQuestion(id)
                  setAnswers((current) => {
                    const next = { ...current, [id]: value }
                    if (durableAttempt?.id) void savePracticeAnswers(durableAttempt.id, next).catch(() => {})
                    return next
                  })
                  setReviewedIds((current) => {
                    const next = new Set(current)
                    next.delete(id)
                    return next
                  })
                  setResult(null)
                }}
                onToggleFlag={(id) => toggleId(setFlaggedIds, id)}
                onToggleReviewed={(id) => toggleId(setReviewedIds, id)}
              />
            }
          />
        ) : skill === 'listening' ? null : questions.map((question, index) => (
          <GlassCard className="practice-question" key={question.id}>
            <p className="practice-question-number">CÂU {index + 1}</p>
            <h2>{question.prompt}</h2>
            <div className="practice-options" role="radiogroup" aria-label={`Đáp án cho câu ${index + 1}`}>
              {question.options.map((option, optionIndex) => {
                const value = String.fromCharCode(65 + optionIndex)
                return (
                  <label key={option} className="practice-option">
                    <input
                      type="radio"
                      name={question.id}
                      value={value}
                      checked={answers[question.id] === value}
                      onChange={() => {
                        handleSelectQuestion(question.id)
                        setAnswers((current) => {
                          const next = { ...current, [question.id]: value }
                          if (durableAttempt?.id) void savePracticeAnswers(durableAttempt.id, next).catch(() => {})
                          return next
                        })
                      }}
                    />
                    <span>{value}. {option}</span>
                  </label>
                )
              })}
            </div>
          </GlassCard>
        ))}

        {error ? <p className="auth-error" role="alert">{error}</p> : null}

        {result ? (
          <div className="practice-result-stack">
            <GlassCard className="practice-result exam-scorecard" role="status">
              <div className="exam-scorecard-row">
                <div className="exam-scorecard-main">
                  <strong>{result.score}/{result.total}</strong>
                  {estimatedBand ? (
                    <span className="status-pill status-new">{`Band ước lượng ${estimatedBand} · Ước lượng tham khảo`}</span>
                  ) : null}
                  <span>Kết quả đã được lưu trong tiến độ của bạn.</span>
                </div>
                {resultAttemptId ? (
                  <Link className="button button-secondary button-sm" to={`/practice/results/${resultAttemptId}`}>
                    Xem báo cáo chi tiết
                  </Link>
                ) : null}
              </div>
            </GlassCard>

            {reviewItems.length > 0 ? (
              <section className="practice-review-list" aria-label="Chữa bài chi tiết từng câu">
                <h2 className="font-display exam-review-heading">
                  Chữa bài chi tiết &amp; Dẫn chứng ({reviewItems.length} câu)
                </h2>
                {reviewItems.map((item, idx) => {
                  const key = item.questionId || `review-${idx}`
                  const matchedQ = questions.find((q) => q.id === item.questionId)
                  const promptText = item.prompt || matchedQ?.prompt || `Câu ${idx + 1}`
                  const isSaved = savedReviewIds.has(key)
                  return (
                    <GlassCard
                      key={key}
                      className={`practice-review-item ${item.correct ? 'is-correct' : 'is-wrong'}`}
                    >
                      <div className="exam-review-item-head">
                        <strong>{`Câu ${idx + 1}`}</strong>
                        <div className="exam-review-badges">
                          {item.questionType ? (
                            <span className="status-pill status-learning">{item.questionType}</span>
                          ) : null}
                          <span className={`status-pill ${item.correct ? 'status-mastered' : 'status-new'}`}>
                            {item.correct ? 'Chính xác' : 'Cần xem lại'}
                          </span>
                        </div>
                      </div>
                      <p className="exam-review-prompt">{promptText}</p>
                      <div className="exam-review-answers">
                        <span>Bạn chọn: <strong>{item.selected || 'Chưa trả lời'}</strong></span>
                        <span>Đáp án chuẩn: <strong className="exam-answer-key">{item.answerKey}</strong></span>
                      </div>
                      {item.explanation ? (
                        <p className="exam-review-explanation">{item.explanation}</p>
                      ) : null}
                      {item.evidenceQuote ? (
                        <blockquote className="evidence-quote-box">
                          “{item.evidenceQuote}”
                        </blockquote>
                      ) : null}
                      <div className="exam-review-item-actions">
                        <button
                          type="button"
                          className="button button-secondary button-sm"
                          disabled={savingReviewId === key || isSaved}
                          onClick={() => handleSaveReviewVocab(item, idx)}
                        >
                          <span className="button-label">
                            {isSaved ? (
                              <><Check size={14} aria-hidden="true" /> Đã lưu từ vựng</>
                            ) : (
                              <><BookmarkPlus size={14} aria-hidden="true" /> Lưu từ/cụm vào Sổ từ vựng</>
                            )}
                          </span>
                        </button>
                      </div>
                    </GlassCard>
                  )
                })}
              </section>
            ) : null}
          </div>
        ) : null}

        <div className="practice-submit-bar" role="region" aria-label="Khu vực nộp bài và kiểm tra câu chưa trả lời">
          <div className="practice-submit-review">
            <span className="practice-submit-summary">
              {unansweredItems.length > 0
                ? `Còn ${unansweredItems.length}/${questions.length} câu chưa trả lời`
                : `Đã trả lời đủ ${questions.length}/${questions.length} câu`}
            </span>
            {unansweredItems.length > 0 || flaggedItems.length > 0 ? (
              <button
                type="button"
                className="exam-tool-chip"
                aria-expanded={showUnansweredReview}
                onClick={() => setShowUnansweredReview((v) => !v)}
              >
                {showUnansweredReview ? 'Ẩn danh sách kiểm tra' : 'Kiểm tra câu chưa làm'}
              </button>
            ) : null}
          </div>

          {showUnansweredReview && (unansweredItems.length > 0 || flaggedItems.length > 0) ? (
            <div className="practice-unanswered-panel">
              {unansweredItems.length > 0 ? (
                <div className="exam-review-group">
                  <span>Câu chưa trả lời:</span>
                  <div className="exam-review-chips">
                    {unansweredItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="exam-q-pill"
                        onClick={() => jumpToQuestion(item.id)}
                      >
                        Câu {item.number}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {flaggedItems.length > 0 ? (
                <div className="exam-review-group">
                  <span>Câu đã đánh dấu:</span>
                  <div className="exam-review-chips">
                    {flaggedItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="exam-q-pill is-flagged"
                        onClick={() => jumpToQuestion(item.id)}
                      >
                        ⚑ Câu {item.number}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="practice-actions">
            <Button type="submit" variant="primary" size="lg" disabled={timerExpired}>Nộp bài</Button>
            <Link className="button button-secondary button-lg" to="/">Về trang chủ</Link>
          </div>
        </div>
      </form>
      <FloatingTutor
        context={{
          skill: skill.toUpperCase(),
          lessonId: practiceSet.setId ?? practiceSet.id,
          exerciseId: practiceSet.setId ?? practiceSet.id,
          questionId: activeQuestionId,
          ...(result?.attemptId || result?.id ? { attemptId: result.attemptId ?? result.id } : {}),
        }}
      />
    </section>
  )
}

function PracticePage() {
  const { skill } = useParams()
  const fixture = practiceFixtures[skill]
  if (!fixture) {
    return <PlaceholderPage title="Practice area unavailable." description={`The practice skill “${skill}” is not available.`} />
  }
  return <PracticeSkillSession key={skill} skill={skill} fixture={fixture} />
}

export default PracticePage
