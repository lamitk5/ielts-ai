import React from 'react'

export default function MockReviewDialog({
  open = false,
  sectionLabel = '',
  isLastSection = false,
  items = [],
  summaryText = '',
  onJumpTo,
  onCancel,
  onConfirm,
}) {
  if (!open) return null

  const answeredCount = items.filter((item) => item.answered).length
  const unansweredItems = items.filter((item) => !item.answered)
  const flaggedItems = items.filter((item) => item.flagged)

  return (
    <div
      className="mock-dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mock-review-dialog-title"
    >
      <div className="mock-dialog-card">
        <div>
          <span className="mock-eyebrow">Kiểm tra trước khi nộp</span>
          <h2 id="mock-review-dialog-title" className="mock-heading" style={{ margin: '0.2rem 0 0', fontSize: '1.35rem' }}>
            {isLastSection ? 'Rà soát trước khi nộp toàn bộ bài thi' : `Rà soát phần thi ${sectionLabel}`}
          </h2>
          {summaryText && (
            <p className="mock-muted" style={{ margin: '0.35rem 0 0', fontSize: '0.86rem' }}>
              {summaryText}
            </p>
          )}
        </div>

        <div className="mock-review-stats">
          <div className="mock-stat-tile">
            <span className="mock-stat-value" style={{ color: 'var(--exam-success)' }}>
              {answeredCount}
            </span>
            <span className="mock-stat-label">Đã trả lời</span>
          </div>
          <div className="mock-stat-tile">
            <span
              className="mock-stat-value"
              style={{ color: unansweredItems.length > 0 ? 'var(--exam-danger)' : 'var(--exam-ink)' }}
            >
              {unansweredItems.length}
            </span>
            <span className="mock-stat-label">Chưa trả lời</span>
          </div>
          <div className="mock-stat-tile">
            <span
              className="mock-stat-value"
              style={{ color: flaggedItems.length > 0 ? 'var(--exam-warn)' : 'var(--exam-ink)' }}
            >
              {flaggedItems.length}
            </span>
            <span className="mock-stat-label">Đánh dấu xem lại</span>
          </div>
        </div>

        {unansweredItems.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <strong style={{ fontSize: '0.84rem' }}>Câu chưa trả lời (bấm để nhảy đến):</strong>
            <div className="mock-jump-chips">
              {unansweredItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="mock-jump-chip"
                  onClick={() => onJumpTo && onJumpTo(item.index, item)}
                >
                  Câu {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {flaggedItems.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <strong style={{ fontSize: '0.84rem' }}>Câu đã gắn cờ xem lại:</strong>
            <div className="mock-jump-chips">
              {flaggedItems.map((item) => (
                <button
                  key={`flag-${item.id}`}
                  type="button"
                  className="mock-jump-chip is-warn"
                  onClick={() => onJumpTo && onJumpTo(item.index, item)}
                >
                  ⚑ Câu {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {unansweredItems.length === 0 && flaggedItems.length === 0 && (
          <div className="mock-instruction-box">
            <p>Tất cả các mục trong phần này đã có câu trả lời và không còn câu đánh dấu xem lại.</p>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.6rem', paddingTop: '0.25rem' }}>
          <button type="button" className="mock-btn mock-btn-secondary" onClick={onCancel}>
            Quay lại kiểm tra
          </button>
          <button type="button" className="mock-btn mock-btn-primary" onClick={onConfirm}>
            {isLastSection ? 'Xác nhận nộp bài thi' : 'Xác nhận chuyển phần tiếp theo'}
          </button>
        </div>
      </div>
    </div>
  )
}
