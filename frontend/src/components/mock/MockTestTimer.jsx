import React, { useEffect, useState } from 'react'

function formatTime(totalSeconds) {
  if (totalSeconds < 0) totalSeconds = 0
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  const pad = (n) => String(n).padStart(2, '0')
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}

export default function MockTestTimer({
  totalTimeLimitSeconds = 10200,
  initialElapsedSeconds = 0,
  isPaused = false,
  onExpire,
  resetKey,
  label = 'Thời gian làm bài còn lại',
  className = '',
}) {
  const [elapsed, setElapsed] = useState(initialElapsedSeconds)

  useEffect(() => {
    setElapsed(initialElapsedSeconds)
  }, [initialElapsedSeconds, totalTimeLimitSeconds, resetKey])

  useEffect(() => {
    if (isPaused) return undefined

    const timer = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1
        if (next >= totalTimeLimitSeconds) {
          clearInterval(timer)
          if (onExpire) onExpire()
          return totalTimeLimitSeconds
        }
        return next
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isPaused, totalTimeLimitSeconds, onExpire])

  const remaining = Math.max(0, totalTimeLimitSeconds - elapsed)
  const isCritical = remaining <= 60 && remaining > 0
  const isWarn = remaining <= 300 && remaining > 60

  const stateClass = isCritical ? 'is-critical' : isWarn ? 'is-warn' : ''

  return (
    <div
      className={`mock-timer ${stateClass} ${className}`.trim()}
      role="timer"
      aria-label={`${label}: ${formatTime(remaining)}`}
      aria-live="off"
    >
      <svg
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      <span className="mock-timer-value">{formatTime(remaining)}</span>
      {isPaused && <span className="mock-timer-paused-badge">Tạm dừng</span>}
    </div>
  )
}
