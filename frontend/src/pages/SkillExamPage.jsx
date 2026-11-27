import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import GlassCard from '../components/common/GlassCard'
import Button from '../components/common/Button'
import SkillExamRoom from '../components/exam-hall/SkillExamRoom'
import { SKILL_EXAMS, BANK_NOTE, findPaper, findSkillExam, papersFor } from '../features/exam-hall/skillLessons'
import { listContributedPapers } from '../features/exam-hall/userPaper'
import '../styles/skill-exam.css'

export default function SkillExamPage() {
  const { skill, paperId } = useParams()
  const [contributed, setContributed] = useState([])
  const exam = paperId ? findPaper(skill, paperId) : findSkillExam(skill)

  useEffect(() => {
    if (skill) return undefined
    let active = true
    listContributedPapers().then((items) => {
      if (active) setContributed(Array.isArray(items) ? items : [])
    })
    return () => { active = false }
  }, [skill])

  if (exam) return <SkillExamRoom key={`${exam.skill}-${exam.paperId}`} exam={exam} />

  return (
    <section className="skill-exam-lobby" aria-labelledby="skill-lobby-title">
      <div className="search-page-header">
        <p className="eyebrow">Phòng thi ảo</p>
        <h1 id="skill-lobby-title" className="font-display">Chọn một kỹ năng</h1>
        <div className="user-paper-toolbar" style={{ marginTop: '0.4rem' }}>
          <Link to="/practice/exam/new" className="button button-primary button-sm">
            + Thêm đề từ bài viết hoặc ảnh
          </Link>
        </div>
        <p className="foundation-copy">
          Mỗi phòng chỉ gồm một kỹ năng. Kho đề dưới đây theo dạng IELTS Academic công khai: Listening 4 phần, Reading nhiều dạng câu, Writing Task 1 và Task 2, Speaking Part 1–3. {BANK_NOTE}
        </p>
      </div>
      <div className="skill-exam-lobby-grid">
        {SKILL_EXAMS.map((item) => (
          <GlassCard key={item.id}>
            <p className="eyebrow">{item.minutes} phút</p>
            <h2 className="font-display">{item.title}</h2>
            <p>Chỉ thi {item.title}. Én gạch lỗi trên đề và không chuyển sang kỹ năng khác.</p>
            <ul className="skill-bank-list">
              {papersFor(item.skill).map((paper) => (
                <li key={paper.paperId}>
                  <Link to={`/practice/exam/${item.id}/${paper.paperId}`}>
                    {paper.intro.heading}
                    {paper.format ? ` · ${paper.format}` : ''}
                  </Link>
                </li>
              ))}
            </ul>
            <Link to={`/practice/exam/${item.id}`}>
              <Button>Vào phòng {item.title}</Button>
            </Link>
          </GlassCard>
        ))}
      </div>
      <GlassCard>
        <h2 className="font-display">Đề người học đã thêm</h2>
        {contributed.length === 0 ? <p>Chưa có đề nào được nhận. Chỉ đề hợp lệ mới vào kho, kèm tên người thêm.</p> : (
          <ul className="skill-bank-list">
            {contributed.map((item) => (
              <li key={item.id}>
                <Link to={`/practice/exam/shared/${item.id}`}>
                  {item.paper?.exam?.intro?.heading || item.paper?.exam?.title} · Nguồn: {item.contributorName}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </section>
  )
}
