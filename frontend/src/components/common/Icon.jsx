import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useEffectiveReducedMotion } from '../../features/preferences/PreferenceProvider'
import { getIconAnimation, getIconSvg, ICON_INTERACTIONS } from './iconRegistry'
import '../../styles/icon.css'

const LottiePlayer = lazy(() => import('./LottiePlayer'))

function findHost(node) {
  return node?.closest?.('button, a, [role="button"], [role="tab"], [role="menuitem"], label, .icon-button') || node
}

function Icon({
  name,
  size = 24,
  className = '',
  active = false,
  loop,
}) {
  const reducedMotion = useEffectiveReducedMotion()
  const rootRef = useRef(null)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [clicked, setClicked] = useState(false)
  const [visible, setVisible] = useState(true)
  const [ready, setReady] = useState(false)
  const animationData = useMemo(() => getIconAnimation(name), [name])
  const fallbackSvg = useMemo(() => getIconSvg(name, active), [name, active])
  const interaction = ICON_INTERACTIONS[name] || 'hover-replay'
  const shouldLoop = loop ?? interaction === 'loop'
  const engaged = hovered || focused || clicked

  useEffect(() => {
    const node = rootRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0]
      setVisible(Boolean(entry?.isIntersecting))
    }, { threshold: 0.01 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const node = rootRef.current
    const host = findHost(node)
    if (!host) return undefined

    const onEnter = () => setHovered(true)
    const onLeave = () => setHovered(false)
    const onFocus = () => setFocused(true)
    const onBlur = () => setFocused(false)
    const onClick = () => {
      setClicked(true)
      window.setTimeout(() => setClicked(false), 700)
    }

    host.addEventListener('mouseenter', onEnter)
    host.addEventListener('mouseleave', onLeave)
    host.addEventListener('focus', onFocus)
    host.addEventListener('blur', onBlur)
    host.addEventListener('click', onClick)
    return () => {
      host.removeEventListener('mouseenter', onEnter)
      host.removeEventListener('mouseleave', onLeave)
      host.removeEventListener('focus', onFocus)
      host.removeEventListener('blur', onBlur)
      host.removeEventListener('click', onClick)
    }
  }, [])

  const playing = !reducedMotion && visible && (
    shouldLoop
    || ((interaction === 'hover' || interaction === 'hover-replay' || interaction === 'hover-loop') && engaged)
    || (interaction === 'click-replay' && clicked)
    || (interaction === 'click-toggle' && (clicked || active))
  )

  return (
    <span
      ref={rootRef}
      className={`ui-icon ${className}`.trim()}
      aria-hidden="true"
      data-icon={name}
      data-ready={ready && animationData ? 'true' : 'false'}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      style={{ '--ui-icon-size': typeof size === 'number' ? `${size}px` : size }}
    >
      <span
        className="ui-icon-fallback"
        dangerouslySetInnerHTML={fallbackSvg ? { __html: fallbackSvg } : undefined}
      />
      {animationData ? (
        <Suspense fallback={null}>
          <LottiePlayer
            animationData={animationData}
            loop={shouldLoop && !reducedMotion}
            reducedMotion={reducedMotion}
            active={active}
            playing={playing}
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

export default Icon
