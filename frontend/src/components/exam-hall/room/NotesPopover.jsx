import { useEffect } from 'react'
import { StickyNote, Trash2, X } from 'lucide-react'

export default function NotesPopover({ value, onChange, onClose }) {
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

  return (
    <aside
      id="exam-notes-popover"
      className="exam-notes-popover"
      aria-label="Ghi chú nháp phòng thi"
    >
      <div className="exam-notes-head">
        <span className="exam-notes-title">
          <StickyNote size={15} aria-hidden="true" />
          <span>Ghi chú nháp</span>
        </span>
        <div className="exam-notes-actions">
          {value ? (
            <button
              type="button"
              className="exam-tool-btn exam-tool-icon-only"
              onClick={() => onChange('')}
              aria-label="Xóa ghi chú"
              title="Xóa ghi chú"
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            className="exam-tool-btn exam-tool-icon-only"
            onClick={onClose}
            aria-label="Đóng ghi chú"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
      <textarea
        className="exam-notes-textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ghi từ khóa, ý chính dàn bài hoặc câu cần kiểm tra lại..."
        aria-label="Nội dung ghi chú nháp"
      />
    </aside>
  )
}
