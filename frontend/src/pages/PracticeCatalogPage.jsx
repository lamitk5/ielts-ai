import Icon from '../components/common/Icon'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SectionTitle from '../components/common/SectionTitle'
import AnimatedSection from '../components/common/AnimatedSection'
import GlassCard from '../components/common/GlassCard'
import PracticeCatalogCard from '../components/practice/PracticeCatalogCard'
import PracticeErrorState from '../components/practice/PracticeErrorState'
import { listPracticeCatalog } from '../services/practiceCatalogApi'

const SKILLS = [
  ['reading', 'Reading'], ['listening', 'Listening'], ['writing', 'Writing'], ['speaking', 'Speaking'],
]

function PracticeCatalogPage() {
  const [sets, setSets] = useState([])
  const [filterSkill, setFilterSkill] = useState('all')
  const [error, setError] = useState('')
  const load = () => listPracticeCatalog().then(setSets).catch((err) => setError(err.message))
  useEffect(() => { load() }, [])

  const khoDeSets = sets.filter((set) => String(set.id).startsWith('khode-'))
  const visibleKhoDe = filterSkill === 'all'
    ? khoDeSets
    : khoDeSets.filter((set) => set.skill === filterSkill)

  return (
    <section className="practice-catalog-page" aria-labelledby="practice-catalog-title">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <SectionTitle titleId="practice-catalog-title" eyebrow="PRACTICE LIBRARY" title="Luyện tập theo 4 kỹ năng" description="Chọn một kỹ năng để bắt đầu hoặc tiếp tục lượt luyện tập đã lưu." />
        <Link to="/practice/saved" className="button button-secondary button-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginTop: '1rem' }}>
          <Icon name="bookmark" size={16} /> <span>Bài đã lưu</span>
        </Link>
      </div>
      {error ? <PracticeErrorState message={error} onRetry={load} /> : null}
      <AnimatedSection className="practice-catalog-grid">
        {SKILLS.map(([id, label]) => {
          const item = sets.find((set) => set.skill === id)
          const href = item ? `/practice/${id}/${item.id}` : `/practice/${id}`
          return <PracticeCatalogCard key={id} skill={label} title={item?.title ?? `Khu vực luyện ${label}`} description={item?.description} href={href} active={id === 'writing' || id === 'speaking' || Boolean(item)} />
        })}
      </AnimatedSection>

      {khoDeSets.length > 0 ? (
        <div style={{ marginTop: '2.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <p className="eyebrow">KHO ĐỀ CHÍNH THỨC &amp; HỌC LIỆU TÍCH HỢP</p>
              <h2 className="font-display">{`Bộ đề Reading & Listening có Audio / PDF (${khoDeSets.length} đề)`}</h2>
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {[
                ['all', `Tất cả (${khoDeSets.length})`],
                ['listening', `Listening (${khoDeSets.filter((s) => s.skill === 'listening').length})`],
                ['reading', `Reading (${khoDeSets.filter((s) => s.skill === 'reading').length})`],
              ].map(([key, text]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterSkill(key)}
                  className={`button button-sm ${filterSkill === key ? 'button-primary' : 'button-secondary'}`}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>
          <div className="practice-catalog-grid">
            {visibleKhoDe.map((set) => (
              <GlassCard
                key={set.id}
                className="practice-catalog-card"
                style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
              >
                <p className="progress-card-kicker">
                  {set.skill.toUpperCase()} {set.audioUrl ? '· CÓ AUDIO MP3' : '· OFFICIAL PDF'}
                </p>
                <h3 className="font-display" style={{ margin: 0 }}>{set.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 400, lineHeight: 1.6 }}>
                  {set.description}
                </p>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginTop: 'auto',
                    paddingTop: '0.5rem',
                  }}
                >
                  <span style={{ minHeight: 0, lineHeight: 1.4 }}>{`${set.questions?.length ?? 0} câu hỏi`}</span>
                  <Link
                    className="button button-secondary button-sm"
                    style={{ marginTop: 0 }}
                    to={`/practice/${set.skill}?setId=${encodeURIComponent(set.id)}`}
                  >
                    Mở làm bài
                  </Link>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}

export default PracticeCatalogPage
