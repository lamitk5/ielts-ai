import { motion } from 'framer-motion'
import { useEffectiveReducedMotion } from '../../features/preferences/PreferenceProvider'

const STAGGER_EASE = [0.34, 1.4, 0.64, 1]

function AnimatedSection({ children, className = '', delay = 0, style, ...props }) {
  const prefersReducedMotion = useEffectiveReducedMotion()

  if (prefersReducedMotion) {
    return <section className={className} style={style} {...props}>{children}</section>
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: STAGGER_EASE }}
      viewport={{ once: true, amount: 0.04 }}
      className={`animated-section-stagger ${className}`.trim()}
      style={{ '--section-stagger-delay': `${delay}s`, ...style }}
      {...props}
    >
      {children}
    </motion.section>
  )
}

export default AnimatedSection
