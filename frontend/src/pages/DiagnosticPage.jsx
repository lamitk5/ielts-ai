import { ArrowLeft, ArrowRight, Clock, RefreshCw } from 'lucide-react'
import Icon from '../components/common/Icon'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import GlassCard from '../components/common/GlassCard'
import DiagnosticResult from '../components/diagnostic/DiagnosticResult'
import { AUTH_PAUSED } from '../features/auth/authConfig'
import { getQuickPlacementTest, submitQuickPlacementTest } from '../services/diagnosticApi'

const OPTION_LETTERS = ['A', 'B', 'C', 'D']

const SKILL_BADGE_LABELS = {
  READING: 'Reading · Đọc hiểu học thuật',
  LISTENING: 'Listening · Nghe hiểu ngữ cảnh',
  VOCABULARY: 'Vocabulary & Grammar',
  WRITING: 'Writing · Lập luận học thuật',
}

export default function DiagnosticPage() {
  const [test, setTest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [quickResult, setQuickResult] = useState(null)
  const [viewingResult, setViewingResult] = useState(false)

  const loadTest = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getQuickPlacementTest()
      setTest(data)
      if (data?.latestResult && data.latestResult.overallBandEstimate != null) {
        setQuickResult(data.latestResult)
        setViewingResult(true)
      } else {
        setQuickResult(null)
        setViewingResult(false)
      }
    } catch (cause) {
      setError(cause.message || 'Không thể tải bài kiểm tra đầu vào.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadTest()
  }, [loadTest])

  const questions = useMemo(() => (Array.isArray(test?.questions) ? test.questions : []), [test])
  const totalQuestions = questions.length
  const currentQuestion = questions[currentIndex] ?? null
  const answeredCount = useMemo(
    () => questions.reduce((count, q) => count + (answers[q.id] ? 1 : 0), 0),
    [questions, answers],
  )
  const progressPercent = totalQuestions > 0 ? Math.round(((currentIndex + 1) / totalQuestions) * 100) : 0

  function handleChooseOption(questionId, letter) {
    setError('')
    setAnswers((current) => ({ ...current, [questionId]: letter }))
  }

  function handleRetake() {
    setAnswers({})
    setCurrentIndex(0)
    setError('')
    setViewingResult(false)
  }

  async function handleSubmit() {
    if (answeredCount === 0) {
      setError('Hãy chọn ít nhất 1 câu trả lời trước khi nộp bài.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const graded = await submitQuickPlacementTest(answers)
      setQuickResult(graded)
      setViewingResult(true)
    } catch (cause) {
      setError(cause.message || 'Không thể chấm bài kiểm tra lúc này.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="diagnostic-page" aria-labelledby="diagnostic-page-title">
      <div className="diagnostic-page-header">
        <p className="eyebrow">BÀI KIỂM TRA ĐẦU VÀO IELTS</p>
        <h1 id="diagnostic-page-title" className="font-display">
          {test?.title || 'Đánh giá năng lực khởi điểm'}
        </h1>
        <p className="foundation-copy" style={{ marginInline: 0 }}>
          {test?.estimatedMinutes
            ? `${test.estimatedMinutes} phút · ${totalQuestions || 12} câu hỏi chuẩn IELTS giúp ước lượng Band hiện tại và tạo lộ trình nâng điểm cá nhân hóa.`
            : 'Bài kiểm tra nhanh giúp ước lượng Band khởi điểm và đề xuất lộ trình học cá nhân hóa.'}
        </p>
      </div>

      {error ? (
        <div role="alert" className="inline-error" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <span>{error}</span>
          <div style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center' }}>
            <button type="button" className="button button-secondary button-sm" onClick={loadTest}>
              <span className="button-label">
                <RefreshCw size={14} aria-hidden="true" /> Thử lại
              </span>
            </button>
            {!AUTH_PAUSED ? (
              <Link to="/login" className="button button-ghost button-sm">Đăng nhập lại</Link>
            ) : null}
          </div>
        </div>
      ) : null}

      {loading ? (
        <GlassCard className="diagnostic-card">
          <p role="status" className="search-status" style={{ margin: 0 }}>
            Đang chuẩn bị bài kiểm tra năng lực IELTS…
          </p>
        </GlassCard>
      ) : viewingResult && quickResult ? (
        <DiagnosticResult
          quickResult={quickResult}
          disclaimer={test?.disclaimer}
          onRetake={handleRetake}
        />
      ) : currentQuestion ? (
        <GlassCard className="diagnostic-card">
          <div className="diagnostic-progress">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <span className="status-pill status-new">
                {currentQuestion.sectionLabel || SKILL_BADGE_LABELS[currentQuestion.skill] || currentQuestion.skill}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <Clock size={14} aria-hidden="true" />
                <strong>{`Câu ${currentIndex + 1}/${totalQuestions}`}</strong>
                <span>·</span>
                <span>{`Đã trả lời ${answeredCount}/${totalQuestions}`}</span>
              </span>
            </div>
            <div className="analytics-bar" aria-hidden="true">
              <span style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="diagnostic-dots" role="navigation" aria-label="Chuyển nhanh câu hỏi">
              {questions.map((item, idx) => {
                const isCurrent = idx === currentIndex
                const isAnswered = Boolean(answers[item.id])
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`diagnostic-dot${isCurrent ? ' is-active is-current' : ''}${isAnswered ? ' is-answered' : ''}`}
                    aria-label={`Câu ${idx + 1}${isAnswered ? ' (đã trả lời)' : ''}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => setCurrentIndex(idx)}
                  >
                    {idx + 1}
                  </button>
                )
              })}
            </div>
          </div>

          {currentQuestion.context ? (
            <div className="diagnostic-context">
              <p style={{ margin: 0, whiteSpace: 'pre-line' }}>{currentQuestion.context}</p>
            </div>
          ) : null}

          <h2 style={{ margin: 0, fontSize: '1.14rem', lineHeight: 1.55, fontWeight: 600 }}>
            {currentQuestion.prompt}
          </h2>

          <div className="diagnostic-options" role="radiogroup" aria-label={`Đáp án cho câu ${currentIndex + 1}`}>
            {(currentQuestion.options ?? []).map((optionText, optIndex) => {
              const letter = OPTION_LETTERS[optIndex] ?? String.fromCharCode(65 + optIndex)
              const selected = answers[currentQuestion.id] === letter
              return (
                <label
                  key={`${currentQuestion.id}-${letter}`}
                  className={`diagnostic-option${selected ? ' is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name={currentQuestion.id}
                    value={letter}
                    checked={selected}
                    onChange={() => handleChooseOption(currentQuestion.id, letter)}
                  />
                  <span style={{ fontWeight: 700, color: 'var(--gold-light, var(--gold))', minWidth: '1.35rem' }}>
                    {letter}.
                  </span>
                  <span>{optionText}</span>
                </label>
              )
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', paddingTop: '0.35rem' }}>
            <button
              type="button"
              className="button button-secondary button-md"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
            >
              <span className="button-label">
                <ArrowLeft size={15} aria-hidden="true" /> Câu trước
              </span>
            </button>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
              {currentIndex < totalQuestions - 1 ? (
                <>
                  {answeredCount > 0 ? (
                    <button
                      type="button"
                      className="button button-ghost button-md"
                      disabled={submitting}
                      onClick={handleSubmit}
                    >
                      {submitting ? 'Đang chấm…' : `Nộp sớm (${answeredCount}/${totalQuestions})`}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="button btn-liquid button-primary button-md"
                    onClick={() => setCurrentIndex((idx) => Math.min(totalQuestions - 1, idx + 1))}
                  >
                    <span className="button-label">
                      Câu tiếp theo <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="button btn-liquid button-primary button-md"
                  disabled={submitting || answeredCount === 0}
                  onClick={handleSubmit}
                >
                  <span className="button-label">
                    <Icon name="check-circle" size={16} />{' '}
                    {submitting ? 'Đang chấm điểm…' : 'Nộp bài & Xem band ước lượng'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {test?.disclaimer ? (
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {test.disclaimer}
            </p>
          ) : null}
        </GlassCard>
      ) : null}
    </main>
  )
}
