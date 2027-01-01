import { ArrowRight, Filter } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import GlassCard from '../components/common/GlassCard'
import ErrorNotebookList from '../components/learning/ErrorNotebookList'
import { acknowledgeMistake, getErrorNotebook } from '../services/errorNotebookApi'

const SKILL_FILTERS = [
  ['ALL', 'Tất cả'],
  ['READING', 'Reading'],
  ['LISTENING', 'Listening'],
  ['WRITING', 'Writing'],
  ['SPEAKING', 'Speaking'],
]

export default function ErrorNotebookPage() {
  const [entries, setEntries] = useState([])
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [skillFilter, setSkillFilter] = useState('ALL')

  const load = useCallback(
    () =>
      getErrorNotebook()
        .then((data) => setEntries(Array.isArray(data?.entries) ? data.entries : []))
        .catch((cause) => setError(cause.message)),
    [],
  )

  useEffect(() => {
    void load()
  }, [load])

  const filteredEntries = useMemo(
    () =>
      skillFilter === 'ALL'
        ? entries
        : entries.filter((entry) => String(entry.skill || '').toUpperCase() === skillFilter),
    [entries, skillFilter],
  )

  const focusRoute = useMemo(() => {
    if (skillFilter !== 'ALL') return `/practice/${skillFilter.toLowerCase()}`
    const topSkill = entries[0]?.skill
    return topSkill ? `/practice/${String(topSkill).toLowerCase()}` : '/practice/exam'
  }, [entries, skillFilter])

  const acknowledge = async (id) => {
    setBusyId(id)
    setError('')
    try {
      await acknowledgeMistake(id)
      await load()
    } catch (cause) {
      setError(cause.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <main className="learning-page error-notebook-page" aria-labelledby="error-notebook-title">
      <div className="diagnostic-page-header">
        <p className="eyebrow">PHẢN HỒI TỪ BÀI ĐÃ NỘP</p>
        <h1 id="error-notebook-title" className="font-display">Sổ lỗi sai</h1>
        <p className="foundation-copy" style={{ marginInline: 0 }}>
          Xem lại bằng chứng luyện tập thật để sửa dứt điểm từng bẫy IELTS. Một lần sai không tự động trở thành điểm yếu lặp lại.
        </p>
      </div>

      {error ? <div role="alert" className="inline-error">{error}</div> : null}

      <GlassCard className="error-notebook-card" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }} role="group" aria-label="Lọc lỗi theo kỹ năng">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem', color: 'var(--text-muted)', marginRight: '0.25rem' }}>
              <Filter size={14} aria-hidden="true" /> Lọc:
            </span>
            {SKILL_FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={skillFilter === key}
                className={`button button-sm ${skillFilter === key ? 'button-primary' : 'button-secondary'}`}
                onClick={() => setSkillFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
            <span className="status-pill status-new">{`${filteredEntries.length} mục cần xem lại`}</span>
            <Link className="button button-primary button-sm" to={focusRoute}>
              <span className="button-label">
                Luyện khắc phục ngay <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </GlassCard>

      <div className="error-notebook-card" style={{ padding: 0 }}>
        <ErrorNotebookList entries={filteredEntries} onAcknowledge={acknowledge} busyId={busyId} />
      </div>
    </main>
  )
}
