import React from 'react'
import '../../styles/mock-test.css'

const SKILL_NAMES = {
  LISTENING: 'Listening (Nghe)',
  READING: 'Reading (Đọc)',
  WRITING: 'Writing (Viết)',
  SPEAKING: 'Speaking (Nói)',
}

function formatDurationMinutes(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0 phút'
  const mins = Math.floor(seconds / 60)
  return `${mins} phút`
}

export default function MockTestResult({
  result,
  onRetake,
  onNavigateCatalog,
  onReviewSection,
}) {
  if (!result) {
    return (
      <div className="mock-exam-root">
        <div className="mock-scroll-screen">
          <div className="mock-state-center">
            <div className="mock-paper" style={{ padding: '2rem', textAlign: 'center', maxWidth: '460px' }}>
              <p className="mock-muted" style={{ margin: 0 }}>
                Không có dữ liệu kết quả thi thử.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const isFullyGraded = result.resultStatus === 'READY' && result.estimatedOverallBand != null
  const isPartial =
    result.resultStatus === 'PARTIALLY_AVAILABLE' ||
    (result.resultStatus === 'READY' && result.estimatedOverallBand == null)

  const sections = result.sectionResults || []
  const completedCount = sections.filter((s) => s.sectionStatus === 'COMPLETED').length

  return (
    <div className="mock-exam-root">
      <div className="mock-scroll-screen">
        <div className="mock-result-container">
          {/* Header Banner */}
          <header style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem' }}>
            <span className="mock-ai-pill">Kết quả thi thử mô phỏng • Ước lượng tham khảo</span>
            <h1 className="mock-heading" style={{ margin: 0, fontSize: 'clamp(1.7rem, 3.5vw, 2.35rem)', fontWeight: 700 }}>
              Báo Cáo Tổng Hợp Mock Test
            </h1>
            <p className="mock-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
              Mã bài thi: <span style={{ fontFamily: 'ui-monospace, monospace' }}>{result.mockTestId}</span> • Tổng thời gian làm bài:{' '}
              <strong style={{ color: 'var(--exam-ink)' }}>{formatDurationMinutes(result.totalDurationSeconds)}</strong> • Hoàn thành:{' '}
              <strong style={{ color: 'var(--exam-ink)' }}>{completedCount}/{sections.length || 4} phần</strong>
            </p>
          </header>

          {/* Overall Band Card or Partial Notice */}
          <section className="mock-paper mock-result-hero" aria-label="Tổng quan kết quả">
            {isFullyGraded ? (
              <>
                <span className="mock-eyebrow">
                  {result.estimatedBandLabel || 'Band ước lượng tổng thể'}
                </span>
                <div className="mock-result-band">
                  {Number(result.estimatedOverallBand).toFixed(1)}
                </div>
                <span className="mock-estimate-tag">Ước lượng tham khảo</span>
                <p className="mock-muted" style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', maxWidth: '58ch' }}>
                  {result.aiDisclaimer || 'Band ước lượng bởi AI — Không phải điểm thi IELTS chính thức.'}
                </p>
              </>
            ) : isPartial ? (
              <>
                <span className="mock-estimate-tag">Ước lượng tham khảo</span>
                <h2 className="mock-heading" style={{ margin: '0.25rem 0 0', fontSize: '1.4rem' }}>
                  Kết quả một phần đang được chấm
                </h2>
                <p className="mock-muted" style={{ margin: 0, fontSize: '0.9rem', maxWidth: '58ch' }}>
                  Các phần thi trắc nghiệm (Reading / Listening) đã có kết quả tức thì. Các kỹ năng Viết (AI Evaluation) và Nói (Human / Audio Review) đang được xử lý hoặc chờ đánh giá.
                </p>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--exam-warn)', fontWeight: 600 }}>
                  * Điểm tổng thể (Overall Band) sẽ chỉ hiển thị khi đầy đủ 4 kỹ năng đã được chấm.
                </p>
              </>
            ) : (
              <>
                <h2 className="mock-heading" style={{ margin: 0, fontSize: '1.35rem', color: 'var(--exam-danger)' }}>
                  Không thể tải báo cáo hoàn chỉnh
                </h2>
                <p className="mock-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                  Đã có lỗi xảy ra trong quá trình tổng hợp kết quả bài thi thử.
                </p>
              </>
            )}
          </section>

          {/* Section Breakdown Grid */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }} aria-label="Chi tiết từng phần thi">
            <h2 className="mock-heading" style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700 }}>
              Chi tiết từng phần thi
            </h2>

            <div className="mock-result-grid">
              {sections.map((section, idx) => {
                const skillUpper = (section.skill || '').toUpperCase()
                const name = SKILL_NAMES[skillUpper] || section.skill
                const lr = section.learnerResult
                const score = lr?.score
                const total = lr?.total
                const band =
                  lr?.estimatedBand ??
                  lr?.aiEvaluation?.estimatedBand ??
                  lr?.humanReview?.overallBand
                const bandPct = band != null ? Math.min(100, Math.max(8, (Number(band) / 9) * 100)) : 0

                return (
                  <article key={section.practiceId || idx} className="mock-paper mock-result-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span className="mock-q-num">{idx + 1}</span>
                          <h3 className="mock-heading" style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                            {name}
                          </h3>
                        </div>
                        <p className="mock-muted" style={{ margin: '0.3rem 0 0', fontSize: '0.78rem' }}>
                          Mã bài: <span style={{ fontFamily: 'ui-monospace, monospace' }}>{section.practiceId}</span>
                        </p>
                      </div>

                      {band != null ? (
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div
                            style={{
                              fontFamily: "'Playfair Display', Georgia, serif",
                              fontSize: '1.85rem',
                              fontWeight: 700,
                              lineHeight: 1,
                              color: 'var(--exam-accent)',
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {Number(band).toFixed(1)}
                          </div>
                          <span className="mock-muted" style={{ fontSize: '0.7rem', fontWeight: 600 }}>
                            Ước lượng tham khảo
                          </span>
                        </div>
                      ) : (
                        <span className="mock-ai-pill">
                          {section.sectionStatus === 'COMPLETED' ? 'Đang chấm' : 'Chưa hoàn thành'}
                        </span>
                      )}
                    </div>

                    {band != null && (
                      <div className="mock-progress-track" aria-hidden="true">
                        <div className="mock-progress-fill is-met" style={{ width: `${bandPct}%` }} />
                      </div>
                    )}

                    <div
                      style={{
                        borderTop: '1px solid var(--exam-line)',
                        paddingTop: '0.7rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.35rem',
                        fontSize: '0.82rem',
                      }}
                    >
                      {score != null && total != null && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span className="mock-muted">Số câu đúng:</span>
                          <strong>{score} / {total}</strong>
                        </div>
                      )}

                      {lr?.aiEvaluation && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--exam-success)' }}>
                            <span>Đánh giá AI:</span>
                            <strong>Hoàn thành</strong>
                          </div>
                          {lr.aiEvaluation.strengths?.length > 0 && (
                            <p className="mock-muted" style={{ margin: 0, fontSize: '0.78rem' }}>
                              Ưu điểm: {lr.aiEvaluation.strengths[0]}
                            </p>
                          )}
                        </div>
                      )}

                      {lr?.humanReview && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--exam-accent)' }}>
                          <span>Đánh giá giám khảo:</span>
                          <strong>{lr.humanReview.status}</strong>
                        </div>
                      )}

                      {lr?.speaking && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span className="mock-muted">Ghi âm &amp; Bản ghi:</span>
                          <span>{lr.speaking.audioAvailable ? 'Đã lưu audio' : 'Không có audio'}</span>
                        </div>
                      )}

                      {section.statusMessage && (
                        <p style={{ margin: 0, color: 'var(--exam-warn)', fontStyle: 'italic' }}>
                          {section.statusMessage}
                        </p>
                      )}
                    </div>

                    {section.submissionId && onReviewSection && (
                      <button
                        type="button"
                        className="mock-btn mock-btn-secondary mock-btn-sm"
                        style={{ width: '100%' }}
                        onClick={() => onReviewSection(section.submissionId, section.skill)}
                      >
                        Xem chi tiết bài làm →
                      </button>
                    )}
                  </article>
                )
              })}
            </div>
          </section>

          {/* Action Footer */}
          <footer
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--exam-line)',
            }}
          >
            {onRetake && (
              <button type="button" className="mock-btn mock-btn-primary" onClick={onRetake}>
                Làm lại bài thi thử mới
              </button>
            )}
            {onNavigateCatalog && (
              <button type="button" className="mock-btn mock-btn-secondary" onClick={onNavigateCatalog}>
                Quay về danh mục luyện tập
              </button>
            )}
          </footer>
        </div>
      </div>
    </div>
  )
}
