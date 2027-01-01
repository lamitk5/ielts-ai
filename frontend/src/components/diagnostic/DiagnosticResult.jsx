import { ArrowRight, Award, CheckCircle2, RotateCcw, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import GlassCard from '../common/GlassCard'
import LottieSlot from '../common/LottieSlot'

const SKILL_LABELS = {
  READING: 'Reading · Đọc hiểu',
  LISTENING: 'Listening · Nghe hiểu',
  VOCABULARY: 'Vocabulary & Grammar',
  WRITING: 'Writing · Tư duy học thuật',
  SPEAKING: 'Speaking · Diễn đạt',
}

function formatBand(band) {
  if (band == null || Number.isNaN(Number(band))) return '—'
  return Number(band).toFixed(1)
}

export default function DiagnosticResult({ result, quickResult, disclaimer, onRetake }) {
  const placement = quickResult ?? (result?.overallBandEstimate != null ? result : null)

  if (placement) {
    const skillRows = Array.isArray(placement.skills) ? placement.skills : []
    const strengths = Array.isArray(placement.strengths) ? placement.strengths : []
    const focusAreas = Array.isArray(placement.focusAreas) ? placement.focusAreas : []
    const effectiveDisclaimer =
      disclaimer ||
      placement.disclaimer ||
      'Điểm band là ước lượng tham khảo giúp xây dựng lộ trình học cá nhân hóa, không phải chứng chỉ IELTS chính thức.'

    return (
      <div className="diagnostic-result-stack" style={{ display: 'grid', gap: '1.25rem' }}>
        <GlassCard className="diagnostic-card diagnostic-result diagnostic-result-hero" aria-labelledby="diagnostic-result-title">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ display: 'grid', gap: '0.45rem' }}>
              <p className="eyebrow" style={{ margin: 0 }}><LottieSlot name="diagnostic" size={28} /> KẾT QUẢ ĐÁNH GIÁ ĐẦU VÀO</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0.75rem' }}>
                <h2 id="diagnostic-result-title" className="font-display" style={{ margin: 0, fontSize: 'clamp(2rem, 4.5vw, 3rem)' }}>
                  Band {formatBand(placement.overallBandEstimate)}
                </h2>
                <span className="status-pill status-new">Ước lượng tham khảo</span>
              </div>
              {placement.summary ? (
                <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)', lineHeight: 1.65, maxWidth: '58ch' }}>
                  {placement.summary}
                </p>
              ) : null}
            </div>
            <div style={{ display: 'grid', gap: '0.5rem', minWidth: 'min(100%, 220px)' }}>
              {placement.recommendedTargetBand != null ? (
                <div
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: '0.85rem',
                    border: '1px solid var(--border)',
                    background: 'var(--surface-raised)',
                    display: 'grid',
                    gap: '0.2rem',
                  }}
                >
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Target size={14} aria-hidden="true" /> Mục tiêu đề xuất
                  </span>
                  <strong className="font-display" style={{ fontSize: '1.35rem', color: 'var(--gold-light, var(--gold))' }}>
                    Band {formatBand(placement.recommendedTargetBand)}
                  </strong>
                </div>
              ) : null}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                {placement.strongestSkill ? (
                  <span className="status-pill status-mastered">
                    <Award size={13} aria-hidden="true" /> Mạnh nhất: {SKILL_LABELS[placement.strongestSkill] ?? placement.strongestSkill}
                  </span>
                ) : null}
                {placement.weakestSkill ? (
                  <span className="status-pill status-learning">
                    Ưu tiên vá: {SKILL_LABELS[placement.weakestSkill] ?? placement.weakestSkill}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {skillRows.length > 0 ? (
            <div className="diagnostic-skill-grid">
              {skillRows.map((item) => {
                const pct = Math.max(0, Math.min(100, Math.round(item.accuracyPercent ?? 0)))
                return (
                  <div key={item.skill} className="diagnostic-skill-card">
                    <span className="progress-card-kicker">{SKILL_LABELS[item.skill] ?? item.skill}</span>
                    <strong className="font-display" style={{ fontSize: '1.4rem' }}>
                      Band {formatBand(item.estimatedBand)}
                    </strong>
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Đúng {item.correctCount ?? 0}/{item.totalCount ?? 0} câu ({pct}%)
                    </span>
                    <div className="analytics-bar" aria-hidden="true">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : null}

          {strengths.length > 0 || focusAreas.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.9rem' }}>
              {strengths.length > 0 ? (
                <div
                  style={{
                    padding: '0.95rem 1.05rem',
                    borderRadius: '0.85rem',
                    border: '1px solid var(--border)',
                    background: 'var(--surface-raised)',
                  }}
                >
                  <p className="eyebrow" style={{ margin: '0 0 0.5rem' }}>ĐIỂM MẠNH HIỆN TẠI</p>
                  <ul style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    {strengths.map((entry) => (
                      <li key={entry}>{entry}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {focusAreas.length > 0 ? (
                <div
                  style={{
                    padding: '0.95rem 1.05rem',
                    borderRadius: '0.85rem',
                    border: '1px solid var(--border)',
                    background: 'var(--surface-raised)',
                  }}
                >
                  <p className="eyebrow" style={{ margin: '0 0 0.5rem' }}>TRỌNG TÂM CẦN NÂNG BAND</p>
                  <ul style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    {focusAreas.map((entry) => (
                      <li key={entry}>{entry}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem', paddingTop: '0.25rem' }}>
            <Link to="/study-plan" className="button btn-liquid button-primary button-md">
              <span className="button-label">
                Xem lộ trình nâng band của bạn <ArrowRight size={16} aria-hidden="true" />
              </span>
            </Link>
            {onRetake ? (
              <button type="button" className="button button-secondary button-md" onClick={onRetake}>
                <span className="button-label">
                  <RotateCcw size={15} aria-hidden="true" /> Làm lại bài test
                </span>
              </button>
            ) : null}
            <Link to="/practice/exam" className="button button-ghost button-md">
              <span className="button-label">
                <CheckCircle2 size={15} aria-hidden="true" /> Vào phòng thi luyện tập
              </span>
            </Link>
          </div>

          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {effectiveDisclaimer}
          </p>
        </GlassCard>
      </div>
    )
  }

  if (!result) return null

  return (
    <GlassCard className="diagnostic-card diagnostic-result" aria-labelledby="diagnostic-result-title">
      <p className="eyebrow">HỒ SƠ KHỞI ĐIỂM</p>
      <h2 id="diagnostic-result-title" className="font-display">{result.title || 'Estimated starting profile'}</h2>
      <p>{result.disclaimer}</p>
      <div className="diagnostic-result-list">
        {(result.sections || []).map((section) => (
          <div key={section.skill} className="diagnostic-result-row">
            <strong>{section.skill}</strong>
            <span>{section.state === 'READY' ? `${section.estimatedBand ?? '—'} · Band ước lượng` : 'Insufficient evidence'}</span>
          </div>
        ))}
      </div>
    </GlassCard>
  )
}
