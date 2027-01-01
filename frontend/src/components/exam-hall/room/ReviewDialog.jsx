import { useEffect } from 'react'
import { AlertTriangle, CheckCircle2, Flag, Send, X } from 'lucide-react'
import Button from '../../common/Button'

export default function ReviewDialog({
  paper,
  answers,
  flagged,
  onJumpAndClose,
  onClose,
  onConfirmSubmit,
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const unanswered = paper.questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => String(answers[q.id] ?? '').trim().length === 0)

  const flaggedItems = paper.questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => Boolean(flagged[q.id]))

  const answeredCount = paper.questions.length - unanswered.length

  return (
    <div
      className="exam-dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-review-dialog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="exam-dialog-panel">
        <div className="exam-dialog-header">
          <div>
            <p className="exam-dialog-eyebrow">KIỂM TRA TRƯỚC KHI NỘP</p>
            <h2 id="exam-review-dialog-title" className="font-display">
              Xác nhận nộp bài {paper.title}
            </h2>
          </div>
          <button
            type="button"
            className="exam-tool-btn exam-tool-icon-only"
            onClick={onClose}
            aria-label="Đóng hộp thoại kiểm tra"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="exam-dialog-summary">
          <div className="exam-dialog-stat is-ok">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>Đã trả lời: <strong>{answeredCount}/{paper.questions.length}</strong></span>
          </div>
          <div className={`exam-dialog-stat${unanswered.length > 0 ? ' is-warn' : ''}`}>
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Chưa trả lời: <strong>{unanswered.length}</strong></span>
          </div>
          <div className={`exam-dialog-stat${flaggedItems.length > 0 ? ' is-flag' : ''}`}>
            <Flag size={16} aria-hidden="true" />
            <span>Đánh dấu xem lại: <strong>{flaggedItems.length}</strong></span>
          </div>
        </div>

        {unanswered.length > 0 ? (
          <div className="exam-dialog-section">
            <p className="exam-dialog-section-title">Câu chưa trả lời (bấm để nhảy tới câu):</p>
            <div className="exam-dialog-jumps">
              {unanswered.map(({ q, idx }) => (
                <button
                  key={q.id}
                  type="button"
                  className="exam-jump-chip is-unanswered"
                  onClick={() => onJumpAndClose(idx)}
                >
                  Câu {idx + 1}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="exam-dialog-all-clear">
            Tất cả câu hỏi đã có câu trả lời. Bạn có thể nộp bài ngay hoặc rà lại các câu đã đánh dấu.
          </p>
        )}

        {flaggedItems.length > 0 ? (
          <div className="exam-dialog-section">
            <p className="exam-dialog-section-title">Câu đã đánh dấu xem lại:</p>
            <div className="exam-dialog-jumps">
              {flaggedItems.map(({ q, idx }) => (
                <button
                  key={q.id}
                  type="button"
                  className="exam-jump-chip is-flagged"
                  onClick={() => onJumpAndClose(idx)}
                >
                  <Flag size={12} aria-hidden="true" />
                  <span>Câu {idx + 1}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <p className="exam-dialog-note">
          Sau khi nộp bài, hệ thống sẽ chấm điểm <strong>Ước lượng tham khảo</strong> và mở toàn bộ dẫn chứng trên bài đọc / tapescript.
        </p>

        <div className="exam-dialog-actions">
          <Button type="button" variant="secondary" onClick={onClose}>
            Quay lại kiểm tra
          </Button>
          <Button type="button" variant="primary" onClick={onConfirmSubmit}>
            <Send size={14} aria-hidden="true" />
            <span>Xác nhận nộp bài</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
