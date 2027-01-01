import { useMemo, useState } from 'react'
import { findTopicPack, TOPIC_PACKS } from '../../features/vocabulary/topicPacks'
import { readTeacherDeskRecord, recordTopicReview } from '../../features/teacher/topicProgress'
import '../home/teacher-desk.css'

export default function TopicDrill({ initialTopicId = 'environment' }) {
  const [topicId, setTopicId] = useState(initialTopicId)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [progress, setProgress] = useState(() => readTeacherDeskRecord().topics)
  const pack = useMemo(() => findTopicPack(topicId), [topicId])
  const card = pack.words[index % pack.words.length]
  const known = progress[pack.id]?.known ?? 0

  function chooseTopic(nextId) {
    setTopicId(nextId)
    setIndex(0)
    setRevealed(false)
  }

  function mark(remembered) {
    const topics = recordTopicReview(pack.id, card.word, remembered)
    setProgress(topics)
    setRevealed(false)
    setIndex((current) => (current + 1) % pack.words.length)
  }

  return (
    <section className="topic-drill" aria-labelledby="topic-drill-title">
      <div className="topic-drill-head">
        <p className="eyebrow">ÔN THEO CHỦ ĐỀ</p>
        <h2 id="topic-drill-title" className="font-display">Thẻ từ trên lớp</h2>
        <p>Bộ từ này nằm sẵn trên giao diện để ôn ngay. Nút nạp bộ từ phía dưới vẫn ghi vào sổ tay khi máy chủ sẵn sàng.</p>
      </div>
      <div className="teacher-topic-list" role="tablist" aria-label="Chọn chủ đề từ vựng">
        {TOPIC_PACKS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === pack.id}
            onClick={() => chooseTopic(item.id)}
          >
            {item.title}
            <span>{progress[item.id]?.known ?? 0}/{item.words.length}</span>
          </button>
        ))}
      </div>
      <article className="topic-card" aria-live="polite">
        <p className="teacher-desk-kicker">{pack.title} · {pack.bandRange} · đã nhớ {known}/{pack.words.length}</p>
        <h3>{card.word}</h3>
        <p>{card.skill}</p>
        {revealed ? (
          <>
            <p><strong>{card.meaning}</strong></p>
            <p>{card.example}</p>
          </>
        ) : (
          <p>Nhớ nghĩa trước, rồi lật thẻ.</p>
        )}
        <div className="teacher-desk-actions">
          <button type="button" className="button button-secondary button-sm" onClick={() => setRevealed((open) => !open)}>
            {revealed ? 'Giấu nghĩa' : 'Lật thẻ'}
          </button>
          <button type="button" className="button button-primary button-sm" onClick={() => mark(true)}>Đã nhớ</button>
          <button type="button" className="button button-ghost button-sm" onClick={() => mark(false)}>Cần ôn</button>
        </div>
      </article>
    </section>
  )
}
