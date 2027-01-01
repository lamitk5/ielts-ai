import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cycleExam } from '../../features/exam-hall/skillLessons'
import { createVocabularyItem } from '../../services/vocabularyApi'
import { submitWriting } from '../../services/writingApi'
import ExamBriefing from './room/ExamBriefing'
import ExamScorecard from './room/ExamScorecard'
import ExamTopBar from './room/ExamTopBar'
import ListeningPane from './room/ListeningPane'
import NotesPopover from './room/NotesPopover'
import PassagePane from './room/PassagePane'
import QuestionNavigator from './room/QuestionNavigator'
import QuestionPane from './room/QuestionPane'
import ReviewDialog from './room/ReviewDialog'
import SpeakingDesk from './room/SpeakingDesk'
import WritingDesk from './room/WritingDesk'
import {
  TEXT_SCALES,
  countWords,
  detectWordLimit,
  estimateObjectiveBand,
  findEvidenceQuote,
  groupQuestionsByPart,
  mapWritingTaskId,
  parseQuestionChoices,
  sourceLines,
  supportsSpeechSynthesis,
} from './room/examUtils'
import '../../styles/skill-exam.css'

const STORAGE_DRAFT_PREFIX = 'ielts-skill-exam-draft:'

function loadDraftAnswer(paper) {
  if (paper?.skill !== 'WRITING' || typeof window === 'undefined') return {}
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_DRAFT_PREFIX}${paper.paperId}`)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    const firstId = paper.questions?.[0]?.id
    if (firstId && typeof parsed?.text === 'string') {
      return { [firstId]: parsed.text }
    }
  } catch {
    // Ignore storage read errors
  }
  return {}
}

function formatSavedTime(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export default function SkillExamRoom({ exam }) {
  const [paper, setPaper] = useState(exam)
  const [started, setStarted] = useState(false)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState(() => loadDraftAnswer(exam))
  const [gradedMap, setGradedMap] = useState({})
  const [flagged, setFlagged] = useState({})
  const [notice, setNotice] = useState('Én đang giữ phòng này. Câu sai sẽ bị gạch ngay trên đề.')
  const [secondsLeft, setSecondsLeft] = useState(() => (exam.minutes || 30) * 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [fontStep, setFontStep] = useState(1)
  const [mobileTab, setMobileTab] = useState('source')
  const [transcriptOpen, setTranscriptOpen] = useState(false)
  const [showReviewDialog, setShowReviewDialog] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [writingDeepReport, setWritingDeepReport] = useState(null)
  const [writingDeepPending, setWritingDeepPending] = useState(false)
  const [savedVocab, setSavedVocab] = useState({})
  const [autosavedAt, setAutosavedAt] = useState('')

  // Reading highlight tool & scratchpad notes
  const [highlightMode, setHighlightMode] = useState(true)
  const [highlights, setHighlights] = useState([])
  const [notesOpen, setNotesOpen] = useState(false)
  const [notesText, setNotesText] = useState('')

  // Split pane ratio (desktop >= 1024px)
  const [splitPercent, setSplitPercent] = useState(52)
  const splitContainerRef = useRef(null)
  const isDraggingRef = useRef(false)

  // Web Speech API audio state for text-script Listening papers
  const [speechState, setSpeechState] = useState('idle')
  const [speechRate, setSpeechRate] = useState(1)
  const speechReady = supportsSpeechSynthesis()
  const speechRateRef = useRef(speechRate)
  speechRateRef.current = speechRate

  const question = paper.questions[index] ?? paper.questions[0]
  const value = answers[question.id] ?? ''
  const activeMark = gradedMap[question.id] ?? null
  const lines = useMemo(() => sourceLines(paper), [paper])
  const groups = useMemo(() => groupQuestionsByPart(paper), [paper])

  const activeGroup = useMemo(
    () => groups.find((g) => g.items.some((item) => item.index === index)) ?? groups[0] ?? null,
    [groups, index],
  )

  const progress = `${index + 1}/${paper.questions.length}`

  const answeredCount = useMemo(
    () => paper.questions.filter((q) => String(answers[q.id] ?? '').trim().length > 0).length,
    [paper.questions, answers],
  )

  const choiceWidget = useMemo(
    () => (question?.long ? null : parseQuestionChoices(question?.prompt)),
    [question?.long, question?.prompt],
  )

  const wordLimit = useMemo(
    () =>
      question?.long || choiceWidget
        ? null
        : detectWordLimit(question?.prompt, paper.format, paper.intro?.note),
    [question?.long, question?.prompt, choiceWidget, paper.format, paper.intro?.note],
  )

  const typedWordCount = useMemo(() => countWords(value), [value])
  const canRevealTranscript = Object.keys(gradedMap).length > 0 || showSummary
  const totalSeconds = (paper.minutes || 30) * 60
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft)

  const summaryStats = useMemo(() => {
    if (!showSummary) return null
    const items = paper.questions.map((q, qIdx) => {
      const mark = gradedMap[q.id] ?? q.grade(answers[q.id] ?? '')
      return {
        index: qIdx + 1,
        question: q,
        mark,
        evidenceQuote: findEvidenceQuote(lines, mark.span),
      }
    })
    const correct = items.filter((item) => item.mark.correct).length
    const total = items.length
    return {
      items,
      correct,
      total,
      accuracy: total ? Math.round((correct / total) * 100) : 0,
      bandEstimate: estimateObjectiveBand(correct, total),
    }
  }, [showSummary, paper.questions, gradedMap, answers, lines])

  // Countdown timer (only ticks once started and running)
  useEffect(() => {
    if (!started || !timerRunning || paper.skill === 'SPEAKING') return undefined
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(id)
  }, [started, timerRunning, paper.skill])

  // Writing autosave to sessionStorage
  useEffect(() => {
    if (paper.skill !== 'WRITING' || typeof window === 'undefined') return undefined
    const firstId = paper.questions?.[0]?.id
    if (!firstId) return undefined
    const currentText = answers[firstId] ?? ''
    if (!currentText.trim()) return undefined
    const timer = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(
          `${STORAGE_DRAFT_PREFIX}${paper.paperId}`,
          JSON.stringify({ text: currentText, savedAt: Date.now() }),
        )
        setAutosavedAt(formatSavedTime(new Date()))
      } catch {
        // Ignore storage quota errors
      }
    }, 500)
    return () => window.clearTimeout(timer)
  }, [paper.skill, paper.paperId, paper.questions, answers])

  // Keyboard shortcuts: '[' and ']' for prev/next question when not typing
  useEffect(() => {
    function handleKeyDown(event) {
      if (paper.questions.length <= 1 || showReviewDialog || showSummary) return
      const tag = event.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) {
        return
      }
      if (event.key === '[') {
        event.preventDefault()
        setIndex((prev) => Math.max(0, prev - 1))
      } else if (event.key === ']') {
        event.preventDefault()
        setIndex((prev) => Math.min(paper.questions.length - 1, prev + 1))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [paper.questions.length, showReviewDialog, showSummary])

  // Stop Web Speech on paper switch or unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
      }
    }
  }, [paper.paperId])

  // Draggable split-pane divider pointer handlers
  useEffect(() => {
    function handlePointerMove(event) {
      if (!isDraggingRef.current || !splitContainerRef.current) return
      const rect = splitContainerRef.current.getBoundingClientRect()
      if (!rect.width) return
      const pct = ((event.clientX - rect.left) / rect.width) * 100
      setSplitPercent(Math.max(36, Math.min(64, Math.round(pct))))
    }
    function handlePointerUp() {
      isDraggingRef.current = false
    }
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [])

  const startExam = useCallback(() => {
    setStarted(true)
    setTimerRunning(true)
  }, [])

  function stopSpeech() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
    setSpeechState('idle')
  }

  function startSpeech(rate = speechRateRef.current) {
    if (!speechReady || lines.length === 0) return
    const synth = window.speechSynthesis
    synth.cancel()
    const utterance = new window.SpeechSynthesisUtterance(lines.join(' '))
    utterance.lang = 'en-GB'
    utterance.rate = rate
    utterance.onend = () => setSpeechState('idle')
    utterance.onerror = () => setSpeechState('idle')
    synth.speak(utterance)
    setSpeechState('playing')
  }

  function togglePlayPauseSpeech() {
    if (!speechReady) return
    const synth = window.speechSynthesis
    if (speechState === 'playing') {
      if (typeof synth.pause === 'function') {
        synth.pause()
        setSpeechState('paused')
      } else {
        stopSpeech()
      }
      return
    }
    if (speechState === 'paused' && typeof synth.resume === 'function') {
      synth.resume()
      setSpeechState('playing')
      return
    }
    startSpeech(speechRate)
  }

  function changeSpeechRate(nextRate) {
    setSpeechRate(nextRate)
    if (speechState === 'playing') {
      startSpeech(nextRate)
    }
  }

  async function requestDeepWritingReview(text) {
    if (paper.skill !== 'WRITING' || countWords(text) < 20) return
    if (typeof fetch !== 'function') return
    setWritingDeepPending(true)
    try {
      const response = await submitWriting(mapWritingTaskId(paper), text)
      const data = response?.assessment ?? response
      if (
        data &&
        (data.overallBandEstimate != null || (data.criteria && Object.keys(data.criteria).length > 0))
      ) {
        setWritingDeepReport(data)
      }
    } catch {
      // Fall back gracefully to local rubric if backend is unavailable
    } finally {
      setWritingDeepPending(false)
    }
  }

  function handleChangeAnswer(nextVal) {
    if (!started) {
      setStarted(true)
      setTimerRunning(true)
    }
    setAnswers((prev) => ({ ...prev, [question.id]: nextVal }))
  }

  function gradeCurrent() {
    if (!started) {
      setStarted(true)
      setTimerRunning(true)
    }
    const result = question.grade(value)
    setGradedMap((prev) => ({ ...prev, [question.id]: { id: question.id, ...result } }))
    if (paper.skill === 'LISTENING') {
      setTranscriptOpen(true)
    }
    setNotice(
      result.correct
        ? 'Én gạch đúng chỗ trên đề.'
        : 'Én gạch chỗ sai ngay trên đề và ghi lỗi bên cạnh.',
    )
    if (paper.skill === 'WRITING') {
      requestDeepWritingReview(value)
    }
  }

  function submitFullPaper() {
    setShowReviewDialog(false)
    setStarted(true)
    setTimerRunning(false)
    const nextGraded = {}
    for (const q of paper.questions) {
      const result = q.grade(answers[q.id] ?? '')
      nextGraded[q.id] = { id: q.id, ...result }
    }
    setGradedMap(nextGraded)
    setShowSummary(true)
    if (paper.skill === 'LISTENING') {
      setTranscriptOpen(true)
    }
    const correctTotal = Object.values(nextGraded).filter((item) => item.correct).length
    setNotice(
      `Đã chấm toàn bộ bài: ${correctTotal}/${paper.questions.length} câu đúng. Xem phân tích chi tiết.`,
    )
    if (paper.skill === 'WRITING') {
      requestDeepWritingReview(answers[paper.questions[0]?.id] ?? '')
    }
  }

  async function handleSaveVocab(word, meaning, example) {
    const key = String(word ?? '').trim()
    if (!key || savedVocab[key]) return
    try {
      await createVocabularyItem({
        word: key,
        meaning: meaning || 'Từ khóa quan trọng trong bài thi IELTS',
        exampleSentence: example || '',
        source: `EXAM_${paper.skill}`,
        status: 'NEW',
      })
      setSavedVocab((prev) => ({ ...prev, [key]: true }))
    } catch {
      // Allow retry if backend unavailable
    }
  }

  function jumpToQuestion(targetIdx) {
    if (targetIdx < 0 || targetIdx >= paper.questions.length) return
    setIndex(targetIdx)
    setNotice(`Đang ở câu ${targetIdx + 1}/${paper.questions.length} trong cùng phòng thi.`)
  }

  function toggleFlagCurrent() {
    setFlagged((prev) => ({ ...prev, [question.id]: !prev[question.id] }))
  }

  function runTeacher(action) {
    if (action === 'grade' || action === 'board') {
      gradeCurrent()
      return
    }
    if (action === 'next') {
      if (paper.skill !== 'SPEAKING' && !gradedMap[question.id]) {
        setNotice('Én chưa chấm câu này. Hãy để Én gạch lỗi hoặc bấm vào số câu phía dưới để nhảy câu.')
        return
      }
      if (index >= paper.questions.length - 1) {
        setNotice('Hết câu trong phòng này. Én không chuyển bạn sang kỹ năng khác.')
        return
      }
      setIndex(index + 1)
      setNotice('Én chuyển sang câu tiếp theo trong cùng phòng thi.')
    }
  }

  function generatePaper() {
    if (String(paper.paperId).startsWith('user-')) {
      setNotice('Đề này do bạn thêm. Hãy mở trang thêm đề để tạo một đề khác.')
      return
    }
    stopSpeech()
    const next = cycleExam(paper)
    setPaper(next)
    setStarted(true)
    setIndex(0)
    setAnswers(loadDraftAnswer(next))
    setGradedMap({})
    setFlagged({})
    setHighlights([])
    setTranscriptOpen(false)
    setShowReviewDialog(false)
    setShowSummary(false)
    setWritingDeepReport(null)
    setAutosavedAt('')
    setMobileTab('source')
    setSecondsLeft((next.minutes || 30) * 60)
    setTimerRunning(true)
    setNotice(`Én đã sinh đề “${next.intro.heading}”. Đề mẫu này không phải đề thi chính thức.`)
  }

  const handleAddHighlight = useCallback((paragraphIndex, start, end) => {
    setHighlights((prev) => [
      ...prev,
      { id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, paragraphIndex, start, end },
    ])
  }, [])

  const handleRemoveHighlight = useCallback((id) => {
    setHighlights((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const handleClearHighlights = useCallback(() => {
    setHighlights([])
  }, [])

  const roomStyle = {
    '--exam-text-scale': String(TEXT_SCALES[fontStep]),
  }

  const splitStyle = {
    '--exam-split-left': `${splitPercent}%`,
    '--exam-split-right': `${100 - splitPercent}%`,
  }

  const dividerProps = {
    className: 'exam-split-divider',
    role: 'separator',
    'aria-orientation': 'vertical',
    'aria-label': 'Thay đổi tỷ lệ hai khung đề bài và câu hỏi',
    'aria-valuemin': 36,
    'aria-valuemax': 64,
    'aria-valuenow': splitPercent,
    tabIndex: 0,
    title: 'Kéo để đổi tỷ lệ khung · Nhấp đúp để đặt lại 52/48',
    onPointerDown: (event) => {
      event.preventDefault()
      isDraggingRef.current = true
    },
    onDoubleClick: () => setSplitPercent(52),
    onKeyDown: (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setSplitPercent((p) => Math.max(36, p - 4))
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        setSplitPercent((p) => Math.min(64, p + 4))
      }
    },
  }

  const isSpeaking = paper.skill === 'SPEAKING'
  const isWriting = paper.skill === 'WRITING'

  return (
    <section className="skill-exam" aria-labelledby="skill-exam-title" style={roomStyle}>
      <div className="skill-room">
        <ExamTopBar
          paper={paper}
          secondsLeft={secondsLeft}
          timerRunning={timerRunning}
          onToggleTimer={() => {
            if (!started) setStarted(true)
            setTimerRunning((running) => !running)
          }}
          answeredCount={answeredCount}
          totalQuestions={paper.questions.length}
          fontStep={fontStep}
          onDecreaseFont={() => setFontStep((s) => Math.max(0, s - 1))}
          onIncreaseFont={() => setFontStep((s) => Math.min(TEXT_SCALES.length - 1, s + 1))}
          highlightMode={highlightMode}
          onToggleHighlight={() => setHighlightMode((v) => !v)}
          highlightCount={highlights.length}
          notesOpen={notesOpen}
          onToggleNotes={() => setNotesOpen((v) => !v)}
          hasNotes={notesText.trim().length > 0}
          onGeneratePaper={generatePaper}
        />

        {!isSpeaking && !showSummary ? (
          <div className="exam-mobile-tabs" role="tablist" aria-label="Chuyển đổi khung nhìn di động">
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'source'}
              className={`exam-mobile-tab${mobileTab === 'source' ? ' is-active' : ''}`}
              onClick={() => setMobileTab('source')}
            >
              Đề bài
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'question'}
              className={`exam-mobile-tab${mobileTab === 'question' ? ' is-active' : ''}`}
              onClick={() => setMobileTab('question')}
            >
              {isWriting ? 'Bài viết' : `Câu hỏi (${progress})`}
            </button>
          </div>
        ) : null}

        <div
          ref={splitContainerRef}
          className="exam-body-frame"
          data-mobile-tab={isSpeaking ? undefined : mobileTab}
        >
          {showSummary ? (
            <ExamScorecard
              paper={paper}
              summaryStats={summaryStats}
              elapsedSeconds={elapsedSeconds}
              savedVocab={savedVocab}
              onSaveVocab={handleSaveVocab}
              onInspectQuestion={(targetIdx) => {
                setIndex(targetIdx)
                setShowSummary(false)
                setMobileTab('source')
              }}
              onCloseScorecard={() => setShowSummary(false)}
              onGeneratePaper={generatePaper}
            />
          ) : isSpeaking ? (
            <SpeakingDesk
              paper={paper}
              question={question}
              index={index}
              onJump={jumpToQuestion}
              onNext={() => runTeacher('next')}
            />
          ) : isWriting ? (
            <WritingDesk
              paper={paper}
              question={question}
              value={value}
              activeMark={activeMark}
              notice={notice}
              autosavedAt={autosavedAt}
              writingDeepPending={writingDeepPending}
              writingDeepReport={writingDeepReport}
              savedVocab={savedVocab}
              onChangeAnswer={handleChangeAnswer}
              onGrade={gradeCurrent}
              onSaveVocab={handleSaveVocab}
              splitStyle={splitStyle}
              dividerProps={dividerProps}
            />
          ) : (
            <div className="exam-split-body" style={splitStyle}>
              {paper.skill === 'LISTENING' ? (
                <ListeningPane
                  paper={paper}
                  lines={lines}
                  activeMark={activeMark}
                  canRevealTranscript={canRevealTranscript}
                  transcriptOpen={transcriptOpen}
                  onToggleTranscript={setTranscriptOpen}
                  speechReady={speechReady}
                  speechState={speechState}
                  speechRate={speechRate}
                  onToggleSpeech={togglePlayPauseSpeech}
                  onStopSpeech={stopSpeech}
                  onChangeSpeechRate={changeSpeechRate}
                />
              ) : (
                <PassagePane
                  paper={paper}
                  lines={lines}
                  activeMark={activeMark}
                  highlightMode={highlightMode}
                  highlights={highlights}
                  onAddHighlight={handleAddHighlight}
                  onRemoveHighlight={handleRemoveHighlight}
                  onClearHighlights={handleClearHighlights}
                />
              )}

              <div {...dividerProps} />

              <QuestionPane
                paper={paper}
                activeGroup={activeGroup}
                question={question}
                index={index}
                value={value}
                activeMark={activeMark}
                isFlagged={Boolean(flagged[question.id])}
                choiceWidget={choiceWidget}
                wordLimit={wordLimit}
                typedWordCount={typedWordCount}
                notice={notice}
                onChangeAnswer={handleChangeAnswer}
                onToggleFlag={toggleFlagCurrent}
                onRunTeacher={runTeacher}
              />
            </div>
          )}
        </div>

        {!showSummary && !(isSpeaking && paper.questions.length <= 1) ? (
          <QuestionNavigator
            paper={paper}
            groups={groups}
            currentIndex={index}
            answers={answers}
            flagged={flagged}
            gradedMap={gradedMap}
            onJump={(targetIdx) => {
              jumpToQuestion(targetIdx)
              if (!isSpeaking) setMobileTab('question')
            }}
            onOpenReview={() => {
              if (isWriting) {
                submitFullPaper()
              } else {
                setShowReviewDialog(true)
              }
            }}
          />
        ) : null}

        {notesOpen ? (
          <NotesPopover
            value={notesText}
            onChange={setNotesText}
            onClose={() => setNotesOpen(false)}
          />
        ) : null}

        {showReviewDialog ? (
          <ReviewDialog
            paper={paper}
            answers={answers}
            flagged={flagged}
            onJumpAndClose={(targetIdx) => {
              jumpToQuestion(targetIdx)
              setShowReviewDialog(false)
              setMobileTab('question')
            }}
            onClose={() => setShowReviewDialog(false)}
            onConfirmSubmit={submitFullPaper}
          />
        ) : null}

        {!started ? (
          <ExamBriefing paper={paper} groups={groups} onStart={startExam} />
        ) : null}
      </div>
    </section>
  )
}
