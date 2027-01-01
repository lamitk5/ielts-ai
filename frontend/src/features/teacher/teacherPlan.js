import { TOPIC_PACKS } from '../vocabulary/topicPacks'

const SKILL_ROUTES = {
  Reading: '/practice/reading',
  Listening: '/practice/listening',
  Writing: '/practice/writing',
  Speaking: '/practice/speaking',
}

function skillName(skill) {
  const raw = String(skill?.name || skill?.skill || '').trim()
  const known = ['Reading', 'Listening', 'Writing', 'Speaking']
  return known.find((item) => item.toLowerCase() === raw.toLowerCase()) ?? ''
}

export function buildTeacherPlan({ skills = [], topicProgress = {} } = {}) {
  const measured = skills
    .map((skill) => ({ name: skillName(skill), band: Number(skill?.band) }))
    .filter((skill) => skill.name && Number.isFinite(skill.band))
  const weakest = measured.slice().sort((a, b) => a.band - b.band)[0] ?? null

  const topics = TOPIC_PACKS.map((pack) => {
    const progress = topicProgress[pack.id] ?? {}
    return {
      id: pack.id,
      title: pack.title,
      known: Number(progress.known) || 0,
      total: pack.words.length,
    }
  })
  const nextTopic = topics.slice().sort((a, b) => (a.known / a.total) - (b.known / b.total))[0]

  return {
    hasMeasuredProgress: measured.length > 0,
    weakest,
    nextAction: weakest
      ? { label: `Vào phòng ${weakest.name}`, to: SKILL_ROUTES[weakest.name] }
      : { label: 'Làm bài chẩn đoán', to: '/diagnostic' },
    progressTo: '/analytics',
    topics,
    nextTopic,
    guidance: 'Én gợi ý bước tiếp theo từ tiến độ và sổ từ đang có trên trình duyệt. Band trên bàn học là ước lượng của trợ giảng.',
  }
}
