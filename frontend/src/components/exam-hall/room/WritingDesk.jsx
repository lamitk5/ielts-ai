import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  BookmarkPlus,
  Check,
  CheckSquare,
  Clock,
  FileText,
  Save,
  Sparkles,
  Square,
} from 'lucide-react'
import Button from '../../common/Button'
import { countParagraphs, countWords, getWritingMeta } from './examUtils'

function renderMarkedPrompt(text, mark) {
  if (!mark?.span) return { body: text, noted: false }
  const idx = text.indexOf(mark.span)
  if (idx < 0) return { body: text, noted: false }
  return {
    noted: true,
    body: (
      <>
        {text.slice(0, idx)}
        <mark className={`teacher-underline${mark.correct ? ' is-correct' : ''}`}>
          {text.slice(idx, idx + mark.span.length)}
        </mark>
        {text.slice(idx + mark.span.length)}
      </>
    ),
  }
}

export default function WritingDesk({
  paper,
  question,
  value,
  activeMark,
  notice,
  autosavedAt,
  writingDeepPending,
  writingDeepReport,
  savedVocab,
  onChangeAnswer,
  onGrade,
  onSaveVocab,
  splitStyle,
  dividerProps,
}) {
  const meta = useMemo(() => getWritingMeta(paper), [paper])
  const [checkedItems, setCheckedItems] = useState({})

  const wordCount = useMemo(() => countWords(value), [value])
  const paragraphCount = useMemo(() => countParagraphs(value), [value])
  const wordRatio = Math.min(100, Math.round((wordCount / meta.minWords) * 100))
  const meetsMinimum = wordCount >= meta.minWords
  const promptText = paper.intro?.prompt || question.prompt
  const markedPrompt = renderMarkedPrompt(promptText, activeMark)

  function toggleChecklist(id) {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="exam-split-body" style={splitStyle}>
      <article className="exam-pane exam-pane-left exam-writing-prompt-pane" aria-label="Đề bài Writing">
        <div className="exam-paper-sheet">
          <div className="exam-writing-task-card">
            <div className="exam-sheet-meta-row">
              <span className="exam-part-badge">{meta.taskLabel}</span>
              {paper.format ? <span className="exam-format-chip">{paper.format}</span> : null}
            </div>
            <h2 className="font-display exam-sheet-heading">{paper.intro?.heading || meta.taskLabel}</h2>
            <div className="exam-writing-targets">
              <span>
                <FileText size={14} aria-hidden="true" />
                Tối thiểu <strong>{meta.minWords} từ</strong>
              </span>
              <span>
                <Clock size={14} aria-hidden="true" />
                Khuyến nghị <strong>{meta.recommendedMinutes} phút</strong>
              </span>
            </div>
          </div>

          <div className="exam-instruction-callout" lang="en">
            <div className="exam-instruction-head">
              <strong>
                {meta.isTask1
                  ? 'You should spend about 20 minutes on this task.'
                  : 'You should spend about 40 minutes on this task.'}
              </strong>
            </div>
            <p className={`exam-writing-prompt-text${markedPrompt.noted ? ' is-marked-line' : ''}`}>
              {markedPrompt.body}
            </p>
            {markedPrompt.noted && activeMark?.note ? (
              <span className="teacher-callout">{activeMark.note}</span>
            ) : null}
          </div>

          {meta.stages.length > 0 ? (
            <section className="exam-visual-card" aria-label="Sơ đồ tóm tắt dữ liệu Task 1">
              <div className="exam-visual-head">
                <BarChart3 size={15} aria-hidden="true" />
                <strong>Sơ đồ quy trình ({meta.stages.length} giai đoạn)</strong>
              </div>
              <ol className="exam-process-flow" lang="en">
                {meta.stages.map((stage, idx) => (
                  <li key={stage.step} className="exam-process-step">
                    <span className="exam-process-num">{stage.step}</span>
                    <span className="exam-process-label">{stage.label}</span>
                    {idx < meta.stages.length - 1 ? (
                      <ArrowRight size={14} className="exam-process-arrow" aria-hidden="true" />
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : meta.metrics.length > 0 ? (
            <section className="exam-visual-card" aria-label="Bảng dữ liệu Task 1">
              <div className="exam-visual-head">
                <BarChart3 size={15} aria-hidden="true" />
                <strong>Số liệu chính từ bảng đề bài</strong>
              </div>
              <div className="exam-metric-grid" lang="en">
                {meta.metrics.map((m) => (
                  <div key={m.label} className="exam-metric-row">
                    <span className="exam-metric-name">{m.label}</span>
                    <span className="exam-metric-values">
                      <strong>{m.from}</strong> → <strong>{m.to}</strong>
                    </span>
                    <span
                      className={`exam-metric-trend ${m.direction === 'rose' || m.direction === 'increased' ? 'is-up' : 'is-down'}`}
                    >
                      {m.direction}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {paper.intro?.note ? <p className="exam-sheet-kicker">{paper.intro.note}</p> : null}

          <section className="exam-checklist-card" aria-label="Danh sách kiểm tra lập dàn ý">
            <p className="exam-checklist-title">Checklist lập dàn ý &amp; rà soát</p>
            <ul className="exam-checklist-items">
              {meta.checklist.map((item) => {
                const checked = Boolean(checkedItems[item.id])
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`exam-checklist-btn${checked ? ' is-checked' : ''}`}
                      aria-pressed={checked}
                      onClick={() => toggleChecklist(item.id)}
                    >
                      {checked ? (
                        <CheckSquare size={16} aria-hidden="true" />
                      ) : (
                        <Square size={16} aria-hidden="true" />
                      )}
                      <span>{item.text}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </article>

      <div {...dividerProps} />

      <aside className="exam-pane exam-pane-right exam-writing-editor-pane" aria-label="Khu vực viết bài và chấm điểm">
        <div className="exam-editor-statusbar">
          <div className="exam-editor-metrics">
            <span className={`exam-word-badge${meetsMinimum ? ' is-sufficient' : ''}`}>
              <strong>{wordCount}</strong> / {meta.minWords} từ
            </span>
            <span className="exam-para-badge">{paragraphCount} đoạn</span>
          </div>
          <span className="exam-autosave-indicator" role="status">
            <Save size={13} aria-hidden="true" />
            <span>{autosavedAt ? `Đã tự động lưu lúc ${autosavedAt}` : 'Tự động lưu đang bật'}</span>
          </span>
        </div>

        <div className="exam-word-progress-track" aria-hidden="true">
          <div
            className={`exam-word-progress-fill${meetsMinimum ? ' is-sufficient' : ''}`}
            style={{ width: `${wordRatio}%` }}
          />
        </div>

        <form
          className="exam-writing-form"
          onSubmit={(event) => {
            event.preventDefault()
            onGrade()
          }}
        >
          <label htmlFor={`answer-${question.id}`} className="sr-only">
            Câu 1/1: {question.prompt}
          </label>
          <textarea
            id={`answer-${question.id}`}
            className="exam-writing-textarea"
            value={value}
            aria-invalid={activeMark ? !activeMark.correct : undefined}
            onChange={(event) => onChangeAnswer(event.target.value)}
            placeholder="Bắt đầu viết bài tại đây... Chia đoạn rõ ràng bằng một dòng trống (Enter 2 lần)."
            spellCheck={false}
          />

          <div className="exam-question-submit-row">
            <Button type="submit" variant="primary">
              Nộp cho Én
            </Button>
            <span className="exam-writing-hint">
              {meetsMinimum
                ? 'Đã đạt số từ tối thiểu — hãy rà soát trước khi nộp.'
                : `Còn thiếu khoảng ${Math.max(0, meta.minWords - wordCount)} từ để đạt chuẩn ${meta.minWords} từ.`}
            </span>
          </div>
        </form>

        <section
          className={`exam-feedback-card${activeMark ? (activeMark.correct ? ' is-correct' : ' is-wrong') : ''}`}
          aria-label="Én điều khiển phòng thi"
        >
          <div className="exam-feedback-head">
            <p className="exam-feedback-title">Én · Phản hồi giám khảo</p>
            {activeMark ? (
              <span className={`exam-verdict-pill${activeMark.correct ? ' is-correct' : ' is-wrong'}`}>
                {activeMark.correct ? 'Đạt yêu cầu' : 'Cần bổ sung'}
              </span>
            ) : null}
          </div>
          <p className="exam-feedback-status" role="status">
            {notice}
          </p>
          {activeMark?.note ? <p className="exam-feedback-detail">{activeMark.note}</p> : null}
        </section>

        {writingDeepPending || writingDeepReport ? (
          <section className="exam-writing-deep-box" aria-label="Chấm chuyên sâu IELTS Rubric">
            <div className="exam-feedback-head">
              <p className="exam-feedback-title">
                <Sparkles size={14} aria-hidden="true" /> Chấm chuyên sâu IELTS Rubric · Ước lượng tham khảo
              </p>
              {writingDeepReport?.overallBandEstimate != null ? (
                <span className="exam-verdict-pill is-correct">
                  Band ước lượng {writingDeepReport.overallBandEstimate}
                </span>
              ) : null}
            </div>
            {writingDeepPending ? (
              <p className="exam-feedback-status">Đang phân tích 4 tiêu chí &amp; ngữ pháp LanguageTool…</p>
            ) : null}
            {writingDeepReport?.criteria && typeof writingDeepReport.criteria === 'object' ? (
              <div className="rubric-scorecard-grid">
                {Object.entries(writingDeepReport.criteria).map(([name, rawBand]) => {
                  const band = Number.parseFloat(rawBand)
                  if (!Number.isFinite(band)) return null
                  return (
                    <div key={name} className="rubric-card">
                      <div className="rubric-card-head">
                        <strong className="rubric-card-title">{name}</strong>
                        <span className="rubric-band-badge">{band.toFixed(1)}</span>
                      </div>
                      <div className="rubric-bar-track" aria-hidden="true">
                        <div className="rubric-bar-fill" style={{ width: `${Math.round((band / 9) * 100)}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : null}
            {Array.isArray(writingDeepReport?.lexicalUpgrades) && writingDeepReport.lexicalUpgrades.length > 0 ? (
              <div className="lexical-upgrade-grid">
                {writingDeepReport.lexicalUpgrades.slice(0, 3).map((item, idx) => {
                  const key = item.upgrade || String(idx)
                  return (
                    <div key={key} className="lexical-upgrade-card">
                      <div className="lexical-upgrade-top">
                        <span lang="en">
                          {item.original ? <del>{item.original}</del> : null}
                          {item.original ? ' → ' : ''}
                          <strong>{item.upgrade}</strong>
                        </span>
                        <button
                          type="button"
                          className="exam-tool-btn"
                          disabled={Boolean(savedVocab[item.upgrade])}
                          onClick={() => onSaveVocab(item.upgrade, item.vietnameseNote, item.original)}
                        >
                          {savedVocab[item.upgrade] ? (
                            <Check size={13} aria-hidden="true" />
                          ) : (
                            <BookmarkPlus size={13} aria-hidden="true" />
                          )}
                          <span>{savedVocab[item.upgrade] ? 'Đã lưu ✓' : 'Lưu từ vựng'}</span>
                        </button>
                      </div>
                      {item.vietnameseNote ? <p className="lexical-upgrade-note">{item.vietnameseNote}</p> : null}
                    </div>
                  )
                })}
              </div>
            ) : null}
          </section>
        ) : null}
      </aside>
    </div>
  )
}
