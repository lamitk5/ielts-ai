import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import MockTestShell from '../components/mock/MockTestShell'
import MockTestResult from '../components/mock/MockTestResult'
import MockBottomNavigator from '../components/mock/MockBottomNavigator'
import MockTestBriefing from '../components/mock/MockTestBriefing'
import MockReviewDialog from '../components/mock/MockReviewDialog'
import MockSectionTransition from '../components/mock/MockSectionTransition'
import SpeakingStudio from '../components/speaking/SpeakingStudio'
import {
  ESTIMATE_DISCLAIMER,
  SAMPLE_LISTENING,
  SAMPLE_READING,
  SAMPLE_SPEAKING,
  SAMPLE_WRITING_PROMPT,
} from '../features/exam-hall/examHallContract'
import { scoreSamplePractice } from '../services/researchApi'
import {
  startOrResumeMockSession,
  getMockSession,
  executeMockCommand,
  autosaveMockSectionDraft,
  getMockTestResult,
} from '../services/mockTestApi'
import '../styles/mock-test.css'

const SKILL_TITLES = {
  LISTENING: 'IELTS Listening Section',
  READING: 'IELTS Reading Section',
  WRITING: 'IELTS Writing Section',
  SPEAKING: 'IELTS Speaking Section',
}

const SKILL_VN = {
  LISTENING: 'Listening (Nghe)',
  READING: 'Reading (Đọc)',
  WRITING: 'Writing (Viết)',
  SPEAKING: 'Speaking (Nói)',
}

const WRITING_CHECKLIST = [
  'Phân tích đủ hai quan điểm trong đề bài',
  'Mở bài nêu rõ quan điểm cá nhân (Thesis)',
  'Hai đoạn thân bài có luận điểm và ví dụ cụ thể',
  'Kiểm tra ngữ pháp, chính tả và đạt tối thiểu 250 từ',
]

function canUseSpeech() {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof window.SpeechSynthesisUtterance === 'function'
  )
}

function renderParagraphWithHighlights(text, highlights, onRemove) {
  if (!highlights || highlights.length === 0) return text
  const parts = []
  let remaining = text
  let keyCounter = 0

  highlights.forEach((snippet) => {
    const idx = remaining.indexOf(snippet)
    if (idx === -1) return
    if (idx > 0) {
      parts.push(<React.Fragment key={`t-${keyCounter++}`}>{remaining.slice(0, idx)}</React.Fragment>)
    }
    parts.push(
      <mark
        key={`h-${keyCounter++}`}
        className="mock-highlight-mark"
        title="Bấm để bỏ đánh dấu"
        onClick={() => onRemove(snippet)}
      >
        {snippet}
      </mark>
    )
    remaining = remaining.slice(idx + snippet.length)
  })

  if (remaining) {
    parts.push(<React.Fragment key={`t-${keyCounter++}`}>{remaining}</React.Fragment>)
  }

  return parts.length > 0 ? parts : text
}

export default function MockTestPage() {
  const { sessionId: routeSessionId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const [session, setSession] = useState(null)
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0)
  const [answersBySection, setAnswersBySection] = useState({})
  const [flaggedBySection, setFlaggedBySection] = useState({})
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [result, setResult] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [generalError, setGeneralError] = useState(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [practiceScore, setPracticeScore] = useState(null)
  const [practiceScoreError, setPracticeScoreError] = useState(null)

  // Exam room UX state
  const [textScale, setTextScale] = useState(1)
  const [leftRatio, setLeftRatio] = useState(52)
  const [mobileTab, setMobileTab] = useState('prompt')
  const [showBriefingModal, setShowBriefingModal] = useState(false)
  const [briefingDismissed, setBriefingDismissed] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [pendingTransition, setPendingTransition] = useState(null)

  // Skill-specific tools
  const [showTranscript, setShowTranscript] = useState(false)
  const [audioRate, setAudioRate] = useState(1)
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false)
  const [highlightMode, setHighlightMode] = useState(false)
  const [highlightsByPara, setHighlightsByPara] = useState({})
  const [writingChecks, setWritingChecks] = useState({})

  const revisionRef = useRef(0)
  const answersRef = useRef({})
  const sectionIndexRef = useRef(0)
  const splitContainerRef = useRef(null)
  const draggingRef = useRef(false)
  const questionRefs = useRef({})

  const answers = useMemo(
    () => answersBySection[currentSectionIndex] || {},
    [answersBySection, currentSectionIndex]
  )
  const flaggedMap = useMemo(
    () => flaggedBySection[currentSectionIndex] || {},
    [flaggedBySection, currentSectionIndex]
  )

  answersRef.current = answers
  sectionIndexRef.current = currentSectionIndex

  const mockTestIdParam = searchParams.get('mockTestId') || undefined
  const wantBriefingParam = searchParams.get('briefing') === '1'

  // Load or start session
  useEffect(() => {
    let isMounted = true

    async function initSession() {
      setIsLoading(true)
      setGeneralError(null)
      try {
        let sess
        if (routeSessionId) {
          sess = await getMockSession(routeSessionId)
        } else {
          sess = await startOrResumeMockSession({ mockTestId: mockTestIdParam })
        }

        if (!isMounted) return
        setSession(sess)
        setCurrentSectionIndex(sess.currentSectionIndex || 0)

        if (sess.status === 'SUBMITTED' || sess.status === 'COMPLETED' || sess.status === 'EXPIRED') {
          const res = await getMockTestResult(sess.id)
          if (isMounted) setResult(res)
        }
      } catch (err) {
        if (!isMounted) return
        setGeneralError(err?.message || 'Không thể kết nối máy chủ phòng thi thử.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    initSession()
    return () => {
      isMounted = false
    }
  }, [routeSessionId, mockTestIdParam, reloadTick])

  // Stop speech synthesis on section switch or unmount
  useEffect(() => {
    setIsSpeakingAudio(false)
    return () => {
      if (typeof window !== 'undefined') {
        window.speechSynthesis?.cancel()
      }
    }
  }, [currentSectionIndex])

  // Debounced Autosave
  const triggerAutosave = useCallback(async () => {
    if (!session || session.status !== 'IN_PROGRESS') return
    setIsSaving(true)
    setSaveError(null)
    try {
      const nextRev = revisionRef.current + 1
      await autosaveMockSectionDraft(session.id, currentSectionIndex, {
        answers: answersRef.current,
        expectedRevision: revisionRef.current,
        idempotencyKey: `draft-${session.id}-${currentSectionIndex}-${Date.now()}`,
      })
      revisionRef.current = nextRev
    } catch (err) {
      setSaveError(err?.message || 'Lỗi lưu bản nháp')
    } finally {
      setIsSaving(false)
    }
  }, [session, currentSectionIndex])

  const handleAnswerChange = useCallback((questionKey, value) => {
    setAnswersBySection((prev) => ({
      ...prev,
      [sectionIndexRef.current]: {
        ...(prev[sectionIndexRef.current] || {}),
        [questionKey]: value,
      },
    }))
  }, [])

  const toggleFlag = useCallback((questionKey) => {
    setFlaggedBySection((prev) => {
      const secFlags = prev[sectionIndexRef.current] || {}
      return {
        ...prev,
        [sectionIndexRef.current]: {
          ...secFlags,
          [questionKey]: !secFlags[questionKey],
        },
      }
    })
  }, [])

  // Trigger autosave when answers change
  useEffect(() => {
    const timer = setTimeout(() => {
      triggerAutosave()
    }, 1500)
    return () => clearTimeout(timer)
  }, [answers, triggerAutosave])

  useEffect(() => {
    setPracticeScore(null)
    setPracticeScoreError(null)
    setActiveQuestionIndex(0)
    setMobileTab('prompt')
    setReviewOpen(false)
  }, [currentSectionIndex])

  // Desktop split divider drag handler
  useEffect(() => {
    function handlePointerMove(event) {
      if (!draggingRef.current || !splitContainerRef.current) return
      const rect = splitContainerRef.current.getBoundingClientRect()
      if (rect.width <= 0) return
      const pct = ((event.clientX - rect.left) / rect.width) * 100
      setLeftRatio(Math.min(66, Math.max(34, Math.round(pct))))
    }
    function handlePointerUp() {
      draggingRef.current = false
    }
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [])

  const selectSection = useCallback((index) => {
    setCurrentSectionIndex(index)
    setPendingTransition(null)
    setPracticeScore(null)
    setPracticeScoreError(null)
  }, [])

  const handleScorePractice = async (skillName) => {
    const sectionAtRequest = sectionIndexRef.current
    setPracticeScoreError(null)
    try {
      const scored = await scoreSamplePractice(skillName, answersRef.current)
      if (sectionIndexRef.current !== sectionAtRequest) return
      setPracticeScore(scored)
    } catch (err) {
      if (sectionIndexRef.current !== sectionAtRequest) return
      setPracticeScore(null)
      setPracticeScoreError(err?.message || 'Không chấm được phần luyện tập.')
    }
  }

  const handlePause = async () => {
    if (!session) return
    try {
      const updated = await executeMockCommand(session.id, 'PAUSE')
      setSession(updated)
    } catch (err) {
      setGeneralError(err?.message || 'Không thể tạm dừng bài thi.')
    }
  }

  const handleResume = async () => {
    if (!session) return
    try {
      const updated = await executeMockCommand(session.id, 'RESUME')
      setSession(updated)
    } catch (err) {
      setGeneralError(err?.message || 'Không thể tiếp tục bài thi.')
    }
  }

  const handleNextSection = async () => {
    if (!session) return
    try {
      await triggerAutosave()
      const updated = await executeMockCommand(session.id, 'NEXT_SECTION')
      const nextIndex = currentSectionIndex + 1
      if (session.sections && nextIndex < session.sections.length) {
        setSession((prev) => {
          const base = updated && Array.isArray(updated.sections) ? updated : prev
          if (!base?.sections) return base
          return {
            ...base,
            currentSectionIndex: nextIndex,
            sections: base.sections.map((sec, idx) => {
              if (idx === currentSectionIndex) return { ...sec, status: 'COMPLETED' }
              if (idx === nextIndex && sec.status === 'NOT_STARTED') return { ...sec, status: 'IN_PROGRESS' }
              return sec
            }),
          }
        })
        setCurrentSectionIndex(nextIndex)
        setPendingTransition(null)
        setReviewOpen(false)
      }
    } catch (err) {
      setGeneralError(err?.message || 'Không thể chuyển sang phần thi tiếp theo.')
    }
  }

  const handleSubmitTest = async () => {
    if (!session) return
    try {
      await triggerAutosave()
      const updated = await executeMockCommand(session.id, 'SUBMIT')
      setSession(updated)
      setReviewOpen(false)
      setPendingTransition(null)
      const res = await getMockTestResult(session.id)
      setResult(res)
    } catch (err) {
      setGeneralError(err?.message || 'Không thể nộp bài thi thử.')
    }
  }

  const handleRetake = async () => {
    try {
      const newSess = await startOrResumeMockSession({ mockTestId: mockTestIdParam })
      setSession(newSess)
      setResult(null)
      setCurrentSectionIndex(0)
      setAnswersBySection({})
      setFlaggedBySection({})
      setPendingTransition(null)
      navigate(`/practice/mock-test/${newSess.id}`)
    } catch (err) {
      setGeneralError(err?.message || 'Không thể tạo phiên thi thử mới.')
    }
  }

  const currentSection = session?.sections?.[currentSectionIndex]
  const skill = (currentSection?.skill || 'LISTENING').toUpperCase()
  const totalSections = session?.sections?.length || 4
  const isLastSection = currentSectionIndex >= totalSections - 1

  const essayText = answers.essay || ''
  const essayWords = essayText.trim().split(/\s+/).filter(Boolean).length
  const essayParagraphs = essayText.trim()
    ? essayText.trim().split(/\n\s*\n/).filter(Boolean).length
    : 0
  const transcriptText = answers.transcript || ''

  // Build normalized question/task items for Bottom Navigator & Review Dialog
  const navItems = useMemo(() => {
    if (skill === 'LISTENING') {
      return SAMPLE_LISTENING.questions.map((q, idx) => ({
        id: q.id,
        index: idx,
        label: String(idx + 1),
        ariaLabel: `Câu ${idx + 1}`,
        answered: Boolean((answers[q.id] || '').trim()),
        flagged: Boolean(flaggedMap[q.id]),
        inputId: `listening-${q.id}`,
      }))
    }
    if (skill === 'READING') {
      return SAMPLE_READING.questions.map((q, idx) => ({
        id: q.id,
        index: idx,
        label: String(idx + 1),
        ariaLabel: `Câu ${idx + 1}`,
        answered: Boolean((answers[q.id] || '').trim()),
        flagged: Boolean(flaggedMap[q.id]),
        inputId: `reading-${q.id}`,
      }))
    }
    if (skill === 'WRITING') {
      return [
        {
          id: 'essay',
          index: 0,
          label: 'Task 2',
          ariaLabel: 'Writing Task 2',
          answered: essayWords > 0,
          flagged: Boolean(flaggedMap.essay),
          inputId: 'mock-writing-editor',
        },
      ]
    }
    return [
      {
        id: 'transcript',
        index: 0,
        label: 'Part 2',
        ariaLabel: 'Speaking Part 2',
        answered: Boolean(transcriptText.trim()),
        flagged: Boolean(flaggedMap.transcript),
        inputId: 'mock-speaking-transcript',
      },
    ]
  }, [skill, answers, flaggedMap, essayWords, transcriptText])

  const answeredCount = navItems.filter((item) => item.answered).length
  const answeredSummary =
    skill === 'WRITING'
      ? `${essayWords} / 250 từ`
      : `Đã trả lời ${answeredCount}/${navItems.length}`

  const jumpToQuestion = useCallback((idx, item) => {
    setActiveQuestionIndex(idx)
    setMobileTab('questions')
    setReviewOpen(false)
    requestAnimationFrame(() => {
      const cardEl = questionRefs.current[item?.id]
      if (cardEl && typeof cardEl.scrollIntoView === 'function') {
        cardEl.scrollIntoView({ behavior: 'auto', block: 'nearest' })
      }
      if (item?.inputId) {
        const inputEl = document.getElementById(item.inputId)
        if (inputEl && typeof inputEl.focus === 'function') {
          inputEl.focus({ preventScroll: true })
        }
      }
    })
  }, [])

  // Keyboard shortcuts: [ prev question, ] next question (outside inputs)
  useEffect(() => {
    function handleKeyDown(event) {
      if (reviewOpen || showBriefingModal || pendingTransition) return
      const tag = (event.target?.tagName || '').toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable) {
        return
      }
      if (event.key === '[' && activeQuestionIndex > 0) {
        event.preventDefault()
        const prevIdx = activeQuestionIndex - 1
        jumpToQuestion(prevIdx, navItems[prevIdx])
      } else if (event.key === ']' && activeQuestionIndex < navItems.length - 1) {
        event.preventDefault()
        const nextIdx = activeQuestionIndex + 1
        jumpToQuestion(nextIdx, navItems[nextIdx])
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeQuestionIndex, navItems, jumpToQuestion, reviewOpen, showBriefingModal, pendingTransition])

  // Audio playback helpers
  const speechAvailable = canUseSpeech()

  const handlePlayListeningAudio = () => {
    if (!speechAvailable) return
    const synth = window.speechSynthesis
    if (isSpeakingAudio) {
      synth.cancel()
      setIsSpeakingAudio(false)
      return
    }
    synth.cancel()
    const utterance = new window.SpeechSynthesisUtterance(SAMPLE_LISTENING.script.join(' '))
    utterance.lang = 'en-GB'
    utterance.rate = audioRate
    utterance.onend = () => setIsSpeakingAudio(false)
    utterance.onerror = () => setIsSpeakingAudio(false)
    setIsSpeakingAudio(true)
    synth.speak(utterance)
  }

  const handlePlayExaminerGreeting = () => {
    if (!speechAvailable) return
    const synth = window.speechSynthesis
    synth.cancel()
    const utterance = new window.SpeechSynthesisUtterance(
      'Good afternoon. Welcome to your IELTS Speaking Part 2 interview. You have one minute to prepare and two minutes to speak.'
    )
    utterance.lang = 'en-GB'
    synth.speak(utterance)
  }

  // Reading highlight handler
  const handlePassageMouseUp = (paraIndex) => {
    if (!highlightMode || typeof window === 'undefined') return
    const selection = window.getSelection?.()
    const selectedText = selection?.toString().trim()
    if (!selectedText || selectedText.length < 2) return
    const paraText = SAMPLE_READING.paragraphs[paraIndex] || ''
    if (!paraText.includes(selectedText)) return
    setHighlightsByPara((prev) => {
      const existing = prev[paraIndex] || []
      if (existing.includes(selectedText)) return prev
      return { ...prev, [paraIndex]: [...existing, selectedText] }
    })
    selection?.removeAllRanges?.()
  }

  const removeHighlight = (paraIndex, snippet) => {
    setHighlightsByPara((prev) => ({
      ...prev,
      [paraIndex]: (prev[paraIndex] || []).filter((item) => item !== snippet),
    }))
  }

  const totalHighlights = Object.values(highlightsByPara).reduce((sum, list) => sum + list.length, 0)

  // Loading state
  if (isLoading) {
    return (
      <div className="mock-exam-root">
        <div className="mock-scroll-screen">
          <div className="mock-state-center">
            <div className="mock-paper" style={{ padding: '2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem', maxWidth: '400px', width: '100%' }}>
              <div className="mock-spinner" aria-hidden="true" />
              <p className="mock-heading" style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>
                Đang kết nối phòng thi ảo...
              </p>
              <p className="mock-muted" style={{ margin: 0, fontSize: '0.84rem' }}>
                Đang đồng bộ phiên thi thử và cấu hình 4 kỹ năng IELTS.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Graceful backend-unavailable / auth error state (never blank)
  if (generalError && !session) {
    const needsLogin = /đăng nhập|401|unauthorized/i.test(generalError)
    const isNetworkIssue = /fetch|network|kết nối|502|503|504|failed/i.test(generalError)
    return (
      <div className="mock-exam-root">
        <div className="mock-scroll-screen">
          <div className="mock-state-center">
            <div
              className="mock-paper"
              role="alert"
              style={{
                padding: 'clamp(1.5rem, 3vw, 2.25rem)',
                maxWidth: '520px',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
              }}
            >
              <div>
                <span className="mock-eyebrow">Phòng thi thử toàn bài IELTS</span>
                <h2
                  className="mock-heading"
                  style={{
                    margin: '0.25rem 0 0',
                    fontSize: '1.45rem',
                    fontWeight: 700,
                    color: 'var(--exam-danger)',
                  }}
                >
                  {needsLogin ? 'Cần đăng nhập để bắt đầu thi thử' : 'Không thể bắt đầu bài thi'}
                </h2>
              </div>

              <div className="mock-instruction-box">
                <p style={{ fontWeight: 500 }}>{generalError}</p>
                {isNetworkIssue && (
                  <p className="mock-muted" style={{ marginTop: '0.35rem', fontSize: '0.82rem' }}>
                    Máy chủ phòng thi thử hiện tạm thời gián đoạn. Bạn có thể bấm Thử lại hoặc luyện trực tiếp trong Phòng thi từng kỹ năng.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'flex-end', paddingTop: '0.25rem' }}>
                <button
                  type="button"
                  className="mock-btn mock-btn-primary"
                  onClick={() => setReloadTick((tick) => tick + 1)}
                >
                  Thử lại
                </button>
                {needsLogin && (
                  <button
                    type="button"
                    className="mock-btn mock-btn-secondary"
                    onClick={() => navigate('/login')}
                  >
                    Đăng nhập ngay
                  </button>
                )}
                <Link to="/practice/exam" className="mock-btn mock-btn-secondary">
                  Thi từng kỹ năng
                </Link>
                <button
                  type="button"
                  className="mock-btn mock-btn-ghost"
                  onClick={() => navigate('/practice')}
                >
                  Quay lại danh mục
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Final result screen
  if (result) {
    return (
      <MockTestResult
        result={result}
        onRetake={handleRetake}
        onNavigateCatalog={() => navigate('/practice')}
        onReviewSection={(subId) => navigate(`/practice/results/${subId}`)}
      />
    )
  }

  // Pre-start briefing screen if session is explicitly not started yet OR ?briefing=1
  const shouldShowInitialBriefing =
    !briefingDismissed &&
    (wantBriefingParam ||
      session?.status === 'NOT_STARTED' ||
      session?.status === 'CREATED' ||
      session?.status === 'READY')

  if (shouldShowInitialBriefing) {
    return (
      <MockTestBriefing
        session={session}
        onStart={() => setBriefingDismissed(true)}
        onExit={() => navigate('/mock-tests')}
      />
    )
  }

  // Clean transition screen between sections (after review dialog confirmation)
  if (pendingTransition) {
    const nextIdx = pendingTransition.nextIndex
    const nextSection = session?.sections?.[nextIdx]
    return (
      <MockSectionTransition
        completedLabel={SKILL_VN[skill] || skill}
        nextSection={nextSection}
        nextIndex={nextIdx}
        totalSections={totalSections}
        onBack={() => setPendingTransition(null)}
        onContinue={handleNextSection}
      />
    )
  }

  const promptTabLabel =
    skill === 'LISTENING'
      ? 'Băng nghe & Hướng dẫn'
      : skill === 'READING'
      ? 'Đề bài'
      : skill === 'WRITING'
      ? 'Đề bài'
      : 'Thẻ chủ đề'

  const answerTabLabel =
    skill === 'WRITING'
      ? 'Bài viết'
      : skill === 'SPEAKING'
      ? 'Ghi âm & Ghi chú'
      : `Câu hỏi (${answeredCount}/${navItems.length})`

  const partLabel =
    skill === 'LISTENING'
      ? 'Part 1'
      : skill === 'READING'
      ? 'Passage 1'
      : skill === 'WRITING'
      ? 'Writing'
      : 'Speaking'

  const handleReviewConfirm = () => {
    setReviewOpen(false)
    if (isLastSection) {
      handleSubmitTest()
    } else {
      setPendingTransition({ nextIndex: currentSectionIndex + 1 })
    }
  }

  const bottomNavigator = (
    <MockBottomNavigator
      partLabel={partLabel}
      items={navItems}
      activeIndex={activeQuestionIndex}
      onSelectItem={jumpToQuestion}
      onPrev={() => {
        if (activeQuestionIndex > 0) {
          const prevIdx = activeQuestionIndex - 1
          jumpToQuestion(prevIdx, navItems[prevIdx])
        }
      }}
      onNext={() => {
        if (activeQuestionIndex < navItems.length - 1) {
          const nextIdx = activeQuestionIndex + 1
          jumpToQuestion(nextIdx, navItems[nextIdx])
        }
      }}
      onOpenReview={() => setReviewOpen(true)}
      isLastSection={isLastSection}
      disabled={session?.status === 'PAUSED'}
    />
  )

  return (
    <MockTestShell
      session={session}
      currentSectionIndex={currentSectionIndex}
      onSelectSection={selectSection}
      onPause={handlePause}
      onResume={handleResume}
      onNextSection={handleNextSection}
      onSubmitTest={handleSubmitTest}
      onOpenBriefing={() => setShowBriefingModal(true)}
      onExit={() => navigate('/mock-tests')}
      isSaving={isSaving}
      saveError={saveError}
      textScale={textScale}
      onChangeTextScale={setTextScale}
      answeredSummary={answeredSummary}
      bottomBar={bottomNavigator}
    >
      {generalError && (
        <div className="mock-inline-error" role="alert">
          <span>{generalError}</span>
          <button
            type="button"
            className="mock-tool-btn"
            onClick={() => setGeneralError(null)}
            aria-label="Đóng thông báo lỗi"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Mobile / Tablet (< 1024px) Tabs */}
      <div className="mock-mobile-tabs" role="tablist" aria-label="Chuyển đổi khung đề bài và câu hỏi">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'prompt'}
          className={`mock-mobile-tab ${mobileTab === 'prompt' ? 'is-active' : ''}`}
          onClick={() => setMobileTab('prompt')}
        >
          {promptTabLabel}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'questions'}
          className={`mock-mobile-tab ${mobileTab === 'questions' ? 'is-active' : ''}`}
          onClick={() => setMobileTab('questions')}
        >
          {answerTabLabel}
        </button>
      </div>

      {/* Main Two-Pane Exam Desk */}
      <div
        ref={splitContainerRef}
        className="mock-split-grid"
        style={{ '--mock-left-ratio': `${leftRatio}%` }}
      >
        {/* LEFT PANE: Source / Audio / Reading Passage / Writing Prompt / Speaking Cue Card */}
        <section
          aria-label={promptTabLabel}
          className={`mock-pane mock-pane-left ${mobileTab !== 'prompt' ? 'is-mobile-hidden' : ''}`}
        >
          {/* LISTENING LEFT PANE */}
          {skill === 'LISTENING' && (
            <>
              <div className="mock-pane-head">
                <div>
                  <span className="mock-eyebrow">Listening Part 1 · Audio Lab</span>
                  <h3 className="mock-pane-title" lang="en">{SAMPLE_LISTENING.title}</h3>
                </div>
                <span className="mock-ai-pill">
                  {Math.floor((currentSection?.timeLimitSeconds || 1800) / 60)} phút
                </span>
              </div>

              <div className="mock-instruction-box">
                <p className="mock-instruction-title">Part 1 · Questions 1–4</p>
                <p lang="en">
                  Listen to a conversation between a student and a library receptionist. Complete the notes below. Write{' '}
                  <strong>NO MORE THAN TWO WORDS AND/OR A NUMBER</strong> for each answer.
                </p>
              </div>

              <div className="mock-audio-dock" aria-label="Trình phát âm thanh bài nghe">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.9rem' }}>Trình phát băng nghe mô phỏng</strong>
                  <span className="mock-muted" style={{ fontSize: '0.78rem' }}>
                    {isSpeakingAudio ? 'Đang phát âm thanh...' : speechAvailable ? 'Sẵn sàng phát' : 'Trình duyệt không hỗ trợ đọc giọng nói'}
                  </span>
                </div>

                <div className="mock-audio-controls">
                  <button
                    type="button"
                    className="mock-btn mock-btn-primary mock-btn-sm"
                    onClick={handlePlayListeningAudio}
                    disabled={!speechAvailable}
                  >
                    {isSpeakingAudio ? '■ Dừng audio' : '▶ Phát audio mẫu'}
                  </button>

                  <div className="mock-speed-group" role="group" aria-label="Tốc độ phát">
                    {[0.85, 1, 1.15].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        className={`mock-speed-btn ${audioRate === rate ? 'is-active' : ''}`}
                        aria-pressed={audioRate === rate}
                        onClick={() => setAudioRate(rate)}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="mock-btn mock-btn-secondary mock-btn-sm"
                    onClick={() => setShowTranscript((v) => !v)}
                    aria-expanded={showTranscript}
                  >
                    {showTranscript ? 'Ẩn Transcript' : 'Xem Transcript hỗ trợ'}
                  </button>
                </div>

                {showTranscript && (
                  <div className="mock-transcript-box" lang="en">
                    <span className="mock-eyebrow">Audio Transcript (Tham khảo)</span>
                    {SAMPLE_LISTENING.script.map((line, idx) => (
                      <p key={idx}>{line}</p>
                    ))}
                  </div>
                )}
              </div>

              <p className="mock-muted" style={{ margin: 'auto 0 0', fontSize: '0.8rem' }}>
                Muốn luyện riêng một kỹ năng?{' '}
                <Link to="/practice/exam" style={{ color: 'var(--exam-accent)', fontWeight: 600 }}>
                  Chỉ thi một kỹ năng
                </Link>
              </p>
            </>
          )}

          {/* READING LEFT PANE */}
          {skill === 'READING' && (
            <>
              <div className="mock-pane-head">
                <div>
                  <span className="mock-eyebrow">Reading Passage 1 · Academic Text</span>
                  <h3 className="mock-pane-title" lang="en">{SAMPLE_READING.title}</h3>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`mock-tool-btn ${highlightMode ? 'is-active' : ''}`}
                    aria-pressed={highlightMode}
                    onClick={() => setHighlightMode((v) => !v)}
                    title="Bật chế độ bôi đen đoạn văn để đánh dấu"
                  >
                    {highlightMode ? 'Đang đánh dấu' : 'Đánh dấu'}
                  </button>
                  {totalHighlights > 0 && (
                    <button
                      type="button"
                      className="mock-tool-btn"
                      onClick={() => setHighlightsByPara({})}
                    >
                      Xóa ({totalHighlights})
                    </button>
                  )}
                </div>
              </div>

              {highlightMode && (
                <div className="mock-instruction-box">
                  <p>Bôi đen bất kỳ cụm từ nào trong bài đọc để đánh dấu. Bấm vào phần đã đánh dấu để gỡ bỏ.</p>
                </div>
              )}

              <article className="mock-passage-article" lang="en">
                {SAMPLE_READING.paragraphs.map((paragraph, idx) => (
                  <div
                    key={idx}
                    className="mock-passage-para"
                    onMouseUp={() => handlePassageMouseUp(idx)}
                  >
                    <span className="mock-para-letter" aria-hidden="true">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <p>
                      {renderParagraphWithHighlights(
                        paragraph,
                        highlightsByPara[idx],
                        (snippet) => removeHighlight(idx, snippet)
                      )}
                    </p>
                  </div>
                ))}
              </article>
            </>
          )}

          {/* WRITING LEFT PANE */}
          {skill === 'WRITING' && (
            <>
              <div className="mock-pane-head">
                <div>
                  <span className="mock-eyebrow">Writing Task 2 · Academic Essay</span>
                  <h3 className="mock-pane-title">Đề bài chính thức</h3>
                </div>
                <span className="mock-ai-pill">Tối thiểu {SAMPLE_WRITING_PROMPT.minimumWords} từ</span>
              </div>

              <div className="mock-instruction-box">
                <p className="mock-instruction-title">Writing Task 2 Instructions</p>
                <p>
                  You should spend about <strong>40 minutes</strong> on this task. Write at least{' '}
                  <strong>{SAMPLE_WRITING_PROMPT.minimumWords} words</strong>.
                </p>
              </div>

              <div
                className="mock-paper"
                style={{ padding: '1.15rem 1.25rem', background: 'var(--mock-surface-subtle)', boxShadow: 'none' }}
              >
                <p
                  lang="en"
                  style={{
                    margin: 0,
                    fontSize: 'calc(1.03rem * var(--exam-text-scale, 1))',
                    lineHeight: 1.72,
                    fontWeight: 500,
                  }}
                >
                  {SAMPLE_WRITING_PROMPT.prompt}
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span className="mock-eyebrow">Danh sách tự kiểm tra nhanh</span>
                <div className="mock-checklist">
                  {WRITING_CHECKLIST.map((item, idx) => (
                    <label key={idx} className="mock-check-item">
                      <input
                        type="checkbox"
                        checked={Boolean(writingChecks[idx])}
                        onChange={() =>
                          setWritingChecks((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                      />
                      <span>{item}</span>
                    </label>
                  ))}
                </div>
              </div>

              <p className="mock-muted" style={{ margin: 'auto 0 0', fontSize: '0.8rem' }}>
                {ESTIMATE_DISCLAIMER} (Ước lượng tham khảo)
              </p>
            </>
          )}

          {/* SPEAKING LEFT PANE */}
          {skill === 'SPEAKING' && (
            <>
              <div className="mock-pane-head">
                <div>
                  <span className="mock-eyebrow">Speaking Part 2 · Cue Card</span>
                  <h3 className="mock-pane-title">Chủ đề vấn đáp trực tiếp</h3>
                </div>
                <button
                  type="button"
                  className="mock-btn mock-btn-secondary mock-btn-sm"
                  onClick={handlePlayExaminerGreeting}
                  disabled={!speechAvailable}
                >
                  🔊 Lời chào giám khảo
                </button>
              </div>

              <div className="mock-instruction-box">
                <p className="mock-instruction-title">Part 2 Timing</p>
                <p>
                  Bạn có <strong>1 phút chuẩn bị</strong> và <strong>2 phút trình bày</strong> theo thẻ chủ đề dưới đây.
                </p>
              </div>

              <div
                className="mock-paper"
                style={{ padding: '1.15rem 1.25rem', background: 'var(--mock-surface-subtle)', boxShadow: 'none' }}
              >
                <p
                  lang="en"
                  style={{
                    margin: 0,
                    fontSize: 'calc(1.02rem * var(--exam-text-scale, 1))',
                    lineHeight: 1.7,
                    fontWeight: 500,
                  }}
                >
                  {SAMPLE_SPEAKING.prompt}
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.84rem' }}>
                <p className="mock-muted" style={{ margin: 0 }}>
                  <strong style={{ color: 'var(--exam-ink)' }}>Ghi âm &amp; Transcript:</strong> {SAMPLE_SPEAKING.sttNote}
                </p>
                <p className="mock-muted" style={{ margin: 0 }}>
                  <strong style={{ color: 'var(--exam-ink)' }}>Phát âm tham khảo:</strong> {SAMPLE_SPEAKING.pronunciationNote}
                </p>
              </div>
            </>
          )}
        </section>

        {/* DESKTOP SPLIT DIVIDER */}
        <div
          className="mock-split-divider"
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để thay đổi tỷ lệ khung đề bài và câu hỏi"
          aria-valuenow={leftRatio}
          aria-valuemin={34}
          aria-valuemax={66}
          tabIndex={0}
          onPointerDown={() => {
            draggingRef.current = true
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault()
              setLeftRatio((r) => Math.max(34, r - 4))
            } else if (e.key === 'ArrowRight') {
              e.preventDefault()
              setLeftRatio((r) => Math.min(66, r + 4))
            }
          }}
        />

        {/* RIGHT PANE: Active Section Questions / Essay Editor / Speaking Studio */}
        <section
          aria-label="Khu vực trả lời"
          className={`mock-pane mock-pane-right ${mobileTab !== 'questions' ? 'is-mobile-hidden' : ''}`}
        >
          <div className="mock-pane-head">
            <div>
              <span className="mock-eyebrow">
                Phần {currentSectionIndex + 1} / {totalSections}
              </span>
              <h2 className="mock-pane-title">{SKILL_TITLES[skill] || `IELTS ${skill} Section`}</h2>
            </div>
            <span className="mock-muted" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Thời lượng: {Math.floor((currentSection?.timeLimitSeconds || 1800) / 60)} phút
            </span>
          </div>

          {/* LISTENING QUESTIONS */}
          {skill === 'LISTENING' && (
            <>
              <div className="mock-instruction-box">
                <p className="mock-instruction-title">Phiếu trả lời Listening · Questions 1–4</p>
                <p>Điền câu trả lời ngắn chính xác theo thông tin nghe được. Tự động lưu sau khi nhập.</p>
              </div>

              <div className="mock-questions-list">
                {SAMPLE_LISTENING.questions.map((question, index) => {
                  const isActive = activeQuestionIndex === index
                  const isFlagged = Boolean(flaggedMap[question.id])
                  return (
                    <div
                      key={question.id}
                      ref={(el) => {
                        questionRefs.current[question.id] = el
                      }}
                      className={`mock-question-card ${isActive ? 'is-active' : ''}`}
                      onClick={() => setActiveQuestionIndex(index)}
                    >
                      <div className="mock-question-head">
                        <label className="mock-question-label" htmlFor={`listening-${question.id}`}>
                          <span className="mock-q-num">{index + 1}</span>
                          <span lang="en">{question.prompt}</span>
                        </label>
                        <button
                          type="button"
                          className={`mock-flag-btn ${isFlagged ? 'is-flagged' : ''}`}
                          aria-pressed={isFlagged}
                          aria-label={`Đánh dấu xem lại câu ${index + 1}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFlag(question.id)
                          }}
                        >
                          ⚑
                        </button>
                      </div>

                      <input
                        id={`listening-${question.id}`}
                        type="text"
                        value={answers[question.id] || ''}
                        onFocus={() => setActiveQuestionIndex(index)}
                        onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                        placeholder="Nhập câu trả lời..."
                        className="mock-input"
                      />
                    </div>
                  )
                })}
              </div>

              <PracticeScoreAction
                onScore={() => handleScorePractice('LISTENING')}
                score={practiceScore}
                error={practiceScoreError}
              />
            </>
          )}

          {/* READING QUESTIONS */}
          {skill === 'READING' && (
            <>
              <div className="mock-instruction-box">
                <p className="mock-instruction-title">Questions 1–4 · TRUE / FALSE / NOT GIVEN</p>
                <p lang="en">
                  Do the following statements agree with the information given in Reading Passage 1? Choose{' '}
                  <strong>TRUE</strong>, <strong>FALSE</strong>, or <strong>NOT GIVEN</strong>.
                </p>
              </div>

              <div className="mock-questions-list">
                {SAMPLE_READING.questions.map((question, index) => {
                  const currentVal = answers[question.id] || ''
                  const isActive = activeQuestionIndex === index
                  const isFlagged = Boolean(flaggedMap[question.id])
                  const options = ['TRUE', 'FALSE', 'NOT GIVEN']

                  return (
                    <div
                      key={question.id}
                      ref={(el) => {
                        questionRefs.current[question.id] = el
                      }}
                      className={`mock-question-card ${isActive ? 'is-active' : ''}`}
                      onClick={() => setActiveQuestionIndex(index)}
                    >
                      <div className="mock-question-head">
                        <label className="mock-question-label" htmlFor={`reading-${question.id}`}>
                          <span className="mock-q-num">{index + 1}</span>
                          <span lang="en">{question.prompt}</span>
                        </label>
                        <button
                          type="button"
                          className={`mock-flag-btn ${isFlagged ? 'is-flagged' : ''}`}
                          aria-pressed={isFlagged}
                          aria-label={`Đánh dấu xem lại câu ${index + 1}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFlag(question.id)
                          }}
                        >
                          ⚑
                        </button>
                      </div>

                      <div className="mock-option-row" role="radiogroup" aria-label={`Lựa chọn cho câu ${index + 1}`}>
                        {options.map((opt, optIdx) => {
                          const selected = currentVal.toUpperCase() === opt
                          return (
                            <button
                              key={opt}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => {
                                setActiveQuestionIndex(index)
                                handleAnswerChange(question.id, opt)
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                                  e.preventDefault()
                                  const nextOpt = options[(optIdx + 1) % options.length]
                                  handleAnswerChange(question.id, nextOpt)
                                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                                  e.preventDefault()
                                  const prevOpt = options[(optIdx - 1 + options.length) % options.length]
                                  handleAnswerChange(question.id, prevOpt)
                                }
                              }}
                              className={`mock-option-pill ${selected ? 'is-selected' : ''}`}
                            >
                              {opt}
                            </button>
                          )
                        })}
                      </div>

                      <input
                        id={`reading-${question.id}`}
                        type="text"
                        value={currentVal}
                        onFocus={() => setActiveQuestionIndex(index)}
                        onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                        placeholder="Câu trả lời..."
                        className="mock-input"
                      />
                    </div>
                  )
                })}
              </div>

              <PracticeScoreAction
                onScore={() => handleScorePractice('READING')}
                score={practiceScore}
                error={practiceScoreError}
              />
            </>
          )}

          {/* WRITING EDITOR */}
          {skill === 'WRITING' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', flex: '1 1 auto' }}>
              <div className="mock-writing-stats">
                <span style={{ fontWeight: 600, color: 'var(--exam-ink)' }}>Bài làm Academic Task 2</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                  <span>
                    Số đoạn: <strong style={{ color: 'var(--exam-ink)' }}>{essayParagraphs}</strong>
                  </span>
                  <span>
                    Số từ:{' '}
                    <strong
                      style={{
                        color: essayWords >= 250 ? 'var(--exam-success)' : 'var(--exam-accent)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {essayWords}
                    </strong>{' '}
                    / 250 từ
                  </span>
                  {essayWords >= 250 && (
                    <span style={{ color: 'var(--exam-success)', fontWeight: 700 }}>✓ Đạt chuẩn</span>
                  )}
                </div>
              </div>

              <div className="mock-progress-track" aria-hidden="true">
                <div
                  className={`mock-progress-fill ${essayWords >= 250 ? 'is-met' : ''}`}
                  style={{ width: `${Math.min(100, (essayWords / 250) * 100)}%` }}
                />
              </div>

              <label htmlFor="mock-writing-editor" className="sr-only">
                Soạn thảo bài viết IELTS Writing Task 2
              </label>
              <textarea
                id="mock-writing-editor"
                rows={14}
                value={essayText}
                onChange={(e) => handleAnswerChange('essay', e.target.value)}
                placeholder="Viết bài luận của bạn tại đây (tối thiểu 250 từ)..."
                className="mock-textarea"
                style={{ flex: '1 1 auto' }}
              />
            </div>
          )}

          {/* SPEAKING STUDIO + TRANSCRIPT */}
          {skill === 'SPEAKING' && (
            <div className="mock-speaking-host" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <SpeakingStudio
                question={{
                  id: 'mock-speaking-p2',
                  part: 'PART_2',
                  prompt: SAMPLE_SPEAKING.prompt,
                }}
                format="Part 2 · Cue Card"
                isLast
                onAssessed={(assessed) => {
                  if (assessed?.transcript) {
                    handleAnswerChange('transcript', assessed.transcript)
                  }
                }}
              />

              <label htmlFor="mock-speaking-transcript" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <span className="mock-eyebrow">Transcript luyện tập / Ghi chú trả lời</span>
                <textarea
                  id="mock-speaking-transcript"
                  rows={5}
                  value={transcriptText}
                  onChange={(e) => handleAnswerChange('transcript', e.target.value)}
                  placeholder="Transcript từ micro sẽ tự điền tại đây, hoặc bạn có thể tự nhập/chỉnh sửa..."
                  className="mock-textarea"
                  style={{ minHeight: '130px' }}
                />
              </label>
            </div>
          )}

          {/* Section Bottom Quick Action Footer (preserves direct flow actions) */}
          <div className="mock-section-footer">
            <span className="mock-muted" style={{ fontSize: '0.78rem' }}>
              Câu trả lời được tự động lưu liên tục.
            </span>
            {!isLastSection ? (
              <button
                type="button"
                className="mock-btn mock-btn-secondary mock-btn-sm"
                onClick={handleNextSection}
              >
                Hoàn thành phần này &amp; Chuyển tiếp →
              </button>
            ) : (
              <button
                type="button"
                className="mock-btn mock-btn-primary mock-btn-sm"
                onClick={handleSubmitTest}
              >
                Hoàn tất &amp; Nộp toàn bộ Mock Test
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Review Before Section Submit / Full Submit Dialog */}
      <MockReviewDialog
        open={reviewOpen}
        sectionLabel={SKILL_VN[skill] || skill}
        isLastSection={isLastSection}
        items={navItems}
        summaryText={
          skill === 'WRITING'
            ? `Bài viết hiện tại có ${essayWords} từ (yêu cầu tối thiểu 250 từ).`
            : `Kiểm tra nhanh trạng thái câu trả lời trước khi ${isLastSection ? 'nộp toàn bộ bài thi' : 'chuyển sang phần tiếp theo'}.`
        }
        onJumpTo={jumpToQuestion}
        onCancel={() => setReviewOpen(false)}
        onConfirm={handleReviewConfirm}
      />

      {/* Briefing Modal when opened from topbar */}
      {showBriefingModal && (
        <MockTestBriefing
          session={session}
          isModal
          isAlreadyInProgress
          onStart={() => setShowBriefingModal(false)}
          onExit={() => navigate('/mock-tests')}
        />
      )}
    </MockTestShell>
  )
}

function PracticeScoreAction({ onScore, score, error }) {
  return (
    <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--exam-line)', display: 'flex', flexDirection: 'column', gap: '0.45rem', alignItems: 'flex-start' }}>
      <button type="button" className="mock-btn mock-btn-secondary mock-btn-sm" onClick={onScore}>
        Chấm phần luyện tập
      </button>
      {error ? (
        <p role="alert" style={{ margin: 0, fontSize: '0.8rem', color: 'var(--exam-danger)' }}>
          {error}
        </p>
      ) : null}
      {score ? (
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--exam-accent)', fontWeight: 600 }}>
          Đúng {score.correct}/{score.total}. {score.note}
        </p>
      ) : null}
    </div>
  )
}
