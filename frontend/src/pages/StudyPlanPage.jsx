import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import Icon from '../components/common/Icon'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Button from '../components/common/Button'
import GlassCard from '../components/common/GlassCard'
import { getStudyGoal, getStudyPlan, saveStudyGoal } from '../services/learningEnhancementsApi'

const COMPLETED_TASKS_KEY = 'ielts-ai-tutor.study-plan-completed-tasks'

const CURRENT_BAND_OPTIONS = [
  { band: '4.5', level: 'BEGINNER', label: 'Band 4.0–5.0 (Nền tảng)' },
  { band: '5.5', level: 'INTERMEDIATE', label: 'Band 5.5–6.0 (Trung cấp)' },
  { band: '6.5', level: 'INTERMEDIATE', label: 'Band 6.5 (Khá)' },
  { band: '7.0', level: 'ADVANCED', label: 'Band 7.0–8.0 (Nâng cao)' },
]

const TARGET_BANDS = ['5.5', '6.0', '6.5', '7.0', '7.5', '8.0', '8.5']
const DAILY_MINUTE_OPTIONS = [30, 45, 60, 90]
const SKILL_OPTIONS = [
  ['READING', 'Reading'],
  ['LISTENING', 'Listening'],
  ['WRITING', 'Writing'],
  ['SPEAKING', 'Speaking'],
]

const SKILL_LABELS = {
  READING: 'Reading',
  LISTENING: 'Listening',
  WRITING: 'Writing',
  SPEAKING: 'Speaking',
  VOCABULARY: 'Từ vựng',
}

function loadCompletedTasks() {
  try {
    const parsed = JSON.parse(localStorage.getItem(COMPLETED_TASKS_KEY) ?? '[]')
    return new Set(Array.isArray(parsed) ? parsed : [])
  } catch {
    return new Set()
  }
}

function saveCompletedTasks(set) {
  try {
    localStorage.setItem(COMPLETED_TASKS_KEY, JSON.stringify([...set]))
  } catch {
    // ignore storage quota errors
  }
}

function formatBand(value) {
  if (value == null || Number.isNaN(Number(value))) return null
  return Number(value).toFixed(1)
}

function levelFromBand(band) {
  const num = Number(band)
  if (!Number.isFinite(num)) return 'INTERMEDIATE'
  if (num <= 5.0) return 'BEGINNER'
  if (num >= 7.0) return 'ADVANCED'
  return 'INTERMEDIATE'
}

/** Official IELTS overall rounding: .25 -> .5, .75 -> next integer. */
function roundIeltsBand(raw) {
  return Math.floor(raw * 2 + 0.5) / 2
}

function buildWeeklyRhythm(dailyMinutes, weakestSkill) {
  const mins = Math.max(20, Number(dailyMinutes) || 45)
  const focusRoute = `/practice/${String(weakestSkill || 'reading').toLowerCase()}`
  const focusName = SKILL_LABELS[weakestSkill] ?? 'Reading'
  return [
    {
      day: 'T2',
      title: 'Reading + Collocations',
      skill: 'READING',
      minutes: mins,
      note: '1 bài đọc học thuật + lưu 5 từ mới',
      route: '/practice/reading',
    },
    {
      day: 'T3',
      title: 'Listening Audio',
      skill: 'LISTENING',
      minutes: mins,
      note: 'Nghe 1–2 section + rà bẫy tự sửa',
      route: '/practice/listening',
    },
    {
      day: 'T4',
      title: 'Writing Task 1/2',
      skill: 'WRITING',
      minutes: mins,
      note: 'Viết bài & xem chấm 4 tiêu chí',
      route: '/practice/writing',
    },
    {
      day: 'T5',
      title: 'Speaking Studio',
      skill: 'SPEAKING',
      minutes: Math.max(20, Math.round(mins * 0.75)),
      note: 'Ghi âm Part 1–3 & sửa ngữ âm',
      route: '/practice/speaking',
    },
    {
      day: 'T6',
      title: `Vá lỗi ${focusName}`,
      skill: weakestSkill || 'READING',
      minutes: mins,
      note: 'Ôn sổ lỗi sai & kỹ năng ưu tiên',
      route: focusRoute,
    },
    {
      day: 'T7',
      title: 'Phòng thi thử',
      skill: 'READING',
      minutes: Math.min(90, Math.round(mins * 1.3)),
      note: 'Bấm giờ thật trong phòng thi ảo',
      route: '/practice/exam',
    },
    {
      day: 'CN',
      title: 'Flashcard & Tổng kết',
      skill: 'VOCABULARY',
      minutes: Math.max(20, Math.round(mins * 0.6)),
      note: 'Ôn thẻ từ vựng & xem biểu đồ tiến độ',
      route: '/vocabulary',
    },
  ]
}

export default function StudyPlanPage() {
  const [plan, setPlan] = useState(null)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [showCalibration, setShowCalibration] = useState(false)
  const [savingGoal, setSavingGoal] = useState(false)
  const [completedTasks, setCompletedTasks] = useState(() => loadCompletedTasks())
  const [simBands, setSimBands] = useState({
    reading: 6.0,
    listening: 6.0,
    writing: 5.5,
    speaking: 5.5,
  })
  const [goalForm, setGoalForm] = useState({
    currentBand: '5.5',
    selfReportedLevel: 'INTERMEDIATE',
    targetBand: '7.0',
    targetExamDate: '',
    dailyStudyMinutes: 45,
    perceivedWeakestSkill: 'WRITING',
  })

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const loadPlan = useCallback(async () => {
    setError('')
    try {
      const nextPlan = await getStudyPlan()
      setPlan(nextPlan)
      const base = Number(nextPlan?.currentEstimatedBand)
      if (Number.isFinite(base) && base >= 4 && base <= 8.5) {
        const clamped = roundIeltsBand(base)
        const weak = String(nextPlan?.weakestSkill || '').toLowerCase()
        setSimBands({
          reading: weak === 'reading' ? Math.max(4.0, clamped - 0.5) : clamped,
          listening: weak === 'listening' ? Math.max(4.0, clamped - 0.5) : clamped,
          writing: weak === 'writing' ? Math.max(4.0, clamped - 0.5) : clamped,
          speaking: weak === 'speaking' ? Math.max(4.0, clamped - 0.5) : clamped,
        })
      }
      setGoalForm((prev) => ({
        ...prev,
        targetBand: nextPlan?.targetBand != null ? Number(nextPlan.targetBand).toFixed(1) : prev.targetBand,
        targetExamDate: nextPlan?.examDate ?? prev.targetExamDate,
        dailyStudyMinutes: nextPlan?.dailyMinutes ?? prev.dailyStudyMinutes,
        perceivedWeakestSkill: nextPlan?.weakestSkill ?? prev.perceivedWeakestSkill,
      }))
    } catch (cause) {
      setError(cause.message || 'Không thể tải lộ trình học tập.')
    }
  }, [])

  useEffect(() => {
    void loadPlan()
    Promise.resolve()
      .then(() => getStudyGoal?.())
      .then((goal) => {
        if (!goal) return
        setGoalForm((prev) => ({
          ...prev,
          selfReportedLevel: goal.selfReportedLevel ?? prev.selfReportedLevel,
          currentBand:
            goal.selfReportedLevel === 'BEGINNER'
              ? '4.5'
              : goal.selfReportedLevel === 'ADVANCED'
                ? '7.0'
                : prev.currentBand,
          targetBand: goal.targetBand != null ? Number(goal.targetBand).toFixed(1) : prev.targetBand,
          targetExamDate: goal.targetExamDate ?? prev.targetExamDate,
          dailyStudyMinutes: goal.dailyStudyMinutes ?? prev.dailyStudyMinutes,
          perceivedWeakestSkill: goal.perceivedWeakestSkill ?? prev.perceivedWeakestSkill,
        }))
      })
      .catch(() => {})
  }, [loadPlan])

  function toggleTask(taskId) {
    setCompletedTasks((current) => {
      const next = new Set(current)
      if (next.has(taskId)) next.delete(taskId)
      else next.add(taskId)
      saveCompletedTasks(next)
      return next
    })
  }

  async function handleSaveGoal(event) {
    event.preventDefault()
    setSavingGoal(true)
    setError('')
    setStatusMessage('')
    try {
      await saveStudyGoal({
        selfReportedLevel: goalForm.selfReportedLevel || levelFromBand(goalForm.currentBand),
        targetBand: Number(goalForm.targetBand),
        targetExamDate: goalForm.targetExamDate || null,
        perceivedWeakestSkill: goalForm.perceivedWeakestSkill,
        dailyStudyMinutes: Number(goalForm.dailyStudyMinutes),
        studyDaysPerWeek: 5,
      })
      await loadPlan()
      setStatusMessage('Đã cập nhật mục tiêu và tính lại lộ trình học tập.')
      setShowCalibration(false)
    } catch (cause) {
      setError(cause.message || 'Không thể lưu mục tiêu lúc này.')
    } finally {
      setSavingGoal(false)
    }
  }

  const phases = Array.isArray(plan?.phases) ? plan.phases : []
  const recommendations = Array.isArray(plan?.recommendations) ? plan.recommendations : []
  const currentBandText = formatBand(plan?.currentEstimatedBand)
  const targetBandText = formatBand(plan?.targetBand)
  const bandGap =
    plan?.bandGap != null
      ? Number(plan.bandGap)
      : plan?.currentEstimatedBand != null && plan?.targetBand != null
        ? Math.max(0, Number(plan.targetBand) - Number(plan.currentEstimatedBand))
        : null
  const weeksRemaining = plan?.daysRemaining ? Math.max(1, Math.round(plan.daysRemaining / 7)) : null

  const roadmapStats = useMemo(() => {
    const allTasks = phases.flatMap((phase) => (Array.isArray(phase.tasks) ? phase.tasks : []))
    const done = allTasks.filter((task) => completedTasks.has(task.id)).length
    const total = allTasks.length
    const percent = total > 0 ? Math.round((done / total) * 100) : 0
    return { done, total, percent }
  }, [phases, completedTasks])

  const trajectoryData = useMemo(() => {
    const start = Number.isFinite(Number(plan?.currentEstimatedBand))
      ? Number(plan.currentEstimatedBand)
      : 5.5
    const target = Number.isFinite(Number(plan?.targetBand))
      ? Number(plan.targetBand)
      : Math.min(8.5, start + 1.5)
    if (phases.length > 0) {
      const points = [{ stage: 'Hiện tại', band: Number(start.toFixed(1)) }]
      phases.forEach((phase, index) => {
        const milestone = Number.isFinite(Number(phase.bandTarget))
          ? Number(phase.bandTarget)
          : roundIeltsBand(start + ((target - start) * (index + 1)) / phases.length)
        points.push({
          stage: phase.weekRange || `Giai đoạn ${phase.phaseNumber ?? index + 1}`,
          band: Number(milestone.toFixed(1)),
        })
      })
      if (points[points.length - 1].band < target) {
        points.push({ stage: 'Mục tiêu', band: Number(target.toFixed(1)) })
      }
      return points
    }
    const step = (target - start) / 3
    return [
      { stage: 'Hiện tại', band: Number(start.toFixed(1)) },
      { stage: 'Giai đoạn 1', band: Number(roundIeltsBand(start + step).toFixed(1)) },
      { stage: 'Giai đoạn 2', band: Number(roundIeltsBand(start + step * 2).toFixed(1)) },
      { stage: 'Mục tiêu', band: Number(target.toFixed(1)) },
    ]
  }, [plan, phases])

  const simSummary = useMemo(() => {
    const entries = [
      ['Reading', simBands.reading],
      ['Listening', simBands.listening],
      ['Writing', simBands.writing],
      ['Speaking', simBands.speaking],
    ]
    const rawAvg = entries.reduce((sum, [, val]) => sum + val, 0) / 4
    const overall = roundIeltsBand(rawAvg)
    const nextOverall = Math.min(9.0, overall + 0.5)
    const lowest = [...entries].sort((a, b) => a[1] - b[1])[0]
    let tip = `Overall đạt Band ${overall.toFixed(1)} — sẵn sàng cho mục tiêu học thuật cao.`
    if (overall < 9.0) {
      const neededTotalJump = Math.max(0.5, roundIeltsBand(((nextOverall - 0.25) * 4) - (rawAvg * 4)))
      if (neededTotalJump <= 0.5) {
        tip = `Chỉ cần nâng ${lowest[0]} thêm +0.5 là Overall sẽ nhảy ngay từ ${overall.toFixed(1)} lên ${nextOverall.toFixed(1)}!`
      } else {
        tip = `Tăng tổng 4 kỹ năng thêm +${neededTotalJump.toFixed(1)} điểm (ưu tiên ${lowest[0]} đang ở ${lowest[1].toFixed(1)}) để kéo Overall lên ${nextOverall.toFixed(1)}.`
      }
    }
    return { overall, rawAvg, tip }
  }, [simBands])

  const weeklyRhythm = useMemo(
    () => buildWeeklyRhythm(plan?.dailyMinutes, plan?.weakestSkill),
    [plan?.dailyMinutes, plan?.weakestSkill],
  )

  return (
    <section className="learning-page study-plan-page" aria-labelledby="study-plan-title">
      <div className="search-page-header">
        <p className="eyebrow">PERSONAL STUDY PLAN</p>
        <h1 id="study-plan-title" className="font-display">Lộ trình học của bạn</h1>
        <p className="foundation-copy">
          Kế hoạch nâng Band theo từng giai đoạn, tính từ kết quả đánh giá năng lực, mục tiêu Band và nhịp học hàng ngày của bạn.
        </p>
      </div>

      {error ? <div className="inline-error" role="alert">{error}</div> : null}
      {statusMessage ? (
        <div role="status" className="status-pill status-mastered" style={{ marginBottom: '1rem', fontSize: '0.86rem', padding: '0.45rem 0.85rem' }}>
          <CheckCircle2 size={15} aria-hidden="true" /> {statusMessage}
        </div>
      ) : null}

      {!plan ? (
        <p role="status" className="search-status">Đang xây dựng lộ trình…</p>
      ) : (
        <>
          <GlassCard className="study-plan-goal">
            <div style={{ display: 'grid', gap: '0.45rem' }}>
              <span className="eyebrow">IELTS GOAL</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0.65rem' }}>
                <strong>
                  {currentBandText == null ? 'Chưa đủ dữ liệu' : `Band ước lượng ${currentBandText}`}
                </strong>
                {targetBandText != null ? (
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                    {`Mục tiêu: Band ${targetBandText}`}
                  </span>
                ) : (
                  <span style={{ color: 'var(--text-secondary)' }}>Mục tiêu: Chưa đặt mục tiêu</span>
                )}
                {bandGap != null && bandGap > 0 ? (
                  <span className="status-pill status-new">{`+${bandGap.toFixed(1)} Band`}</span>
                ) : null}
              </div>
              {plan.summary ? (
                <p style={{ margin: '0.15rem 0 0', color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6, maxWidth: '62ch' }}>
                  {plan.summary}
                </p>
              ) : null}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', marginTop: '0.35rem' }}>
                <button
                  type="button"
                  className="button button-secondary button-sm"
                  aria-expanded={showCalibration}
                  onClick={() => setShowCalibration((open) => !open)}
                >
                  <span className="button-label">
                    <SlidersHorizontal size={14} aria-hidden="true" />{' '}
                    {showCalibration ? 'Đóng bảng mục tiêu' : 'Chỉnh mục tiêu'}
                  </span>
                </button>
                {plan.needsCalibration || plan.currentEstimatedBand == null ? (
                  <Link to="/diagnostic" className="button button-primary button-sm">
                    <span className="button-label">
                      <Sparkles size={14} aria-hidden="true" /> Test đầu vào 10 phút
                    </span>
                  </Link>
                ) : null}
              </div>
            </div>

            <div style={{ display: 'grid', gap: '0.45rem', alignContent: 'start', minWidth: 'min(100%, 190px)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text)' }}>
                <Icon name="calendar" size={18} />
                <span>
                  {plan.examDate || plan.daysRemaining > 0
                    ? `${plan.daysRemaining} ngày còn lại${weeksRemaining ? ` (~${weeksRemaining} tuần)` : ''}`
                    : 'Chưa có ngày thi'}
                </span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <Clock size={16} aria-hidden="true" />
                <span>{`${plan.dailyMinutes ?? 45} phút/ngày`}</span>
              </span>
              {plan.weakestSkill ? (
                <span className="status-pill status-learning">
                  Ưu tiên: {SKILL_LABELS[plan.weakestSkill] ?? plan.weakestSkill}
                </span>
              ) : null}
            </div>
          </GlassCard>

          {roadmapStats.total > 0 ? (
            <div className="study-plan-progress-bar" aria-label="Tiến độ hoàn thành lộ trình">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }}>
                  {`Tiến độ lộ trình: ${roadmapStats.done} / ${roadmapStats.total} nhiệm vụ đã hoàn thành`}
                </span>
                <span className="status-pill status-new">{`${roadmapStats.percent}%`}</span>
              </div>
              <div className="analytics-bar" aria-hidden="true">
                <span style={{ width: `${roadmapStats.percent}%` }} />
              </div>
            </div>
          ) : null}

          {showCalibration ? (
            <GlassCard className="study-plan-calibration" style={{ marginTop: '1rem' }}>
              <form onSubmit={handleSaveGoal} style={{ display: 'grid', gap: '1rem' }}>
                <div>
                  <p className="eyebrow" style={{ margin: 0 }}>CÁ NHÂN HÓA MỤC TIÊU</p>
                  <h2 className="font-display" style={{ margin: '0.2rem 0 0', fontSize: '1.3rem' }}>
                    Cập nhật mục tiêu &amp; nhịp học IELTS
                  </h2>
                </div>
                <div className="study-plan-calibration-grid">
                  <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    <span>Trình độ hiện tại</span>
                    <select
                      aria-label="Trình độ hiện tại"
                      value={goalForm.currentBand}
                      onChange={(event) => {
                        const chosen = CURRENT_BAND_OPTIONS.find((opt) => opt.band === event.target.value)
                        setGoalForm((prev) => ({
                          ...prev,
                          currentBand: event.target.value,
                          selfReportedLevel: chosen?.level ?? levelFromBand(event.target.value),
                        }))
                      }}
                    >
                      {CURRENT_BAND_OPTIONS.map((opt) => (
                        <option key={opt.band} value={opt.band}>{opt.label}</option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    <span>Mục tiêu Band</span>
                    <select
                      aria-label="Mục tiêu Band"
                      value={goalForm.targetBand}
                      onChange={(event) => setGoalForm((prev) => ({ ...prev, targetBand: event.target.value }))}
                    >
                      {TARGET_BANDS.map((band) => (
                        <option key={band} value={band}>{`Band ${band}`}</option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    <span>Ngày thi dự kiến</span>
                    <input
                      type="date"
                      aria-label="Ngày thi dự kiến"
                      min={todayIso}
                      value={goalForm.targetExamDate}
                      onChange={(event) => setGoalForm((prev) => ({ ...prev, targetExamDate: event.target.value }))}
                    />
                  </label>

                  <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    <span>Thời lượng học/ngày</span>
                    <select
                      aria-label="Thời lượng học mỗi ngày"
                      value={goalForm.dailyStudyMinutes}
                      onChange={(event) => setGoalForm((prev) => ({ ...prev, dailyStudyMinutes: Number(event.target.value) }))}
                    >
                      {DAILY_MINUTE_OPTIONS.map((mins) => (
                        <option key={mins} value={mins}>{`${mins} phút / ngày`}</option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    <span>Kỹ năng yếu cần ưu tiên</span>
                    <select
                      aria-label="Kỹ năng yếu cần ưu tiên"
                      value={goalForm.perceivedWeakestSkill}
                      onChange={(event) => setGoalForm((prev) => ({ ...prev, perceivedWeakestSkill: event.target.value }))}
                    >
                      {SKILL_OPTIONS.map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="button button-ghost button-sm"
                    onClick={() => setShowCalibration(false)}
                  >
                    Hủy
                  </button>
                  <Button type="submit" size="sm" disabled={savingGoal}>
                    {savingGoal ? 'Đang tính lại lộ trình…' : 'Lưu mục tiêu & cập nhật lộ trình'}
                  </Button>
                </div>
              </form>
            </GlassCard>
          ) : null}

          <div className="study-plan-dashboard-grid" style={{ marginTop: '1.35rem' }}>
            <GlassCard className="study-plan-chart-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div>
                  <p className="eyebrow" style={{ margin: 0 }}>BIỂU ĐỒ TĂNG TRƯỞNG BAND</p>
                  <h2 className="font-display" style={{ margin: '0.2rem 0 0', fontSize: '1.25rem' }}>
                    Đường tăng tốc dự kiến theo từng mốc
                  </h2>
                </div>
                <span className="status-pill status-new">
                  <TrendingUp size={13} aria-hidden="true" /> Ước lượng tham khảo
                </span>
              </div>
              <div
                role="img"
                aria-label={`Biểu đồ đường tăng điểm từ Band ${trajectoryData[0]?.band} đến Band ${trajectoryData[trajectoryData.length - 1]?.band}`}
                style={{ width: '100%', height: 220, marginTop: '0.75rem' }}
              >
                <ResponsiveContainer width="100%" height={220} minWidth={220} minHeight={200}>
                  <AreaChart data={trajectoryData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="bandTrajectoryFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#CFAE67" stopOpacity={0.42} />
                        <stop offset="95%" stopColor="#CFAE67" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(180, 160, 120, 0.2)" />
                    <XAxis dataKey="stage" tick={{ fontSize: 12, fill: 'var(--text-muted, #929cad)' }} />
                    <YAxis domain={[4, 9]} ticks={[4, 5, 6, 7, 8, 9]} tick={{ fontSize: 12, fill: 'var(--text-muted, #929cad)' }} />
                    <Tooltip
                      formatter={(val) => [`Band ${Number(val).toFixed(1)}`, 'Mốc ước lượng']}
                      contentStyle={{
                        background: 'var(--surface, #0c1424)',
                        border: '1px solid var(--border)',
                        borderRadius: '0.65rem',
                        color: 'var(--text)',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="band"
                      stroke="#CFAE67"
                      strokeWidth={2.5}
                      fill="url(#bandTrajectoryFill)"
                      activeDot={{ r: 5, fill: '#E5C982' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="band-simulator-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div>
                  <p className="eyebrow" style={{ margin: 0 }}>GIẢ LẬP TĂNG ĐIỂM BAND</p>
                  <h2 className="font-display" style={{ margin: '0.2rem 0 0', fontSize: '1.2rem' }}>
                    Tính nhanh Overall IELTS
                  </h2>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)' }}>Overall giả lập</span>
                  <strong className="font-display" style={{ fontSize: '1.85rem', color: 'var(--gold, #cfae67)', lineHeight: 1 }}>
                    {simSummary.overall.toFixed(1)}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'grid', gap: '0.65rem', marginTop: '0.75rem' }}>
                {[
                  ['reading', 'Reading'],
                  ['listening', 'Listening'],
                  ['writing', 'Writing'],
                  ['speaking', 'Speaking'],
                ].map(([key, label]) => (
                  <label key={key} className="band-simulator-row">
                    <span style={{ fontWeight: 600, fontSize: '0.86rem' }}>{label}</span>
                    <input
                      type="range"
                      min="4.0"
                      max="9.0"
                      step="0.5"
                      aria-label={`Giả lập Band ${label}`}
                      value={simBands[key]}
                      onChange={(event) =>
                        setSimBands((prev) => ({ ...prev, [key]: Number(event.target.value) }))
                      }
                    />
                    <strong style={{ minWidth: '2.3rem', textAlign: 'right', color: 'var(--gold, #cfae67)' }}>
                      {simBands[key].toFixed(1)}
                    </strong>
                  </label>
                ))}
              </div>

              <p style={{ margin: '0.8rem 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                <strong style={{ color: 'var(--text)' }}>Mẹo tăng điểm nhanh: </strong>
                {simSummary.tip}
              </p>
            </GlassCard>
          </div>

          <div style={{ marginTop: '1.5rem', display: 'grid', gap: '0.75rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
              <h2 className="font-display" style={{ margin: 0, fontSize: '1.4rem' }}>
                Nhịp học mẫu trong tuần (T2 – CN)
              </h2>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {`Phân bổ theo quỹ ${plan.dailyMinutes ?? 45} phút/ngày · Nhấn để vào học ngay`}
              </span>
            </div>
            <div className="weekly-rhythm-grid">
              {weeklyRhythm.map((slot) => (
                <Link key={slot.day} to={slot.route} className="weekly-rhythm-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem' }}>
                    <span className="status-pill status-new">{slot.day}</span>
                    <small style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>{`${slot.minutes}'`}</small>
                  </div>
                  <strong style={{ fontSize: '0.92rem', color: 'var(--text)' }}>{slot.title}</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>{slot.note}</span>
                </Link>
              ))}
            </div>
          </div>

          {phases.length > 0 ? (
            <div className="study-plan-phases" style={{ marginTop: '1.5rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                <h2 className="font-display" style={{ margin: 0, fontSize: '1.45rem' }}>
                  Lộ trình nâng Band 3 giai đoạn
                </h2>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Đánh dấu từng nhiệm vụ hoàn thành để theo dõi tiến độ mỗi tuần
                </span>
              </div>

              {phases.map((phase) => {
                const tasks = Array.isArray(phase.tasks) ? phase.tasks : []
                const doneCount = tasks.filter((t) => completedTasks.has(t.id)).length
                const focusSkills = Array.isArray(phase.focusSkills) ? phase.focusSkills : []
                return (
                  <GlassCard key={phase.phaseNumber ?? phase.title} className="study-plan-phase-card">
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.65rem' }}>
                      <div style={{ display: 'grid', gap: '0.25rem' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                          <span className="status-pill status-new">{phase.weekRange || `Giai đoạn ${phase.phaseNumber}`}</span>
                          {phase.bandTarget != null ? (
                            <span className="status-pill status-mastered">{`Mốc Band ${Number(phase.bandTarget).toFixed(1)}`}</span>
                          ) : null}
                          {focusSkills.map((sk) => (
                            <span key={sk} className="status-pill status-learning">
                              {SKILL_LABELS[sk] ?? sk}
                            </span>
                          ))}
                        </div>
                        <h3 className="font-display" style={{ margin: '0.2rem 0 0', fontSize: '1.22rem' }}>
                          {phase.title}
                        </h3>
                        {phase.objective ? (
                          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.55 }}>
                            {phase.objective}
                          </p>
                        ) : null}
                      </div>
                      <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {`${doneCount}/${tasks.length} hoàn thành`}
                      </span>
                    </div>

                    {tasks.length > 0 ? (
                      <div style={{ display: 'grid', gap: '0.55rem' }}>
                        {tasks.map((task) => {
                          const done = completedTasks.has(task.id)
                          return (
                            <div
                              key={task.id}
                              className={`study-plan-task-row${done ? ' study-plan-task-done' : ''}`}
                            >
                              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', cursor: 'pointer', flex: 1 }}>
                                <input
                                  type="checkbox"
                                  checked={done}
                                  onChange={() => toggleTask(task.id)}
                                  style={{ marginTop: '0.2rem', accentColor: 'var(--gold, #cfae67)' }}
                                />
                                <span style={{ display: 'grid', gap: '0.2rem' }}>
                                  <span style={{ fontWeight: 600, color: 'var(--text)' }}>{task.title}</span>
                                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                                    <span>{SKILL_LABELS[task.skill] ?? task.skill}</span>
                                    {task.frequency ? <span>· {task.frequency}</span> : null}
                                    {task.durationMinutes ? <span>· {task.durationMinutes} phút</span> : null}
                                  </span>
                                </span>
                              </label>
                              <Link className="button button-secondary button-sm" to={task.route || '/practice'}>
                                <span className="button-label">
                                  {task.actionLabel || 'Học ngay'} <ArrowRight size={14} aria-hidden="true" />
                                </span>
                              </Link>
                            </div>
                          )
                        })}
                      </div>
                    ) : null}
                  </GlassCard>
                )
              })}
            </div>
          ) : null}

          <div className="study-plan-list">
            <h2>Hôm nay nên học gì?</h2>
            {recommendations.length > 0 ? (
              recommendations.map((item) => (
                <GlassCard key={`${item.skill}-${item.route}`} className="study-plan-item">
                  <div className="study-plan-number">
                    {item.skill === 'VOCABULARY' ? 'V' : item.skill.slice(0, 1)}
                  </div>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.reason}</p>
                    <small>{item.minutes} phút</small>
                  </div>
                  <Link to={item.route} aria-label={`Mở ${item.title}`}>
                    <ChevronRight size={18} />
                  </Link>
                </GlassCard>
              ))
            ) : (
              <GlassCard className="learning-empty-state">
                <Compass size={28} />
                <p>Chưa có đề xuất từ dữ liệu luyện tập.</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center' }}>
                  <Link className="button button-primary button-sm" to="/diagnostic">Làm bài test đầu vào</Link>
                  <Link className="button button-secondary button-sm" to="/practice">Bắt đầu một bài luyện</Link>
                </div>
              </GlassCard>
            )}
          </div>
        </>
      )}
    </section>
  )
}
