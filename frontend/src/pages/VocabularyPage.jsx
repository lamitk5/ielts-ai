import { BookOpen, Check, Eye, EyeOff, Layers, Pencil, Plus, RotateCcw, Sparkles } from 'lucide-react'
import Icon from '../components/common/Icon'
import LottieSlot from '../components/common/LottieSlot'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import TopicDrill from '../components/vocabulary/TopicDrill'
import GlassCard from '../components/common/GlassCard'
import Button from '../components/common/Button'
import {
  createVocabularyItem,
  deleteVocabularyItem,
  importStarterPack,
  listStarterPacks,
  listVocabulary,
  reviewVocabularyItem,
  updateVocabularyItem,
} from '../services/vocabularyApi'

const emptyForm = { word: '', meaning: '', exampleSentence: '', note: '', source: 'manual' }

const DEFAULT_STARTER_PACKS = [
  { id: 'environment', title: 'Môi trường & Khí hậu', bandRange: 'Band 7.0–8.0', wordCount: 6 },
  { id: 'education', title: 'Giáo dục & Học thuật', bandRange: 'Band 7.0–8.0', wordCount: 6 },
  { id: 'technology', title: 'Công nghệ & AI', bandRange: 'Band 7.0–8.0', wordCount: 6 },
  { id: 'health', title: 'Sức khỏe & Đời sống', bandRange: 'Band 7.0–8.0', wordCount: 6 },
]

function statusLabel(status) {
  if (status === 'NEW') return 'Mới'
  if (status === 'LEARNING') return 'Đang học'
  return 'Đã thuộc'
}

export default function VocabularyPage() {
  const [searchParams] = useSearchParams()
  const topic = searchParams.get('topic') || 'environment'
  const [items, setItems] = useState([])
  const [starterPacks, setStarterPacks] = useState(DEFAULT_STARTER_PACKS)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [importingPackId, setImportingPackId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [viewMode, setViewMode] = useState('list')
  const [quizHideMeaning, setQuizHideMeaning] = useState(false)
  const [revealedIds, setRevealedIds] = useState(() => new Set())
  const [cardIndex, setCardIndex] = useState(0)
  const [cardFlipped, setCardFlipped] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    Promise.resolve(listVocabulary({ query, status }))
      .then((list) => setItems(Array.isArray(list) ? list : []))
      .catch((cause) => setError(cause.message))
      .finally(() => setLoading(false))
  }, [query, status])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    Promise.resolve()
      .then(() => listStarterPacks?.())
      .then((packs) => {
        if (Array.isArray(packs) && packs.length > 0) setStarterPacks(packs)
      })
      .catch(() => {})
  }, [])

  const counts = useMemo(
    () => ({
      total: items.length,
      new: items.filter((item) => item.status === 'NEW').length,
      learning: items.filter((item) => item.status === 'LEARNING').length,
      mastered: items.filter((item) => item.status === 'MASTERED').length,
    }),
    [items],
  )

  const safeCardIndex = items.length > 0 ? cardIndex % items.length : 0
  const activeFlashcard = items[safeCardIndex] ?? null

  const updateField = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }))

  function toggleReveal(id) {
    setRevealedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function startEdit(item) {
    setEditingId(item.id)
    setForm({
      word: item.word ?? '',
      meaning: item.meaning ?? '',
      exampleSentence: item.exampleSentence ?? '',
      note: item.note ?? '',
      source: item.source ?? 'manual',
    })
    setError('')
    setNotice('')
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function saveWord(event) {
    event.preventDefault()
    if (!form.word.trim() || !form.meaning.trim()) return
    setBusy(true)
    setError('')
    setNotice('')
    const payload = {
      ...form,
      word: form.word.trim(),
      meaning: form.meaning.trim(),
      exampleSentence: form.exampleSentence.trim(),
      note: form.note.trim(),
    }
    try {
      if (editingId) {
        const updated = await updateVocabularyItem(editingId, payload)
        setItems((current) => current.map((entry) => (entry.id === editingId ? updated : entry)))
        setEditingId(null)
        setForm(emptyForm)
        setNotice(`Đã cập nhật từ "${updated.word}".`)
      } else {
        const item = await createVocabularyItem(payload)
        setItems((current) => [item, ...current.filter((entry) => entry.id !== item.id)])
        setForm(emptyForm)
        setNotice(`Đã lưu từ "${item.word}" vào sổ tay.`)
      }
    } catch (cause) {
      setError(cause.message)
    } finally {
      setBusy(false)
    }
  }

  async function review(item, nextStatus, advanceCard = false) {
    setError('')
    try {
      const updated = await reviewVocabularyItem(item.id, nextStatus)
      setItems((current) => current.map((entry) => (entry.id === item.id ? updated : entry)))
      if (advanceCard && items.length > 0) {
        setCardFlipped(false)
        setCardIndex((idx) => (idx + 1) % items.length)
      }
    } catch (cause) {
      setError(cause.message)
    }
  }

  async function remove(item) {
    setError('')
    try {
      await deleteVocabularyItem(item.id)
      setItems((current) => current.filter((entry) => entry.id !== item.id))
      if (editingId === item.id) cancelEdit()
    } catch (cause) {
      setError(cause.message)
    }
  }

  async function handleImportPack(pack) {
    setImportingPackId(pack.id)
    setError('')
    setNotice('')
    try {
      const res = await importStarterPack(pack.id)
      if (Array.isArray(res?.items) && res.items.length > 0 && !query && !status) {
        setItems(res.items)
      } else {
        load()
      }
      const added = res?.addedCount ?? 0
      setNotice(
        added > 0
          ? `Đã thêm ${added} từ học thuật từ bộ "${pack.title}".`
          : `Bộ "${pack.title}" đã có sẵn trong sổ tay của bạn.`,
      )
    } catch (cause) {
      setError(cause.message || 'Không thể nhập bộ từ vựng mẫu.')
    } finally {
      setImportingPackId('')
    }
  }

  return (
    <section className="learning-page vocabulary-page" aria-labelledby="vocabulary-title">
      <div className="search-page-header">
        <p className="eyebrow">VOCABULARY NOTEBOOK</p>
        <h1 id="vocabulary-title" className="font-display">Sổ tay từ vựng</h1>
        <p className="foundation-copy">
          Lưu từ học thuật theo chủ đề IELTS, nạp nhanh bộ từ Band 7.0–8.0 và ôn chủ động bằng Flashcard.
        </p>
      </div>

      <TopicDrill key={topic} initialTopicId={topic} />

      {error ? <div className="inline-error" role="alert">{error}</div> : null}
      {notice ? (
        <div role="status" className="status-pill status-mastered" style={{ marginBottom: '1rem', fontSize: '0.86rem', padding: '0.45rem 0.85rem' }}>
          <Check size={14} aria-hidden="true" /> {notice}
        </div>
      ) : null}

      <div className="learning-stat-grid" aria-label="Thống kê từ vựng">
        <span><strong>{counts.total}</strong>Tổng số</span>
        <span><strong>{counts.new}</strong>Mới</span>
        <span><strong>{counts.learning}</strong>Đang học</span>
        <span><strong>{counts.mastered}</strong>Đã thuộc</span>
      </div>

      <div className="vocab-starter-packs" aria-label="Bộ từ vựng IELTS mẫu">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
          <Sparkles size={15} aria-hidden="true" style={{ color: 'var(--gold)' }} />
          Nạp nhanh bộ từ IELTS Academic:
        </span>
        {starterPacks.map((pack) => (
          <button
            key={pack.id}
            type="button"
            className="vocab-pack-chip"
            disabled={importingPackId === pack.id}
            onClick={() => handleImportPack(pack)}
          >
            <span>{pack.title}</span>
            <small>{importingPackId === pack.id ? 'Đang nạp…' : `+${pack.wordCount ?? 6} từ · ${pack.bandRange ?? 'Band 7.5'}`}</small>
          </button>
        ))}
      </div>

      <GlassCard className="vocabulary-add-card">
        <form onSubmit={saveWord} className="vocabulary-form">
          <h2>
            {editingId ? <Pencil size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
            {editingId ? 'Chỉnh sửa từ vựng' : 'Thêm từ mới'}
          </h2>
          <label>
            Từ mới
            <input
              aria-label="Từ mới"
              placeholder="vd: mitigate, ubiquitous..."
              value={form.word}
              onChange={updateField('word')}
              required
            />
          </label>
          <label>
            Nghĩa
            <input
              aria-label="Nghĩa"
              placeholder="vd: giảm nhẹ, làm dịu bớt..."
              value={form.meaning}
              onChange={updateField('meaning')}
              required
            />
          </label>
          <label>
            Câu ví dụ
            <input
              placeholder="vd: Policies help mitigate climate risks."
              value={form.exampleSentence}
              onChange={updateField('exampleSentence')}
            />
          </label>
          <label>
            Ghi chú
            <input
              placeholder="vd: Writing Task 2 · Collocation"
              value={form.note}
              onChange={updateField('note')}
            />
          </label>
          <div className="vocabulary-form-actions">
            {editingId ? (
              <button type="button" className="button button-secondary button-sm" onClick={cancelEdit}>
                Hủy chỉnh sửa
              </button>
            ) : null}
            <Button type="submit" disabled={busy}>
              {busy ? 'Đang lưu…' : editingId ? 'Lưu thay đổi' : 'Thêm từ'}
            </Button>
          </div>
        </form>
      </GlassCard>

      <div className="vocabulary-toolbar">
        <label className="search-input">
          <Icon name="search" size={16} />
          <span className="sr-only">Tìm từ</span>
          <input
            placeholder="Tìm trong sổ tay…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select aria-label="Lọc trạng thái" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value="NEW">Mới</option>
          <option value="LEARNING">Đang học</option>
          <option value="MASTERED">Đã thuộc</option>
        </select>
        <div style={{ display: 'inline-flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`button button-sm ${viewMode === 'list' ? 'button-primary' : 'button-secondary'}`}
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
          >
            <span className="button-label">
              <BookOpen size={14} aria-hidden="true" /> Danh sách từ
            </span>
          </button>
          <button
            type="button"
            className={`button button-sm ${viewMode === 'flashcard' ? 'button-primary' : 'button-secondary'}`}
            aria-pressed={viewMode === 'flashcard'}
            onClick={() => {
              setViewMode('flashcard')
              setCardFlipped(false)
            }}
          >
            <span className="button-label">
              <Layers size={14} aria-hidden="true" /> Thẻ học Flashcard
            </span>
          </button>
          {viewMode === 'list' ? (
            <button
              type="button"
              className="button button-ghost button-sm"
              aria-pressed={quizHideMeaning}
              onClick={() => {
                setQuizHideMeaning((hide) => !hide)
                setRevealedIds(new Set())
              }}
            >
              <span className="button-label">
                {quizHideMeaning ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
                {quizHideMeaning ? 'Hiện tất cả nghĩa' : 'Chế độ tự kiểm tra (ẩn nghĩa)'}
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <p role="status" className="search-status"><LottieSlot name="loading" size={20} /> Đang tải sổ tay…</p>
      ) : items.length === 0 ? (
        <GlassCard className="learning-empty-state">
          <LottieSlot name="empty" size={28} fallback={<Icon name="book-open" size={28} />} />
          <p>Chưa có từ vựng phù hợp.</p>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', maxWidth: '46ch' }}>
            Chọn một bộ từ IELTS Academic ở thanh trên để nạp nhanh 6 từ chuẩn Band 7.0–8.0, hoặc tự thêm từ bạn gặp khi luyện đề.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center' }}>
            <button
              type="button"
              className="button button-primary button-sm"
              onClick={() => handleImportPack(starterPacks[0] ?? DEFAULT_STARTER_PACKS[0])}
            >
              Nạp bộ từ Môi trường (Band 7.5)
            </button>
            <Link className="button button-secondary button-sm" to="/practice">Tìm bài luyện để bắt đầu</Link>
          </div>
        </GlassCard>
      ) : viewMode === 'flashcard' && activeFlashcard ? (
        <GlassCard className="vocab-flashcard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '0.5rem' }}>
            <span className={`status-pill status-${activeFlashcard.status.toLowerCase()}`}>
              {statusLabel(activeFlashcard.status)}
            </span>
            <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              {`Thẻ ${safeCardIndex + 1} / ${items.length}`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCardFlipped((flipped) => !flipped)}
            style={{
              width: '100%',
              background: 'transparent',
              border: 0,
              color: 'inherit',
              cursor: 'pointer',
              padding: '1.5rem 0.5rem',
              display: 'grid',
              gap: '0.75rem',
              justifyItems: 'center',
              textAlign: 'center',
            }}
          >
            <span className="vocabulary-word" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)' }}>
              {activeFlashcard.word}
            </span>
            {cardFlipped ? (
              <>
                <p style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: 'var(--text)' }}>
                  {activeFlashcard.meaning}
                </p>
                {activeFlashcard.exampleSentence ? (
                  <p className="vocabulary-example" style={{ maxWidth: '52ch' }}>
                    “{activeFlashcard.exampleSentence}”
                  </p>
                ) : null}
                {activeFlashcard.note ? (
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{activeFlashcard.note}</span>
                ) : null}
              </>
            ) : (
              <span style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
                Nhấn vào thẻ để lật và xem nghĩa + ví dụ Band 8.0
              </span>
            )}
          </button>

          <div className="vocab-flashcard-actions">
            <button
              type="button"
              className="button button-secondary button-sm"
              onClick={() => review(activeFlashcard, 'NEW', true)}
            >
              <span className="button-label">
                <RotateCcw size={14} aria-hidden="true" /> Cần ôn lại
              </span>
            </button>
            <button
              type="button"
              className="button button-secondary button-sm"
              onClick={() => review(activeFlashcard, 'LEARNING', true)}
            >
              Đang nhớ
            </button>
            <button
              type="button"
              className="button button-primary button-sm"
              onClick={() => review(activeFlashcard, 'MASTERED', true)}
            >
              <span className="button-label">
                <Check size={14} aria-hidden="true" /> Đã thuộc
              </span>
            </button>
          </div>
        </GlassCard>
      ) : (
        <div className="vocabulary-grid">
          {items.map((item) => {
            const isMeaningVisible = !quizHideMeaning || revealedIds.has(item.id)
            return (
              <GlassCard key={item.id} className="vocabulary-card">
                <div className="vocabulary-card-head">
                  <span className="vocabulary-word">{item.word}</span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Sửa ${item.word}`}
                      onClick={() => startEdit(item)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Xóa ${item.word}`}
                      onClick={() => remove(item)}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </div>
                <p className="vocabulary-meaning">
                  {isMeaningVisible ? item.meaning : 'Nhấn "Xem nghĩa" để tự kiểm tra'}
                </p>
                {item.exampleSentence ? <p className="vocabulary-example">{item.exampleSentence}</p> : null}
                {item.note ? (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.note}</span>
                ) : null}
                <div className="vocabulary-card-actions">
                  {quizHideMeaning ? (
                    <Button variant="ghost" size="sm" onClick={() => toggleReveal(item.id)}>
                      <Eye size={14} /> {isMeaningVisible ? 'Ẩn nghĩa' : 'Xem nghĩa'}
                    </Button>
                  ) : null}
                  <button type="button" className="text-action" onClick={() => review(item, 'LEARNING')}>
                    <RotateCcw size={14} /> Ôn lại
                  </button>
                  <button type="button" className="text-action" onClick={() => review(item, 'MASTERED')}>
                    <Check size={14} /> Đã thuộc
                  </button>
                </div>
                <span className={`status-pill status-${item.status.toLowerCase()}`}>
                  {statusLabel(item.status)}
                </span>
              </GlassCard>
            )
          })}
        </div>
      )}
    </section>
  )
}
