import { useEffect } from 'react'
import GlassCard from '../common/GlassCard'
import Button from '../common/Button'
import {
  ESTIMATE_DISCLAIMER,
  EXAM_STATIONS,
  SAMPLE_LISTENING,
  SAMPLE_READING,
  SAMPLE_SPEAKING,
  SAMPLE_WRITING_PROMPT,
} from '../../features/exam-hall/examHallContract'
import '../../styles/exam-hall.css'

function canSpeakSample() {
  return typeof window !== 'undefined'
    && typeof window.speechSynthesis?.speak === 'function'
    && typeof window.SpeechSynthesisUtterance === 'function'
}

function speakSampleScript() {
  const synth = window.speechSynthesis
  if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return
  synth.cancel()
  const utterance = new window.SpeechSynthesisUtterance(SAMPLE_LISTENING.script.join(' '))
  utterance.lang = 'en-GB'
  synth.speak(utterance)
}

export default function ExamHall({
  skill,
  sectionIndex,
  sectionCount,
  onSelectStation,
  children,
}) {
  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [skill])

  const speechReady = canSpeakSample()

  return (
    <section className="exam-hall" aria-label="Phòng thi ảo">
      <div className="exam-hall-scene">
        <div className="exam-hall-room">
          <div className="exam-hall-wall" aria-hidden="true" />
          <div className="exam-hall-wall-side" aria-hidden="true" />
          <div className="exam-hall-wall-side exam-hall-wall-side-right" aria-hidden="true" />
          <div className="exam-hall-window" aria-hidden="true" />
          <div className="exam-hall-lamp" aria-hidden="true" />
          <div className="exam-hall-floor" aria-hidden="true" />

          <figure className="exam-hall-examiner">
            <div className="exam-hall-examiner-figure" aria-hidden="true">
              <span className="exam-hall-examiner-head" />
              <span className="exam-hall-examiner-shoulders" />
            </div>
            <figcaption>Giám khảo ảo</figcaption>
          </figure>

          <p className="exam-hall-meta">
            Sảnh thi · {sectionIndex + 1}/{sectionCount}
          </p>

          <div className="exam-hall-stations" role="group" aria-label="Trạm kỹ năng">
            {EXAM_STATIONS.map((station) => {
              const isActive = station.skill === skill
              return (
                <button
                  key={station.id}
                  type="button"
                  className={`exam-hall-station${isActive ? ' is-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => onSelectStation(station.order)}
                >
                  <span className="exam-hall-station-index" aria-hidden="true">
                    {String(station.order + 1).padStart(2, '0')}
                  </span>
                  <span className="exam-hall-station-label">{station.label}</span>
                </button>
              )
            })}
          </div>

          <GlassCard className="exam-hall-desk">
            <p className="exam-hall-desk-label">Bàn làm bài</p>

            {skill === 'LISTENING' && (
              <div className="exam-hall-audio">
                <div className="exam-hall-audio-bar">
                  <h3 className="exam-hall-heading">Audio mẫu tổng hợp</h3>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={speakSampleScript}
                    disabled={!speechReady}
                  >
                    Phát audio mẫu
                  </Button>
                </div>
                <div className="exam-hall-transcript" lang="en">
                  {SAMPLE_LISTENING.script.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>
            )}

            {skill === 'READING' && (
              <article className="exam-hall-passage" lang="en">
                <h3 className="exam-hall-heading">{SAMPLE_READING.title}</h3>
                {SAMPLE_READING.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="exam-hall-copy">{paragraph}</p>
                ))}
              </article>
            )}

            {skill === 'WRITING' && (
              <article className="exam-hall-prompt">
                <h3 className="exam-hall-heading">Đề Writing</h3>
                <p className="exam-hall-copy" lang="en">{SAMPLE_WRITING_PROMPT.prompt}</p>
                <p className="exam-hall-disclaimer">{ESTIMATE_DISCLAIMER}</p>
              </article>
            )}

            {skill === 'SPEAKING' && (
              <article className="exam-hall-speaking">
                <h3 className="exam-hall-heading">Đề Speaking</h3>
                <p className="exam-hall-copy" lang="en">{SAMPLE_SPEAKING.prompt}</p>
                <p className="exam-hall-copy">{SAMPLE_SPEAKING.sttNote}</p>
                <p className="exam-hall-copy">{SAMPLE_SPEAKING.pronunciationNote}</p>
              </article>
            )}

            <div className="exam-hall-workspace">{children}</div>
          </GlassCard>
        </div>
      </div>
    </section>
  )
}
