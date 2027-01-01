import { useEffect, useMemo, useRef, useState } from 'react'

function paragraphLetter(index) {
  if (index < 26) return String.fromCharCode(65 + index)
  return `${String.fromCharCode(65 + Math.floor(index / 26) - 1)}${String.fromCharCode(65 + (index % 26))}`
}

function mergeRanges(ranges, nextRange) {
  const sorted = [...ranges, nextRange]
    .filter((item) => item.end > item.start)
    .sort((a, b) => a.start - b.start)
  const merged = []
  for (const item of sorted) {
    const prev = merged[merged.length - 1]
    if (prev && item.start <= prev.end) {
      prev.end = Math.max(prev.end, item.end)
    } else {
      merged.push({ ...item })
    }
  }
  return merged
}

function getSelectionOffsets(container, range) {
  if (!container || !range) return null
  if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) return null
  try {
    const preStart = document.createRange()
    preStart.selectNodeContents(container)
    preStart.setEnd(range.startContainer, range.startOffset)
    const start = preStart.toString().length

    const preEnd = document.createRange()
    preEnd.selectNodeContents(container)
    preEnd.setEnd(range.endContainer, range.endOffset)
    const end = preEnd.toString().length

    if (end <= start) return null
    return { start, end }
  } catch {
    return null
  }
}

function HighlightedText({ text, ranges, onRemoveRange }) {
  if (!ranges || ranges.length === 0) return text
  const parts = []
  let cursor = 0
  ranges.forEach((range, idx) => {
    const start = Math.max(0, Math.min(text.length, range.start))
    const end = Math.max(start, Math.min(text.length, range.end))
    if (start > cursor) {
      parts.push(<span key={`t-${idx}-${cursor}`}>{text.slice(cursor, start)}</span>)
    }
    if (end > start) {
      parts.push(
        <mark
          key={`h-${start}-${end}`}
          className="exam-passage-highlight"
          role="button"
          tabIndex={0}
          title="Bấm để bỏ đánh dấu đoạn này"
          aria-label={`Bỏ highlight: ${text.slice(start, end)}`}
          onClick={(event) => {
            event.stopPropagation()
            onRemoveRange(range)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              onRemoveRange(range)
            }
          }}
        >
          {text.slice(start, end)}
        </mark>,
      )
    }
    cursor = end
  })
  if (cursor < text.length) {
    parts.push(<span key={`tail-${cursor}`}>{text.slice(cursor)}</span>)
  }
  return parts
}

export function ReadingPassagePane({
  practiceSet,
  registry,
  highlightEnabled: controlledHighlight,
  onToggleHighlight,
  showTools = true,
}) {
  const passage = practiceSet.passage
  const paragraphs = useMemo(
    () => (Array.isArray(passage?.paragraphs) ? passage.paragraphs : []),
    [passage],
  )
  const plainText = typeof passage === 'string' ? passage : typeof passage?.text === 'string' ? passage.text : ''
  const title = passage?.title ?? practiceSet.title ?? 'Bài đọc'
  const containerRef = useRef(null)
  const [localHighlight, setLocalHighlight] = useState(true)
  const [highlightsByKey, setHighlightsByKey] = useState({})
  const highlightOn = controlledHighlight ?? localHighlight

  const totalWords = useMemo(() => {
    const combined = paragraphs.length
      ? paragraphs.map((p) => (typeof p === 'string' ? p : p.text ?? '')).join(' ')
      : plainText
    const trimmed = combined.trim()
    return trimmed ? trimmed.split(/\s+/).length : 0
  }, [paragraphs, plainText])

  const totalHighlights = useMemo(
    () => Object.values(highlightsByKey).reduce((sum, list) => sum + list.length, 0),
    [highlightsByKey],
  )

  useEffect(() => {
    setHighlightsByKey({})
  }, [practiceSet?.setId, practiceSet?.id])

  useEffect(() => {
    if (!registry || !containerRef.current) return
    const unregisters = []

    const setTargetId = practiceSet.setId ?? practiceSet.id
    if (setTargetId) {
      unregisters.push(registry.register({
        targetId: setTargetId,
        type: 'PASSAGE',
        element: containerRef.current,
      }))
    }

    const elements = containerRef.current.querySelectorAll('.reading-paragraph[data-reading-target-id]')
    elements.forEach((el) => {
      const targetId = el.getAttribute('data-reading-target-id')
      if (targetId) {
        unregisters.push(registry.register({
          targetId,
          type: 'PASSAGE',
          element: el,
        }))
      }
    })

    return () => {
      unregisters.forEach((fn) => {
        try { fn?.() } catch {}
      })
    }
  }, [practiceSet, registry])

  function handleSelectionHighlight(paraKey, event) {
    if (!highlightOn) return
    const selection = window.getSelection?.()
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return
    const selectedText = selection.toString().trim()
    if (!selectedText) return
    const range = selection.getRangeAt(0)
    const offsets = getSelectionOffsets(event.currentTarget, range)
    if (!offsets) return
    setHighlightsByKey((current) => ({
      ...current,
      [paraKey]: mergeRanges(current[paraKey] ?? [], offsets),
    }))
    selection.removeAllRanges?.()
  }

  function removeHighlight(paraKey, targetRange) {
    setHighlightsByKey((current) => ({
      ...current,
      [paraKey]: (current[paraKey] ?? []).filter(
        (item) => !(item.start === targetRange.start && item.end === targetRange.end),
      ),
    }))
  }

  const toggleHighlightMode = () => {
    if (onToggleHighlight) onToggleHighlight(!highlightOn)
    else setLocalHighlight((current) => !current)
  }

  return (
    <article
      ref={containerRef}
      className="reading-passage reading-passage-editorial"
      data-reading-target-id={practiceSet.setId ?? practiceSet.id}
      tabIndex={-1}
    >
      <header className="reading-passage-header">
        <div className="reading-passage-kicker-row">
          <p className="reading-pane-kicker">NỘI DUNG ĐỌC</p>
          {totalWords > 0 ? (
            <span className="reading-passage-meta">
              {paragraphs.length > 0 ? `${paragraphs.length} đoạn · ` : ''}~{totalWords} từ
            </span>
          ) : null}
        </div>
        <h2 className="font-display">{title}</h2>
        {showTools && (paragraphs.length > 0 || plainText) ? (
          <div className="reading-passage-tools" role="toolbar" aria-label="Công cụ bài đọc">
            <button
              type="button"
              className={`exam-tool-chip${highlightOn ? ' is-active' : ''}`}
              aria-pressed={highlightOn}
              onClick={toggleHighlightMode}
            >
              {highlightOn ? 'Bôi đen để highlight: Bật' : 'Highlight: Tắt'}
            </button>
            {totalHighlights > 0 ? (
              <button
                type="button"
                className="exam-tool-chip"
                onClick={() => setHighlightsByKey({})}
              >
                Xoá highlight ({totalHighlights})
              </button>
            ) : (
              <span className="reading-passage-hint">
                {highlightOn ? 'Chọn chữ trong đoạn văn để đánh dấu · Bấm vào vùng vàng để gỡ' : 'Bật Highlight để đánh dấu dẫn chứng'}
              </span>
            )}
          </div>
        ) : null}
      </header>
      {paragraphs.length ? (
        <div className="reading-passage-body">
          {paragraphs.map((paragraph, index) => {
            const text = typeof paragraph === 'string' ? paragraph : paragraph.text
            const targetId = typeof paragraph === 'string' ? `${practiceSet.setId ?? practiceSet.id}-p${index + 1}` : paragraph.id
            const paraKey = targetId ?? `p-${index}`
            const letter = paragraphLetter(index)
            return (
              <div
                className="reading-paragraph"
                key={paraKey}
                data-reading-target-id={targetId}
                tabIndex={-1}
              >
                <div className="reading-paragraph-gutter">
                  <span className="reading-paragraph-letter" aria-hidden="true">{letter}</span>
                  <span className="reading-paragraph-number">Đoạn {index + 1}</span>
                </div>
                <p
                  className={highlightOn ? 'is-highlightable' : undefined}
                  onMouseUp={(event) => handleSelectionHighlight(paraKey, event)}
                >
                  <HighlightedText
                    text={text}
                    ranges={highlightsByKey[paraKey]}
                    onRemoveRange={(range) => removeHighlight(paraKey, range)}
                  />
                </p>
              </div>
            )
          })}
        </div>
      ) : plainText ? (
        <p
          className={`reading-passage-text${highlightOn ? ' is-highlightable' : ''}`}
          onMouseUp={(event) => handleSelectionHighlight('plain', event)}
        >
          <HighlightedText
            text={plainText}
            ranges={highlightsByKey.plain}
            onRemoveRange={(range) => removeHighlight('plain', range)}
          />
        </p>
      ) : (
        <p className="reading-passage-empty">
          Nội dung đoạn đọc chưa được cung cấp cho bộ đề này. Bạn vẫn có thể luyện trả lời các câu hỏi bên cạnh.
        </p>
      )}
    </article>
  )
}
