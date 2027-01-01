import { CheckCircle2, ChevronLeft, ChevronRight, Flag, Send } from 'lucide-react'
import Button from '../../common/Button'

export default function QuestionNavigator({
  paper,
  groups,
  currentIndex,
  answers,
  flagged,
  gradedMap,
  onJump,
  onOpenReview,
  compact = false,
}) {
  const total = paper.questions.length
  const isSpeaking = paper.skill === 'SPEAKING'

  return (
    <nav
      className={`exam-navigator${compact ? ' is-compact' : ''}`}
      aria-label={compact ? 'Điều hướng câu hỏi nhanh' : 'Điều hướng câu hỏi'}
    >
      <div className="exam-nav-groups">
        {groups.map((group) => (
          <div key={group.id} className="exam-nav-group">
            <span className="exam-nav-group-label">{group.label}</span>
            <div className="exam-nav-pills">
              {group.items.map(({ question, index }) => {
                const isCurrent = index === currentIndex
                const isAnswered = String(answers[question.id] ?? '').trim().length > 0
                const isFlagged = Boolean(flagged[question.id])
                const grade = gradedMap[question.id]
                const stateClasses = [
                  'exam-nav-pill',
                  isCurrent ? 'is-current' : '',
                  isAnswered ? 'is-answered' : '',
                  isFlagged ? 'is-flagged' : '',
                  grade ? (grade.correct ? 'is-correct' : 'is-wrong') : '',
                ]
                  .filter(Boolean)
                  .join(' ')

                return (
                  <button
                    key={question.id}
                    type="button"
                    className={stateClasses}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={`Chuyển đến câu ${index + 1}${isAnswered ? ', đã trả lời' : ', chưa trả lời'}${isFlagged ? ', đã đánh dấu xem lại' : ''}`}
                    onClick={() => onJump(index)}
                  >
                    <span>{index + 1}</span>
                    {isFlagged ? <Flag size={10} className="exam-nav-flag-dot" aria-hidden="true" /> : null}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="exam-nav-actions">
        {!compact && !isSpeaking ? (
          <div className="exam-nav-legend" aria-hidden="true">
            <span className="exam-legend-item">
              <span className="exam-legend-dot is-answered" /> Đã trả lời
            </span>
            <span className="exam-legend-item">
              <span className="exam-legend-dot is-flagged" /> Xem lại
            </span>
          </div>
        ) : null}

        {total > 1 ? (
          <div className="exam-nav-step-group">
            <button
              type="button"
              className="exam-tool-btn"
              disabled={currentIndex === 0}
              onClick={() => onJump(currentIndex - 1)}
              aria-label="Câu trước"
              title="Câu trước (phím [)"
            >
              <ChevronLeft size={15} aria-hidden="true" />
              <span className="exam-nav-btn-text">Trước</span>
            </button>
            <button
              type="button"
              className="exam-tool-btn"
              disabled={currentIndex >= total - 1}
              onClick={() => onJump(currentIndex + 1)}
              aria-label="Câu sau"
              title="Câu sau (phím ])"
            >
              <span className="exam-nav-btn-text">Sau</span>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {!isSpeaking ? (
          <Button type="button" variant="primary" size="sm" onClick={onOpenReview} className="exam-submit-trigger">
            {Object.keys(gradedMap).length === total && total > 0 ? (
              <CheckCircle2 size={14} aria-hidden="true" />
            ) : (
              <Send size={14} aria-hidden="true" />
            )}
            <span>Nộp bài</span>
          </Button>
        ) : null}
      </div>
    </nav>
  )
}
