const STORAGE_KEY = 'ielts-ai-tutor.teacher-desk.v1'

function emptyRecord() {
  return { topics: {} }
}

export function readTeacherDeskRecord() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '')
    if (!parsed || typeof parsed !== 'object' || !parsed.topics || typeof parsed.topics !== 'object') return emptyRecord()
    return { topics: parsed.topics }
  } catch {
    return emptyRecord()
  }
}

export function recordTopicReview(topicId, word, known) {
  const current = readTeacherDeskRecord()
  const topic = current.topics[topicId] ?? { reviews: {} }
  const reviews = { ...topic.reviews, [word]: Boolean(known) }
  const knownCount = Object.values(reviews).filter(Boolean).length
  current.topics[topicId] = {
    reviews,
    known: knownCount,
    seen: Object.keys(reviews).length,
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current))
  return current.topics
}
