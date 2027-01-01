import React from 'react'

export default function MockBottomNavigator({
  partLabel = 'Part 1',
  items = [],
  activeIndex = 0,
  onSelectItem,
  onPrev,
  onNext,
  onOpenReview,
  isLastSection = false,
  disabled = false,
}) {
  const hasMultiple = items.length > 1

  return (
    <div className="mock-bottom-bar" role="navigation" aria-label="Điều hướng câu hỏi">
      <div className="mock-nav-pills-wrap">
        <span className="mock-part-label">{partLabel}</span>
        <div className="mock-q-pills" role="list">
          {items.map((item, idx) => {
            const isCurrent = idx === activeIndex
            const stateClasses = [
              'mock-q-pill',
              isCurrent ? 'is-current' : '',
              item.answered ? 'is-answered' : '',
              item.flagged ? 'is-flagged' : '',
            ]
              .filter(Boolean)
              .join(' ')

            const statusDesc = [
              item.answered ? 'Đã trả lời' : 'Chưa trả lời',
              item.flagged ? 'Đánh dấu xem lại' : null,
            ]
              .filter(Boolean)
              .join(', ')

            return (
              <button
                key={item.id || idx}
                type="button"
                role="listitem"
                disabled={disabled}
                onClick={() => onSelectItem && onSelectItem(idx, item)}
                aria-current={isCurrent ? 'true' : undefined}
                aria-label={`${item.ariaLabel || `Câu ${item.label}`}: ${statusDesc}`}
                title={`${item.ariaLabel || `Câu ${item.label}`} — ${statusDesc}`}
                className={stateClasses}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mock-bottom-actions">
        {hasMultiple && (
          <>
            <button
              type="button"
              className="mock-tool-btn"
              disabled={disabled || activeIndex <= 0}
              onClick={onPrev}
              aria-label="Câu hỏi trước (phím [)"
              title="Câu trước ([)"
            >
              ← <span className="mock-tool-label-hide-xs">Trước</span>
            </button>
            <button
              type="button"
              className="mock-tool-btn"
              disabled={disabled || activeIndex >= items.length - 1}
              onClick={onNext}
              aria-label="Câu hỏi tiếp theo (phím ])"
              title="Câu sau (])"
            >
              <span className="mock-tool-label-hide-xs">Sau</span> →
            </button>
          </>
        )}

        <button
          type="button"
          className="mock-btn mock-btn-primary mock-btn-sm"
          disabled={disabled}
          onClick={onOpenReview}
        >
          {isLastSection ? 'Nộp bài thi' : 'Nộp phần thi'}
        </button>
      </div>
    </div>
  )
}
