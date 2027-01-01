import { speakingPart } from '../../speaking/SpeakingStudio'

export const TEXT_SCALES = [0.9, 1, 1.12, 1.24]
export const PLAYBACK_RATES = [0.85, 1, 1.15]

export function sourceLines(exam) {
  if (exam?.intro?.script) return exam.intro.script
  if (exam?.intro?.paragraphs) return exam.intro.paragraphs
  if (exam?.intro?.prompt) return [exam.intro.prompt]
  return []
}

export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function countWords(text) {
  const trimmed = String(text ?? '').trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

export function countParagraphs(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return 0
  return trimmed
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean).length
}

export function supportsSpeechSynthesis() {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof window.SpeechSynthesisUtterance === 'function'
  )
}

export function estimateObjectiveBand(correct, total) {
  if (!total) return 4.0
  const ratio = correct / total
  if (ratio >= 0.97) return 9.0
  if (ratio >= 0.9) return 8.5
  if (ratio >= 0.82) return 8.0
  if (ratio >= 0.74) return 7.5
  if (ratio >= 0.65) return 7.0
  if (ratio >= 0.55) return 6.5
  if (ratio >= 0.45) return 6.0
  if (ratio >= 0.35) return 5.5
  if (ratio >= 0.25) return 5.0
  if (ratio >= 0.15) return 4.5
  return 4.0
}

export function parseQuestionChoices(prompt) {
  const text = String(prompt ?? '').trim()
  if (!text) return null

  if (/TRUE,\s*FALSE,\s*or\s*NOT GIVEN/i.test(text)) {
    return {
      kind: 'TFNG',
      options: [
        { value: 'TRUE', badge: 'T', label: 'TRUE' },
        { value: 'FALSE', badge: 'F', label: 'FALSE' },
        { value: 'NOT GIVEN', badge: 'NG', label: 'NOT GIVEN' },
      ],
    }
  }

  if (/YES,\s*NO,\s*or\s*NOT GIVEN/i.test(text)) {
    return {
      kind: 'YNNG',
      options: [
        { value: 'YES', badge: 'Y', label: 'YES' },
        { value: 'NO', badge: 'N', label: 'NO' },
        { value: 'NOT GIVEN', badge: 'NG', label: 'NOT GIVEN' },
      ],
    }
  }

  const dotMatch = text.match(/(?:^|[\s?.:—-])(A\s+[^·]+(?:\s*·\s*[B-F]\s+[^·]+)+)\s*$/u)
  if (dotMatch) {
    const parts = dotMatch[1]
      .split(/\s*·\s*/u)
      .map((segment) => segment.trim())
      .map((segment) => {
        const m = segment.match(/^([A-F])\s+(.+)$/)
        return m ? { value: m[1], badge: m[1], label: m[2].replace(/\.$/, '').trim() } : null
      })
      .filter(Boolean)
    if (parts.length >= 2) {
      return { kind: 'MATCHING', options: parts }
    }
  }

  const commaMatch = text.match(
    /(?:^|[\s?.:—-])A\s+([^,]+?),\s+B\s+([^,.]+?)(?:,\s+C\s+([^,.]+?))?(?:,\s+D\s+([^,.]+?))?\.?$/u,
  )
  if (commaMatch) {
    const letters = ['A', 'B', 'C', 'D']
    const options = letters
      .map((letter, idx) => {
        const label = commaMatch[idx + 1]?.trim()
        return label ? { value: letter, badge: letter, label } : null
      })
      .filter(Boolean)
    if (options.length >= 2) {
      return { kind: 'MCQ', options }
    }
  }

  return null
}

export function detectWordLimit(prompt, format, note) {
  const combined = `${prompt ?? ''} ${format ?? ''} ${note ?? ''}`.toUpperCase()
  if (combined.includes('NO MORE THAN THREE WORDS')) {
    return { label: 'NO MORE THAN THREE WORDS', maxWords: 3 }
  }
  if (combined.includes('NO MORE THAN TWO WORDS AND/OR A NUMBER')) {
    return { label: 'NO MORE THAN TWO WORDS AND/OR A NUMBER', maxWords: 3 }
  }
  if (combined.includes('NO MORE THAN TWO WORDS')) {
    return { label: 'NO MORE THAN TWO WORDS', maxWords: 2 }
  }
  if (combined.includes('ONE WORD AND/OR A NUMBER')) {
    return { label: 'ONE WORD AND/OR A NUMBER', maxWords: 2 }
  }
  if (combined.includes('ONE WORD ONLY')) {
    return { label: 'ONE WORD ONLY', maxWords: 1 }
  }
  return null
}

export function findEvidenceQuote(lines, span) {
  if (!span || !Array.isArray(lines)) return null
  return lines.find((line) => line.includes(span)) ?? null
}

export function mapWritingTaskId(paper) {
  const hint = `${paper.paperId ?? ''} ${paper.format ?? ''} ${paper.intro?.heading ?? ''}`.toLowerCase()
  return hint.includes('task 1') || hint.includes('task1') ? 'task-1-academic-01' : 'task-2-opinion-01'
}

export function formatParagraphLetter(index) {
  return String.fromCharCode(65 + (index % 26))
}

export function stripParagraphPrefix(text) {
  return String(text ?? '').replace(/^Paragraph\s+\d+\s*:\s*/i, '')
}

export function extractPartLabel(paper, question) {
  if (paper.skill === 'SPEAKING') {
    const part = speakingPart(question, paper.format)
    if (part === 'PART_1') return 'Part 1'
    if (part === 'PART_2') return 'Part 2'
    if (part === 'PART_3') return 'Part 3'
    return 'Part 1'
  }
  if (question?.part) {
    const raw = String(question.part).replace(/_/g, ' ')
    return raw.replace(/\b\w/g, (c) => c.toUpperCase())
  }
  const formatMatch = String(paper.format ?? '').match(/Part\s+[1-4]/i)
  if (formatMatch) return formatMatch[0].replace(/^part/i, 'Part')
  if (paper.skill === 'READING') return 'Passage 1'
  if (paper.skill === 'LISTENING') return 'Part 1'
  if (paper.skill === 'WRITING') {
    const isTask1 = `${paper.paperId ?? ''} ${paper.format ?? ''} ${paper.intro?.heading ?? ''}`
      .toLowerCase()
      .includes('task 1') || String(paper.paperId ?? '').toLowerCase().includes('task1')
    return isTask1 ? 'Task 1' : 'Task 2'
  }
  return 'Part 1'
}

export function buildIeltsInstruction(paper, groupQuestions, startNum, endNum) {
  const range = startNum === endNum ? `Question ${startNum}` : `Questions ${startNum}–${endNum}`
  const formatText = `${paper.format ?? ''} ${groupQuestions[0]?.prompt ?? ''} ${paper.intro?.note ?? ''}`
  const lower = formatText.toLowerCase()

  if (paper.skill === 'READING') {
    if (/true,\s*false,\s*or\s*not given/i.test(formatText) || lower.includes('true / false')) {
      return {
        range,
        title: 'True / False / Not Given',
        directive:
          'Do the following statements agree with the information given in the reading passage? Choose TRUE if the statement agrees with the information, FALSE if it contradicts the information, or NOT GIVEN if there is no information on this.',
      }
    }
    if (/yes,\s*no,\s*or\s*not given/i.test(formatText) || lower.includes('yes / no')) {
      return {
        range,
        title: 'Yes / No / Not Given',
        directive:
          'Do the following statements agree with the views of the writer in the reading passage? Choose YES, NO, or NOT GIVEN.',
      }
    }
    if (lower.includes('matching headings')) {
      return {
        range,
        title: 'Matching Headings',
        directive:
          'Choose the correct heading (A–C) for each paragraph from the list of headings below. Focus on the central idea of the whole paragraph rather than isolated keywords.',
      }
    }
    if (lower.includes('matching features') || lower.includes('researchers')) {
      return {
        range,
        title: 'Matching Features',
        directive:
          'Look at the statements and the list of people/researchers. Match each statement with the correct letter (A–C).',
      }
    }
    if (lower.includes('summary completion')) {
      const limit = detectWordLimit(groupQuestions[0]?.prompt, paper.format, paper.intro?.note)
      return {
        range,
        title: 'Summary Completion',
        directive: `Complete the summary below. Choose ${limit?.label ?? 'ONE WORD ONLY'} from the passage for each answer. Do not change the word form.`,
      }
    }
    if (lower.includes('sentence completion')) {
      return {
        range,
        title: 'Sentence Completion',
        directive:
          'Complete the sentences below using exact words taken from the reading passage. Check grammar and spelling carefully.',
      }
    }
    if (lower.includes('short-answer')) {
      const limit = detectWordLimit(groupQuestions[0]?.prompt, paper.format, paper.intro?.note)
      return {
        range,
        title: 'Short-Answer Questions',
        directive: `Answer the questions below. Write ${limit?.label ?? 'NO MORE THAN THREE WORDS'} from the passage for each answer.`,
      }
    }
    if (lower.includes('multiple choice')) {
      return {
        range,
        title: 'Multiple Choice',
        directive: 'Choose the correct letter (A, B, or C) based on the information in the passage.',
      }
    }
    return {
      range,
      title: paper.format || 'Reading Comprehension',
      directive: 'Read the passage carefully and answer each question using information directly from the text.',
    }
  }

  if (paper.skill === 'LISTENING') {
    const limit = detectWordLimit(groupQuestions[0]?.prompt, paper.format, paper.intro?.note)
    if (lower.includes('matching')) {
      return {
        range,
        title: 'Listening · Matching',
        directive: 'Listen carefully to the discussion and match each item with the correct option (A, B, or C).',
      }
    }
    if (lower.includes('multiple choice')) {
      return {
        range,
        title: 'Listening · Multiple Choice',
        directive: 'Listen to the recording and choose the correct letter (A, B, or C) for each question.',
      }
    }
    if (lower.includes('map') || lower.includes('plan')) {
      return {
        range,
        title: 'Listening · Map / Plan Labelling',
        directive: 'Follow the spatial directions from the starting landmark and write the exact facility name you hear.',
      }
    }
    return {
      range,
      title: paper.format ? `Listening · ${paper.format}` : 'Listening · Form & Note Completion',
      directive: `Listen to the recording and answer the questions below. Write ${limit?.label ?? 'NO MORE THAN TWO WORDS AND/OR A NUMBER'} for each answer.`,
    }
  }

  return {
    range,
    title: paper.format || paper.title,
    directive: paper.intro?.note || '',
  }
}

export function groupQuestionsByPart(paper) {
  const questions = Array.isArray(paper?.questions) ? paper.questions : []
  const groups = []

  questions.forEach((q, idx) => {
    const label = extractPartLabel(paper, q)
    const last = groups[groups.length - 1]
    if (last && last.label === label) {
      last.items.push({ question: q, index: idx })
    } else {
      groups.push({
        id: `${label}-${idx}`,
        label,
        items: [{ question: q, index: idx }],
      })
    }
  })

  return groups.map((group) => {
    const startNum = group.items[0].index + 1
    const endNum = group.items[group.items.length - 1].index + 1
    return {
      ...group,
      startNum,
      endNum,
      instruction: buildIeltsInstruction(
        paper,
        group.items.map((item) => item.question),
        startNum,
        endNum,
      ),
    }
  })
}

export function getWritingMeta(paper) {
  const hint = `${paper.paperId ?? ''} ${paper.format ?? ''} ${paper.intro?.heading ?? ''}`.toLowerCase()
  const isTask1 = hint.includes('task 1') || hint.includes('task1')
  const isLetter = hint.includes('letter')
  const isProcess = hint.includes('process') || hint.includes('cycle')
  const isChart = hint.includes('chart') || hint.includes('table')
  const promptText = String(paper.intro?.prompt ?? paper.questions?.[0]?.prompt ?? '')

  // Extract numbered stages "(1) ... (2) ..." for process/life cycle diagrams
  const stageMatches = [...promptText.matchAll(/\((\d+)\)\s*([^,.;]+?)(?=(?:,\s*(?:and\s+)?\(\d+\)|\.|$))/gi)]
  const stages = stageMatches.map((m) => ({
    step: Number(m[1]),
    label: m[2].replace(/^and\s+/i, '').trim(),
  }))

  // Extract comparative numeric trends like "Bus trips rose from 40 to 65"
  const metricMatches = [...promptText.matchAll(/([A-Z][a-z]+(?:\s+[a-z]+){0,2})\s+(rose|fell|increased|decreased)\s+from\s+(\d+%?)\s+to\s+(\d+%?)/g)]
  const metrics = metricMatches.map((m) => ({
    label: m[1].trim(),
    direction: m[2].toLowerCase(),
    from: m[3],
    to: m[4],
  }))

  return {
    taskLabel: isTask1 ? 'Writing Task 1' : 'Writing Task 2',
    minWords: isTask1 ? 150 : 250,
    recommendedMinutes: isTask1 ? 20 : 40,
    isTask1,
    visualKind: isProcess ? 'process' : isChart ? 'table' : isLetter ? 'letter' : 'essay',
    stages,
    metrics,
    checklist: isTask1
      ? isLetter
        ? [
            { id: 'c1', text: 'Lời chào & mục đích viết thư rõ ràng ngay đoạn đầu.' },
            { id: 'c2', text: 'Trả lời đầy đủ từng ý yêu cầu với văn phong phù hợp.' },
            { id: 'c3', text: 'Đạt tối thiểu 150 từ và có câu kết lịch sự.' },
            { id: 'c4', text: 'Rà soát chính tả, thì động từ và từ nối mạch lạc.' },
          ]
        : [
            { id: 'c1', text: 'Mở bài paraphrase lại đề bài bằng từ vựng của riêng bạn.' },
            { id: 'c2', text: 'Có đoạn Overview nêu rõ xu hướng/giai đoạn nổi bật nhất.' },
            { id: 'c3', text: 'Trình bày số liệu/trình tự chính xác, không đưa ý kiến cá nhân.' },
            { id: 'c4', text: 'Đạt tối thiểu 150 từ và kiểm tra độ chính xác ngữ pháp.' },
          ]
      : [
          { id: 'c1', text: 'Mở bài paraphrase đề và nêu rõ lập trường (Thesis Statement).' },
          { id: 'c2', text: 'Hai đoạn Thân bài triển khai luận điểm kèm giải thích & ví dụ cụ thể.' },
          { id: 'c3', text: 'Kết bài tóm gọn quan điểm, không đưa ý tưởng hoàn toàn mới.' },
          { id: 'c4', text: 'Đạt tối thiểu 250 từ và kiểm tra từ nối, chính tả, dấu câu.' },
        ],
  }
}

export function getListeningParts(paper) {
  const formatMatch = String(paper?.format ?? '').match(/Part\s+([1-4])/i)
  const detectedPart = formatMatch ? Number(formatMatch[1]) : 1
  const uniqueQuestionParts = new Set(
    (paper?.questions ?? []).map((q) => q.part).filter(Boolean),
  )

  if (uniqueQuestionParts.size > 1) {
    return Array.from(uniqueQuestionParts).map((partKey, idx) => ({
      id: partKey,
      number: idx + 1,
      label: String(partKey).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      available: true,
    }))
  }

  return [
    { id: 'PART_1', number: 1, label: 'Part 1', available: detectedPart === 1 },
    { id: 'PART_2', number: 2, label: 'Part 2', available: detectedPart === 2 },
    { id: 'PART_3', number: 3, label: 'Part 3', available: detectedPart === 3 },
    { id: 'PART_4', number: 4, label: 'Part 4', available: detectedPart === 4 },
  ]
}
