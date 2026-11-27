import React from 'react'
import Button from '../common/Button'
import MockTestTimer from './MockTestTimer'
import MockSectionNavigator from './MockSectionNavigator'

export default function MockTestShell({
  session,
  currentSectionIndex = 0,
  onSelectSection,
  onPause,
  onResume,
  onNextSection,
  onSubmitTest,
  isSaving = false,
  saveError = null,
  children,
}) {
  const isPaused = session?.status === 'PAUSED'
  const isCompleted = session?.status === 'COMPLETED' || session?.status === 'EXPIRED'
  const isLastSection = session?.sections ? currentSectionIndex >= session.sections.length - 1 : false

  return (
    <div className="min-h-screen bg-[var(--background,#060b16)] text-[var(--text,#f5f7fa)] flex flex-col font-sans">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-[var(--surface,#0c1424)]/95 backdrop-blur-md border-b border-[var(--border,rgba(229,201,130,0.18))] px-3 sm:px-6 py-2.5 shadow-lg">
        <div className="max-w-7xl mx-auto flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Left: Branding & Session meta */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-serif text-lg md:text-xl font-bold text-[var(--text,#f5f7fa)] tracking-tight">
                  IELTS Academic Mock Test
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[rgba(207,174,103,0.18)] text-[var(--gold-light,#e5c982)] border border-[rgba(229,201,130,0.3)] whitespace-nowrap">
                  Thi thử mô phỏng AI
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted,#929cad)]">
                Phiên làm bài: <span className="font-mono text-[var(--gold-light,#e5c982)]">{session?.id?.slice(0, 8)}...</span> • Kết quả ước lượng bởi AI
              </p>
            </div>

            {/* Right Controls: Autosave, Timer, Actions */}
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {/* Autosave status indicator */}
              <div className="text-xs text-[var(--text-muted,#929cad)] flex items-center gap-1.5 whitespace-nowrap" aria-live="polite">
                {isSaving ? (
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                    Đang lưu...
                  </span>
                ) : saveError ? (
                  <span className="text-red-400" title={saveError}>
                    Lỗi lưu nháp
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Đã tự động lưu
                  </span>
                )}
              </div>

              {/* Timer */}
              {session && (
                <MockTestTimer
                  totalTimeLimitSeconds={session.totalTimeLimitSeconds}
                  initialElapsedSeconds={session.elapsedSeconds}
                  isPaused={isPaused || isCompleted}
                />
              )}

              {/* Pause / Resume Button */}
              {!isCompleted && (
                isPaused ? (
                  <Button size="sm" variant="secondary" onClick={onResume}>
                    Tiếp tục
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={onPause} aria-label="Tạm dừng làm bài">
                    Tạm dừng
                  </Button>
                )
              )}

              {/* Next or Complete */}
              {!isCompleted && (
                isLastSection ? (
                  <Button size="sm" variant="primary" onClick={onSubmitTest}>
                    Nộp bài thi thử
                  </Button>
                ) : (
                  <Button size="sm" variant="primary" onClick={onNextSection}>
                    Phần tiếp theo →
                  </Button>
                )
              )}
            </div>
          </div>

          {/* Full-width Quick Room Switcher so all 4 sections are never squeezed or clipped on desktop */}
          {session?.sections && (
            <div className="w-full overflow-x-auto border-t border-[var(--border,rgba(229,201,130,0.12))] pt-2">
              <MockSectionNavigator
                sections={session.sections}
                currentSectionIndex={currentSectionIndex}
                onSelectSection={onSelectSection}
                disabled={isPaused || isCompleted}
              />
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace Area (div instead of nested <main> because AppLayout already owns the page <main>) */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-5 md:p-6 relative" role="region" aria-label="Khu vực làm bài thi thử">
        {children}

        {/* Pause Overlay Modal */}
        {isPaused && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pause-dialog-title"
            className="fixed inset-0 z-50 bg-[#060b16]/85 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div className="bg-[var(--surface,#0c1424)] border border-[rgba(229,201,130,0.35)] rounded-2xl p-6 md:p-8 max-w-md w-full text-center shadow-2xl space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-[rgba(207,174,103,0.15)] text-[var(--gold-light,#e5c982)] flex items-center justify-center border border-[rgba(229,201,130,0.3)]">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 id="pause-dialog-title" className="font-serif text-xl font-bold text-[var(--text,#f5f7fa)]">
                Bài thi thử đang tạm dừng
              </h2>
              <p className="text-sm text-[var(--text-secondary,#b7c0cf)] leading-relaxed">
                Đồng hồ đã tạm dừng và câu trả lời của bạn được lưu an toàn. Bạn có thể tiếp tục bất cứ lúc nào.
              </p>
              <div className="pt-2">
                <Button variant="primary" className="w-full" onClick={onResume}>
                  Tiếp tục làm bài
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
