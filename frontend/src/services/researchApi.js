async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers ?? {}),
    },
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const message = body?.message ?? body?.error?.message ?? 'Không tải được dữ liệu thí nghiệm.'
    const error = new Error(message)
    error.status = response.status
    error.data = body
    throw error
  }
  return body
}

export function getResearchCorpus() {
  return request('/api/research/corpus')
}

export function getResearchExperiment() {
  return request('/api/research/experiment')
}

export function getSusSurvey() {
  return request('/api/research/sus')
}

export function submitSusSurvey(items, usefulness) {
  return request('/api/research/sus', {
    method: 'POST',
    body: JSON.stringify({ items, usefulness }),
  })
}

export function submitSpeakingFeedback({ transcript, part, audioPresent }) {
  return request('/api/research/speaking/feedback', {
    method: 'POST',
    body: JSON.stringify({ transcript, part, audioPresent }),
  })
}

export function scoreSamplePractice(skill, answers) {
  return request('/api/research/practice/score', {
    method: 'POST',
    body: JSON.stringify({ skill, answers }),
  })
}
