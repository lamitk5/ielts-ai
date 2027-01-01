import React from 'react'

const SECTION_DETAILS = {
  LISTENING: {
    name: 'Listening (Nghe)',
    defaultMinutes: 30,
    format: 'Nghe hội thoại & điền câu trả lời ngắn',
    rule: 'Đọc kỹ yêu cầu số từ tối đa trước khi nghe.',
  },
  READING: {
    name: 'Reading (Đọc)',
    defaultMinutes: 60,
    format: 'Bài đọc học thuật & TRUE / FALSE / NOT GIVEN',
    rule: 'Có thể đánh dấu đoạn văn và gắn cờ câu cần xem lại.',
  },
  WRITING: {
    name: 'Writing (Viết)',
    defaultMinutes: 60,
    format: 'Bài luận Academic Task 2 (tối thiểu 250 từ)',
    rule: 'Theo dõi bộ đếm từ và tự động lưu bản nháp liên tục.',
  },
  SPEAKING: {
    name: 'Speaking (Nói)',
    defaultMinutes: 15,
    format: 'Cue Card Part 2 & ghi âm / ghi chú transcript',
    rule: '1 phút chuẩn bị, 2 phút nói theo thẻ chủ đề.',
  },
}

export default function MockTestBriefing({
  session,
  onStart,
  onExit,
  isModal = false,
  isAlreadyInProgress = false,
}) {
  const sections = session?.sections?.length
    ? session.sections
    : [
        { id: 'b-lis', skill: 'LISTENING', timeLimitSeconds: 1800 },
        { id: 'b-rea', skill: 'READING', timeLimitSeconds: 3600 },
        { id: 'b-wri', skill: 'WRITING', timeLimitSeconds: 3600 },
        { id: 'b-spk', skill: 'SPEAKING', timeLimitSeconds: 1200 },
      ]

  const totalMinutes = Math.round((session?.totalTimeLimitSeconds || 10200) / 60)

  const content = (
    <div className="mock-briefing-container">
      <div className="mock-paper" style={{ padding: 'clamp(1.25rem, 3vw, 2rem)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
            <div>
              <span className="mock-eyebrow">Computer-Delivered IELTS Academic</span>
              <h2 className="mock-heading" style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', margin: '0.25rem 0 0' }}>
                Hướng dẫn trước khi vào phòng thi
              </h2>
              <p className="mock-muted" style={{ margin: '0.35rem 0 0', fontSize: '0.9rem' }}>
                {sections.length} phần thi liên tiếp • Tổng thời lượng khoảng <strong>{totalMinutes} phút</strong> • Kết quả <strong>Ước lượng tham khảo</strong>
              </p>
            </div>
            <span className="mock-estimate-tag">Ước lượng tham khảo</span>
          </div>

          <div className="mock-briefing-grid" role="list" aria-label="Cấu trúc 4 phần thi">
            {sections.map((sec, idx) => {
              const skillKey = (sec.skill || '').toUpperCase()
              const info = SECTION_DETAILS[skillKey] || {
                name: sec.skill,
                defaultMinutes: 30,
                format: 'Phần thi mô phỏng IELTS',
                rule: '',
              }
              const minutes = sec.timeLimitSeconds ? Math.round(sec.timeLimitSeconds / 60) : info.defaultMinutes
              return (
                <div key={sec.id || idx} className="mock-section-summary-card" role="listitem">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="mock-eyebrow">Phần {idx + 1}</span>
                    <span className="mock-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                      {minutes} phút
                    </span>
                  </div>
                  <strong style={{ fontSize: '1rem' }}>{info.name}</strong>
                  <p className="mock-muted" style={{ margin: 0, fontSize: '0.82rem' }}>
                    {info.format}
                  </p>
                </div>
              )
            })}
          </div>

          <div className="mock-instruction-box">
            <p className="mock-instruction-title">Quy chế phòng thi ảo</p>
            <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem', display: 'grid', gap: '0.3rem', fontSize: '0.86rem' }}>
              <li>Câu trả lời của bạn được tự động lưu nháp liên tục trong suốt bài thi.</li>
              <li>Đồng hồ đổi sang màu hổ phách khi còn dưới 5 phút và màu đỏ hồng khi còn dưới 1 phút.</li>
              <li>Dùng phím <strong>[</strong> và <strong>]</strong> để chuyển nhanh câu hỏi, nhấn cờ để đánh dấu câu cần kiểm tra lại.</li>
              <li>Trước khi chuyển phần thi hoặc nộp bài, hệ thống sẽ hiển thị bảng rà soát câu chưa trả lời và câu đã gắn cờ.</li>
              <li>Điểm band hiển thị sau khi nộp là <strong>Ước lượng tham khảo</strong> do AI hỗ trợ, không phải điểm IELTS chính thức.</li>
            </ul>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.65rem', paddingTop: '0.25rem' }}>
            {onExit && (
              <button type="button" className="mock-btn mock-btn-secondary" onClick={onExit}>
                Quay về kho đề
              </button>
            )}
            <button type="button" className="mock-btn mock-btn-primary" onClick={onStart}>
              {isAlreadyInProgress ? 'Quay lại bài thi' : 'Bắt đầu bài thi'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  if (isModal) {
    return (
      <div
        className="mock-dialog-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="Hướng dẫn bài thi thử IELTS"
      >
        <div className="mock-dialog-card is-wide" style={{ padding: 0, border: 0, background: 'transparent', boxShadow: 'none' }}>
          {content}
        </div>
      </div>
    )
  }

  return (
    <div className="mock-exam-root">
      <div className="mock-scroll-screen">{content}</div>
    </div>
  )
}
