import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useEffectiveReducedMotion } from '../../features/preferences/PreferenceProvider'
import Icon from './Icon'
import { getSlotAnimation, getSlotConfig } from './iconRegistry'
import '../../styles/icon.css'

const LottiePlayer = lazy(() => import('./LottiePlayer'))

function LottieSlot({
  name,
  size = 32,
  className = '',
  fallback = null,
}) {
  const reducedMotion = useEffectiveReducedMotion()
  const rootRef = useRef(null)
  const [visible, setVisible] = useState(true)
  const [ready, setReady] = useState(false)
  const slot = useMemo(() => getSlotConfig(name), [name])
  const animationData = useMemo(() => getSlotAnimation(name), [name])
  const fallbackName = slot?.fallback

  useEffect(() => {
    const node = rootRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver((entries) => {
      setVisible(Boolean(entries[0]?.isIntersecting))
    }, { threshold: 0.01 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const fallbackNode = fallback ?? (fallbackName ? <Icon name={fallbackName} size={size} /> : null)

  return (
    <span
      ref={rootRef}
      className={`lottie-slot ${className}`.trim()}
      aria-hidden="true"
      data-lottie-slot={name}
      data-ready={ready && animationData ? 'true' : 'false'}
      data-missing={animationData ? 'false' : 'true'}
      style={{ '--ui-icon-size': typeof size === 'number' ? `${size}px` : size }}
    >
      <span className="ui-icon-fallback lottie-slot-fallback-mark">{fallbackNode}</span>
      {animationData ? (
        <Suspense fallback={null}>
          <LottiePlayer
            animationData={animationData}
            loop={!reducedMotion}
            reducedMotion={reducedMotion}
            playing={!reducedMotion && visible}
            paused={!visible}
            onReady={() => {
              if (rootRef.current?.querySelector('.ui-icon-player svg')) setReady(true)
            }}
          />
        </Suspense>
      ) : null}
    </span>
  )
}

export default LottieSlot
