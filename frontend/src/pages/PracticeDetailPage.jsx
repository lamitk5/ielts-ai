import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import GlassCard from '../components/common/GlassCard'
import PracticeErrorState from '../components/practice/PracticeErrorState'
import { getPracticeSet } from '../services/practiceCatalogApi'

function PracticeDetailPage() {
  const { skill, setId } = useParams()
  const [practiceSet, setPracticeSet] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { getPracticeSet(skill, setId).then(setPracticeSet).catch((err) => setError(err.message)) }, [skill, setId])
  if (error) return <PracticeErrorState message={error} />
  if (!practiceSet) return <p role="status">Đang tải bài luyện tập…</p>
  return <section className="practice-detail-page" aria-labelledby="practice-detail-title">
    <p className="eyebrow">{String(skill).toUpperCase()}</p>
    <h1 id="practice-detail-title" className="font-display">{practiceSet.title ?? practiceSet.name}</h1>
    <p>{practiceSet.description}</p>
    {practiceSet.audioUrl ? (
      <GlassCard className="listening-audio-card" style={{ marginBottom: '1rem' }}>
        <strong>Audio bài nghe đã sẵn sàng</strong>
        <audio controls preload="metadata" src={practiceSet.audioUrl} aria-label="Trình phát audio bài nghe" style={{ width: '100%', marginTop: '0.5rem' }} />
      </GlassCard>
    ) : null}
    {Array.isArray(practiceSet.attachments) && practiceSet.attachments.length > 0 ? (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
        {practiceSet.attachments.map((att) => (
          <a key={att.url} href={att.url} target="_blank" rel="noreferrer" className="button button-secondary button-sm">{att.label}</a>
        ))}
      </div>
    ) : null}
    <GlassCard>
      <strong>{practiceSet.questions?.length ?? 0} câu hỏi</strong>
      <p>Phiên bản hiện hành của bộ đề đã được công bố.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
        <Link className="button button-primary" to={`/practice/${skill}/${setId}/attempt`}>Bắt đầu / tiếp tục</Link>
        <Link className="button button-secondary" to={`/practice/${skill}?setId=${encodeURIComponent(setId)}`}>Mở không gian split-view</Link>
      </div>
    </GlassCard>
  </section>
}

export default PracticeDetailPage
