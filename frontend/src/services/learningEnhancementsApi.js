function authHeaders() {
  try {
    const session = JSON.parse(localStorage.getItem('ielts-ai-tutor.session') ?? 'null')
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {}
  } catch {
    return {}
  }
}

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...authHeaders(),
      ...(options.headers ?? {}),
    },
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const message = body?.error?.message ?? body?.message ?? 'Không thể tải dữ liệu học tập.'
    throw new Error(message)
  }
  return body
}

export function getStudyPlan() {
  return request('/api/study-plan')
}

export function getLearningAnalytics() {
  return request('/api/analytics')
}

export function getStudyGoal() {
  return request('/api/me/onboarding')
}

export async function saveStudyGoal({
  selfReportedLevel,
  targetBand,
  targetExamDate,
  perceivedWeakestSkill,
  dailyStudyMinutes,
  studyDaysPerWeek = 5,
}) {
  const current = await getStudyGoal()
  const version = typeof current?.version === 'number' ? current.version : 0
  return request('/api/me/onboarding', {
    method: 'PUT',
    body: JSON.stringify({
      selfReportedLevel: selfReportedLevel || 'INTERMEDIATE',
      targetBand: targetBand != null && targetBand !== '' ? Number(targetBand) : null,
      targetExamDate: targetExamDate || null,
      perceivedWeakestSkill: perceivedWeakestSkill || null,
      dailyStudyMinutes: dailyStudyMinutes != null && dailyStudyMinutes !== '' ? Number(dailyStudyMinutes) : 45,
      studyDaysPerWeek: Number(studyDaysPerWeek) || 5,
      state: 'COMPLETED',
      version,
    }),
  })
}
