import { useRef } from 'react'
import { CheckCircle2, Flag, Info, XCircle } from 'lucide-react'
import Button from '../../common/Button'
import { TEACHER_ACTIONS } from '../../../features/exam-hall/skillLessons'

export default function QuestionPane({
  paper,
  activeGroup,
  question,
  index,
  value,
  activeMark,
  isFlagged,
  choiceWidget,
  wordLimit,
  typedWordCount,
  notice,
  onChangeAnswer,
  onToggleFlag,
  onRunTeacher,
}) {
  const optionRefs = useRef([])
  const progress = `${index + 1}/${paper.questions.length}`

  function handleOptionKeyDown(event, optIndex, options) {
    let nextIdx = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIdx = (optIndex + 1) % options.length
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIdx = (optIndex - 1 + options.length) % options.length
    }
    if (nextIdx != null) {
      event.preventDefault()
      optionRefs.current[nextIdx]?.focus()
    }
  }

  return (
    <aside className="exam-pane exam-pane-right exam-question-pane" aria-label="Khu vực trả lời và phản hồi">
      {activeGroup?.instruction ? (
        <section className="exam-instruction-callout" aria-label="Hướng dẫn dạng câu hỏi">
          <div className="exam-instruction-head">
            <Info size={15} aria-hidden="true" />
            <strong>
              {activeGroup.instruction.range} · {activeGroup.instruction.title}
            </strong>
          </div>
          <p>{activeGroup.instruction.directive}</p>
        </section>
      ) : null}

      <div className="exam-question-card">
        <div className="exam-question-header">
          <div className="exam-question-badge-group">
            <span className="exam-question-num">Câu {index + 1}</span>
            <span className="exam-question-of">trên {paper.questions.length}</span>
          </div>
          <button
            type="button"
            className={`exam-flag-btn${isFlagged ? ' is-flagged' : ''}`}
            aria-pressed={isFlagged}
            onClick={onToggleFlag}
          >
            <Flag size={14} aria-hidden="true" />
            <span>{isFlagged ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}</span>
          </button>
        </div>

        <form
          className="exam-question-form"
          onSubmit={(event) => {
            event.preventDefault()
            onRunTeacher('grade')
          }}
        >
          <label htmlFor={`answer-${question.id}`} className="exam-question-prompt">
            Câu {progress}: {question.prompt}
          </label>

          {wordLimit ? (
            <div
              className={`exam-word-limit-pill${typedWordCount > wordLimit.maxWords ? ' is-over-limit' : ''}`}
              role="status"
            >
              <span>
                Giới hạn: <strong>{wordLimit.label}</strong>
              </span>
              <span>
                {typedWordCount > wordLimit.maxWords
                  ? `Quá giới hạn (${typedWordCount}/${wordLimit.maxWords} từ)`
                  : `Đã nhập ${typedWordCount}/${wordLimit.maxWords} từ`}
              </span>
            </div>
          ) : null}

          {choiceWidget ? (
            <div
              className={`exam-option-cards${choiceWidget.kind === 'TFNG' || choiceWidget.kind === 'YNNG' ? ' is-inline' : ''}`}
              role="group"
              aria-label="Chọn đáp án"
            >
              {choiceWidget.options.map((opt, optIdx) => {
                const normalizedVal = String(value).trim().toUpperCase()
                const selected =
                  normalizedVal === opt.value.toUpperCase() ||
                  normalizedVal === opt.label.toUpperCase()
                const isCorrectChoice =
                  activeMark &&
                  String(activeMark.answer ?? '').trim().toUpperCase() === opt.value.toUpperCase()
                const stateClass = [
                  selected ? 'is-selected' : '',
                  activeMark && isCorrectChoice ? 'is-correct' : '',
                  activeMark && selected && !activeMark.correct ? 'is-wrong' : '',
                ]
                  .filter(Boolean)
                  .join(' ')

                return (
                  <button
                    key={opt.value}
                    ref={(el) => {
                      optionRefs.current[optIdx] = el
                    }}
                    type="button"
                    className={`exam-option-card ${stateClass}`.trim()}
                    aria-pressed={selected}
                    onClick={() => onChangeAnswer(opt.value)}
                    onKeyDown={(e) => handleOptionKeyDown(e, optIdx, choiceWidget.options)}
                  >
                    <span className="exam-option-badge" aria-hidden="true">
                      {opt.badge}
                    </span>
                    <span className="exam-option-label">{opt.label}</span>
                  </button>
                )
              })}
            </div>
          ) : null}

          <input
            id={`answer-${question.id}`}
            className="exam-answer-input"
            value={value}
            aria-invalid={activeMark ? !activeMark.correct : undefined}
            onChange={(event) => onChangeAnswer(event.target.value)}
            placeholder={choiceWidget ? 'Hoặc nhập nhanh đáp án...' : 'Nhập câu trả lời...'}
          />

          <div className="exam-question-submit-row">
            <Button type="submit" variant="primary">
              Nộp cho Én
            </Button>
            {activeMark ? (
              <span className={`exam-inline-verdict${activeMark.correct ? ' is-correct' : ' is-wrong'}`}>
                {activeMark.correct ? <CheckCircle2 size={15} aria-hidden="true" /> : <XCircle size={15} aria-hidden="true" />}
                <span>{activeMark.correct ? 'Chính xác' : 'Chưa đúng — xem gạch chân ở đề bài'}</span>
              </span>
            ) : null}
          </div>
        </form>
      </div>

      <section
        className={`exam-feedback-card${activeMark ? (activeMark.correct ? ' is-correct' : ' is-wrong') : ''}`}
        aria-label="Én điều khiển phòng thi"
      >
        <div className="exam-feedback-head">
          <p className="exam-feedback-title">Én · Phản hồi giám khảo</p>
          {activeMark ? (
            <span className={`exam-verdict-pill${activeMark.correct ? ' is-correct' : ' is-wrong'}`}>
              {activeMark.correct ? 'Chính xác' : 'Cần chỉnh sửa'}
            </span>
          ) : null}
        </div>
        <p className="exam-feedback-status" role="status">
          {notice}
        </p>
        <div className="exam-feedback-controls" role="group" aria-label="Lệnh của giáo viên">
          {TEACHER_ACTIONS.map((action) => (
            <Button
              key={action.id}
              type="button"
              variant={action.id === 'grade' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => onRunTeacher(action.id)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      </section>
    </aside>
  )
}
