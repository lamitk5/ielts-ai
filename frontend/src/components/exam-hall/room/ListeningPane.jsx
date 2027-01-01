import { useEffect, useMemo, useRef, useState } from 'react'
import {
  FileText,
  Lock,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Unlock,
  Volume2,
} from 'lucide-react'
import Button from '../../common/Button'
import { PLAYBACK_RATES, formatClock, getListeningParts } from './examUtils'

function renderEvidenceLine(line, mark) {
  if (!mark?.span) return { body: line, noted: false }
  const idx = line.indexOf(mark.span)
  if (idx < 0) return { body: line, noted: false }
  return {
    noted: true,
    body: (
      <>
        {line.slice(0, idx)}
        <mark className={`teacher-underline${mark.correct ? ' is-correct' : ''}`}>
          {line.slice(idx, idx + mark.span.length)}
        </mark>
        {line.slice(idx + mark.span.length)}
      </>
    ),
  }
}

function splitSpeakerLine(line) {
  const match = String(line ?? '').match(/^([A-Za-z][A-Za-z\s'-]{1,22}):\s*(.+)$/)
  if (!match) return { speaker: null, text: line }
  return { speaker: match[1], text: match[2] }
}

export default function ListeningPane({
  paper,
  lines,
  activeMark,
  canRevealTranscript,
  transcriptOpen,
  onToggleTranscript,
  speechReady,
  speechState,
  speechRate,
  onToggleSpeech,
  onStopSpeech,
  onChangeSpeechRate,
}) {
  const audioRef = useRef(null)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [audioTime, setAudioTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)
  const [audioRate, setAudioRate] = useState(1)

  const listeningParts = useMemo(() => getListeningParts(paper), [paper])
  const showTranscript = canRevealTranscript && transcriptOpen

  useEffect(() => {
    setAudioPlaying(false)
    setAudioTime(0)
    setAudioDuration(0)
    setAudioRate(1)
  }, [paper.paperId, paper.audioUrl])

  function toggleAudio() {
    const el = audioRef.current
    if (!el) return
    if (el.paused) {
      el.play?.()
    } else {
      el.pause?.()
    }
  }

  function seekAudio(deltaSeconds) {
    const el = audioRef.current
    if (!el) return
    const next = Math.max(0, Math.min(el.duration || 0, (el.currentTime || 0) + deltaSeconds))
    el.currentTime = next
    setAudioTime(next)
  }

  function handleAudioRate(nextRate) {
    setAudioRate(nextRate)
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate
    }
  }

  return (
    <article className="exam-pane exam-pane-left exam-listening-pane" aria-label="Trình phát bài nghe IELTS">
      <div className="exam-listening-dock">
        {paper.audioUrl ? (
          <div className="exam-audio-card" role="region" aria-label="Trình phát audio phòng thi">
            <div className="exam-audio-head">
              <span className="exam-audio-title">
                <Volume2 size={16} aria-hidden="true" />
                <span>Audio bài nghe</span>
              </span>
              <span className="exam-audio-clock">
                {formatClock(audioTime)} / {formatClock(audioDuration)}
              </span>
            </div>

            <audio
              ref={audioRef}
              preload="metadata"
              src={paper.audioUrl}
              onPlay={() => setAudioPlaying(true)}
              onPause={() => setAudioPlaying(false)}
              onEnded={() => setAudioPlaying(false)}
              onTimeUpdate={(e) => setAudioTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
              className="sr-only"
              aria-label="Trình phát audio phòng thi"
            />

            <div className="exam-audio-controls">
              <Button type="button" variant="primary" size="sm" onClick={toggleAudio}>
                {audioPlaying ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                <span>{audioPlaying ? 'Tạm dừng' : 'Phát audio'}</span>
              </Button>
              <button
                type="button"
                className="exam-tool-btn"
                onClick={() => seekAudio(-5)}
                aria-label="Tua lùi 5 giây"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>-5s</span>
              </button>
              <button
                type="button"
                className="exam-tool-btn"
                onClick={() => seekAudio(5)}
                aria-label="Tua tới 5 giây"
              >
                <RotateCw size={14} aria-hidden="true" />
                <span>+5s</span>
              </button>

              <div className="exam-speed-group" role="group" aria-label="Tốc độ phát">
                {PLAYBACK_RATES.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    className={`exam-speed-btn${audioRate === rate ? ' is-active' : ''}`}
                    aria-pressed={audioRate === rate}
                    onClick={() => handleAudioRate(rate)}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>

            <input
              type="range"
              className="exam-audio-scrubber"
              min={0}
              max={audioDuration || 100}
              step={0.5}
              value={audioTime}
              aria-label="Tiến độ băng nghe"
              onChange={(e) => {
                const next = Number(e.target.value)
                if (audioRef.current) audioRef.current.currentTime = next
                setAudioTime(next)
              }}
            />
          </div>
        ) : (
          <div className="exam-audio-card" role="region" aria-label="Trình phát audio mô phỏng">
            <div className="exam-audio-head">
              <span className="exam-audio-title">
                <Volume2 size={16} aria-hidden="true" />
                <span>Audio phòng thi (giọng đọc tổng hợp)</span>
              </span>
              <span className={`exam-audio-status${speechState === 'playing' ? ' is-live' : ''}`}>
                {!speechReady
                  ? 'Trình duyệt chưa hỗ trợ đọc giọng nói'
                  : speechState === 'playing'
                    ? 'Đang phát băng nghe…'
                    : speechState === 'paused'
                      ? 'Đang tạm dừng'
                      : 'Sẵn sàng phát'}
              </span>
            </div>

            {speechReady ? (
              <div className="exam-audio-controls">
                <Button type="button" variant="primary" size="sm" onClick={onToggleSpeech}>
                  {speechState === 'playing' ? (
                    <Pause size={14} aria-hidden="true" />
                  ) : (
                    <Play size={14} aria-hidden="true" />
                  )}
                  <span>
                    {speechState === 'playing'
                      ? 'Tạm dừng audio'
                      : speechState === 'paused'
                        ? 'Tiếp tục phát'
                        : 'Phát audio'}
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onStopSpeech}
                  disabled={speechState === 'idle'}
                >
                  <Square size={13} aria-hidden="true" />
                  <span>Dừng</span>
                </Button>

                <div className="exam-speed-group" role="group" aria-label="Tốc độ phát">
                  {PLAYBACK_RATES.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      className={`exam-speed-btn${speechRate === rate ? ' is-active' : ''}`}
                      aria-pressed={speechRate === rate}
                      onClick={() => onChangeSpeechRate(rate)}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}

        <div className="exam-listening-parts" role="tablist" aria-label="Các phần bài nghe">
          {listeningParts.map((part) => (
            <button
              key={part.id}
              type="button"
              role="tab"
              aria-selected={part.available}
              disabled={!part.available}
              className={`exam-part-tab${part.available ? ' is-active' : ''}`}
            >
              {part.label}
            </button>
          ))}
        </div>
      </div>

      <div className="exam-listening-scroll">
        <div className="exam-paper-sheet">
          <header className="exam-sheet-header">
            <div className="exam-sheet-meta-row">
              <span className="exam-part-badge">LISTENING BRIEF</span>
              {paper.format ? <span className="exam-format-chip">{paper.format}</span> : null}
            </div>
            <h2 className="font-display exam-sheet-heading">{paper.intro?.heading}</h2>
            {paper.intro?.note ? <p className="exam-sheet-kicker">{paper.intro.note}</p> : null}
          </header>

          {!canRevealTranscript ? (
            <div className="exam-transcript-locked" role="status">
              <Lock size={16} aria-hidden="true" />
              <div>
                <strong>Tapescript đang được ẩn khi làm bài</strong>
                <p>
                  Hãy nghe audio ở thanh trên và trả lời các câu hỏi ở khung bên phải. Tapescript và dẫn chứng gạch chân sẽ tự động mở khóa ngay sau khi bạn chấm câu hoặc nộp bài.
                </p>
              </div>
            </div>
          ) : null}

          <details
            className={`exam-transcript-details${canRevealTranscript ? ' is-unlocked' : ' is-locked'}`}
            open={showTranscript}
            onToggle={(event) => {
              if (!canRevealTranscript) return
              onToggleTranscript(event.currentTarget.open)
            }}
          >
            <summary
              onClick={(event) => {
                if (!canRevealTranscript) {
                  event.preventDefault()
                }
              }}
              aria-disabled={!canRevealTranscript}
            >
              {canRevealTranscript ? (
                <>
                  <Unlock size={14} aria-hidden="true" />
                  <span>{showTranscript ? 'Ẩn tapescript & dẫn chứng' : 'Hiện tapescript & dẫn chứng'}</span>
                </>
              ) : (
                <>
                  <FileText size={14} aria-hidden="true" />
                  <span>Tapescript mở khóa sau khi nộp bài</span>
                </>
              )}
            </summary>

            <div className="exam-transcript-lines" lang="en">
              {lines.map((line, idx) => {
                const { speaker, text } = splitSpeakerLine(line)
                const marked = renderEvidenceLine(speaker ? text : line, activeMark)
                const fullMarked = marked.noted
                  ? marked
                  : renderEvidenceLine(line, activeMark)

                return (
                  <p
                    key={`${paper.paperId}-s-${idx}`}
                    className={`exam-script-line${fullMarked.noted ? ' is-marked-line' : ''}`}
                  >
                    {speaker && marked.noted ? (
                      <>
                        <strong className="exam-speaker-tag">{speaker}:</strong> {marked.body}
                      </>
                    ) : speaker && !fullMarked.noted ? (
                      <>
                        <strong className="exam-speaker-tag">{speaker}:</strong> {text}
                      </>
                    ) : (
                      fullMarked.body
                    )}
                    {fullMarked.noted && activeMark?.note ? (
                      <span className="teacher-callout">{activeMark.note}</span>
                    ) : null}
                  </p>
                )
              })}
            </div>
          </details>

          {activeMark && !activeMark.span ? (
            <p className="teacher-missing" role="note">
              {activeMark.note}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  )
}
