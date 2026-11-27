import { afterEach, describe, expect, test, vi } from 'vitest'
import { assessSpeaking, getSpeakingPrompts } from '../features/speaking/speakingAssessmentApi'

describe('speaking assessment api', () => {
  afterEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  test('sends the audio, prompt id and the member token to one assess endpoint', async () => {
    localStorage.setItem('ielts-ai-tutor.session', JSON.stringify({ token: 'member-token' }))
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'HEARD', contentBand: 6 }) })
    vi.stubGlobal('fetch', fetchMock)

    const result = await assessSpeaking({
      part: 'PART_1',
      prompt: 'Do you enjoy reading?',
      promptId: 'speaking-p1-01',
      audio: new Blob(['x'], { type: 'audio/webm' }),
    })

    expect(result.contentBand).toBe(6)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/practice/speaking/assess')
    expect(init.headers.Authorization).toBe('Bearer member-token')
    expect(init.body.get('promptId')).toBe('speaking-p1-01')
    expect(init.body.get('audio')).toBeInstanceOf(Blob)
  })

  test('anonymous learners send no authorization header and server errors surface', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ message: 'Audio file is empty' }) })
    vi.stubGlobal('fetch', fetchMock)

    await expect(assessSpeaking({ part: 'PART_1', prompt: 'p' })).rejects.toThrow('Audio file is empty')
    expect(fetchMock.mock.calls[0][1].headers).toEqual({})
  })

  test('maps the backend prompt bank into studio questions', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ id: 'speaking-p2-02', part: 'PART_2', prompt: 'Describe a person.' }],
    }))

    expect(await getSpeakingPrompts()).toEqual([
      { id: 'speaking-p2-02', part: 'PART_2', prompt: 'Describe a person.', promptId: 'speaking-p2-02' },
    ])
  })
})
