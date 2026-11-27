import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import GlassCard from '../components/common/GlassCard'
import SectionTitle from '../components/common/SectionTitle'
import FloatingTutor from '../components/tutor/FloatingTutor'
import { FALLBACK_CURRICULUM, fetchLessonCurriculum } from '../features/lessons/lessonsApi'

const SKILL_TABS = [
  { id: 'ALL', label: 'Tất cả 4 kỹ năng' },
  { id: 'LISTENING', label: 'Listening' },
  { id: 'READING', label: 'Reading' },
  { id: 'WRITING', label: 'Writing' },
  { id: 'SPEAKING', label: 'Speaking' },
]

export default function LessonsPage() {
  const [selectedSkill, setSelectedSkill] = useState('ALL')
  const [curriculum, setCurriculum] = useState(FALLBACK_CURRICULUM)
  const [quizAnswers, setQuizAnswers] = useState({})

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

  const lessons = selectedSkill === 'ALL'
    ? curriculum.lessons
    : curriculum.lessons.filter((item) => item.skill === selectedSkill)

  return (
    <section className="lessons-page space-y-8 py-6" aria-labelledby="lessons-page-title">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <SectionTitle
          as="h1"
          titleId="lessons-page-title"
          eyebrow="IELTS ACADEMIC CURRICULUM"
          title="Bài học & Chuẩn cấu trúc thi 4 kỹ năng"
          description="Tổng hợp quy chuẩn định dạng bài thi, thang quy đổi điểm, bẫy thường gặp và chiến thuật nâng band cho Listening, Reading, Writing, Speaking."
        />
        <div className="flex flex-wrap gap-2">
          <Link to="/practice/exam" className="button button-secondary button-sm">
            Vào Phòng thi ảo
          </Link>
          <Link to="/mock-tests" className="button button-primary button-sm">
            Thi thử Full 4 kỹ năng
          </Link>
        </div>
      </div>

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

      {/* Official Exam Structure & Band Conversion Benchmarks */}
      <section aria-label="Quy chuẩn cấu trúc đề thi IELTS">
        <h2 className="font-display text-xl mb-4">Quy chuẩn bài thi &amp; Thang điểm IELTS Academic</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {overviews.map((overview) => (
            <GlassCard key={overview.skill} className="p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="eyebrow">{overview.skill}</span>
                <span className="text-xs text-[var(--gold-light,#e5c982)] font-medium">{overview.duration}</span>
              </div>
              <p className="text-sm text-[var(--text-primary,#f5f7fa)] font-medium">{overview.structure}</p>
              <p className="text-xs text-[var(--text-secondary,#b7c0cf)]">{overview.scoringRule}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(overview.bandBenchmarks ?? []).map((mark) => (
                  <span
                    key={mark}
                    className="px-2 py-0.5 rounded text-xs border border-[var(--border,rgba(229,201,130,0.16))] text-[var(--text-secondary,#b7c0cf)]"
                  >
                    {mark}
                  </span>
                ))}
              </div>
              {overview.sourceUrl ? (
                <p className="text-xs pt-1 text-[var(--text-muted,#929cad)]">
                  Nguồn chuẩn:{' '}
                  <a
                    href={overview.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-[var(--gold-light,#e5c982)]"
                  >
                    {overview.sourceLabel || overview.sourceUrl} ↗
                  </a>
                </p>
              ) : null}
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Structured Lessons Grid */}
      <section aria-label="Danh sách bài học chiến thuật" className="space-y-5">
        <h2 className="font-display text-xl">
          Giáo trình chiến thuật ({lessons.length} bài học chuyên sâu)
        </h2>
        <div className="grid grid-cols-1 gap-6">
          {lessons.map((lesson) => {
            const picked = quizAnswers[lesson.id]
            const isAnswered = picked !== undefined
            const isCorrect = picked === lesson.quickCheck?.correctIndex

            return (
              <GlassCard key={lesson.id} className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="eyebrow">{lesson.skill}</span>
                    <span className="text-xs px-2 py-0.5 rounded border border-[var(--border)] text-[var(--gold-light,#e5c982)]">
                      {lesson.levelTag}
                    </span>
                  </div>
                  <span className="text-xs text-[var(--text-muted,#929cad)]">⏱ {lesson.estimatedMinutes} phút học</span>
                </div>

                <h3 className="font-display text-xl text-[var(--text-primary,#f5f7fa)]">{lesson.title}</h3>
                <p className="text-sm text-[var(--text-secondary,#b7c0cf)]">{lesson.examFormatRule}</p>

                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--gold,#cfae67)]">
                    Quy trình làm bài chuẩn
                  </h4>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-[var(--text-primary,#f5f7fa)]">
                    {(lesson.coreSteps ?? []).map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="p-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface-interactive,#101b30)] text-sm">
                  <strong className="text-[var(--gold-light,#e5c982)]">Bẫy thí sinh hay mắc: </strong>
                  <span className="text-[var(--text-secondary,#b7c0cf)]">{lesson.commonTrap}</span>
                </div>

                {lesson.upgradeExample ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div className="p-3.5 rounded-lg border border-[var(--border)]">
                      <p className="text-xs font-semibold uppercase text-[var(--text-muted,#929cad)] mb-1">
                        {lesson.upgradeExample.beforeLabel}
                      </p>
                      <p className="text-[var(--text-secondary,#b7c0cf)]">{lesson.upgradeExample.beforeText}</p>
                    </div>
                    <div className="p-3.5 rounded-lg border border-[var(--gold,#cfae67)]">
                      <p className="text-xs font-semibold uppercase text-[var(--gold-light,#e5c982)] mb-1">
                        {lesson.upgradeExample.afterLabel}
                      </p>
                      <p className="text-[var(--text-primary,#f5f7fa)]">{lesson.upgradeExample.afterText}</p>
                      <p className="text-xs text-[var(--text-muted,#929cad)] mt-1.5">{lesson.upgradeExample.whyBetter}</p>
                    </div>
                  </div>
                ) : null}

                {lesson.quickCheck ? (
                  <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
                    <p className="text-sm font-medium text-[var(--text-primary,#f5f7fa)]">
                      Kiểm tra nhanh: {lesson.quickCheck.question}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {lesson.quickCheck.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          aria-pressed={picked === idx}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [lesson.id]: idx }))}
                          className="speaking-prompt-option text-xs px-3 py-2"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {isAnswered ? (
                      <p className="text-xs text-[var(--gold-light,#e5c982)]" role="status">
                        {isCorrect ? '✓ Chính xác! ' : '✗ Chưa đúng. '}
                        {lesson.quickCheck.explanation}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="pt-2 flex justify-end">
                  <Link to={lesson.practiceRoute || '/practice'} className="button button-primary button-sm">
                    {lesson.practiceLabel || 'Thực hành ngay'}
                  </Link>
                </div>
              </GlassCard>
            )
          })}
        </div>
      </section>

      {/* Verified Official Sources & Content Provenance */}
      <section aria-label="Nguồn tham khảo chính thức và bản quyền nội dung">
        <GlassCard className="p-6 space-y-3">
          <p className="eyebrow">NGUỒN THỰC TẾ &amp; MINH BẠCH BẢN QUYỀN</p>
          <h2 className="font-display text-xl">Nguồn chuẩn IELTS chính thức đã đối chiếu</h2>
          {curriculum.contentProvenanceNote ? (
            <p className="text-sm text-[var(--text-secondary,#b7c0cf)]">{curriculum.contentProvenanceNote}</p>
          ) : null}
          <ul className="space-y-2 text-sm">
            {(curriculum.officialReferences ?? FALLBACK_CURRICULUM.officialReferences).map((ref) => (
              <li key={ref.url} className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface-interactive,#101b30)]">
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--gold-light,#e5c982)] underline"
                >
                  {ref.title} ({ref.organization}) ↗
                </a>
                <p className="text-xs text-[var(--text-secondary,#b7c0cf)] mt-1">{ref.scopeNote}</p>
              </li>
            ))}
          </ul>
        </GlassCard>
      </section>

      <FloatingTutor context={{ skill: selectedSkill === 'ALL' ? 'GENERAL' : selectedSkill }} />
    </section>
  )
}
