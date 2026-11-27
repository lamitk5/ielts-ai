const ASSESS_TIMEOUT_MS = 45000

export async function assessSpeaking({ part, prompt, promptId, audio, signal } = {}) {
  const session = JSON.parse(localStorage.getItem('ielts-ai-tutor.session') ?? 'null')
  const body = new FormData()
  if (part) body.append('part', part)
  if (prompt) body.append('prompt', prompt)
  if (promptId) body.append('promptId', promptId)
  if (audio) body.append('audio', audio, 'speaking.webm')

  const controller = new AbortController()
  let timedOut = false
  const timer = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, ASSESS_TIMEOUT_MS)

  const onExternalAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', onExternalAbort, { once: true })
  }

  try {
    const response = await fetch('/api/practice/speaking/assess', {
      method: 'POST',
      headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
      body,
      signal: controller.signal,
    })
    const payload = await response.json().catch(() => null)
    if (!response.ok) throw new Error(payload?.message ?? payload?.error?.message ?? 'Không chấm được bài nói.')
    return payload
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(timedOut
        ? 'Quá thời gian chờ chấm (45 giây). Hãy thử nộp lại hoặc nói đoạn ngắn hơn.'
        : 'Đã hủy lượt chấm.')
    }
    throw err
  } finally {
    window.clearTimeout(timer)
    if (signal) signal.removeEventListener('abort', onExternalAbort)
  }
}

export async function getSpeakingPrompts() {
  const response = await fetch('/api/practice/speaking/prompts')
  if (!response.ok) throw new Error('Không tải được đề Speaking.')
  const items = await response.json()
  return (Array.isArray(items) ? items : []).map((item) => ({
    id: item.id,
    part: item.part,
    prompt: item.prompt ?? item.text,
    promptId: item.id,
  }))
}
