import { useEffect, useMemo, useRef, useState } from 'react'
import { BookmarkPlus, Check, Clock, Sparkles, Wand2 } from 'lucide-react'
import Button from '../common/Button'
import GlassCard from '../common/GlassCard'
import DraftSaveStatus from './DraftSaveStatus'
import { createVocabularyItem } from '../../services/vocabularyApi'
import './workspace.css'

const CRITERION_VI = {
  'Task Achievement': 'Đáp ứng yêu cầu đề bài',
  'Task Response': 'Trả lời trọn vẹn yêu cầu đề',
  'Coherence & Cohesion': 'Mạch lạc & liên kết đoạn',
  'Coherence and Cohesion': 'Mạch lạc & liên kết đoạn',
  'Lexical Resource': 'Độ đa dạng & chính xác từ vựng',
  'Grammatical Range & Accuracy': 'Độ đa dạng & chính xác ngữ pháp',
  'Grammatical Range and Accuracy': 'Độ đa dạng & chính xác ngữ pháp',
}

function normalizeCriteria(assessment) {
  if (!assessment) return []
  const list = []
  if (Array.isArray(assessment.criteria)) {
    for (const item of assessment.criteria) {
      const name = item?.name ?? item?.criterion ?? ''
      const band = Number.parseFloat(item?.band ?? item?.score)
      if (name && Number.isFinite(band)) {
        list.push({
          name,
          subtitle: CRITERION_VI[name] ?? '',
          band,
          comment: item?.comment ?? '',
        })
      }
    }
  } else if (assessment.criteria && typeof assessment.criteria === 'object') {
    for (const [name, rawBand] of Object.entries(assessment.criteria)) {
      const band = Number.parseFloat(rawBand)
      if (Number.isFinite(band)) {
        list.push({
          name,
          subtitle: CRITERION_VI[name] ?? '',
          band,
          comment: '',
        })
      }
    }
  }
  if (list.length === 0) {
    const flatPairs = [
      ['Task Achievement', assessment.taskAchievementEstimate],
      ['Coherence & Cohesion', assessment.coherenceCohesionEstimate],
      ['Lexical Resource', assessment.lexicalResourceEstimate],
      ['Grammatical Range & Accuracy', assessment.grammaticalAccuracyEstimate],
    ]
    for (const [name, raw] of flatPairs) {
      const band = Number.parseFloat(raw)
      if (Number.isFinite(band)) {
        list.push({ name, subtitle: CRITERION_VI[name] ?? '', band, comment: '' })
      }
    }
  }
  return list
}

function buildAnnotatedSegments(text, inlineIssues) {
  const source = String(text ?? '')
  if (!source || !Array.isArray(inlineIssues) || inlineIssues.length === 0) return []
  const valid = inlineIssues
    .map((issue, idx) => {
      const from = Number(issue?.fromPos)
      const to = Number(issue?.toPos)
      if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to <= from || to > source.length) {
        if (issue?.matchedText) {
          const found = source.indexOf(issue.matchedText)
          if (found >= 0) {
            return { ...issue, fromPos: found, toPos: found + issue.matchedText.length, _idx: idx }
          }
        }
        return null
      }
      return { ...issue, fromPos: from, toPos: to, _idx: idx }
    })
    .filter(Boolean)
    .sort((a, b) => a.fromPos - b.fromPos)

  const segments = []
  let cursor = 0
  for (const issue of valid) {
    if (issue.fromPos < cursor) continue
    if (issue.fromPos > cursor) {
      segments.push({ type: 'text', text: source.slice(cursor, issue.fromPos) })
    }
    segments.push({
      type: 'issue',
      text: source.slice(issue.fromPos, issue.toPos),
      issue,
    })
    cursor = issue.toPos
  }
  if (cursor < source.length) {
    segments.push({ type: 'text', text: source.slice(cursor) })
  }
  return segments
}

export function WritingEditorPane({
  value = '',
  onChange,
  onApplyFix,
  wordCount = 0,
  minWords = 150,
  saveStatus = 'idle',
  showTimer = false,
  timerEnabled = false,
  timerSeconds = 0,
  onToggleTimer,
  error = '',
  assessment = null,
  submitting = false,
  onSubmit,
  registry,
}) {
  const paneRef = useRef(null)
  const [selectedIssueIdx, setSelectedIssueIdx] = useState(0)
  const [savedVocab, setSavedVocab] = useState({})
  const [savingVocab, setSavingVocab] = useState({})
  const [appliedFixes, setAppliedFixes] = useState({})

  useEffect(() => {
    setSelectedIssueIdx(0)
    setAppliedFixes({})
  }, [assessment])

  useEffect(() => {
    if (!registry || !paneRef.current) return
    const unregister = registry.register({
      targetId: 'writing-editor',
      type: 'DRAFT',
      element: paneRef.current,
    })
    return () => {
      try { unregister?.() } catch {}
    }
  }, [registry])

  const formatTimer = (totalSeconds) => {
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }

  const criteriaList = useMemo(() => normalizeCriteria(assessment), [assessment])
  const inlineIssues = useMemo(
    () => (Array.isArray(assessment?.inlineIssues) ? assessment.inlineIssues : []),
    [assessment],
  )
  const lexicalUpgrades = useMemo(
    () => (Array.isArray(assessment?.lexicalUpgrades) ? assessment.lexicalUpgrades : []),
    [assessment],
  )
  const annotatedSegments = useMemo(
    () => buildAnnotatedSegments(value, inlineIssues),
    [value, inlineIssues],
  )

  const activeIssue = inlineIssues[selectedIssueIdx] ?? inlineIssues[0] ?? null

  function handleApplyInlineFix(issue, issueIdx) {
    if (!issue?.replacement) return
    const targetText = String(value ?? '')
    let nextText = targetText
    const from = Number(issue.fromPos)
    const to = Number(issue.toPos)
    const sliceMatches =
      Number.isFinite(from) &&
      Number.isFinite(to) &&
      from >= 0 &&
      to <= targetText.length &&
      (!issue.matchedText || targetText.slice(from, to) === issue.matchedText)

    if (sliceMatches) {
      nextText = targetText.slice(0, from) + issue.replacement + targetText.slice(to)
    } else if (issue.matchedText && targetText.includes(issue.matchedText)) {
      nextText = targetText.replace(issue.matchedText, issue.replacement)
    } else {
      return
    }

    const apply = onApplyFix ?? onChange
    apply?.(nextText)
    setAppliedFixes((prev) => ({ ...prev, [issueIdx]: true }))
  }

  async function handleSaveUpgrade(item) {
    const key = item.upgrade || item.original
    if (!key || savedVocab[key] || savingVocab[key]) return
    setSavingVocab((prev) => ({ ...prev, [key]: true }))
    try {
      await createVocabularyItem({
        word: item.upgrade,
        meaning: item.vietnameseNote || `Nâng cấp học thuật cho "${item.original}"`,
        exampleSentence: item.original ? `Thay cho cách diễn đạt phổ thông: "${item.original}"` : '',
        source: 'WRITING_UPGRADE',
        status: 'NEW',
      })
      setSavedVocab((prev) => ({ ...prev, [key]: true }))
    } catch {
      // Keep button retryable if backend is unavailable
    } finally {
      setSavingVocab((prev) => ({ ...prev, [key]: false }))
    }
  }

  const strengths = Array.isArray(assessment?.strengths) ? assessment.strengths : []
  const issues = Array.isArray(assessment?.issues) ? assessment.issues : []
  const suggestions = Array.isArray(assessment?.suggestions) ? assessment.suggestions : []
  const band8Sample = assessment?.band8Sample ?? null

  return (
    <div
      ref={paneRef}
      className="writing-editor-pane writing-editor-pane-editorial"
      data-writing-target-id="writing-editor"
      tabIndex={-1}
    >
      <div className="writing-editor-toolbar writing-editor-action-bar">
        <div className="writing-editor-stats">
          <span className={`writing-word-count-badge ${wordCount >= minWords ? 'is-sufficient' : 'is-insufficient'}`}>
            <strong className="writing-word-count-number">{wordCount} từ</strong>
            <span className="writing-word-count-hint"> (yêu cầu {minWords})</span>
          </span>
          <DraftSaveStatus status={saveStatus} />
        </div>

        {showTimer ? (
          <div className="writing-editor-tools">
            <button
              type="button"
              className={`writing-timer-toggle ${timerEnabled ? 'is-active' : ''}`}
              onClick={onToggleTimer}
              aria-label={timerEnabled ? 'Tạm dừng đồng hồ bấm giờ' : 'Bắt đầu đếm giờ luyện tập'}
            >
              <Clock className="writing-timer-icon" size={16} aria-hidden="true" />
              <span className="writing-timer-label">
                {timerEnabled ? formatTimer(timerSeconds) : 'Đồng hồ bấm giờ'}
              </span>
            </button>
          </div>
        ) : null}
      </div>

      <div className="writing-textarea-wrapper">
        <label htmlFor="writing-response" className="sr-only">
          Bài viết
        </label>
        <textarea
          id="writing-response"
          className="writing-editor-textarea"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder="Bắt đầu viết bài của bạn tại đây…"
          rows={14}
        />
      </div>

      <div className="writing-editor-footer writing-editor-footer-editorial">
        <p className="writing-boundary">
          Band ước lượng sẽ chỉ xuất hiện khi đánh giá trả về dữ liệu hợp lệ; đây không phải điểm thi chính thức.
        </p>

        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="writing-submit-row">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            onClick={onSubmit}
          >
            {submitting ? 'Đang chấm chữa…' : 'Gửi bài viết'}
          </Button>
        </div>

        {assessment ? (
          <GlassCard className="writing-assessment writing-feedback-report" role="status">
            <div className="writing-assessment-header">
              <div className="writing-assessment-top-row">
                <span className="writing-assessment-kicker">KẾT QUẢ CHẤM CHỮA CHI TIẾT</span>
                {assessment.wordCount ? (
                  <span className="writing-meta-pill">{assessment.wordCount} từ đã chấm</span>
                ) : null}
              </div>
              {assessment.overallBandEstimate == null ? (
                <strong className="writing-assessment-band font-display">Chưa khả dụng</strong>
              ) : (
                <strong className="writing-assessment-band font-display">
                  Band ước lượng {assessment.overallBandEstimate}
                </strong>
              )}
              <p className="writing-assessment-disclaimer">{assessment.disclaimer}</p>
            </div>

            {criteriaList.length > 0 ? (
              <div className="writing-feedback-section">
                <h3 className="writing-feedback-heading">4 tiêu chí IELTS Rubric</h3>
                <div className="rubric-scorecard-grid">
                  {criteriaList.map((item) => {
                    const pct = Math.max(8, Math.min(100, Math.round((item.band / 9) * 100)))
                    return (
                      <div key={item.name} className="rubric-card">
                        <div className="rubric-card-head">
                          <div>
                            <strong className="rubric-card-title">{item.name}</strong>
                            {item.subtitle ? <span className="rubric-card-sub">{item.subtitle}</span> : null}
                          </div>
                          <span className="rubric-band-badge">{item.band.toFixed(1)}</span>
                        </div>
                        <div className="rubric-bar-track" aria-hidden="true">
                          <div className="rubric-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                        {item.comment ? <p className="rubric-card-comment">{item.comment}</p> : null}
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}

            {annotatedSegments.length > 0 ? (
              <div className="writing-feedback-section">
                <div className="writing-feedback-heading-row">
                  <h3 className="writing-feedback-heading">Chữa lỗi trực tiếp trên bài viết ({inlineIssues.length})</h3>
                  <span className="writing-feedback-hint">Bấm vào cụm từ gạch chân đỏ để xem cách sửa</span>
                </div>
                <div className="annotated-essay-box" lang="en">
                  {annotatedSegments.map((seg, idx) =>
                    seg.type === 'issue' ? (
                      <mark
                        key={`err-${idx}`}
                        role="button"
                        tabIndex={0}
                        className={`inline-error-mark${seg.issue._idx === selectedIssueIdx ? ' is-active' : ''}`}
                        title={seg.issue.message}
                        onClick={() => setSelectedIssueIdx(seg.issue._idx)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setSelectedIssueIdx(seg.issue._idx)
                          }
                        }}
                      >
                        {seg.text}
                      </mark>
                    ) : (
                      <span key={`txt-${idx}`}>{seg.text}</span>
                    ),
                  )}
                </div>

                {activeIssue ? (
                  <div className="writing-inline-inspector">
                    <div className="writing-inline-inspector-head">
                      <span className="writing-meta-pill">{activeIssue.category || 'Ngữ pháp'}</span>
                      <span className="writing-inline-diff">
                        <del>{activeIssue.matchedText}</del>
                        {activeIssue.replacement ? (
                          <>
                            {' → '}
                            <ins>{activeIssue.replacement}</ins>
                          </>
                        ) : null}
                      </span>
                    </div>
                    <p className="writing-inline-message">{activeIssue.message}</p>
                    {activeIssue.replacement ? (
                      <div className="writing-inline-actions">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={Boolean(appliedFixes[selectedIssueIdx])}
                          onClick={() => handleApplyInlineFix(activeIssue, selectedIssueIdx)}
                        >
                          <Wand2 size={14} aria-hidden="true" />
                          <span>{appliedFixes[selectedIssueIdx] ? 'Đã áp dụng sửa ✓' : 'Áp dụng sửa ngay'}</span>
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {lexicalUpgrades.length > 0 ? (
              <div className="writing-feedback-section">
                <h3 className="writing-feedback-heading">
                  <Sparkles size={15} aria-hidden="true" /> Nâng cấp từ vựng Band 6 → Band 8
                </h3>
                <div className="lexical-upgrade-grid">
                  {lexicalUpgrades.map((item, idx) => {
                    const key = item.upgrade || item.original || String(idx)
                    const isSaved = Boolean(savedVocab[key])
                    const isSaving = Boolean(savingVocab[key])
                    return (
                      <div key={key} className="lexical-upgrade-card">
                        <div className="lexical-upgrade-top">
                          <span className="lexical-upgrade-pair" lang="en">
                            {item.original ? <del className="lexical-original">{item.original}</del> : null}
                            {item.original ? <span aria-hidden="true"> → </span> : null}
                            <strong className="lexical-target">{item.upgrade}</strong>
                          </span>
                          <span className="writing-meta-pill">{item.bandLevel || 'Band 8.0'}</span>
                        </div>
                        {item.vietnameseNote ? <p className="lexical-upgrade-note">{item.vietnameseNote}</p> : null}
                        <div className="lexical-upgrade-actions">
                          <button
                            type="button"
                            className="button button-secondary button-sm"
                            disabled={isSaved || isSaving}
                            onClick={() => handleSaveUpgrade(item)}
                          >
                            {isSaved ? <Check size={13} aria-hidden="true" /> : <BookmarkPlus size={13} aria-hidden="true" />}
                            <span>{isSaved ? 'Đã lưu ✓' : isSaving ? 'Đang lưu…' : 'Lưu từ vựng'}</span>
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}

            {strengths.length > 0 || issues.length > 0 || suggestions.length > 0 ? (
              <div className="writing-feedback-columns">
                {strengths.length > 0 ? (
                  <div className="writing-feedback-list-box is-strength">
                    <h4>Điểm mạnh</h4>
                    <ul>
                      {strengths.map((line) => <li key={line}>{line}</li>)}
                    </ul>
                  </div>
                ) : null}
                {issues.length > 0 || suggestions.length > 0 ? (
                  <div className="writing-feedback-list-box is-priority">
                    <h4>Ưu tiên chỉnh sửa để tăng Band</h4>
                    <ul>
                      {issues.map((line) => <li key={`iss-${line}`}>{line}</li>)}
                      {suggestions.map((line) => <li key={`sug-${line}`}>{line}</li>)}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}

            {band8Sample?.essay ? (
              <details className="writing-model-sample">
                <summary>
                  <span>{band8Sample.bandLabel || 'Tham khảo Band 8.0'}: {band8Sample.title || 'Bài mẫu cấu trúc chuẩn'}</span>
                </summary>
                <div className="writing-model-body">
                  <div className="writing-model-essay" lang="en">
                    {String(band8Sample.essay).split(/\n\n+/).map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>
                  {Array.isArray(band8Sample.keyTakeaways) && band8Sample.keyTakeaways.length > 0 ? (
                    <div className="writing-model-takeaways">
                      <strong>Điểm ăn điểm giám khảo cần học:</strong>
                      <ul>
                        {band8Sample.keyTakeaways.map((tip) => <li key={tip}>{tip}</li>)}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </details>
            ) : null}
          </GlassCard>
        ) : null}
      </div>
    </div>
  )
}

export default WritingEditorPane
