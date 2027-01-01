const stateLabels = {
  UNANSWERED: 'Chưa trả lời',
  ANSWERED: 'Đã trả lời',
  REVIEWED: 'Đã xem lại',
}

export function QuestionStateRail({ questions, answers, flaggedIds, reviewedIds, currentQuestionId, onSelect }) {
  const answeredCount = questions.filter((question) => Boolean(answers[question.id])).length
  const flaggedCount = flaggedIds?.size ?? 0

  return (
    <nav
      className="reading-question-rail"
      aria-label="Điều hướng câu hỏi"
      data-state-legend="unanswered-answered-reviewed"
    >
      <div className="reading-question-rail-head">
        <p className="reading-question-progress">Đã trả lời {answeredCount}/{questions.length} câu</p>
        <div className="reading-question-legend" aria-hidden="true">
          <span className="legend-dot legend-answered">Đã làm</span>
          <span className="legend-dot legend-reviewed">Đã xem lại</span>
          <span className="legend-dot legend-unanswered">Chưa làm</span>
          {flaggedCount > 0 ? <span className="legend-dot legend-flagged">⚑ {flaggedCount}</span> : null}
        </div>
      </div>
      <ol className="reading-question-list">
        {questions.map((question, index) => {
          const current = question.id === currentQuestionId
          const flagged = flaggedIds.has(question.id)
          const state = reviewedIds.has(question.id) ? 'REVIEWED' : answers[question.id] ? 'ANSWERED' : 'UNANSWERED'
          const name = `Câu ${index + 1}, ${current ? 'Hiện tại, ' : ''}${stateLabels[state]}${flagged ? ', Đã đánh dấu' : ''}`
          return (
            <li key={question.id}>
              <button
                type="button"
                className={`reading-question-jump${flagged ? ' is-flagged' : ''}`}
                data-state={state}
                aria-current={current ? 'step' : undefined}
                aria-label={name}
                onClick={() => onSelect(question.id)}
              >
                <span className="reading-question-jump-num">{index + 1}</span>
                {current ? <span className="reading-question-current">Hiện tại</span> : null}
                {state === 'ANSWERED' ? <span className="reading-question-mark" aria-hidden="true">•</span> : null}
                {state === 'REVIEWED' ? <span className="reading-question-mark is-reviewed" aria-hidden="true">✓</span> : null}
                {flagged ? <span className="reading-question-flag" aria-hidden="true">⚑</span> : null}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
