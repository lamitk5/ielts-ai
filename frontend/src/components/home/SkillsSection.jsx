import AnimatedSection from '../common/AnimatedSection'
import SectionTitle from '../common/SectionTitle'
import SkillCard from './SkillCard'

function SkillsSection({ skills }) {
  return (
    <AnimatedSection
      id="skills"
      className="skills-section"
      aria-label="Luyện tập theo 4 kỹ năng"
    >
      <div className="skills-inner">
        <SectionTitle
          eyebrow="4 KỸ NĂNG IELTS"
          title="Luyện tập theo 4 kỹ năng"
        />
        <div className="skills-grid skills-grid-equal">
          {skills.map((skill, index) => (
            <SkillCard key={skill.id} skill={skill} index={index} />
          ))}
        </div>
      </div>
    </AnimatedSection>
  )
}

export default SkillsSection
