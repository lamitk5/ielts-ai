import { describe, expect, test } from 'vitest'
import { buildTeacherPlan } from '../features/teacher/teacherPlan'

describe('teacher desk plan', () => {
  test('sends a learner without scores to the diagnostic', () => {
    const plan = buildTeacherPlan({ skills: [] })
    expect(plan.hasMeasuredProgress).toBe(false)
    expect(plan.nextAction).toEqual({ label: 'Làm bài chẩn đoán', to: '/diagnostic' })
    expect(plan.guidance).toMatch(/ước lượng của trợ giảng/)
  })

  test('points to the weakest measured skill and the least-reviewed topic', () => {
    const plan = buildTeacherPlan({
      skills: [
        { name: 'Reading', band: 7 },
        { skill: 'LISTENING', band: 5.5 },
        { name: 'Writing', band: 6 },
      ],
      topicProgress: { environment: { known: 4 } },
    })
    expect(plan.weakest).toEqual({ name: 'Listening', band: 5.5 })
    expect(plan.nextAction.to).toBe('/practice/listening')
    expect(plan.nextTopic.id).not.toBe('environment')
    expect(plan.topics).toHaveLength(4)
  })
})
