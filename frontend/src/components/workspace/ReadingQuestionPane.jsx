import { useEffect, useRef } from 'react'
import { QuestionStateRail } from './QuestionStateRail'

export function inferIeltsInstruction(questions, currentQuestion, skill = 'reading') {
  if (currentQuestion?.instruction) return currentQuestion.instruction
  const total = questions?.length ?? 0
  const rangeLabel = total > 1 ? `Questions 1–${total}` : 'Question 1'
  const options = Array.isArray(currentQuestion?.options) ? currentQuestion.options.map((o) => String(o).trim().toUpperCase()) : []
  const qType = String(currentQuestion?.questionType ?? '').toUpperCase()

  if (qType.includes('TRUE_FALSE') || (options.includes('TRUE') && options.includes('FALSE'))) {
    return `${rangeLabel} · Do the following statements agree with the information given in the passage? Choose TRUE, FALSE or NOT GIVEN.`
  }
  if (qType.includes('YES_NO') || (options.includes('YES') && options.includes('NO'))) {
    return `${rangeLabel} · Do the following statements agree with the claims of the writer? Choose YES, NO or NOT GIVEN.`
  }
  if (skill === 'listening') {
    const letters = options.length > 0
      ? options.map((_, i) => String.fromCharCode(65 + i)).join(', ')
      : 'A, B, C or D'
    return `${rangeLabel} · Listen carefully to the recording and choose the correct letter (${letters}).`
  }
  const letters = options.length > 0
    ? options.map((_, i) => String.fromCharCode(65 + i)).join(', ')
    : 'A, B, C or D'
  return `${rangeLabel} · Read the passage and choose the correct letter (${letters}).`
}

export function ReadingQuestionPane({
  questions,
  currentQuestionId,
  answers,
  flaggedIds,
  reviewedIds,
  onSelect,
  onAnswer,
  onToggleFlag,
  onToggleReviewed,
  registry,
}) {
  const currentIndex = Math.max(0, questions.findIndex((question) => question.id === currentQuestionId))
  const question = questions[currentIndex]
  const headingRef = useRef(null)
  const questionArticleRef = useRef(null)
  const previousQuestionId = useRef(currentQuestionId)

  useEffect(() => {
    if (currentQuestionId !== previousQuestionId.current) headingRef.current?.focus()
    previousQuestionId.current = currentQuestionId
  }, [currentQuestionId])

  useEffect(() => {
    if (!questions.length) return undefined
    const onKeyDown = (event) => {
      const tag = event.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === '[' && currentIndex > 0) {
        event.preventDefault()
        onSelect?.(questions[currentIndex - 1].id)
      } else if (event.key === ']' && currentIndex < questions.length - 1) {
        event.preventDefault()
        onSelect?.(questions[currentIndex + 1].id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [currentIndex, onSelect, questions])

  useEffect(() => {
    if (!registry || !questionArticleRef.current || !question?.id) return
    const unregister = registry.register({
      targetId: question.id,
      questionId: question.id,
      type: 'QUESTION',
      element: questionArticleRef.current,
    })
    return () => {
      try { unregister?.() } catch {}
    }
  }, [question?.id, registry])

  if (!question) return <p>Chưa có câu hỏi trong bộ đề này.</p>

  const flagged = flaggedIds.has(question.id)
  const reviewed = reviewedIds.has(question.id)
  const instructionText = inferIeltsInstruction(questions, question, 'reading')

  return (
    <div className="reading-questions">
      <QuestionStateRail
        questions={questions}
        answers={answers}
        flaggedIds={flaggedIds}
        reviewedIds={reviewedIds}
        currentQuestionId={question.id}
        onSelect={onSelect}
      />
      <div className="exam-instruction-block" role="note" aria-label="Hướng dẫn dạng câu hỏi IELTS">
        <span className="exam-instruction-kicker">HƯỚNG DẪN IELTS</span>
        <p>{instructionText}</p>
      </div>
      <article
        ref={questionArticleRef}
        className="reading-current-question reading-current-question-editorial"
        data-reading-target-id={question.id}
      >
        <div className="reading-question-heading">
          <div className="reading-question-meta-row">
            <p className="practice-question-number">CÂU {currentIndex + 1} / {questions.length}</p>
            {question.questionType ? <span className="exam-type-pill">{question.questionType}</span> : null}
          </div>
          <h2 ref={headingRef} tabIndex={-1}>{question.prompt}</h2>
        </div>
        <div className="practice-options exam-option-list" role="radiogroup" aria-label={`Đáp án cho câu ${currentIndex + 1}`}>
          {question.options.map((option, optionIndex) => {
            const value = String.fromCharCode(65 + optionIndex)
            const selected = answers[question.id] === value
            return (
              <label key={value} className={`practice-option exam-option-card${selected ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name={question.id}
                  value={value}
                  checked={selected}
                  onChange={() => onAnswer(question.id, value)}
                />
                <span className="exam-option-letter" data-letter={value} aria-hidden="true" />
                <span className="exam-option-text">{value}. {option}</span>
              </label>
            )
          })}
        </div>
        <div className="reading-question-tools">
          <button
            type="button"
            className="exam-secondary-btn"
            aria-pressed={flagged}
            onClick={() => onToggleFlag(question.id)}
          >
            {flagged ? 'Bỏ đánh dấu câu hỏi' : 'Đánh dấu câu hỏi'}
          </button>
          <button
            type="button"
            className="exam-secondary-btn"
            aria-pressed={reviewed}
            onClick={() => onToggleReviewed(question.id)}
          >
            {reviewed ? 'Bỏ trạng thái đã xem lại' : 'Đánh dấu đã xem lại'}
          </button>
        </div>
        <div className="reading-question-navigation" aria-label="Chuyển câu hỏi">
          <button
            type="button"
            className="exam-nav-btn"
            disabled={currentIndex === 0}
            onClick={() => onSelect(questions[currentIndex - 1].id)}
            title="Phím tắt: ["
          >
            ← Câu trước
          </button>
          <span className="reading-question-shortcut-hint" aria-hidden="true">Phím [ / ] để chuyển câu</span>
          <button
            type="button"
            className="exam-nav-btn"
            disabled={currentIndex === questions.length - 1}
            onClick={() => onSelect(questions[currentIndex + 1].id)}
            title="Phím tắt: ]"
          >
            Câu tiếp →
          </button>
        </div>
      </article>
    </div>
  )
}
