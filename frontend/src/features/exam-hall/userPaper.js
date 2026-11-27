function fold(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function words(value) {
  const text = String(value ?? '').trim()
  return text ? text.split(/\s+/).length : 0
}

export function gradeGenerated(question, value) {
  const text = fold(value)
  const enough = !question.minWords || words(value) >= question.minWords
  const accepted = (question.accept ?? []).some((answer) => (
    question.match === 'includes' ? text.includes(answer) : text === answer
  ))
  const correct = enough && (question.accept?.length ? accepted : enough)
  const written = String(value ?? '').trim() || '(để trống)'
  return {
    correct,
    span: question.span,
    written,
    answer: question.answer,
    note: correct
      ? `Đúng. Én gạch “${question.span || question.answer}” trong bài bạn đưa.`
      : `Bạn viết ${written}. ${question.point || 'Én lấy đáp án từ bài bạn thêm.'} Đáp án: ${question.answer}.`,
  }
}

export function examFromGenerated(payload) {
  const exam = payload?.exam
  if (!exam) throw new Error('Đề sinh ra chưa đúng cấu trúc.')
  return {
    ...exam,
    intro: exam.intro ?? {},
    questions: (exam.questions ?? []).map((question) => ({
      ...question,
      long: Boolean(question.longForm || question.long),
      grade(value) {
        return gradeGenerated(question, value)
      },
    })),
  }
}

function authHeaders(json) {
  let token = ''
  try {
    token = JSON.parse(localStorage.getItem('ielts-ai-tutor.session') ?? 'null')?.token ?? ''
  } catch {
    token = ''
  }
  return {
    Accept: 'application/json',
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

export async function generateUserPaper({ skill, sourceText, image }) {
  const response = image
    ? await fetch(`/api/practice/papers/generate?skill=${encodeURIComponent(skill)}`, {
      method: 'POST',
      body: fileBody(image),
    })
    : await fetch('/api/practice/papers/generate', {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify({ skill, sourceText }),
    })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(body?.message ?? 'Chưa sinh được đề từ tài liệu này.')
  }
  return body
}

export function admitUserPaper(paper) {
  return fetch('/api/practice/papers/bank', {
    method: 'POST',
    headers: authHeaders(true),
    body: JSON.stringify(paper),
  }).then(async (response) => {
    const body = await response.json().catch(() => null)
    if (!response.ok) throw new Error(body?.message ?? body?.error?.message ?? 'Không nhận đề này vào kho.')
    return body
  })
}

export function listContributedPapers() {
  return fetch('/api/practice/papers/bank', { headers: authHeaders(false) })
    .then(async (response) => {
      if (!response.ok) return []
      return response.json()
    })
    .catch(() => [])
}

function fileBody(image) {
  const body = new FormData()
  body.append('image', image)
  return body
}
