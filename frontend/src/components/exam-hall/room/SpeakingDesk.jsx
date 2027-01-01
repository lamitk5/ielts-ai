import { Mic, ShieldCheck } from 'lucide-react'
import SpeakingStudio, { speakingPart } from '../../speaking/SpeakingStudio'

const PART_DESCRIPTIONS = {
  PART_1: 'Part 1 · Introduction & Interview (45 giây / câu)',
  PART_2: 'Part 2 · Individual Long Turn (01:00 chuẩn bị · 02:00 nói)',
  PART_3: 'Part 3 · Two-Way Discussion (60 giây / câu)',
}

export default function SpeakingDesk({ paper, question, index, onJump, onNext }) {
  const activePart = speakingPart(question, paper.format)

  return (
    <div className="exam-speaking-body">
      <div className="exam-speaking-inner">
        <header className="exam-examiner-card">
          <div className="exam-examiner-identity">
            <span className="exam-examiner-avatar" aria-hidden="true">
              <Mic size={18} />
            </span>
            <div>
              <div className="exam-sheet-meta-row">
                <span className="exam-part-badge">{PART_DESCRIPTIONS[activePart] || 'IELTS Speaking'}</span>
                <span className="exam-format-chip">
                  <ShieldCheck size={12} aria-hidden="true" /> Ước lượng tham khảo
                </span>
              </div>
              <h2 className="font-display exam-sheet-heading">{paper.intro?.heading}</h2>
              {paper.intro?.note ? <p className="exam-sheet-kicker">{paper.intro.note}</p> : null}
            </div>
          </div>

          {paper.questions.length > 1 ? (
            <nav aria-label="Tiến độ các phần Speaking" className="speaking-interview-stepper">
              {paper.questions.map((q, qIdx) => {
                const qPart = speakingPart(q, paper.format)
                const pLabel = qPart === 'PART_2' ? 'Part 2' : qPart === 'PART_3' ? 'Part 3' : 'Part 1'
                const active = qIdx === index
                const done = qIdx < index
                return (
                  <button
                    key={q.id}
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    className={`speaking-stepper-pill${active ? ' is-active' : done ? ' is-done' : ''}`}
                    onClick={() => onJump(qIdx)}
                  >
                    {pLabel} · Câu {qIdx + 1}
                  </button>
                )
              })}
            </nav>
          ) : null}
        </header>

        <div className="exam-speaking-stage">
          <SpeakingStudio
            question={question}
            format={paper.format}
            onNext={onNext}
            isLast={index >= paper.questions.length - 1}
          />
        </div>
      </div>
    </div>
  )
}
