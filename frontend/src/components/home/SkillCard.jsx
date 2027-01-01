import { ArrowRight, PenLine } from 'lucide-react'
import { Link } from 'react-router-dom'
import GlassCard from '../common/GlassCard'
import LottieSlot from '../common/LottieSlot'

const skillSlots = {
  reading: 'skill-reading',
  listening: 'skill-listening',
  writing: 'skill-writing',
  speaking: 'skill-speaking',
}

function SkillPreviewMotif({ id }) {
  if (id === 'reading') {
    return (
      <div className="skill-motif skill-motif-reading" aria-hidden="true">
        <span className="motif-line w-80" />
        <span className="motif-line motif-highlight w-65" />
        <span className="motif-line w-90" />
      </div>
    )
  }
  if (id === 'listening') {
    return (
      <div className="skill-motif skill-motif-listening" aria-hidden="true">
        <div className="motif-bars">
          {[32, 68, 46, 92, 58, 38, 84, 62, 74, 44, 66, 36].map((h, i) => (
            <span key={i} style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    )
  }
  if (id === 'writing') {
    return (
      <div className="skill-motif skill-motif-writing" aria-hidden="true">
        <div className="motif-upgrade">
          <s>big problem</s>
          <ArrowRight size={12} />
          <strong>pressing challenge</strong>
        </div>
      </div>
    )
  }
  return (
    <div className="skill-motif skill-motif-speaking" aria-hidden="true">
      <div className="motif-rings">
        <span />
        <span />
        <span />
      </div>
    </div>
  )
}

function SkillCard({ skill, index }) {
  const headingId = `skill-card-${skill.id}-title`

  return (
    <GlassCard
      className="skill-card skill-card-editorial"
      data-skill={skill.id}
      interactive
      role="article"
      aria-labelledby={headingId}
    >
      <div className="skill-card-topline">
        <span className="skill-card-number">{String(index + 1).padStart(2, '0')}</span>
        <span className="skill-card-icon" aria-hidden="true">
          <LottieSlot
            name={skillSlots[skill.id] ?? 'skill-reading'}
            size={22}
            fallback={skill.id === 'writing' ? <PenLine size={22} strokeWidth={1.6} aria-hidden="true" /> : null}
          />
        </span>
      </div>
      <SkillPreviewMotif id={skill.id} />
      <div className="skill-card-body">
        <h3 id={headingId} className="font-display">
          {skill.name}
        </h3>
        <p className="skill-card-description">{skill.description}</p>
      </div>
      <div className="skill-card-footer">
        <p className="skill-card-metric">{skill.metric}</p>
        <Link className="skill-card-action" to={`/practice/${skill.id}`}>
          Luyện tập
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </div>
      <span className="skill-card-orbit" aria-hidden="true" />
    </GlassCard>
  )
}

export default SkillCard
