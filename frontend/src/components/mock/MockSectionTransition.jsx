import React from 'react'

const NEXT_SECTION_META = {
  LISTENING: {
    title: 'IELTS Listening Section',
    label: 'Listening (Nghe)',
    tip: 'Kiểm tra âm lượng tai nghe và đọc trước câu hỏi trước khi phát đoạn băng.',
  },
  READING: {
    title: 'IELTS Reading Section',
    label: 'Reading (Đọc)',
    tip: 'Bài đọc nằm bên trái và câu hỏi nằm bên phải. Bạn có thể đánh dấu đoạn văn và điều chỉnh cỡ chữ A-/A+.',
  },
  WRITING: {
    title: 'IELTS Writing Section',
    label: 'Writing (Viết)',
    tip: 'Đọc kỹ đề bài Task 2, lập dàn ý nhanh và hướng tới tối thiểu 250 từ.',
  },
  SPEAKING: {
    title: 'IELTS Speaking Section',
    label: 'Speaking (Nói)',
    tip: 'Xem thẻ chủ đề Part 2, dùng 1 phút chuẩn bị và ghi âm câu trả lời hoặc lưu ghi chú transcript.',
  },
}

export default function MockSectionTransition({
  completedLabel,
  nextSection,
  nextIndex,
  totalSections = 4,
  onContinue,
  onBack,
}) {
  const nextSkill = (nextSection?.skill || 'READING').toUpperCase()
  const meta = NEXT_SECTION_META[nextSkill] || {
    title: `Phần ${nextIndex + 1}`,
    label: nextSection?.skill || 'Phần tiếp theo',
    tip: 'Chuẩn bị sẵn sàng để bắt đầu phần thi tiếp theo.',
  }
  const minutes = Math.round((nextSection?.timeLimitSeconds || 1800) / 60)

  return (
    <div className="mock-exam-root">
      <div className="mock-scroll-screen">
        <div className="mock-state-center">
          <div className="mock-transition-container" style={{ maxWidth: '620px' }}>
            <div className="mock-paper" style={{ padding: 'clamp(1.5rem, 3.5vw, 2.25rem)', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '999px',
                    background: 'var(--mock-success-soft)',
                    color: 'var(--exam-success)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  ✓
                </span>
                <div>
                  <span className="mock-eyebrow" style={{ color: 'var(--exam-success)' }}>
                    Đã lưu phần thi trước
                  </span>
                  <p style={{ margin: 0, fontSize: '0.88rem' }} className="mock-muted">
                    Hoàn tất {completedLabel} — chuẩn bị chuyển sang phần {nextIndex + 1}/{totalSections}
                  </p>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--exam-line)', paddingTop: '1rem' }}>
                <span className="mock-eyebrow">Phần thi tiếp theo</span>
                <h2 className="mock-heading" style={{ margin: '0.25rem 0 0', fontSize: '1.6rem' }}>
                  {meta.title}
                </h2>
                <p className="mock-muted" style={{ margin: '0.35rem 0 0', fontSize: '0.9rem' }}>
                  Kỹ năng: <strong>{meta.label}</strong> • Thời lượng: <strong>{minutes} phút</strong>
                </p>
              </div>

              <div className="mock-instruction-box">
                <p className="mock-instruction-title">Lưu ý trước khi bắt đầu</p>
                <p>{meta.tip}</p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.65rem', paddingTop: '0.35rem' }}>
                {onBack && (
                  <button type="button" className="mock-btn mock-btn-secondary" onClick={onBack}>
                    Quay lại phần trước
                  </button>
                )}
                <button type="button" className="mock-btn mock-btn-primary" onClick={onContinue}>
                  Bắt đầu {meta.label} →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
