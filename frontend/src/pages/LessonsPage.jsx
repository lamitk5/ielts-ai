import { BookmarkPlus, Calculator, Check, CheckCircle2, ChevronDown, ChevronUp, Clock } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import GlassCard from '../components/common/GlassCard'
import SectionTitle from '../components/common/SectionTitle'
import FloatingTutor from '../components/tutor/FloatingTutor'
import { FALLBACK_CURRICULUM, fetchLessonCurriculum } from '../features/lessons/lessonsApi'
import { createVocabularyItem } from '../services/vocabularyApi'

const COMPLETED_LESSONS_KEY = 'ielts_completed_lessons_v1'
const LESSON_QUIZ_KEY = 'ielts_lesson_quizzes_v1'
const LESSON_STEPS_KEY = 'ielts_lesson_steps_v1'

const SKILL_TABS = [
  { id: 'ALL', label: 'Tất cả 4 kỹ năng' },
  { id: 'LISTENING', label: 'Listening' },
  { id: 'READING', label: 'Reading' },
  { id: 'WRITING', label: 'Writing' },
  { id: 'SPEAKING', label: 'Speaking' },
]

// Official IELTS Academic Reading & Listening raw-to-band conversion tables (0-40)
const READING_BAND_THRESHOLDS = [
  [39, 9.0], [37, 8.5], [35, 8.0], [33, 7.5], [30, 7.0],
  [27, 6.5], [23, 6.0], [19, 5.5], [15, 5.0], [13, 4.5], [10, 4.0],
]
const LISTENING_BAND_THRESHOLDS = [
  [39, 9.0], [37, 8.5], [35, 8.0], [32, 7.5], [30, 7.0],
  [26, 6.5], [23, 6.0], [18, 5.5], [16, 5.0], [13, 4.5], [10, 4.0],
]

function convertRawScoreToBand(score, mode) {
  const table = mode === 'LISTENING' ? LISTENING_BAND_THRESHOLDS : READING_BAND_THRESHOLDS
  for (let i = 0; i < table.length; i += 1) {
    const [minScore, band] = table[i]
    if (score >= minScore) {
      const next = i > 0 ? table[i - 1] : null
      return {
        band,
        nextBand: next ? next[1] : null,
        neededForNext: next ? Math.max(0, next[0] - score) : 0,
      }
    }
  }
  const lowest = table[table.length - 1]
  return { band: 3.5, nextBand: lowest[1], neededForNext: Math.max(1, lowest[0] - score) }
}

function loadJson(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? 'null')
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore storage limits
  }
}

function extractBand8Phrase(lesson) {
  const after = String(lesson?.upgradeExample?.afterText ?? '').trim()
  const quoted = after.match(/['"“]([^'"”]{4,60})['"”]/)
  const word = quoted
    ? quoted[1].trim()
    : after.split(/[.,;→]/)[0].trim().slice(0, 64) || lesson.title.slice(0, 60)
  return {
    word,
    meaning: lesson?.upgradeExample?.whyBetter || lesson?.upgradeExample?.afterLabel || `Cụm học thuật từ bài ${lesson.title}`,
    exampleSentence: after.slice(0, 220),
    note: `${lesson.skill} · ${lesson.levelTag || 'Band 8.0'}`,
    source: 'lesson',
  }
}

export default function LessonsPage() {
  const [selectedSkill, setSelectedSkill] = useState('ALL')
  const [curriculum, setCurriculum] = useState(FALLBACK_CURRICULUM)
  const [quizAnswers, setQuizAnswers] = useState(() => loadJson(LESSON_QUIZ_KEY, {}))
  const [completedIds, setCompletedIds] = useState(() => new Set(loadJson(COMPLETED_LESSONS_KEY, [])))
  const [checkedSteps, setCheckedSteps] = useState(() => loadJson(LESSON_STEPS_KEY, {}))
  const [expandedId, setExpandedId] = useState(null)
  const [showConverter, setShowConverter] = useState(false)
  const [converterSkill, setConverterSkill] = useState('READING')
  const [rawScore, setRawScore] = useState(28)
  const [savedVocabLessonIds, setSavedVocabLessonIds] = useState(() => new Set())
  const [savingVocabId, setSavingVocabId] = useState('')

  useEffect(() => {
    let active = true
    fetchLessonCurriculum('ALL')
      .then((data) => {
        if (active && data?.lessons?.length) setCurriculum(data)
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const overviews = selectedSkill === 'ALL'
    ? curriculum.examOverviews
    : curriculum.examOverviews.filter((item) => item.skill === selectedSkill)

  const lessons = useMemo(() => (
    selectedSkill === 'ALL'
      ? curriculum.lessons
      : curriculum.lessons.filter((item) => item.skill === selectedSkill)
  ), [curriculum.lessons, selectedSkill])

  // Always keep the selected lesson open, defaulting to the first visible lesson of the active skill filter
  const activeLessonId = lessons.some((lesson) => lesson.id === expandedId)
    ? expandedId
    : (lessons[0]?.id ?? null)

  const totalLessons = curriculum.lessons.length
  const completedCount = curriculum.lessons.filter((lesson) => completedIds.has(lesson.id)).length
  const completedPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0
  const conversion = useMemo(() => convertRawScoreToBand(rawScore, converterSkill), [rawScore, converterSkill])

  function toggleCompleted(lessonId) {
    setCompletedIds((current) => {
      const next = new Set(current)
      if (next.has(lessonId)) next.delete(lessonId)
      else next.add(lessonId)
      saveJson(COMPLETED_LESSONS_KEY, [...next])
      return next
    })
  }

  function handleAnswerQuiz(lessonId, idx) {
    setQuizAnswers((prev) => {
      const next = { ...prev, [lessonId]: idx }
      saveJson(LESSON_QUIZ_KEY, next)
      return next
    })
  }

  function toggleStep(lessonId, stepIndex) {
    setCheckedSteps((prev) => {
      const key = `${lessonId}:${stepIndex}`
      const next = { ...prev, [key]: !prev[key] }
      saveJson(LESSON_STEPS_KEY, next)
      return next
    })
  }

  async function handleSaveLessonPhrase(lesson) {
    setSavingVocabId(lesson.id)
    try {
      await createVocabularyItem(extractBand8Phrase(lesson))
      setSavedVocabLessonIds((prev) => new Set(prev).add(lesson.id))
    } catch {
      // keep UI calm if offline
    } finally {
      setSavingVocabId('')
    }
  }

  return (
    <section className="lessons-page space-y-8 py-6" aria-labelledby="lessons-page-title">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <SectionTitle
          as="h1"
          titleId="lessons-page-title"
          eyebrow="IELTS ACADEMIC CURRICULUM"
          title="Bài học & Chuẩn cấu trúc thi 4 kỹ năng"
          description="Học chiến thuật làm bài chuẩn giám khảo, so sánh Band 6.0 vs Band 8.0, đánh dấu quy trình và lưu cụm từ học thuật trực tiếp vào sổ tay."
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="button button-secondary button-sm"
            aria-expanded={showConverter}
            onClick={() => setShowConverter((open) => !open)}
          >
            <span className="button-label">
              <Calculator size={14} aria-hidden="true" /> Quy đổi điểm Band (0–40)
            </span>
          </button>
          <Link to="/practice/exam" className="button button-secondary button-sm">
            Vào Phòng thi ảo
          </Link>
          <Link to="/mock-tests" className="button button-primary button-sm">
            Thi thử Full 4 kỹ năng
          </Link>
        </div>
      </div>

      {/* Mastery Progress Strip */}
      <div className="lessons-progress-bar" aria-label="Tiến độ hoàn thành giáo trình">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text)' }}>
            {`Đã học ${completedCount}/${totalLessons} bài chiến thuật · ${completedPercent}%`}
          </span>
          <span className="status-pill status-new">Lưu tiến độ tự động</span>
        </div>
        <div className="analytics-bar" aria-hidden="true">
          <span style={{ width: `${completedPercent}%` }} />
        </div>
      </div>

      {/* Interactive Band Score Converter */}
      {showConverter ? (
        <GlassCard className="band-converter-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>CÔNG CỤ QUY ĐỔI ĐIỂM IELTS</p>
              <h2 className="font-display" style={{ margin: '0.2rem 0 0', fontSize: '1.25rem' }}>
                Số câu đúng (0–40) → Band ước lượng
              </h2>
            </div>
            <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
              {['READING', 'LISTENING'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`button button-sm ${converterSkill === mode ? 'button-primary' : 'button-secondary'}`}
                  onClick={() => setConverterSkill(mode)}
                >
                  {mode === 'READING' ? 'Academic Reading' : 'Listening'}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '1rem', alignItems: 'center', marginTop: '0.85rem' }}>
            <label style={{ display: 'grid', gap: '0.4rem' }}>
              <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Số câu trả lời đúng: <strong style={{ color: 'var(--text)' }}>{rawScore} / 40</strong>
              </span>
              <input
                type="range"
                min="0"
                max="40"
                step="1"
                aria-label="Số câu đúng trên 40"
                value={rawScore}
                onChange={(event) => setRawScore(Number(event.target.value))}
              />
            </label>
            <div style={{ textAlign: 'right', minWidth: '120px' }}>
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Band tham khảo</span>
              <strong className="font-display" style={{ fontSize: '2rem', color: 'var(--gold, #cfae67)', lineHeight: 1 }}>
                {conversion.band.toFixed(1)}
              </strong>
            </div>
          </div>
          <p style={{ margin: '0.65rem 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            {conversion.nextBand
              ? `Cần đúng thêm ${conversion.neededForNext} câu nữa để chạm mốc Band ${conversion.nextBand.toFixed(1)}.`
              : 'Bạn đã đạt mức Band 9.0 tối đa theo thang quy đổi chuẩn IELTS!'}
          </p>
        </GlassCard>
      ) : null}

      {/* Skill Filter Tabs */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc bài học theo kỹ năng">
        {SKILL_TABS.map((tab) => {
          const active = selectedSkill === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedSkill(tab.id)}
              className={`speaking-prompt-option px-4 py-2 text-sm font-medium transition ${active ? 'border-[var(--gold)]' : ''}`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Focused Expandable Masterclass Cards */}
      <section aria-label="Danh sách bài học chiến thuật" className="space-y-4">
        <h2 className="font-display text-xl">
          Giáo trình chiến thuật ({lessons.length} bài học chuyên sâu)
        </h2>
        <div className="lessons-grid">
          {lessons.map((lesson) => {
            const isOpen = lesson.id === activeLessonId
            const isCompleted = completedIds.has(lesson.id)
            const picked = quizAnswers[lesson.id]
            const isAnswered = picked !== undefined
            const isCorrect = picked === lesson.quickCheck?.correctIndex
            const isVocabSaved = savedVocabLessonIds.has(lesson.id)

            return (
              <GlassCard
                key={lesson.id}
                className={`lesson-card-compact${isOpen ? ' is-expanded' : ''}`}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <div style={{ display: 'grid', gap: '0.35rem', flex: 1, minWidth: '220px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                      <span className="eyebrow" style={{ margin: 0 }}>{lesson.skill}</span>
                      <span className="status-pill status-new">{lesson.levelTag}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        <Clock size={12} aria-hidden="true" /> {lesson.estimatedMinutes} phút
                      </span>
                      {isCompleted ? (
                        <span className="status-pill status-mastered">
                          <CheckCircle2 size={12} aria-hidden="true" /> Đã nắm vững
                        </span>
                      ) : null}
                    </div>
                    <h3 className="font-display" style={{ margin: 0, fontSize: '1.22rem', color: 'var(--text)' }}>
                      {lesson.title}
                    </h3>
                    {!isOpen ? (
                      <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {lesson.examFormatRule}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className="button button-secondary button-sm"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? '__collapsed__' : lesson.id)}
                  >
                    <span className="button-label">
                      {isOpen ? (
                        <>Thu gọn <ChevronUp size={14} aria-hidden="true" /></>
                      ) : (
                        <>Mở bài học <ChevronDown size={14} aria-hidden="true" /></>
                      )}
                    </span>
                  </button>
                </div>

                {isOpen ? (
                  <div style={{ display: 'grid', gap: '1rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border)' }}>
                    <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      {lesson.examFormatRule}
                    </p>

                    {/* Tickable Strategy Checklist */}
                    <div className="lesson-checklist">
                      <h4 className="eyebrow" style={{ margin: '0 0 0.45rem' }}>
                        Quy trình làm bài chuẩn (đánh dấu khi bạn đã áp dụng)
                      </h4>
                      <div style={{ display: 'grid', gap: '0.45rem' }}>
                        {(lesson.coreSteps ?? []).map((step, stepIdx) => {
                          const stepKey = `${lesson.id}:${stepIdx}`
                          const stepDone = Boolean(checkedSteps[stepKey])
                          return (
                            <label
                              key={step}
                              style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: '0.55rem',
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                                color: stepDone ? 'var(--text-muted)' : 'var(--text)',
                                textDecoration: stepDone ? 'line-through' : 'none',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={stepDone}
                                onChange={() => toggleStep(lesson.id, stepIdx)}
                                style={{ marginTop: '0.2rem', accentColor: 'var(--gold, #cfae67)' }}
                              />
                              <span>{step}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '0.85rem 1rem',
                        borderRadius: '0.75rem',
                        border: '1px solid var(--border)',
                        background: 'var(--surface-raised)',
                        fontSize: '0.9rem',
                      }}
                    >
                      <strong style={{ color: 'var(--gold, #cfae67)' }}>Bẫy thí sinh hay mắc: </strong>
                      <span style={{ color: 'var(--text-secondary)' }}>{lesson.commonTrap}</span>
                    </div>

                    {/* Side-by-Side Band 6 vs Band 8 Comparison */}
                    {lesson.upgradeExample ? (
                      <div style={{ display: 'grid', gap: '0.6rem' }}>
                        <div className="lesson-compare-grid">
                          <div className="lesson-compare-before">
                            <p className="eyebrow" style={{ margin: '0 0 0.35rem' }}>
                              {lesson.upgradeExample.beforeLabel}
                            </p>
                            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                              {lesson.upgradeExample.beforeText}
                            </p>
                          </div>
                          <div className="lesson-compare-after">
                            <p className="eyebrow" style={{ margin: '0 0 0.35rem', color: 'var(--gold, #cfae67)' }}>
                              {lesson.upgradeExample.afterLabel}
                            </p>
                            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text)', lineHeight: 1.55, fontWeight: 500 }}>
                              {lesson.upgradeExample.afterText}
                            </p>
                            <p style={{ margin: '0.45rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                              {lesson.upgradeExample.whyBetter}
                            </p>
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="button button-secondary button-sm"
                            disabled={savingVocabId === lesson.id || isVocabSaved}
                            onClick={() => handleSaveLessonPhrase(lesson)}
                          >
                            <span className="button-label">
                              {isVocabSaved ? (
                                <><Check size={14} aria-hidden="true" /> Đã lưu vào Sổ từ vựng</>
                              ) : (
                                <><BookmarkPlus size={14} aria-hidden="true" /> Lưu cụm từ Band 8</>
                              )}
                            </span>
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {/* Persistent Quick Check */}
                    {lesson.quickCheck ? (
                      <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border)', display: 'grid', gap: '0.65rem' }}>
                        <p style={{ margin: 0, fontSize: '0.92rem', fontWeight: 600, color: 'var(--text)' }}>
                          Kiểm tra nhanh: {lesson.quickCheck.question}
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {lesson.quickCheck.options.map((opt, idx) => (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={picked === idx}
                              onClick={() => handleAnswerQuiz(lesson.id, idx)}
                              className="speaking-prompt-option text-xs px-3 py-2"
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                        {isAnswered ? (
                          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--gold, #cfae67)', fontWeight: 500 }} role="status">
                            {isCorrect ? '✓ Chính xác! ' : '✗ Chưa đúng. '}
                            {lesson.quickCheck.explanation}
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.65rem', paddingTop: '0.35rem' }}>
                      <button
                        type="button"
                        className={`button button-sm ${isCompleted ? 'button-secondary' : 'button-ghost'}`}
                        aria-pressed={isCompleted}
                        onClick={() => toggleCompleted(lesson.id)}
                      >
                        <span className="button-label">
                          <CheckCircle2 size={14} aria-hidden="true" />{' '}
                          {isCompleted ? 'Đã nắm vững bài này' : 'Đánh dấu đã nắm vững bài này'}
                        </span>
                      </button>
                      <Link to={lesson.practiceRoute || '/practice'} className="button button-primary button-sm">
                        {lesson.practiceLabel || 'Thực hành ngay'}
                      </Link>
                    </div>
                  </div>
                ) : null}
              </GlassCard>
            )
          })}
        </div>
      </section>

      {/* Official Exam Structure & Band Conversion Benchmarks */}
      <section aria-label="Quy chuẩn cấu trúc đề thi IELTS">
        <h2 className="font-display text-xl mb-4">Quy chuẩn bài thi &amp; Thang điểm IELTS Academic</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {overviews.map((overview) => (
            <GlassCard key={overview.skill} className="p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="eyebrow">{overview.skill}</span>
                <span className="status-pill status-new">{overview.duration}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text)', fontWeight: 500 }}>{overview.structure}</p>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{overview.scoringRule}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(overview.bandBenchmarks ?? []).map((mark) => (
                  <span
                    key={mark}
                    className="status-pill status-learning"
                  >
                    {mark}
                  </span>
                ))}
              </div>
              {overview.sourceUrl ? (
                <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Nguồn chuẩn:{' '}
                  <a
                    href={overview.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: 'underline', color: 'var(--gold, #cfae67)' }}
                  >
                    {overview.sourceLabel || overview.sourceUrl} ↗
                  </a>
                </p>
              ) : null}
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Verified Official Sources & Content Provenance */}
      <section aria-label="Nguồn tham khảo chính thức và bản quyền nội dung">
        <GlassCard className="p-6 space-y-3">
          <p className="eyebrow">NGUỒN THỰC TẾ &amp; MINH BẠCH BẢN QUYỀN</p>
          <h2 className="font-display text-xl">Nguồn chuẩn IELTS chính thức đã đối chiếu</h2>
          {curriculum.contentProvenanceNote ? (
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{curriculum.contentProvenanceNote}</p>
          ) : null}
          <ul className="space-y-2 text-sm">
            {(curriculum.officialReferences ?? FALLBACK_CURRICULUM.officialReferences).map((ref) => (
              <li
                key={ref.url}
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: '0.75rem',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-raised)',
                }}
              >
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontWeight: 600, color: 'var(--gold, #cfae67)', textDecoration: 'underline' }}
                >
                  {ref.title} ({ref.organization}) ↗
                </a>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{ref.scopeNote}</p>
              </li>
            ))}
          </ul>
        </GlassCard>
      </section>

      <FloatingTutor context={{ skill: selectedSkill === 'ALL' ? 'GENERAL' : selectedSkill }} />
    </section>
  )
}
