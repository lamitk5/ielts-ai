import React, { useState } from 'react'
import MockTestTimer from './MockTestTimer'
import MockSectionNavigator from './MockSectionNavigator'
import '../../styles/mock-test.css'

const SKILL_BADGE_LABELS = {
  LISTENING: 'Listening',
  READING: 'Reading',
  WRITING: 'Writing',
  SPEAKING: 'Speaking',
}

export default function MockTestShell({
  session,
  currentSectionIndex = 0,
  onSelectSection,
  onPause,
  onResume,
  onNextSection,
  onSubmitTest,
  onOpenBriefing,
  onExit,
  isSaving = false,
  saveError = null,
  textScale = 1,
  onChangeTextScale,
  answeredSummary = null,
  bottomBar = null,
  children,
}) {
  const [confirmExitOpen, setConfirmExitOpen] = useState(false)

  const isPaused = session?.status === 'PAUSED'
  const isCompleted = session?.status === 'COMPLETED' || session?.status === 'EXPIRED'
  const sections = session?.sections || []
  const currentSection = sections[currentSectionIndex]
  const currentSkill = (currentSection?.skill || 'LISTENING').toUpperCase()
  const skillLabel = SKILL_BADGE_LABELS[currentSkill] || currentSkill
  const totalSections = sections.length || 4

  const sectionTimeLimit = currentSection?.timeLimitSeconds || session?.totalTimeLimitSeconds || 10200
  const useSectionTimer = Boolean(currentSection?.timeLimitSeconds)
  const timerElapsed = useSectionTimer ? 0 : (session?.elapsedSeconds || 0)

  const handleDecreaseText = () => {
    if (!onChangeTextScale) return
    onChangeTextScale(Math.max(0.85, Number((textScale - 0.1).toFixed(2))))
  }

  const handleIncreaseText = () => {
    if (!onChangeTextScale) return
    onChangeTextScale(Math.min(1.25, Number((textScale + 0.1).toFixed(2))))
  }

  return (
    <div
      className="mock-exam-root"
      style={{ '--exam-text-scale': String(textScale) }}
    >
      {/* Top Exam Bar */}
      <header className="mock-topbar">
        <div className="mock-topbar-left">
          <span className="mock-skill-badge" title={`Kỹ năng hiện tại: ${skillLabel}`}>
            <span className="mock-skill-dot" aria-hidden="true" />
            <span>{skillLabel}</span>
          </span>

          <div className="mock-title-block">
            <div className="mock-title-row">
              <h1 className="mock-title" title="IELTS Academic Mock Test">
                IELTS Academic Mock Test
              </h1>
              <span className="mock-ai-pill">Thi thử mô phỏng AI</span>
            </div>
            <div className="mock-meta-row">
              <span>Phần {currentSectionIndex + 1}/{totalSections}</span>
              {answeredSummary ? (
                <>
                  <span aria-hidden="true">•</span>
                  <span>{answeredSummary}</span>
                </>
              ) : null}
              {session?.id ? (
                <>
                  <span aria-hidden="true">•</span>
                  <span>Phiên: {session.id.slice(0, 8)}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mock-topbar-right">
          {/* Autosave status */}
          <div className="mock-autosave" aria-live="polite">
            {isSaving ? (
              <>
                <span className="mock-autosave-dot is-saving" aria-hidden="true" />
                <span className="mock-autosave-text">Đang lưu...</span>
              </>
            ) : saveError ? (
              <>
                <span className="mock-autosave-dot is-error" aria-hidden="true" />
                <span className="mock-autosave-text" style={{ color: 'var(--exam-danger)' }} title={saveError}>
                  Lỗi lưu nháp
                </span>
              </>
            ) : (
              <>
                <span className="mock-autosave-dot is-saved" aria-hidden="true" />
                <span className="mock-autosave-text">Đã tự động lưu</span>
              </>
            )}
          </div>

          {/* Section / Session Timer */}
          {session && (
            <MockTestTimer
              totalTimeLimitSeconds={sectionTimeLimit}
              initialElapsedSeconds={timerElapsed}
              isPaused={isPaused || isCompleted}
              resetKey={useSectionTimer ? `${session.id}-${currentSectionIndex}` : session.id}
              label={`Thời gian phần ${skillLabel} còn lại`}
            />
          )}

          {/* A- / A+ text size controls */}
          {onChangeTextScale && (
            <div className="mock-tool-group" role="group" aria-label="Cỡ chữ bài thi">
              <button
                type="button"
                className="mock-tool-btn"
                onClick={handleDecreaseText}
                disabled={textScale <= 0.86}
                aria-label="Giảm cỡ chữ"
                title="Giảm cỡ chữ"
              >
                A-
              </button>
              <button
                type="button"
                className="mock-tool-btn"
                onClick={handleIncreaseText}
                disabled={textScale >= 1.24}
                aria-label="Tăng cỡ chữ"
                title="Tăng cỡ chữ"
              >
                A+
              </button>
            </div>
          )}

          {/* Briefing / Instructions button */}
          {onOpenBriefing && (
            <button
              type="button"
              className="mock-tool-btn"
              onClick={onOpenBriefing}
              title="Xem hướng dẫn và cấu trúc bài thi"
            >
              <span className="mock-tool-label-hide-xs">Hướng dẫn</span>
              <span aria-hidden="true">?</span>
            </button>
          )}

          {/* Pause / Resume */}
          {!isCompleted && (
            isPaused ? (
              <button
                type="button"
                className="mock-btn mock-btn-secondary mock-btn-sm"
                onClick={onResume}
              >
                Tiếp tục
              </button>
            ) : (
              <button
                type="button"
                className="mock-tool-btn"
                onClick={onPause}
                aria-label="Tạm dừng làm bài"
                title="Tạm dừng làm bài"
              >
                Tạm dừng
              </button>
            )
          )}

          {/* Exit with confirm */}
          {onExit && (
            <button
              type="button"
              className="mock-tool-btn is-danger"
              onClick={() => setConfirmExitOpen(true)}
              aria-label="Thoát bài thi"
              title="Thoát khỏi phòng thi"
            >
              Thoát
            </button>
          )}
        </div>
      </header>

      {/* Section Stepper */}
      {sections.length > 0 && (
        <div className="mock-stepper-strip">
          <MockSectionNavigator
            sections={sections}
            currentSectionIndex={currentSectionIndex}
            onSelectSection={onSelectSection}
            disabled={isPaused || isCompleted}
          />
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="mock-body" role="region" aria-label="Khu vực làm bài thi thử">
        {children}
      </div>

      {/* Bottom Question Navigator Slot */}
      {bottomBar}

      {/* Pause Overlay Dialog */}
      {isPaused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-dialog-title"
          className="mock-dialog-backdrop"
        >
          <div className="mock-dialog-card" style={{ maxWidth: '440px', textAlign: 'center', alignItems: 'center' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '999px',
                background: 'var(--exam-accent-soft)',
                color: 'var(--exam-accent)',
                border: '1px solid var(--exam-line)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-hidden="true"
            >
              <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 id="pause-dialog-title" className="mock-heading" style={{ margin: 0, fontSize: '1.35rem' }}>
              Bài thi thử đang tạm dừng
            </h2>
            <p className="mock-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
              Đồng hồ đã tạm dừng và câu trả lời của bạn được lưu an toàn. Bạn có thể tiếp tục bất cứ lúc nào.
            </p>
            <div style={{ width: '100%', paddingTop: '0.35rem' }}>
              <button
                type="button"
                className="mock-btn mock-btn-primary"
                style={{ width: '100%' }}
                onClick={onResume}
              >
                Tiếp tục làm bài
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Dialog */}
      {confirmExitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-dialog-title"
          className="mock-dialog-backdrop"
        >
          <div className="mock-dialog-card" style={{ maxWidth: '440px' }}>
            <span className="mock-eyebrow">Xác nhận rời phòng thi</span>
            <h2 id="exit-dialog-title" className="mock-heading" style={{ margin: 0, fontSize: '1.3rem' }}>
              Thoát khỏi bài thi thử hiện tại?
            </h2>
            <p className="mock-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
              Bản nháp câu trả lời đã được lưu tự động. Bạn có thể quay lại tiếp tục phiên thi này từ danh sách thi thử.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', paddingTop: '0.25rem' }}>
              <button
                type="button"
                className="mock-btn mock-btn-secondary"
                onClick={() => setConfirmExitOpen(false)}
              >
                Ở lại làm bài
              </button>
              <button
                type="button"
                className="mock-btn mock-btn-danger"
                onClick={() => {
                  setConfirmExitOpen(false)
                  onExit && onExit()
                }}
              >
                Xác nhận thoát
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
