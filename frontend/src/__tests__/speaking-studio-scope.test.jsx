import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'

vi.mock('../features/speaking/speakingAssessmentApi', () => ({
  assessSpeaking: vi.fn(),
}))

import SpeakingStudio, { speakingPart } from '../components/speaking/SpeakingStudio'
import { assessSpeaking } from '../features/speaking/speakingAssessmentApi'

const PART_1 = { id: 'speaking-p1-01', part: 'PART_1', promptId: 'speaking-p1-01', prompt: 'Do you enjoy reading in your free time?' }
const PART_2 = {
  id: 'speaking-p2-01',
  part: 'PART_2',
  promptId: 'speaking-p2-01',
  prompt: 'Describe a place where you like to study. You should say: where it is, how often you go there, what makes it suitable, and explain why you focus better there.',
}
const PART_3 = { id: 'speaking-p3-01', part: 'PART_3', promptId: 'speaking-p3-01', prompt: 'How can cities support lifelong learning?' }

function installMedia({ deny = false, emitStop = true } = {}) {
  const stopTrack = vi.fn()
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: deny
        ? vi.fn().mockRejectedValue(new Error('denied'))
        : vi.fn().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] }),
    },
  })
  class MediaRecorder {
    constructor() {
      this.state = 'inactive'
      this.mimeType = 'audio/webm'
    }

    start() {
      this.state = 'recording'
    }

    stop() {
      this.state = 'inactive'
      if (!emitStop) return
      this.ondataavailable?.({ data: { size: 8 } })
      this.onstop?.()
    }
  }
  vi.stubGlobal('MediaRecorder', MediaRecorder)
  if (typeof URL.createObjectURL !== 'function') URL.createObjectURL = () => 'blob:speaking'
  if (typeof URL.revokeObjectURL !== 'function') URL.revokeObjectURL = () => {}
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:speaking')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  return { stopTrack }
}

async function recordAndStop() {
  fireEvent.click(screen.getByRole('button', { name: 'Ghi âm' }))
  expect(await screen.findByRole('button', { name: 'Dừng ghi âm' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Dừng ghi âm' }))
  expect(await screen.findByRole('button', { name: 'Nộp lượt nói' })).toBeInTheDocument()
}

describe('speaking studio scope', () => {
  beforeEach(() => {
    assessSpeaking.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  test('infers the IELTS part from the prompt when the question has no part', () => {
    expect(speakingPart({ part: 'PART_3', prompt: 'Describe anything' })).toBe('PART_3')
    expect(speakingPart({ prompt: 'Describe a quiet library' })).toBe('PART_2')
    expect(speakingPart({ prompt: 'Why should cities discuss learning?' }, 'Part 3 discussion')).toBe('PART_3')
    expect(speakingPart({ prompt: 'Do you like tea?' })).toBe('PART_1')
  })

  test('part 1 starts on the speaking clock and part 3 allows a longer turn', () => {
    const { rerender } = render(<SpeakingStudio question={PART_1} isLast />)
    expect(screen.getByRole('timer', { name: 'Đang nói' })).toHaveTextContent('00:45')
    expect(screen.getByRole('button', { name: 'Ghi âm' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Bắt đầu 1 phút chuẩn bị' })).not.toBeInTheDocument()

    rerender(<SpeakingStudio question={PART_3} isLast />)
    expect(screen.getByRole('heading', { name: PART_3.prompt })).toBeInTheDocument()
    expect(screen.getByRole('timer', { name: 'Đang nói' })).toHaveTextContent('01:00')
  })

  test('part 2 shows the cue card, one minute of preparation, and a way to skip it', () => {
    render(<SpeakingStudio question={PART_2} isLast />)

    expect(screen.getByRole('heading', { name: 'Describe a place where you like to study.' })).toBeInTheDocument()
    expect(screen.getByText('You should say:')).toBeInTheDocument()
    expect(screen.getByText('Where it is')).toBeInTheDocument()
    expect(screen.getByText('Explain why you focus better there')).toBeInTheDocument()
    expect(screen.getByRole('timer', { name: 'Chuẩn bị' })).toHaveTextContent('01:00')
    expect(screen.queryByRole('button', { name: 'Ghi âm' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu 1 phút chuẩn bị' }))
    expect(screen.getByRole('button', { name: 'Ghi âm ngay' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Hủy chuẩn bị' }))
    expect(screen.getByRole('button', { name: 'Bắt đầu 1 phút chuẩn bị' })).toBeInTheDocument()
    expect(screen.getByRole('timer', { name: 'Chuẩn bị' })).toHaveTextContent('01:00')
  })

  test('preparation expiry hands the turn to the two minute speaking clock', async () => {
    vi.useFakeTimers()
    render(<SpeakingStudio question={PART_2} isLast />)
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu 1 phút chuẩn bị' }))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000)
    })

    expect(screen.getByRole('timer', { name: 'Đang nói' })).toHaveTextContent('02:00')
    expect(screen.getByRole('button', { name: 'Ghi âm' })).toBeInTheDocument()
  })

  test('a denied microphone stays on the speaking turn and explains how to retry', async () => {
    installMedia({ deny: true })
    render(<SpeakingStudio question={PART_1} isLast />)

    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Không mở được micro')
    expect(screen.getByRole('button', { name: 'Ghi âm' })).toBeInTheDocument()
    expect(screen.getByRole('timer', { name: 'Đang nói' })).toHaveTextContent('00:45')
    expect(screen.queryByRole('button', { name: 'Nộp lượt nói' })).not.toBeInTheDocument()
  })

  test('the speaking clock stays full until the microphone is actually recording', async () => {
    vi.useFakeTimers()
    let allowMic
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(() => new Promise((resolve) => {
          allowMic = () => resolve({ getTracks: () => [{ stop: vi.fn() }] })
        })),
      },
    })
    class MediaRecorder {
      constructor() {
        this.state = 'inactive'
        this.mimeType = 'audio/webm'
      }

      start() { this.state = 'recording' }

      stop() { this.state = 'inactive' }
    }
    vi.stubGlobal('MediaRecorder', MediaRecorder)
    render(<SpeakingStudio question={PART_1} isLast />)

    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(8_000)
    })
    expect(screen.getByRole('timer', { name: 'Đang nói' })).toHaveTextContent('00:45')
    expect(screen.queryByRole('button', { name: 'Dừng ghi âm' })).not.toBeInTheDocument()

    await act(async () => {
      allowMic()
      await Promise.resolve()
    })
    expect(screen.getByRole('button', { name: 'Dừng ghi âm' })).toBeInTheDocument()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expect(screen.getByRole('timer', { name: 'Đang nói' })).toHaveTextContent('00:44')
  })

  test('submitting before a recording exists asks the learner to record first', async () => {
    installMedia({ emitStop: false })
    render(<SpeakingStudio question={PART_1} isLast />)
    await recordAndStop()

    fireEvent.click(screen.getByRole('button', { name: 'Nộp lượt nói' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Hãy ghi âm trước khi nộp bài nói.')
    expect(assessSpeaking).not.toHaveBeenCalled()
  })

  test('the speaking clock stops the recorder when the turn ends', async () => {
    vi.useFakeTimers()
    installMedia()
    render(<SpeakingStudio question={PART_1} isLast />)
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm' }))
    await act(async () => {
      await Promise.resolve()
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000)
    })

    expect(screen.getByRole('button', { name: 'Nộp lượt nói' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nghe lại bản ghi âm')).toBeInTheDocument()
  })

  test('a heard answer shows the local estimate and can be cancelled or recorded again', async () => {
    installMedia()
    const onAssessed = vi.fn()
    const onNext = vi.fn()
    assessSpeaking.mockResolvedValue({
      status: 'HEARD',
      disclaimer: 'Band ước lượng từ transcript',
      contentBand: 6.5,
      fluencyAndCoherence: 6,
      lexicalResource: 6.5,
      grammaticalRangeAndAccuracy: 6.5,
      topicRelevanceScore: 82.4,
      contentNotes: ['Câu trả lời thiếu lý do rõ.'],
      transcript: 'I study in the library because it is quiet.',
      grammar: {
        accuracyScore: 91.2,
        errorCount: 1,
        issues: [{ ruleId: 'AGREEMENT', snippet: 'he go', message: 'Subject-verb agreement', suggestions: ['goes'] }],
      },
      delivery: { wordsPerMinute: 132.2, pauseCount: 2, fillerCount: 1, unclearWords: ['library'] },
      pronunciationDetails: {
        status: 'READY',
        note: 'Ước lượng ngữ điệu cục bộ.',
        pronunciationBandEstimate: 6.5,
        accuracyScore: 80.2,
        prosodyScore: 74.6,
        pitchRangeSemitones: 5.5,
        monotone: false,
        intensityRangeDb: 12.4,
        notes: ['Nhấn trọng âm rõ hơn ở từ khóa.'],
        wordIssues: [{ word: 'library', expectedIpa: 'ˈlaɪbreri', heardIpa: 'ˈlaɪbri', issue: 'thiếu nguyên âm' }],
        wordPitches: [{ word: 'study', stressLevel: 'HIGH', pitchHz: 180, relativeSemitones: 2.1 }],
        phonemeEngine: 'praat-dsp',
      },
      attemptId: 'attempt-9',
    })
    render(<SpeakingStudio question={PART_1} isLast={false} onAssessed={onAssessed} onNext={onNext} />)
    await recordAndStop()

    fireEvent.click(screen.getByRole('button', { name: 'Nộp lượt nói' }))

    expect(await screen.findByRole('region', { name: 'Band nội dung ước lượng' })).toHaveTextContent('Band nội dung: 6.5')
    expect(screen.getByText('Fluency and Coherence: 6')).toBeInTheDocument()
    expect(screen.getByText('Lexical Resource: 6.5')).toBeInTheDocument()
    expect(screen.getByText('Grammatical Range and Accuracy: 6.5')).toBeInTheDocument()
    expect(screen.getByText('Độ bám đề (Topic Relevance): 82%')).toBeInTheDocument()
    expect(screen.getByText(/Máy nghe được:/).closest('p')).toHaveTextContent('I study in the library because it is quiet.')
    expect(screen.getByLabelText('Chi tiết ngữ pháp cục bộ')).toHaveTextContent('he go')
    expect(screen.getByText(/Gợi ý: goes/)).toBeInTheDocument()
    expect(screen.getByLabelText('Số đo nhịp nói')).toHaveTextContent('132 từ/phút')
    expect(screen.getByText(/Quãng dừng từ 0,7 giây: 2/)).toBeInTheDocument()
    expect(screen.getByText('Từ máy nghe chưa chắc: library')).toBeInTheDocument()
    expect(screen.getByLabelText('Ngữ âm và ngữ điệu ước lượng')).toHaveTextContent('Band Pronunciation (ước lượng): 6.5')
    expect(screen.getByText('Độ rõ âm vị: 80/100')).toBeInTheDocument()
    expect(screen.getByText('Ngữ điệu & trọng âm (Prosody): 75/100')).toBeInTheDocument()
    expect(screen.getByText(/ˈlaɪbreri/)).toBeInTheDocument()
    expect(screen.getByText(/study ↗/)).toBeInTheDocument()
    expect(screen.getByText('Bộ phân tích: praat-dsp')).toBeInTheDocument()
    expect(screen.getAllByText('Câu trả lời thiếu lý do rõ.').length).toBeGreaterThan(0)
    expect(onAssessed).toHaveBeenCalledWith(expect.objectContaining({ attemptId: 'attempt-9' }))
    expect(assessSpeaking).toHaveBeenCalledWith(expect.objectContaining({
      part: 'PART_1',
      promptId: 'speaking-p1-01',
      prompt: PART_1.prompt,
    }))

    fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp theo' }))
    expect(onNext).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm lại' }))
    expect(screen.queryByRole('region', { name: 'Band nội dung ước lượng' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ghi âm' })).toBeInTheDocument()
    expect(screen.getByRole('timer', { name: 'Đang nói' })).toHaveTextContent('00:45')
  })

  test('missing speech recognition and a legacy prosody note stay distinct from a content band', async () => {
    installMedia()
    const { rerender } = render(<SpeakingStudio question={PART_1} isLast />)
    assessSpeaking.mockResolvedValueOnce({
      status: 'STT_NOT_AVAILABLE',
      disclaimer: 'Band ước lượng từ transcript',
      contentBand: null,
      contentNotes: ['Chưa bật nhận dạng giọng nói.'],
    })
    await recordAndStop()
    fireEvent.click(screen.getByRole('button', { name: 'Nộp lượt nói' }))
    expect(await screen.findByText(/chưa có nhận dạng giọng nói/)).toBeInTheDocument()

    assessSpeaking.mockResolvedValueOnce({
      status: 'NO_SPEECH',
      disclaimer: 'Band ước lượng từ transcript',
      contentBand: null,
      contentNotes: [],
      pronunciation: {
        status: 'READY',
        note: 'Chỉ tham khảo',
        prosodyReference: 40,
        corrections: ['Nâng cao độ cuối câu.'],
      },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm lại' }))
    await recordAndStop()
    fireEvent.click(screen.getByRole('button', { name: 'Nộp lượt nói' }))
    expect(await screen.findByText('Chưa nghe được bài nói nên không có band nội dung.')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Ngữ điệu tham khảo' })).toHaveTextContent('Prosody: 40/100')
    expect(screen.getByText('Nâng cao độ cuối câu.')).toBeInTheDocument()

    rerender(<SpeakingStudio question={{ ...PART_1, id: 'speaking-p1-02', prompt: 'Where do you live?' }} isLast />)
    expect(screen.getByRole('heading', { name: 'Where do you live?' })).toBeInTheDocument()
    expect(screen.queryByText('Chưa nghe được bài nói nên không có band nội dung.')).not.toBeInTheDocument()
    expect(screen.getByRole('timer', { name: 'Đang nói' })).toHaveTextContent('00:45')
  })

  test('cancel stops a pending assessment and returns to the recording', async () => {
    installMedia()
    assessSpeaking.mockImplementation(({ signal }) => new Promise((_resolve, reject) => {
      signal?.addEventListener('abort', () => reject(new Error('Đã hủy lượt chấm.')))
    }))
    render(<SpeakingStudio question={PART_1} isLast />)
    await recordAndStop()
    fireEvent.click(screen.getByRole('button', { name: 'Nộp lượt nói' }))

    expect(await screen.findByRole('button', { name: 'Hủy chấm' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Hủy chấm' }))
    await act(async () => {
      await Promise.resolve()
    })

    expect(screen.getByRole('button', { name: 'Ghi âm lại' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Hủy chấm' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Đang chấm...' })).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('a failed assessment stays on the finished recording', async () => {
    installMedia()
    assessSpeaking.mockRejectedValue(new Error('Audio file is empty'))
    render(<SpeakingStudio question={PART_1} isLast />)
    await recordAndStop()
    fireEvent.click(screen.getByRole('button', { name: 'Nộp lượt nói' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Audio file is empty')
    expect(screen.getByRole('button', { name: 'Nộp lượt nói' })).toBeInTheDocument()
  })
})
