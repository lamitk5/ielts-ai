import { useEffect, useState } from 'react'

function prefersStillBoard() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function TeacherBoard({ lines, writing }) {
  const [visibleCount, setVisibleCount] = useState(0)
  const script = lines ?? []

  useEffect(() => {
    if (!writing || script.length === 0) {
      setVisibleCount(0)
      return undefined
    }
    if (prefersStillBoard()) {
      setVisibleCount(script.length)
      return undefined
    }
    setVisibleCount(1)
    let count = 1
    const timer = window.setInterval(() => {
      count += 1
      setVisibleCount(count)
      if (count >= script.length) window.clearInterval(timer)
    }, 650)
    return () => window.clearInterval(timer)
  }, [writing, script])

  return (
    <section className="teacher-board" aria-label="Bảng của giáo viên" aria-live="polite">
      <p className="teacher-board-caption">Én đang viết bảng</p>
      {script.length === 0 ? (
        <p className="teacher-board-empty">Bảng đang trống. Nộp một câu để Én chấm và viết lời chữa.</p>
      ) : (
        <ol className="teacher-board-lines">
          {script.slice(0, visibleCount).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      )}
    </section>
  )
}
