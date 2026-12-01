import React, { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import MockTestShell from '../components/mock/MockTestShell'
import MockTestResult from '../components/mock/MockTestResult'
import GlassCard from '../components/common/GlassCard'
import Button from '../components/common/Button'
import ExamHall from '../components/exam-hall/ExamHall'
import SpeakingStudio from '../components/speaking/SpeakingStudio'
import { SAMPLE_LISTENING, SAMPLE_READING, SAMPLE_SPEAKING } from '../features/exam-hall/examHallContract'
import { scoreSamplePractice } from '../services/researchApi'
import {
  startOrResumeMockSession,
  getMockSession,
  executeMockCommand,
  autosaveMockSectionDraft,
  getMockTestResult,
} from '../services/mockTestApi'

export default function MockTestPage() {
  const { sessionId: routeSessionId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const [session, setSession] = useState(null)
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [result, setResult] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [generalError, setGeneralError] = useState(null)
  const [practiceScore, setPracticeScore] = useState(null)
  const [practiceScoreError, setPracticeScoreError] = useState(null)

  const revisionRef = useRef(0)
  const answersRef = useRef({})
  const sectionIndexRef = useRef(0)
  answersRef.current = answers
  sectionIndexRef.current = currentSectionIndex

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
          sess = await startOrResumeMockSession({ mockTestId: searchParams.get('mockTestId') || undefined })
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
        setGeneralError(err.message || 'Không thể tải phiên thi thử.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    initSession()
    return () => {
      isMounted = false
    }
  }, [routeSessionId, searchParams])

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
      setSaveError(err.message || 'Lỗi lưu bản nháp')
    } finally {
      setIsSaving(false)
    }
  }, [session, currentSectionIndex])

  const handleAnswerChange = (questionKey, value) => {
    setAnswers((prev) => {
      const next = { ...prev, [questionKey]: value }
      return next
    })
  }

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
  }, [currentSectionIndex])

  const selectSection = (index) => {
    setCurrentSectionIndex(index)
    setAnswers({})
    setPracticeScore(null)
    setPracticeScoreError(null)
  }

  const handleScorePractice = async (skillName) => {
    const sectionAtRequest = sectionIndexRef.current
    setPracticeScoreError(null)
    try {
      const result = await scoreSamplePractice(skillName, answersRef.current)
      if (sectionIndexRef.current !== sectionAtRequest) return
      setPracticeScore(result)
    } catch (err) {
      if (sectionIndexRef.current !== sectionAtRequest) return
      setPracticeScore(null)
      setPracticeScoreError(err.message || 'Không chấm được phần luyện tập.')
    }
  }

  const handlePause = async () => {
    if (!session) return
    try {
      const updated = await executeMockCommand(session.id, 'PAUSE')
      setSession(updated)
    } catch (err) {
      setGeneralError(err.message)
    }
  }

  const handleResume = async () => {
    if (!session) return
    try {
      const updated = await executeMockCommand(session.id, 'RESUME')
      setSession(updated)
    } catch (err) {
      setGeneralError(err.message)
    }
  }

  const handleNextSection = async () => {
    if (!session) return
    try {
      await triggerAutosave()
      await executeMockCommand(session.id, 'NEXT_SECTION')
      const nextIndex = currentSectionIndex + 1
      if (session.sections && nextIndex < session.sections.length) {
        setCurrentSectionIndex(nextIndex)
        setAnswers({})
      }
    } catch (err) {
      setGeneralError(err.message)
    }
  }

  const handleSubmitTest = async () => {
    if (!session) return
    try {
      await triggerAutosave()
      const updated = await executeMockCommand(session.id, 'SUBMIT')
      setSession(updated)
      const res = await getMockTestResult(session.id)
      setResult(res)
    } catch (err) {
      setGeneralError(err.message)
    }
  }

  const handleRetake = async () => {
    try {
      const newSess = await startOrResumeMockSession()
      setSession(newSess)
      setResult(null)
      setCurrentSectionIndex(0)
      setAnswers({})
      navigate(`/practice/mock-test/${newSess.id}`)
    } catch (err) {
      setGeneralError(err.message)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background,#060b16)] p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[var(--gold,#cfae67)] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-serif text-[var(--text-secondary,#b7c0cf)]">Đang kết nối phòng thi ảo...</p>
        </div>
      </div>
    )
  }

  if (generalError && !session) {
    const needsLogin = /đăng nhập|401|unauthorized/i.test(generalError)
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background,#060b16)] p-4">
        <GlassCard className="p-8 max-w-md w-full text-center space-y-4 border-red-500/40 bg-[var(--surface,#0c1424)]">
          <h2 className="font-serif text-xl font-bold text-red-400">
            {needsLogin ? 'Cần đăng nhập để bắt đầu thi thử' : 'Không thể bắt đầu bài thi'}
          </h2>
          <p className="text-sm text-[var(--text-secondary,#b7c0cf)]">{generalError}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {needsLogin ? (
              <Button variant="primary" onClick={() => navigate('/login')}>
                Đăng nhập ngay
              </Button>
            ) : null}
            <Button variant={needsLogin ? 'secondary' : 'primary'} onClick={() => navigate('/practice')}>
              Quay lại danh mục
            </Button>
          </div>
        </GlassCard>
      </div>
    )
  }

  if (result) {
    return (
      <div className="min-h-screen bg-[var(--background,#060b16)] py-8">
        <MockTestResult
          result={result}
          onRetake={handleRetake}
          onNavigateCatalog={() => navigate('/practice')}
          onReviewSection={(subId) => navigate(`/practice/results/${subId}`)}
        />
      </div>
    )
  }

  const currentSection = session?.sections?.[currentSectionIndex]
  const skill = (currentSection?.skill || 'READING').toUpperCase()
  const essayWords = (answers['essay'] || '').trim().split(/\s+/).filter(Boolean).length

  return (
    <MockTestShell
      session={session}
      currentSectionIndex={currentSectionIndex}
      onSelectSection={selectSection}
      onPause={handlePause}
      onResume={handleResume}
      onNextSection={handleNextSection}
      onSubmitTest={handleSubmitTest}
      isSaving={isSaving}
      saveError={saveError}
    >
      <div className="space-y-6">
        {generalError && (
          <div className="p-3.5 bg-red-500/15 border border-red-500/40 rounded-xl text-sm text-red-300">
            {generalError}
          </div>
        )}

        {/* Dedicated Virtual Exam Hall Wrapper */}
        <p className="text-sm">
          <Link to="/practice/exam">Chỉ thi một kỹ năng</Link>
        </p>
        <ExamHall
          skill={skill}
          sectionIndex={currentSectionIndex}
          sectionCount={session?.sections?.length || 4}
          onSelectStation={selectSection}
        >
          {/* Active Room Workspace */}
          <div className="bg-[var(--surface,#0c1424)] border border-[rgba(229,201,130,0.2)] rounded-2xl p-5 sm:p-6 shadow-xl min-h-[500px] flex flex-col justify-between text-[var(--text,#f5f7fa)]">
            <div>
              {/* Room Top Header Bar */}
              <div className="flex items-center justify-between border-b border-[var(--border,rgba(229,201,130,0.18))] pb-4 mb-6 flex-wrap gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold,#cfae67)]">
                    Phần {currentSectionIndex + 1} / {session?.sections?.length || 4}
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-[var(--text,#f5f7fa)] mt-0.5">
                    {skill === 'LISTENING' && 'IELTS Listening Section'}
                    {skill === 'READING' && 'IELTS Reading Section'}
                    {skill === 'WRITING' && 'IELTS Writing Section'}
                    {skill === 'SPEAKING' && 'IELTS Speaking Section'}
                  </h2>
                </div>
                <div className="text-right text-xs text-[var(--text-muted,#929cad)]">
                  <span>Thời lượng phần thi: </span>
                  <span className="font-semibold text-[var(--gold-light,#e5c982)]">
                    {Math.floor((currentSection?.timeLimitSeconds || 1800) / 60)} phút
                  </span>
                </div>
              </div>

              {/* ROOM 1: LISTENING QUESTIONS WORKSPACE */}
              {skill === 'LISTENING' && (
                <div className="space-y-5">
                  <div className="p-4 bg-[var(--surface-alt,#101b30)] border border-[rgba(229,201,130,0.18)] rounded-xl flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[rgba(207,174,103,0.15)] text-[var(--gold-light,#e5c982)] flex items-center justify-center shrink-0 border border-[rgba(229,201,130,0.3)]">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-medium text-sm text-[var(--text,#f5f7fa)]">Phiếu trả lời bài thi Nghe (Listening Answer Sheet)</h4>
                      <p className="text-xs text-[var(--text-secondary,#b7c0cf)]">Đọc lời thoại trên màn hình và điền câu trả lời ngắn. Đây không phải file ghi âm của kỳ thi.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {SAMPLE_LISTENING.questions.map((question, index) => (
                      <div key={question.id} className="space-y-1.5 p-3 rounded-xl bg-[var(--surface-alt,#101b30)]/50 border border-[rgba(229,201,130,0.12)]">
                        <label className="text-xs font-medium text-[var(--text-secondary,#b7c0cf)] block" htmlFor={`listening-${question.id}`}>
                          <strong className="text-[var(--gold-light,#e5c982)]">Câu hỏi {index + 1}:</strong> {question.prompt}
                        </label>
                        <input
                          id={`listening-${question.id}`}
                          type="text"
                          value={answers[question.id] || ''}
                          onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                          placeholder="Nhập câu trả lời..."
                          className="w-full px-3 py-2 text-sm rounded-lg border border-[rgba(229,201,130,0.22)] bg-[var(--surface-alt,#101b30)] text-[var(--text,#f5f7fa)] placeholder-[var(--text-muted,#929cad)] focus:ring-2 focus:ring-[var(--gold,#cfae67)] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  <PracticeScoreAction
                    onScore={() => handleScorePractice('LISTENING')}
                    score={practiceScore}
                    error={practiceScoreError}
                  />
                </div>
              )}

              {/* ROOM 2: READING QUESTIONS WORKSPACE */}
              {skill === 'READING' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-1">
                    <h4 className="font-medium text-sm text-[var(--gold-light,#e5c982)]">
                      Câu hỏi theo đoạn đọc trên bàn
                    </h4>
                    <span className="text-xs text-[var(--text-muted,#929cad)]">
                      Dạng bài: TRUE / FALSE / NOT GIVEN
                    </span>
                  </div>

                  <div className="space-y-3.5">
                    {SAMPLE_READING.questions.map((question, index) => {
                      const currentVal = answers[question.id] || ''
                      return (
                        <div key={question.id} className="space-y-2 p-3.5 rounded-xl bg-[var(--surface-alt,#101b30)]/50 border border-[rgba(229,201,130,0.15)]">
                          <label className="text-xs sm:text-sm font-medium text-[var(--text,#f5f7fa)] block" htmlFor={`reading-${question.id}`}>
                            <span className="text-[var(--gold,#cfae67)] font-bold mr-1">Câu hỏi {index + 1}:</span> {question.prompt}
                          </label>

                          {/* Quick selection pills for TRUE / FALSE / NOT GIVEN */}
                          <div className="flex items-center gap-2 pt-1">
                            {['TRUE', 'FALSE', 'NOT GIVEN'].map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleAnswerChange(question.id, opt)}
                                className={`px-2.5 py-1 rounded text-xs font-semibold border transition-all ${
                                  currentVal.toUpperCase() === opt
                                    ? 'bg-[var(--gold,#cfae67)] text-[#071426] border-[var(--gold)] font-bold shadow-sm'
                                    : 'bg-[var(--surface-alt,#101b30)] text-[var(--text-secondary,#b7c0cf)] border-[rgba(229,201,130,0.18)] hover:border-[var(--gold)]/50'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>

                          <input
                            id={`reading-${question.id}`}
                            type="text"
                            value={answers[question.id] || ''}
                            onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                            placeholder="Câu trả lời..."
                            className="w-full px-3 py-2 text-sm rounded-lg border border-[rgba(229,201,130,0.22)] bg-[var(--surface-alt,#101b30)] text-[var(--text,#f5f7fa)] placeholder-[var(--text-muted,#929cad)] focus:ring-2 focus:ring-[var(--gold,#cfae67)] focus:outline-none"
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
                </div>
              )}

              {/* ROOM 3: WRITING ESSAY WORKSPACE */}
              {skill === 'WRITING' && (
                <div className="space-y-4">
                  <div className="p-4 bg-[rgba(207,174,103,0.1)] rounded-xl border border-[rgba(229,201,130,0.25)] text-sm space-y-1">
                    <h4 className="font-serif font-bold text-[var(--gold-light,#e5c982)]">
                      Writing Task Prompt:
                    </h4>
                    <p className="text-[var(--text-secondary,#b7c0cf)] leading-relaxed" lang="en">
                      Some people believe that university education should focus on graduate employability, while others argue it should focus on academic theory. Discuss both views and give your opinion.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs text-[var(--text-muted,#929cad)]">
                      <span className="font-medium text-[var(--text-secondary,#b7c0cf)]">Soạn thảo bài viết:</span>
                      <div className="flex items-center gap-2">
                        <span>
                          Số từ:{' '}
                          <span className={`font-bold font-mono ${essayWords >= 250 ? 'text-emerald-400' : 'text-[var(--gold-light,#e5c982)]'}`}>
                            {essayWords}
                          </span>{' '}
                          / 250 từ
                        </span>
                        {essayWords >= 250 && (
                          <span className="text-emerald-400 font-bold text-[11px]">✓ Đạt chuẩn</span>
                        )}
                      </div>
                    </div>

                    {/* Word target progress bar */}
                    <div className="w-full h-1.5 bg-[#071426] rounded-full overflow-hidden border border-[rgba(229,201,130,0.15)]">
                      <div
                        className="h-full bg-gradient-to-r from-[var(--gold,#cfae67)] to-emerald-400 transition-all duration-300"
                        style={{ width: `${Math.min(100, (essayWords / 250) * 100)}%` }}
                      />
                    </div>

                    <textarea
                      rows={14}
                      value={answers['essay'] || ''}
                      onChange={(e) => handleAnswerChange('essay', e.target.value)}
                      placeholder="Viết bài luận của bạn tại đây (tối thiểu 250 từ)..."
                      className="w-full p-4 text-sm font-sans rounded-xl border border-[rgba(229,201,130,0.25)] bg-[var(--surface-alt,#101b30)] text-[var(--text,#f5f7fa)] placeholder-[var(--text-muted,#929cad)] focus:ring-2 focus:ring-[var(--gold,#cfae67)] focus:outline-none resize-y leading-relaxed"
                    />
                  </div>
                </div>
              )}

              {/* ROOM 4: SPEAKING RECORDING & TRANSCRIPT WORKSPACE */}
              {skill === 'SPEAKING' && (
                <div className="space-y-5 py-2">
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

                  <div className="space-y-3 text-left">
                    <div className="p-3 rounded-lg bg-[var(--surface-alt,#101b30)] border border-[rgba(229,201,130,0.15)] text-xs text-[var(--text-secondary,#b7c0cf)]">
                      💡 {SAMPLE_SPEAKING.sttNote} Bạn cũng có thể chỉnh sửa trực tiếp transcript hoặc ghi chú ý tưởng bên dưới để lưu bài thi.
                    </div>

                    <label className="block space-y-1.5" htmlFor="mock-speaking-transcript">
                      <span className="text-xs font-semibold text-[var(--gold-light,#e5c982)]">
                        Transcript luyện tập / Ghi chú trả lời
                      </span>
                      <textarea
                        id="mock-speaking-transcript"
                        rows={6}
                        value={answers['transcript'] || ''}
                        onChange={(e) => handleAnswerChange('transcript', e.target.value)}
                        placeholder="Transcript từ micro sẽ tự điền tại đây, hoặc bạn có thể tự nhập/chỉnh sửa..."
                        className="w-full p-4 text-sm font-sans rounded-xl border border-[rgba(229,201,130,0.25)] bg-[var(--surface-alt,#101b30)] text-[var(--text,#f5f7fa)] placeholder-[var(--text-muted,#929cad)] focus:ring-2 focus:ring-[var(--gold,#cfae67)] focus:outline-none resize-y leading-relaxed"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Room Bottom Action Controls */}
            <div className="pt-5 border-t border-[var(--border,rgba(229,201,130,0.18))] flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-6">
              <span className="text-xs text-[var(--text-muted,#929cad)]">
                * Câu trả lời được tự động lưu liên tục sau mỗi thao tác.
              </span>
              <div className="flex items-center gap-3">
                {currentSectionIndex < (session?.sections?.length || 4) - 1 ? (
                  <Button variant="primary" size="md" onClick={handleNextSection}>
                    Hoàn thành phần này & Chuyển tiếp →
                  </Button>
                ) : (
                  <Button variant="primary" size="md" onClick={handleSubmitTest}>
                    Hoàn tất & Nộp toàn bộ Mock Test
                  </Button>
                )}
              </div>
            </div>
          </div>
        </ExamHall>
      </div>
    </MockTestShell>
  )
}

function PracticeScoreAction({ onScore, score, error }) {
  return (
    <div className="space-y-2 pt-3 border-t border-[rgba(229,201,130,0.12)]">
      <Button variant="secondary" size="sm" onClick={onScore}>
        Chấm phần luyện tập
      </Button>
      {error ? <p className="text-xs text-red-400">{error}</p> : null}
      {score ? (
        <p className="text-sm text-[var(--gold-light,#e5c982)] font-medium">
          Đúng {score.correct}/{score.total}. {score.note}
        </p>
      ) : null}
    </div>
  )
}
