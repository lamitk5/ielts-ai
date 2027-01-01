import { Headphones } from 'lucide-react'
import { useRef, useState } from 'react'
import { SplitLearningWorkspace } from '../workspace/SplitLearningWorkspace'
import { inferIeltsInstruction } from '../workspace/ReadingQuestionPane'
import '../workspace/workspace.css'

const PLAYBACK_RATES = [0.85, 1, 1.15, 1.25]

export function ListeningPracticeWorkspace({
  questions = [],
  answers = {},
  onAnswer,
  audioUrl = null,
  attachments = [],
  passage = null,
  flaggedIds,
  onToggleFlag,
  examMode = false,
  textScale = 1,
}) {
  const audioRef = useRef(null)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [localFlaggedIds, setLocalFlaggedIds] = useState(() => new Set())
  const [activeQuestionId, setActiveQuestionId] = useState(() => questions[0]?.id ?? null)
  const [notes, setNotes] = useState('')

  const effectiveFlagged = flaggedIds ?? localFlaggedIds
  const handleToggleFlag = (id) => {
    if (onToggleFlag) {
      onToggleFlag(id)
      return
    }
    setLocalFlaggedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length
  const instructionText = inferIeltsInstruction(questions, questions[0], 'listening')

  const seekBy = (delta) => {
    const el = audioRef.current
    if (!el || !Number.isFinite(el.currentTime)) return
    const duration = Number.isFinite(el.duration) ? el.duration : Infinity
    el.currentTime = Math.max(0, Math.min(duration, el.currentTime + delta))
  }

  const changeRate = (rate) => {
    setPlaybackRate(rate)
    if (audioRef.current) audioRef.current.playbackRate = rate
  }

  const jumpToQuestion = (id) => {
    setActiveQuestionId(id)
    const target = document.getElementById(`listening-question-${id}`)
    target?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
  }

  const leftPane = (
    <div className="listening-left-pane">
      {audioUrl ? (
        <div
          className="listening-audio-dock"
          role="region"
          aria-label="Khu vực phát audio bài nghe"
        >
          <div className="listening-audio-dock-head">
            <span className="listening-audio-mark" aria-hidden="true">
              <Headphones size={16} />
            </span>
            <strong>Audio bài nghe đã sẵn sàng</strong>
          </div>
          <p className="listening-audio-hint">
            Bấm Play để nghe trực tiếp từ kho đề cục bộ và trả lời các câu hỏi bên cạnh.
          </p>
          <audio
            ref={audioRef}
            controls
            preload="metadata"
            src={audioUrl}
            aria-label="Trình phát audio bài nghe"
            className="listening-native-audio"
          />
          <div className="listening-audio-controls-row">
            <div className="listening-seek-group" role="group" aria-label="Điều chỉnh vị trí phát">
              <button type="button" className="exam-tool-chip" onClick={() => seekBy(-5)}>
                −5s
              </button>
              <button type="button" className="exam-tool-chip" onClick={() => seekBy(5)}>
                +5s
              </button>
            </div>
            <div className="listening-rate-group" role="group" aria-label="Tốc độ phát">
              {PLAYBACK_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  className={`exam-tool-chip${playbackRate === rate ? ' is-active' : ''}`}
                  aria-pressed={playbackRate === rate}
                  onClick={() => changeRate(rate)}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div
          className="practice-boundary listening-media-boundary listening-audio-dock"
          role="status"
        >
          <span className="exam-badge exam-badge-muted">CHƯA CÓ AUDIO</span>
          <strong>Phát audio chưa được cấu hình</strong>
          <span className="listening-audio-hint">
            Bộ đề này chưa có media được phê duyệt. Không hiển thị nội dung nghe hay kết quả giả.
          </span>
        </div>
      )}

      {Array.isArray(attachments) && attachments.length > 0 ? (
        <div className="listening-attachments-card">
          <p className="reading-pane-kicker">TÀI LIỆU ĐÍNH KÈM</p>
          <div className="listening-attachments-list">
            {attachments.map((att) => (
              <a
                key={att.url}
                href={att.url}
                target="_blank"
                rel="noreferrer"
                className="exam-secondary-link"
              >
                {att.label}
              </a>
            ))}
          </div>
        </div>
      ) : null}

      {audioUrl && passage?.paragraphs?.length > 0 ? (
        <details className="listening-tapescript-box">
          <summary>{passage.title ?? 'Xem Tapescript tham khảo'}</summary>
          <div className="listening-tapescript-body">
            {passage.paragraphs.map((p, index) => (
              <p key={p.id ?? index}>{p.text}</p>
            ))}
          </div>
        </details>
      ) : null}

      {!audioUrl && passage?.paragraphs?.length > 0 ? (
        <div className="listening-context-passage">
          {passage.title ? <h3 className="font-display">{passage.title}</h3> : null}
          {passage.paragraphs.map((p, index) => (
            <p key={p.id ?? index}>{p.text}</p>
          ))}
        </div>
      ) : null}

      <div className="listening-notes-card">
        <label htmlFor="listening-scratchpad" className="reading-pane-kicker">
          GHI CHÚ NHANH TRONG LÚC NGHE
        </label>
        <textarea
          id="listening-scratchpad"
          className="exam-notes-textarea"
          rows={4}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Ghi lại từ khóa, con số, tên riêng hoặc thời gian bạn nghe được…"
        />
      </div>
    </div>
  )

  const rightPane = (
    <div className="listening-questions-pane">
      {questions.length > 0 ? (
        <div className="listening-question-nav-strip" role="navigation" aria-label="Điều hướng câu hỏi nghe">
          <div className="listening-nav-meta">
            <span className="reading-question-progress">Đã trả lời {answeredCount}/{questions.length}</span>
            <div className="reading-question-legend" aria-hidden="true">
              <span className="legend-dot legend-answered">Đã trả lời</span>
              <span className="legend-dot legend-unanswered">Chưa làm</span>
              <span className="legend-dot legend-flagged">Đánh dấu</span>
            </div>
          </div>
          <div className="exam-pill-strip">
            {questions.map((q, index) => {
              const answered = Boolean(answers[q.id])
              const flagged = effectiveFlagged.has(q.id)
              const current = q.id === activeQuestionId
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`exam-q-pill${answered ? ' is-answered' : ''}${flagged ? ' is-flagged' : ''}${current ? ' is-current' : ''}`}
                  aria-current={current ? 'step' : undefined}
                  aria-label={`Câu ${index + 1}, ${answered ? 'Đã trả lời' : 'Chưa trả lời'}${flagged ? ', Đã đánh dấu' : ''}`}
                  onClick={() => jumpToQuestion(q.id)}
                >
                  {index + 1}
                  {flagged ? <span className="exam-pill-flag" aria-hidden="true">⚑</span> : null}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      <div className="exam-instruction-block" role="note" aria-label="Hướng dẫn dạng câu hỏi Listening">
        <span className="exam-instruction-kicker">HƯỚNG DẪN IELTS LISTENING</span>
        <p>{instructionText}</p>
      </div>

      <div className="listening-question-list">
        {questions.map((question, index) => {
          const flagged = effectiveFlagged.has(question.id)
          const answered = Boolean(answers[question.id])
          return (
            <article
              id={`listening-question-${question.id}`}
              className={`practice-question exam-question-card${activeQuestionId === question.id ? ' is-active' : ''}`}
              key={question.id}
              onClick={() => setActiveQuestionId(question.id)}
            >
              <div className="exam-question-card-head">
                <div className="reading-question-meta-row">
                  <p className="practice-question-number">CÂU {index + 1}</p>
                  {answered ? <span className="exam-status-chip is-answered">Đã trả lời</span> : null}
                </div>
                <button
                  type="button"
                  className={`exam-flag-btn${flagged ? ' is-flagged' : ''}`}
                  aria-pressed={flagged}
                  onClick={(event) => {
                    event.stopPropagation()
                    handleToggleFlag(question.id)
                  }}
                >
                  {flagged ? '⚑ Đã đánh dấu' : 'Đánh dấu'}
                </button>
              </div>
              <h2>{question.prompt}</h2>
              <div className="practice-options exam-option-list" role="radiogroup" aria-label={`Đáp án cho câu ${index + 1}`}>
                {question.options.map((option, optionIndex) => {
                  const value = String.fromCharCode(65 + optionIndex)
                  const selected = answers[question.id] === value
                  return (
                    <label key={option} className={`practice-option exam-option-card${selected ? ' is-selected' : ''}`}>
                      <input
                        type="radio"
                        name={question.id}
                        value={value}
                        checked={selected}
                        onChange={() => {
                          setActiveQuestionId(question.id)
                          onAnswer?.(question.id, value)
                        }}
                      />
                      <span className="exam-option-letter" data-letter={value} aria-hidden="true" />
                      <span className="exam-option-text">{value}. {option}</span>
                    </label>
                  )
                })}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="listening-practice-workspace">
      <SplitLearningWorkspace
        workspace="listening"
        leftLabel="Audio & Tài liệu"
        rightLabel="Câu hỏi"
        left={leftPane}
        right={rightPane}
        examMode={examMode}
        textScale={textScale}
      />
    </div>
  )
}

export default ListeningPracticeWorkspace
