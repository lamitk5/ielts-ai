import { useCallback, useRef } from 'react'
import { Highlighter, Trash2 } from 'lucide-react'
import { formatParagraphLetter, stripParagraphPrefix } from './examUtils'

function buildParagraphSegments(text, mark, userHighlights) {
  const ranges = []

  if (mark?.span) {
    const idx = text.indexOf(mark.span)
    if (idx >= 0) {
      ranges.push({
        start: idx,
        end: idx + mark.span.length,
        kind: 'evidence',
        correct: Boolean(mark.correct),
      })
    }
  }

  for (const hl of userHighlights) {
    const start = Math.max(0, Math.min(text.length, hl.start))
    const end = Math.max(0, Math.min(text.length, hl.end))
    if (end <= start) continue
    const overlapsEvidence = ranges.some(
      (r) => r.kind === 'evidence' && !(end <= r.start || start >= r.end),
    )
    if (!overlapsEvidence) {
      ranges.push({
        start,
        end,
        kind: 'user',
        id: hl.id,
      })
    }
  }

  if (ranges.length === 0) {
    return { noted: false, segments: [{ kind: 'text', text }] }
  }

  ranges.sort((a, b) => a.start - b.start || (a.kind === 'evidence' ? -1 : 1))

  const segments = []
  let cursor = 0
  let noted = false

  for (const r of ranges) {
    if (r.start < cursor) continue
    if (r.start > cursor) {
      segments.push({ kind: 'text', text: text.slice(cursor, r.start) })
    }
    if (r.kind === 'evidence') noted = true
    segments.push({ ...r, text: text.slice(r.start, r.end) })
    cursor = r.end
  }

  if (cursor < text.length) {
    segments.push({ kind: 'text', text: text.slice(cursor) })
  }

  return { noted, segments }
}

function getSelectionOffsetsWithin(container) {
  const selection = typeof window !== 'undefined' ? window.getSelection() : null
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null
  const range = selection.getRangeAt(0)
  if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) {
    return null
  }
  const selectedText = range.toString()
  if (!selectedText || selectedText.trim().length < 2) return null

  const preRange = document.createRange()
  preRange.selectNodeContents(container)
  preRange.setEnd(range.startContainer, range.startOffset)
  const start = preRange.toString().length
  const end = start + selectedText.length
  return { start, end, selection }
}

export default function PassagePane({
  paper,
  lines,
  activeMark,
  highlightMode,
  highlights,
  onAddHighlight,
  onRemoveHighlight,
  onClearHighlights,
}) {
  const paragraphRefs = useRef({})

  const handleSelectionEnd = useCallback(
    (paragraphIndex) => {
      if (!highlightMode) return
      const container = paragraphRefs.current[paragraphIndex]
      if (!container) return
      const result = getSelectionOffsetsWithin(container)
      if (!result) return
      onAddHighlight(paragraphIndex, result.start, result.end)
      result.selection.removeAllRanges()
    },
    [highlightMode, onAddHighlight],
  )

  return (
    <article className="exam-pane exam-pane-left exam-passage-pane" aria-label="Bài đọc IELTS">
      <div className="exam-paper-sheet">
        <header className="exam-sheet-header">
          <div className="exam-sheet-meta-row">
            <span className="exam-part-badge">READING PASSAGE 1</span>
            {paper.format ? <span className="exam-format-chip">{paper.format}</span> : null}
          </div>
          <h2 className="font-display exam-sheet-heading">{paper.intro?.heading}</h2>
          {paper.intro?.note ? <p className="exam-sheet-kicker">{paper.intro.note}</p> : null}

          <div className={`exam-highlight-strip${highlightMode ? ' is-on' : ''}`}>
            <span className="exam-highlight-hint">
              <Highlighter size={14} aria-hidden="true" />
              {highlightMode
                ? 'Đang bật Highlight: bôi đen đoạn văn để đánh dấu, bấm vào phần tô sáng để gỡ.'
                : 'Highlight đang tắt — bật trên thanh công cụ nếu muốn gạch ý chính.'}
            </span>
            {highlights.length > 0 ? (
              <button
                type="button"
                className="exam-clear-hl-btn"
                onClick={onClearHighlights}
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>Xóa {highlights.length} đánh dấu</span>
              </button>
            ) : null}
          </div>
        </header>

        <div className="exam-passage-body" lang="en">
          {lines.map((rawLine, pIdx) => {
            const cleanLine = stripParagraphPrefix(rawLine)
            const letter = formatParagraphLetter(pIdx)
            const pHighlights = highlights.filter((h) => h.paragraphIndex === pIdx)
            const { noted, segments } = buildParagraphSegments(cleanLine, activeMark, pHighlights)

            return (
              <div
                key={`${paper.paperId}-p-${pIdx}`}
                className={`exam-paragraph-row${noted ? ' is-marked-line' : ''}`}
              >
                <span className="exam-paragraph-letter" aria-label={`Đoạn ${letter}`}>
                  {letter}
                </span>
                <div className="exam-paragraph-content">
                  <p
                    ref={(el) => {
                      paragraphRefs.current[pIdx] = el
                    }}
                    className={`exam-paragraph-text${highlightMode ? ' is-highlightable' : ''}`}
                    onMouseUp={() => handleSelectionEnd(pIdx)}
                  >
                    {segments.map((seg, sIdx) => {
                      if (seg.kind === 'evidence') {
                        return (
                          <mark
                            key={`ev-${sIdx}`}
                            className={`teacher-underline${seg.correct ? ' is-correct' : ''}`}
                          >
                            {seg.text}
                          </mark>
                        )
                      }
                      if (seg.kind === 'user') {
                        return (
                          <span
                            key={seg.id}
                            role="button"
                            tabIndex={0}
                            className="exam-user-highlight"
                            title="Bấm để bỏ đánh dấu"
                            aria-label={`Bỏ đánh dấu: ${seg.text}`}
                            onClick={(event) => {
                              event.stopPropagation()
                              onRemoveHighlight(seg.id)
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                onRemoveHighlight(seg.id)
                              }
                            }}
                          >
                            {seg.text}
                          </span>
                        )
                      }
                      return <span key={`tx-${sIdx}`}>{seg.text}</span>
                    })}
                  </p>
                  {noted && activeMark?.note ? (
                    <span className="teacher-callout">{activeMark.note}</span>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>

        {activeMark && !activeMark.span ? (
          <p className="teacher-missing" role="note">
            {activeMark.note}
          </p>
        ) : null}
      </div>
    </article>
  )
}
