import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Compass, Eye, EyeOff, RotateCcw, TrendingUp } from 'lucide-react'
import { buildTeacherPlan } from '../../features/teacher/teacherPlan'
import { readTeacherDeskRecord, recordTopicReview } from '../../features/teacher/topicProgress'
import { findTopicPack } from '../../features/vocabulary/topicPacks'
import './teacher-desk.css'

const RING_RADIUS = 30
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

const SHORT_TOPIC_LABELS = {
  environment: 'Môi trường',
  education: 'Giáo dục',
  technology: 'Công nghệ',
  health: 'Sức khỏe',
}

export default function TeacherDeskSection({ skills = [] }) {
  const [topicProgress, setTopicProgress] = useState({})
  const [activeTopicId, setActiveTopicId] = useState('environment')
  const [cardIndex, setCardIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const saved = readTeacherDeskRecord().topics
    setTopicProgress(saved)
  }, [])

  const plan = useMemo(() => buildTeacherPlan({ skills, topicProgress }), [skills, topicProgress])
  const activePack = useMemo(() => findTopicPack(activeTopicId), [activeTopicId])
  const activeWord = activePack.words[cardIndex % activePack.words.length]
  const activeKnown = topicProgress[activePack.id]?.known ?? 0

  const totalKnown = plan.topics.reduce((sum, item) => sum + item.known, 0)
  const totalWords = plan.topics.reduce((sum, item) => sum + item.total, 0)
  const vocabPercent = totalWords > 0 ? Math.round((totalKnown / totalWords) * 100) : 0
  const ringOffset = RING_CIRCUMFERENCE - (vocabPercent / 100) * RING_CIRCUMFERENCE

  function selectTopic(topicId) {
    setActiveTopicId(topicId)
    setCardIndex(0)
    setRevealed(false)
  }

  function markWord(known) {
    const nextTopics = recordTopicReview(activePack.id, activeWord.word, known)
    setTopicProgress(nextTopics)
    setRevealed(false)
    setCardIndex((current) => (current + 1) % activePack.words.length)
  }

  return (
    <section id="teacher" className="teacher-desk teacher-desk-studio" aria-labelledby="teacher-desk-title">
      <div className="teacher-desk-inner">
        <div className="teacher-studio-header">
          <div>
            <p className="eyebrow">GIÁO VIÊN ÉN</p>
            <h2 id="teacher-desk-title" className="font-display">Bàn học hôm nay</h2>
          </div>
          <p className="teacher-desk-note">Bước tiếp theo và bộ thẻ từ vựng cần ôn.</p>
        </div>

        <div className="teacher-studio-grid">
          <div className="teacher-command-panel">
            <div className="teacher-command-glow" aria-hidden="true" />
            <p className="teacher-command-kicker">
              <Compass size={14} aria-hidden="true" />
              GỢI Ý ƯU TIÊN
            </p>

            <h3 className="font-display teacher-command-title">
              {plan.weakest ? `Ưu tiên luyện ${plan.weakest.name}` : 'Chưa có band ước lượng'}
            </h3>
            <p className="teacher-command-copy">
              {plan.weakest
                ? `Band ước lượng ${plan.weakest.band} — luyện tập trung để cân bằng 4 kỹ năng.`
                : 'Làm bài chẩn đoán 10 phút để Én xác định kỹ năng cần ưu tiên.'}
            </p>

            <div className="teacher-command-actions">
              <Link className="teacher-command-cta" to={plan.nextAction.to}>
                <span>{plan.nextAction.label}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link className="teacher-command-secondary" to="/study-plan">
                Lộ trình
              </Link>
            </div>

            <div className="teacher-mastery-box">
              <div className="teacher-ring-wrap" aria-hidden="true">
                <svg viewBox="0 0 72 72" width="72" height="72">
                  <circle className="teacher-ring-bg" cx="36" cy="36" r={RING_RADIUS} />
                  <circle
                    className="teacher-ring-fill"
                    cx="36"
                    cy="36"
                    r={RING_RADIUS}
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span>{vocabPercent}%</span>
              </div>

              <div className="teacher-mastery-copy">
                <div className="teacher-mastery-head">
                  <span>
                    <TrendingUp size={13} aria-hidden="true" />
                    Từ vựng học thuật
                  </span>
                  <strong>{totalKnown}/{totalWords} từ đã nhớ</strong>
                </div>
                <div className="teacher-command-links">
                  <Link to="/analytics">
                    Xem phân tích
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="teacher-vocab-stage" aria-label="Ôn nhanh từ vựng theo chủ đề">
            <div className="teacher-vocab-head">
              <h3 className="font-display">{activePack.title}</h3>
              <Link className="teacher-vocab-open-link" to={`/vocabulary?topic=${activePack.id}`}>
                Mở trọn bộ
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className="teacher-topic-tabs" role="tablist" aria-label="Chủ đề từ vựng trên bàn học">
              {plan.topics.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  role="tab"
                  aria-selected={topic.id === activePack.id}
                  onClick={() => selectTopic(topic.id)}
                >
                  <span>{SHORT_TOPIC_LABELS[topic.id] ?? topic.title}</span>
                  <small>{topic.known}/{topic.total}</small>
                </button>
              ))}
            </div>

            <div className="teacher-deck-stack">
              <div className="teacher-deck-card" data-revealed={revealed ? 'true' : 'false'} aria-live="polite">
                <div className="teacher-deck-meta">
                  <span className="deck-pill-band">{activePack.bandRange}</span>
                  <span className="deck-pill-skill">{activeWord.skill}</span>
                  <span className="deck-pill-count">{activeKnown}/{activePack.words.length}</span>
                </div>

                <p className="teacher-deck-word font-display">{activeWord.word}</p>

                {revealed ? (
                  <div className="teacher-deck-reveal">
                    <p className="teacher-deck-meaning">{activeWord.meaning}</p>
                    <p className="teacher-deck-example">“{activeWord.example}”</p>
                  </div>
                ) : null}

                <div className="teacher-deck-controls">
                  <button
                    type="button"
                    className="deck-btn deck-btn-reveal"
                    onClick={() => setRevealed((open) => !open)}
                  >
                    {revealed ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                    <span>{revealed ? 'Giấu nghĩa' : 'Lật thẻ'}</span>
                  </button>
                  <button
                    type="button"
                    className="deck-btn deck-btn-known"
                    onClick={() => markWord(true)}
                  >
                    <Check size={15} aria-hidden="true" />
                    <span>Đã nhớ</span>
                  </button>
                  <button
                    type="button"
                    className="deck-btn deck-btn-review"
                    onClick={() => markWord(false)}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>Cần ôn</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
