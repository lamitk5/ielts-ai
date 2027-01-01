import { useEffect, useMemo, useRef, useState } from 'react'
import { BookmarkPlus, Check, Sparkles } from 'lucide-react'
import Button from '../common/Button'
import { assessSpeaking } from '../../features/speaking/speakingAssessmentApi'
import { createVocabularyItem } from '../../services/vocabularyApi'

const LIMITS = {
  PART_1: { prep: 0, speak: 45, label: 'Part 1' },
  PART_2: { prep: 60, speak: 120, label: 'Part 2' },
  PART_3: { prep: 0, speak: 60, label: 'Part 3' },
}

export function speakingPart(question, format) {
  if (question?.part) return question.part
  const text = `${format ?? ''} ${question?.prompt ?? ''}`.toLowerCase()
  if (text.includes('part 2') || text.includes('describe')) return 'PART_2'
  if (text.includes('part 3') || text.includes('why') || text.includes('should') || text.includes('discuss')) return 'PART_3'
  return 'PART_1'
}

/** Splits an IELTS Part 2 cue card string into a clean main prompt + bullet list. */
function parseCueCard(text) {
  const raw = String(text ?? '').trim()
  const marker = raw.match(/\b(You should say:?\s*|Say\s+)/i)
  if (!marker || marker.index == null) return { title: raw, bullets: [] }
  const title = raw.slice(0, marker.index).trim().replace(/[.:\s]+$/, '.')
  const tail = raw.slice(marker.index + marker[0].length).trim().replace(/\.$/, '')
  const bullets = tail
    .split(/,\s*(?:and\s+)?|\s+and\s+(?=explain\b|what\b|why\b|how\b)/i)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1))
  return { title, bullets }
}

function clock(total) {
  const seconds = Math.max(0, total)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function buildTranscriptSegments(transcript, grammarHighlights, fillerHighlights) {
  const text = String(transcript ?? '')
  if (!text) return []
  const spans = []
  if (Array.isArray(grammarHighlights)) {
    grammarHighlights.forEach((item, idx) => {
      let from = Number(item?.fromPos)
      let to = Number(item?.toPos)
      if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to <= from || to > text.length) {
        if (item?.matchedText) {
          const pos = text.indexOf(item.matchedText)
          if (pos >= 0) {
            from = pos
            to = pos + item.matchedText.length
          }
        }
      }
      if (Number.isFinite(from) && Number.isFinite(to) && from >= 0 && to > from && to <= text.length) {
        spans.push({ type: 'grammar', from, to, item, id: `g-${idx}` })
      }
    })
  }
  if (Array.isArray(fillerHighlights)) {
    fillerHighlights.forEach((item, idx) => {
      let from = Number(item?.fromPos)
      let to = Number(item?.toPos)
      if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to <= from || to > text.length) {
        if (item?.word) {
          const pos = text.toLowerCase().indexOf(String(item.word).toLowerCase())
          if (pos >= 0) {
            from = pos
            to = pos + String(item.word).length
          }
        }
      }
      if (Number.isFinite(from) && Number.isFinite(to) && from >= 0 && to > from && to <= text.length) {
        spans.push({ type: 'filler', from, to, item, id: `f-${idx}` })
      }
    })
  }
  if (spans.length === 0) return []
  spans.sort((a, b) => a.from - b.from || (a.type === 'grammar' ? -1 : 1))
  const segments = []
  let cursor = 0
  for (const span of spans) {
    if (span.from < cursor) continue
    if (span.from > cursor) {
      segments.push({ type: 'text', text: text.slice(cursor, span.from) })
    }
    segments.push({ ...span, text: text.slice(span.from, span.to) })
    cursor = span.to
  }
  if (cursor < text.length) {
    segments.push({ type: 'text', text: text.slice(cursor) })
  }
  return segments
}

export default function SpeakingStudio({ question, format, onNext, isLast, onAssessed }) {
  const part = speakingPart(question, format)
  const limits = LIMITS[part]
  const [stage, setStage] = useState('ready')
  const [left, setLeft] = useState(limits.prep || limits.speak)
  const [mode, setMode] = useState(limits.prep > 0 ? 'PREPARATION' : 'SPEAKING')
  const [running, setRunning] = useState(false)
  const [recording, setRecording] = useState(false)
  const [audio, setAudio] = useState(null)
  const [audioUrl, setAudioUrl] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [selectedGrammar, setSelectedGrammar] = useState(null)
  const [savedVocab, setSavedVocab] = useState({})
  const [savingVocab, setSavingVocab] = useState({})
  const recorder = useRef(null)
  const chunks = useRef([])
  const streamRef = useRef(null)
  const submitAbortRef = useRef(null)

  useEffect(() => {
    if (!audio) {
      setAudioUrl(null)
      return undefined
    }
    const url = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(audio)
      : null
    setAudioUrl(url)
    return () => {
      if (url && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url)
    }
  }, [audio])

  useEffect(() => {
    submitAbortRef.current?.abort()
    setStage('ready')
    setRunning(false)
    setRecording(false)
    setPending(false)
    setResult(null)
    setError('')
    setAudio(null)
    setMode(limits.prep > 0 ? 'PREPARATION' : 'SPEAKING')
    setLeft(limits.prep || limits.speak)
    stopTracks()
    return () => {
      submitAbortRef.current?.abort()
      stopTracks()
    }
  }, [question.id, limits.prep, limits.speak])

  useEffect(() => {
    if (!running) return undefined
    const timer = window.setInterval(() => {
      setLeft((value) => {
        if (value <= 1) {
          window.clearInterval(timer)
          setRunning(false)
          if (mode === 'PREPARATION') {
            setMode('SPEAKING')
            setStage('speak')
            return limits.speak
          }
          setStage('done')
          if (recorder.current?.state === 'recording') recorder.current.stop()
          return 0
        }
        return value - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running, mode, limits.speak])

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }

  function startPrep() {
    setError('')
    setResult(null)
    setAudio(null)
    setMode('PREPARATION')
    setLeft(limits.prep)
    setStage('prep')
    setRunning(true)
  }

  function cancelPrep() {
    setRunning(false)
    setMode('PREPARATION')
    setLeft(limits.prep)
    setStage('ready')
  }

  async function startSpeaking() {
    setError('')
    setResult(null)
    setAudio(null)
    setMode('SPEAKING')
    setLeft(limits.speak)
    setStage('speak')
    setRunning(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const media = new MediaRecorder(stream)
      chunks.current = []
      media.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.current.push(event.data)
      }
      media.onstop = () => {
        setAudio(new Blob(chunks.current, { type: media.mimeType || 'audio/webm' }))
        setRecording(false)
        stopTracks()
      }
      media.start()
      recorder.current = media
      setRecording(true)
    } catch {
      setRunning(false)
      setError('Không mở được micro. Hãy cấp quyền microphone trong trình duyệt rồi bấm Ghi âm lại.')
    }
  }

  function stopSpeaking() {
    setRunning(false)
    setStage('done')
    if (recorder.current?.state === 'recording') recorder.current.stop()
    else setRecording(false)
  }

  function resetToRecord() {
    submitAbortRef.current?.abort()
    setPending(false)
    setResult(null)
    setError('')
    setAudio(null)
    setMode('SPEAKING')
    setLeft(limits.speak)
    setStage(part === 'PART_2' ? 'speak' : 'ready')
  }

  function cancelSubmit() {
    submitAbortRef.current?.abort()
    setPending(false)
    setStage('done')
  }

  async function submit() {
    if (!audio) {
      setError('Hãy ghi âm trước khi nộp bài nói.')
      return
    }
    const controller = new AbortController()
    submitAbortRef.current = controller
    setPending(true)
    setError('')
    try {
      const assessed = await assessSpeaking({
        part,
        prompt: question.prompt,
        promptId: question.promptId,
        audio,
        signal: controller.signal,
      })
      setResult(assessed)
      onAssessed?.(assessed)
    } catch (cause) {
      setError(cause.message)
      setStage('done')
    } finally {
      setPending(false)
    }
  }

  const timerLabel = mode === 'PREPARATION' ? 'Chuẩn bị' : 'Đang nói'
  const cueCard = part === 'PART_2' ? parseCueCard(question.prompt) : { title: question.prompt, bullets: [] }
  const nextFix = (result?.contentNotes ?? []).find((note) => note.includes('thiếu') || note.includes('ngắn') || note.includes('lý do') || note.includes('lạc đề'))

  const transcriptSegments = useMemo(
    () => buildTranscriptSegments(result?.transcript, result?.inlineGrammarHighlights, result?.fillerHighlights),
    [result?.transcript, result?.inlineGrammarHighlights, result?.fillerHighlights],
  )

  const speakingRubric = useMemo(() => {
    if (!result || result.contentBand == null) return []
    const pronBand = result.pronunciationDetails?.pronunciationBandEstimate
    const pronFallback = result.pronunciationDetails?.accuracyScore ?? result.pronunciation?.prosodyReference
    return [
      { key: 'fc', label: 'Fluency and Coherence', sub: 'Trôi chảy & mạch lạc', band: result.fluencyAndCoherence },
      { key: 'lr', label: 'Lexical Resource', sub: 'Vốn từ & diễn đạt tự nhiên', band: result.lexicalResource },
      { key: 'gra', label: 'Grammatical Range and Accuracy', sub: 'Đa dạng & chuẩn ngữ pháp', band: result.grammaticalRangeAndAccuracy },
      {
        key: 'pron',
        label: 'Pronunciation & Prosody',
        sub: 'Phát âm & ngữ điệu',
        band: pronBand != null ? pronBand : null,
        score100: pronBand == null && pronFallback != null ? Math.round(pronFallback) : null,
      },
    ]
  }, [result])

  async function handleSaveSpeakingUpgrade(item) {
    const key = item.upgrade || item.original
    if (!key || savedVocab[key] || savingVocab[key]) return
    setSavingVocab((prev) => ({ ...prev, [key]: true }))
    try {
      await createVocabularyItem({
        word: item.upgrade,
        meaning: item.vietnameseNote || `Cách nói tự nhiên Band 8 thay cho "${item.original}"`,
        exampleSentence: item.original ? `Nâng cấp câu nói từ: "${item.original}"` : '',
        source: 'SPEAKING_UPGRADE',
        status: 'NEW',
      })
      setSavedVocab((prev) => ({ ...prev, [key]: true }))
    } catch {
      // Allow retry
    } finally {
      setSavingVocab((prev) => ({ ...prev, [key]: false }))
    }
  }

  return (
    <div className="speaking-studio speaking-room-single-column-safe">
      <p className="speaking-studio-examiner">Én · giám khảo trên màn hình</p>
      <p className="eyebrow">{limits.label}{format?.startsWith('Full') ? ' · trong bài nối tiếp' : ''}</p>
      <h2 className="font-display speaking-studio-prompt" lang="en">{cueCard.title}</h2>
      {cueCard.bullets.length > 0 ? (
        <div className="speaking-cue-bullets" style={{ textAlign: 'left', maxWidth: '42rem', margin: '0.5rem auto 1rem' }}>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--gold-light, #e5c982)', marginBottom: '0.35rem' }}>
            You should say:
          </p>
          <ul lang="en" style={{ listStyle: 'disc', paddingLeft: '1.25rem', display: 'grid', gap: '0.25rem' }}>
            {cueCard.bullets.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="speaking-studio-clock" role="timer" aria-label={timerLabel}>{clock(left)}</p>
      <p>
        {timerLabel}. {part === 'PART_2' && stage === 'prep'
          ? 'Ghi nhanh từ khóa trong 1 phút, hoặc bấm Ghi âm ngay nếu đã sẵn sàng.'
          : pending
            ? 'Đang nhận dạng giọng nói & chấm ngữ âm cục bộ (mất khoảng 5–25 giây)...'
            : 'Chỉ đề, đồng hồ và nút ghi âm.'}
      </p>

      {stage === 'done' && audioUrl ? (
        <div style={{ marginBlock: '0.75rem' }}>
          <audio controls src={audioUrl} aria-label="Nghe lại bản ghi âm" style={{ maxWidth: '100%' }} />
        </div>
      ) : null}

      <div className="speaking-studio-actions">
        {part === 'PART_2' && stage === 'ready' ? (
          <Button type="button" onClick={startPrep}>Bắt đầu 1 phút chuẩn bị</Button>
        ) : null}
        {part === 'PART_2' && stage === 'prep' ? (
          <>
            <Button type="button" onClick={startSpeaking}>Ghi âm ngay</Button>
            <Button type="button" variant="secondary" onClick={cancelPrep}>Hủy chuẩn bị</Button>
          </>
        ) : null}
        {stage === 'speak' || (part !== 'PART_2' && stage === 'ready') ? (
          <Button type="button" onClick={recording ? stopSpeaking : startSpeaking}>
            {recording ? 'Dừng ghi âm' : 'Ghi âm'}
          </Button>
        ) : null}
        {stage === 'done' ? (
          <>
            <Button type="button" disabled={pending} onClick={submit}>{pending ? 'Đang chấm...' : 'Nộp lượt nói'}</Button>
            {pending ? (
              <Button type="button" variant="secondary" onClick={cancelSubmit}>Hủy chấm</Button>
            ) : (
              <Button type="button" variant="secondary" onClick={resetToRecord}>Ghi âm lại</Button>
            )}
          </>
        ) : null}
        {result && !isLast ? <Button type="button" variant="secondary" onClick={onNext}>Câu tiếp theo</Button> : null}
      </div>

      {error ? <p role="alert">{error}</p> : null}

      {result ? (
        <div className="speaking-coach-report">
          <section className="speaking-coach-section" aria-label="Band nội dung ước lượng">
            <div className="speaking-coach-header">
              <div>
                <h3 className="font-display">Nội dung ước lượng</h3>
                <p className="speaking-coach-disclaimer">{result.disclaimer}</p>
              </div>
              {result.contentBand != null ? (
                <div className="speaking-coach-badges">
                  <strong className="speaking-coach-band">Band nội dung: {result.contentBand}</strong>
                  {result.topicRelevanceScore != null ? (
                    <span className="skill-lobby-meta-pill">
                      Độ bám đề: {Math.round(result.topicRelevanceScore)}%
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>

            {result.contentBand == null ? (
              <p>
                {result.status === 'STT_NOT_AVAILABLE'
                  ? 'Máy chủ chưa có nhận dạng giọng nói nên chưa chấm được. Bài nói không bị gửi đi đâu.'
                  : 'Chưa nghe được bài nói nên không có band nội dung.'}
              </p>
            ) : (
              <div className="speaking-scorecard-grid rubric-scorecard-grid">
                {speakingRubric.map((item) => {
                  const pct = item.band != null
                    ? Math.max(8, Math.min(100, Math.round((Number(item.band) / 9) * 100)))
                    : item.score100 != null
                      ? Math.max(8, Math.min(100, item.score100))
                      : 0
                  return (
                    <div key={item.key} className="rubric-card">
                      <div className="rubric-card-head">
                        <div>
                          <strong className="rubric-card-title">{item.label}</strong>
                          <span className="rubric-card-sub">{item.sub}</span>
                        </div>
                        <span className="rubric-band-badge">
                          {item.band != null
                            ? Number(item.band).toFixed(1)
                            : item.score100 != null
                              ? `${item.score100}/100`
                              : '—'}
                        </span>
                      </div>
                      <div className="rubric-bar-track" aria-hidden="true">
                        <div className="rubric-bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {result.transcript ? (
              <div className="speaking-annotated-wrap">
                <div className="speaking-annotated-head">
                  <strong>Máy nghe được (Transcript có chú thích):</strong>
                  <div className="speaking-legend">
                    <span className="inline-error-mark">Lỗi ngữ pháp</span>
                    <span className="inline-filler-mark">Từ đệm (um/uh/like)</span>
                  </div>
                </div>
                {transcriptSegments.length > 0 ? (
                  <div className="annotated-essay-box" lang="en">
                    {transcriptSegments.map((seg, idx) => {
                      if (seg.type === 'grammar') {
                        return (
                          <mark
                            key={seg.id || idx}
                            role="button"
                            tabIndex={0}
                            className="inline-error-mark"
                            title={seg.item?.message}
                            onClick={() => setSelectedGrammar(seg.item)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                setSelectedGrammar(seg.item)
                              }
                            }}
                          >
                            {seg.text}
                          </mark>
                        )
                      }
                      if (seg.type === 'filler') {
                        return (
                          <mark
                            key={seg.id || idx}
                            className="inline-filler-mark"
                            title="Từ đệm làm giảm điểm Fluency — hãy thay bằng từ nối tự nhiên"
                          >
                            {seg.text}
                          </mark>
                        )
                      }
                      return <span key={`t-${idx}`}>{seg.text}</span>
                    })}
                  </div>
                ) : (
                  <p className="annotated-essay-box" lang="en">{result.transcript}</p>
                )}

                {selectedGrammar ? (
                  <div className="speaking-grammar-detail">
                    <strong>{selectedGrammar.matchedText}</strong>
                    {selectedGrammar.replacement ? <span> → <ins>{selectedGrammar.replacement}</ins></span> : null}
                    <p style={{ margin: '0.25rem 0 0' }}>{selectedGrammar.message}</p>
                  </div>
                ) : null}
              </div>
            ) : null}

            {Array.isArray(result.lexicalUpgrades) && result.lexicalUpgrades.length > 0 ? (
              <div className="speaking-upgrades-wrap">
                <h4 className="speaking-subhead">
                  <Sparkles size={15} aria-hidden="true" /> Nâng cấp cách diễn đạt Band 6 → Band 8
                </h4>
                <div className="lexical-upgrade-grid">
                  {result.lexicalUpgrades.map((item, idx) => {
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
                          <span className="skill-lobby-meta-pill">{item.bandLevel || 'Band 8.0'}</span>
                        </div>
                        {item.vietnameseNote ? <p className="lexical-upgrade-note">{item.vietnameseNote}</p> : null}
                        <div className="lexical-upgrade-actions">
                          <button
                            type="button"
                            className="button button-secondary button-sm"
                            disabled={isSaved || isSaving}
                            onClick={() => handleSaveSpeakingUpgrade(item)}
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

            {result.modelAnswer?.answer ? (
              <details className="speaking-model-answer">
                <summary>
                  {result.modelAnswer.bandLabel || 'Gợi ý trả lời Band 8.0'} &amp; Mẹo giám khảo
                </summary>
                <div className="speaking-model-body">
                  <p className="speaking-model-text" lang="en">{result.modelAnswer.answer}</p>
                  {Array.isArray(result.modelAnswer.examinerTips) && result.modelAnswer.examinerTips.length > 0 ? (
                    <ul className="speaking-model-tips">
                      {result.modelAnswer.examinerTips.map((tip) => <li key={tip}>{tip}</li>)}
                    </ul>
                  ) : null}
                </div>
              </details>
            ) : null}

            <div className="speaking-studio-scores">
              <section aria-label="Chi tiết nhận xét và nhịp nói">
                <h4 className="font-display">Nhận xét &amp; Nhịp nói</h4>
                {(result.contentNotes ?? []).map((note) => <p key={note}>{note}</p>)}
                {result.grammar ? (
                  <div aria-label="Chi tiết ngữ pháp cục bộ">
                    <p>
                      <strong>Ngữ pháp (LanguageTool offline):</strong> độ chính xác ~{Math.round(result.grammar.accuracyScore)}% ({result.grammar.errorCount} lỗi)
                    </p>
                    {result.grammar.issues?.length ? (
                      <ul>
                        {result.grammar.issues.map((issue, idx) => (
                          <li key={`${issue.ruleId}-${idx}`}>
                            <strong lang="en">{issue.snippet || issue.category}</strong>: {issue.message}
                            {issue.suggestions?.length ? ` → Gợi ý: ${issue.suggestions.join(', ')}` : ''}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}
                {result.delivery ? (
                  <ul aria-label="Số đo nhịp nói">
                    {result.delivery.wordsPerMinute == null ? null : <li>Tốc độ: {Math.round(result.delivery.wordsPerMinute)} từ/phút</li>}
                    <li>Quãng dừng từ 0,7 giây: {result.delivery.pauseCount}</li>
                    <li>Từ đệm (um, uh): {result.delivery.fillerCount}</li>
                    {result.delivery.unclearWords?.length ? <li>Từ máy nghe chưa chắc: {result.delivery.unclearWords.join(', ')}</li> : null}
                  </ul>
                ) : null}
                <p><strong>Bước cải thiện tiếp theo:</strong> {nextFix || 'Lần sau hãy nói đủ ý của đề và thêm một lý do cụ thể.'}</p>
              </section>

              {result.pronunciationDetails?.status === 'READY' ? (
                <section aria-label="Ngữ âm và ngữ điệu ước lượng">
                  <h4 className="font-display">Ngữ âm &amp; Ngữ điệu ước lượng</h4>
                  <p>{result.pronunciationDetails.note}</p>
                  <ul>
                    {result.pronunciationDetails.pronunciationBandEstimate == null ? null : (
                      <li><strong>Band Pronunciation (ước lượng):</strong> {result.pronunciationDetails.pronunciationBandEstimate}</li>
                    )}
                    {result.pronunciationDetails.accuracyScore == null ? null : (
                      <li>Độ rõ âm vị: {Math.round(result.pronunciationDetails.accuracyScore)}/100</li>
                    )}
                    {result.pronunciationDetails.prosodyScore == null ? null : (
                      <li>Ngữ điệu &amp; trọng âm (Prosody): {Math.round(result.pronunciationDetails.prosodyScore)}/100</li>
                    )}
                    {result.pronunciationDetails.pitchRangeSemitones == null ? null : (
                      <li>
                        Biên độ cao độ (Pitch): {result.pronunciationDetails.pitchRangeSemitones} bán cung
                        {result.pronunciationDetails.monotone ? ' (hơi đều giọng)' : ''}
                      </li>
                    )}
                    {result.pronunciationDetails.intensityRangeDb == null ? null : (
                      <li>Tương phản trọng âm: {result.pronunciationDetails.intensityRangeDb} dB</li>
                    )}
                  </ul>
                  {(result.pronunciationDetails.notes ?? []).map((line) => <p key={line}>{line}</p>)}
                  {result.pronunciationDetails.wordIssues?.length ? (
                    <ul aria-label="Từ cần kiểm tra phát âm">
                      {result.pronunciationDetails.wordIssues.map((item, idx) => (
                        <li key={`${item.word}-${idx}`}>
                          {item.word ? <strong lang="en">{item.word}</strong> : null}
                          {item.expectedIpa ? <span lang="en"> {item.expectedIpa}</span> : null}
                          {item.heardIpa ? <span lang="en"> (nghe như {item.heardIpa})</span> : null}
                          {item.issue ? `: ${item.issue}` : ''}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {result.pronunciationDetails.wordPitches?.length ? (
                    <div aria-label="Cao độ và trọng âm từng từ">
                      <p><strong>Nhấn trọng âm / Cao độ từng từ:</strong></p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.35rem' }}>
                        {result.pronunciationDetails.wordPitches.map((wp, idx) => {
                          const arrow = wp.stressLevel === 'HIGH' ? '↗' : wp.stressLevel === 'LOW' ? '↘' : '→'
                          const border = wp.stressLevel === 'HIGH' ? 'var(--gold, #cfae67)' : 'var(--border, rgba(229,201,130,0.16))'
                          return (
                            <span
                              key={`${wp.word}-${idx}`}
                              lang="en"
                              title={`${wp.pitchHz} Hz (${wp.relativeSemitones >= 0 ? '+' : ''}${wp.relativeSemitones} bán cung)`}
                              style={{
                                padding: '0.15rem 0.45rem',
                                borderRadius: '0.4rem',
                                border: `1px solid ${border}`,
                                fontSize: '0.82rem',
                              }}
                            >
                              {wp.word} {arrow}
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  ) : null}
                  {result.pronunciationDetails.phonemeEngine ? (
                    <p>Bộ phân tích: {result.pronunciationDetails.phonemeEngine}</p>
                  ) : null}
                </section>
              ) : result.pronunciation?.status === 'READY' ? (
                <section aria-label="Ngữ điệu tham khảo">
                  <h4 className="font-display">Ngữ điệu tham khảo</h4>
                  <p>{result.pronunciation.note}</p>
                  {result.pronunciation.prosodyReference == null ? null : (
                    <p>Prosody: {result.pronunciation.prosodyReference}/100. Không cộng vào band nội dung.</p>
                  )}
                  {(result.pronunciation.corrections ?? []).map((line) => <p key={line}>{line}</p>)}
                </section>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  )
}
