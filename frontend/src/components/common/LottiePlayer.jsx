import { useEffect, useRef } from 'react'
import lottie from 'lottie-web/build/player/esm/lottie_light.min.js'

function LottiePlayer({
  animationData,
  loop = false,
  reducedMotion = false,
  active = false,
  playing = false,
  paused = false,
  onReady,
}) {
  const containerRef = useRef(null)
  const animationRef = useRef(null)
  const onReadyRef = useRef(onReady)
  const playbackRef = useRef({ playing, paused, reducedMotion, active })

  useEffect(() => {
    onReadyRef.current = onReady
  }, [onReady])

  useEffect(() => {
    playbackRef.current = { playing, paused, reducedMotion, active }
  }, [playing, paused, reducedMotion, active])

  useEffect(() => {
    const container = containerRef.current
    if (!container || !animationData) return undefined

    let animation
    try {
      animation = lottie.loadAnimation({
        container,
        renderer: 'svg',
        loop,
        autoplay: false,
        animationData,
        rendererSettings: {
          progressiveLoad: false,
          hideOnTransparent: true,
        },
      })
    } catch {
      return undefined
    }

    animationRef.current = animation

    const handleReady = () => {
      try {
        const lastFrame = Math.max((animation.totalFrames || 1) - 1, 0)
        const playback = playbackRef.current
        if (playback.reducedMotion) {
          animation.goToAndStop(playback.active ? lastFrame : 0, true)
        } else if (playback.playing && !playback.paused) {
          animation.play()
        } else {
          animation.goToAndStop(playback.active ? lastFrame : 0, true)
        }
        onReadyRef.current?.()
      } catch {
        // Keep the static fallback if the player cannot draw a frame.
      }
    }

    animation.addEventListener('DOMLoaded', handleReady)

    return () => {
      try {
        animation.removeEventListener('DOMLoaded', handleReady)
        animation.destroy()
      } catch {
        // Ignore teardown errors from incomplete players.
      }
      animationRef.current = null
    }
  }, [animationData, loop, reducedMotion, active])

  useEffect(() => {
    const animation = animationRef.current
    if (!animation) return
    try {
      const lastFrame = Math.max((animation.totalFrames || 1) - 1, 0)
      if (reducedMotion) {
        animation.goToAndStop(active ? lastFrame : 0, true)
        return
      }
      if (paused || !playing) {
        animation.pause()
        if (!playing) animation.goToAndStop(active ? lastFrame : 0, true)
        return
      }
      if (active && loop === false) {
        animation.goToAndStop(lastFrame, true)
        return
      }
      animation.play()
    } catch {
      // Playback failures must not break the surrounding page.
    }
  }, [playing, paused, reducedMotion, active, loop])

  return <span ref={containerRef} className="ui-icon-player" />
}

export default LottiePlayer
