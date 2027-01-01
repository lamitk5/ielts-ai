import { Link } from 'react-router-dom'
import {
  BookOpen,
  Clock,
  Headphones,
  Highlighter,
  LogOut,
  Mic,
  Pause,
  PenTool,
  Play,
  RefreshCw,
  StickyNote,
} from 'lucide-react'
import { TEXT_SCALES, formatClock } from './examUtils'

const SKILL_ICON = {
  READING: BookOpen,
  LISTENING: Headphones,
  WRITING: PenTool,
  SPEAKING: Mic,
}

export default function ExamTopBar({
  paper,
  secondsLeft,
  timerRunning,
  onToggleTimer,
  answeredCount,
  totalQuestions,
  fontStep,
  onDecreaseFont,
  onIncreaseFont,
  highlightMode,
  onToggleHighlight,
  highlightCount,
  notesOpen,
  onToggleNotes,
  hasNotes,
  onGeneratePaper,
}) {
  const SkillIcon = SKILL_ICON[paper.skill] ?? BookOpen
  const isSpeaking = paper.skill === 'SPEAKING'
  const isReading = paper.skill === 'READING'
  const timerUrgency = secondsLeft <= 60 ? 'is-danger' : secondsLeft <= 300 ? 'is-warn' : ''

  return (
    <header className="exam-topbar">
      <div className="exam-topbar-left">
        <span className="exam-skill-badge" aria-hidden="true">
          <SkillIcon size={15} />
          <span>{paper.skill}</span>
        </span>
        <div className="exam-topbar-identity">
          <div className="exam-topbar-title-row">
            <h1 id="skill-exam-title" className="font-display exam-topbar-title">
              {paper.title}
            </h1>
            <span className="exam-topbar-divider" aria-hidden="true">·</span>
            <span className="exam-topbar-paper" title={paper.intro?.heading || paper.title}>
              {paper.intro?.heading || paper.title}
            </span>
          </div>
          <p className="exam-topbar-sub">
            {paper.minutes} phút · Phòng này không gộp kỹ năng khác.
          </p>
        </div>
      </div>

      <div className="exam-topbar-controls">
        {!isSpeaking ? (
          <>
            <div className="exam-timer-cluster">
              <span
                className={`exam-timer-pill ${timerUrgency}`.trim()}
                role="timer"
                aria-label="Đồng hồ phòng thi"
              >
                <Clock size={14} aria-hidden="true" />
                <span>{formatClock(secondsLeft)}</span>
              </span>
              <button
                type="button"
                className="exam-tool-btn exam-tool-icon-only"
                onClick={onToggleTimer}
                aria-label={timerRunning ? 'Tạm dừng đồng hồ' : 'Tiếp tục đồng hồ'}
                title={timerRunning ? 'Tạm dừng đồng hồ (chế độ luyện tập)' : 'Tiếp tục đồng hồ'}
              >
                {timerRunning ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
              </button>
            </div>

            <span className="exam-progress-pill" aria-live="polite">
              Đã trả lời <strong>{answeredCount}/{totalQuestions}</strong>
            </span>

            <div className="exam-font-group" role="group" aria-label="Cỡ chữ đề bài">
              <button
                type="button"
                className="exam-tool-btn"
                onClick={onDecreaseFont}
                disabled={fontStep === 0}
                aria-label="Giảm cỡ chữ"
                title="Giảm cỡ chữ"
              >
                A-
              </button>
              <button
                type="button"
                className="exam-tool-btn"
                onClick={onIncreaseFont}
                disabled={fontStep === TEXT_SCALES.length - 1}
                aria-label="Tăng cỡ chữ"
                title="Tăng cỡ chữ"
              >
                A+
              </button>
            </div>
          </>
        ) : null}

        {isReading ? (
          <button
            type="button"
            className={`exam-tool-btn${highlightMode ? ' is-active' : ''}`}
            aria-pressed={highlightMode}
            onClick={onToggleHighlight}
            title="Bật/tắt đánh dấu văn bản trong bài đọc"
          >
            <Highlighter size={14} aria-hidden="true" />
            <span className="exam-tool-label">Highlight{highlightCount > 0 ? ` (${highlightCount})` : ''}</span>
          </button>
        ) : null}

        <button
          type="button"
          className={`exam-tool-btn${notesOpen ? ' is-active' : ''}${hasNotes ? ' has-dot' : ''}`}
          aria-expanded={notesOpen}
          aria-controls="exam-notes-popover"
          onClick={onToggleNotes}
          title="Mở ghi chú nháp"
        >
          <StickyNote size={14} aria-hidden="true" />
          <span className="exam-tool-label">Ghi chú</span>
        </button>

        <button
          type="button"
          className="exam-tool-btn"
          onClick={onGeneratePaper}
          title="Đổi sang đề mẫu tiếp theo cùng kỹ năng"
        >
          <RefreshCw size={14} aria-hidden="true" />
          <span>Sinh đề mới</span>
        </button>

        <Link to="/practice/exam" className="exam-tool-btn exam-exit-btn" title="Thoát phòng thi về sảnh chọn đề">
          <LogOut size={14} aria-hidden="true" />
          <span className="exam-tool-label">Thoát</span>
        </Link>
      </div>
    </header>
  )
}
