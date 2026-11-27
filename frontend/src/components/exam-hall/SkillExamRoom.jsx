import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../common/Button'
import SpeakingStudio from '../speaking/SpeakingStudio'
import { TEACHER_ACTIONS, cycleExam } from '../../features/exam-hall/skillLessons'
import '../../styles/skill-exam.css'

function sourceLines(exam) {
  if (exam.intro.script) return exam.intro.script
  if (exam.intro.paragraphs) return exam.intro.paragraphs
  if (exam.intro.prompt) return [exam.intro.prompt]
  return []
}

function MarkedLine({ line, mark }) {
  if (!mark?.span) return { body: line, noted: false }
  const index = line.indexOf(mark.span)
  if (index < 0) return { body: line, noted: false }
  return {
    noted: true,
    body: (
      <>
        {line.slice(0, index)}
        <mark className={`teacher-underline${mark.correct ? ' is-correct' : ''}`}>
          {line.slice(index, index + mark.span.length)}
        </mark>
        {line.slice(index + mark.span.length)}
      </>
    ),
  }
}

export default function SkillExamRoom({ exam }) {
  const [paper, setPaper] = useState(exam)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [marked, setMarked] = useState(null)
  const [notice, setNotice] = useState('Én đang giữ phòng này. Câu sai sẽ bị gạch ngay trên đề.')
  const question = paper.questions[index]
  const value = answers[question.id] ?? ''
  const activeMark = marked?.id === question.id ? marked : null
  const lines = sourceLines(paper)

  const progress = useMemo(
    () => `${index + 1}/${paper.questions.length}`,
    [index, paper.questions.length],
  )

  function gradeCurrent() {
    const result = question.grade(value)
    setMarked({ id: question.id, ...result })
    setNotice(result.correct
      ? 'Én gạch đúng chỗ trên đề.'
      : 'Én gạch chỗ sai ngay trên đề và ghi lỗi bên cạnh.')
  }

  function runTeacher(action) {
    if (action === 'grade' || action === 'board') {
      gradeCurrent()
      return
    }
    if (action === 'next') {
      if (paper.skill !== 'SPEAKING' && (!marked || marked.id !== question.id)) {
        setNotice('Én chưa chấm câu này. Hãy để Én gạch lỗi trước khi sang câu khác.')
        return
      }
      if (index >= paper.questions.length - 1) {
        setNotice('Hết câu trong phòng này. Én không chuyển bạn sang kỹ năng khác.')
        return
      }
      setIndex(index + 1)
      setMarked(null)
      setNotice('Én chuyển sang câu tiếp theo trong cùng phòng thi.')
    }
  }

  function generatePaper() {
    if (String(paper.paperId).startsWith('user-')) {
      setNotice('Đề này do bạn thêm. Hãy mở trang thêm đề để tạo một đề khác.')
      return
    }
    const next = cycleExam(paper)
    setPaper(next)
    setIndex(0)
    setAnswers({})
    setMarked(null)
    setNotice(`Én đã sinh đề “${next.intro.heading}”. Đề mẫu này không phải đề thi chính thức.`)
  }

  return (
    <section className="skill-exam" aria-labelledby="skill-exam-title">
      <div className="skill-room">
        <div className="skill-room-window" aria-hidden="true" />
        <div className="skill-room-floor" aria-hidden="true" />
        <header className="skill-exam-bar">
          <div>
            <p className="eyebrow">Phòng thi một kỹ năng</p>
            <h1 id="skill-exam-title" className="font-display">{paper.title}</h1>
            <p>{paper.minutes} phút · câu {progress}. Phòng này không gộp kỹ năng khác.</p>
          </div>
          <div className="skill-exam-links">
            <Button type="button" variant="secondary" size="sm" onClick={generatePaper}>Sinh đề mới</Button>
            <Link to="/practice/exam">Chọn phòng khác</Link>
          </div>
        </header>

        <div className={`skill-exam-layout${paper.skill === 'SPEAKING' ? ' is-single-column' : ''}`}>
          <article className="skill-desk">
            <p className="skill-exam-kicker">{paper.intro.note}</p>
            <h2 className="font-display">{paper.intro.heading}</h2>
            {paper.skill === 'SPEAKING' && paper.questions.length > 1 ? (
              <nav aria-label="Tiến độ các phần Speaking" className="speaking-interview-stepper">
                {paper.questions.map((q, qIdx) => {
                  const pLabel = q.part === 'PART_2' ? 'Part 2' : q.part === 'PART_3' ? 'Part 3' : 'Part 1'
                  const active = qIdx === index
                  const done = qIdx < index
                  return (
                    <span
                      key={q.id}
                      aria-current={active ? 'step' : undefined}
                      className={`speaking-stepper-pill${active ? ' is-active' : done ? ' is-done' : ''}`}
                    >
                      {pLabel} · Câu {qIdx + 1}
                    </span>
                  )
                })}
              </nav>
            ) : null}
            {paper.skill === 'SPEAKING' ? null : (
            <div className="skill-exam-source" lang="en">
              {lines.map((line) => {
                const markedLine = MarkedLine({ line, mark: activeMark })
                return (
                  <p key={line} className={markedLine.noted ? 'is-marked-line' : undefined}>
                    {markedLine.body}
                    {markedLine.noted ? <span className="teacher-callout">{activeMark.note}</span> : null}
                  </p>
                )
              })}
            </div>
            )}
            {activeMark && !activeMark.span ? (
              <p className="teacher-missing" role="note">{activeMark.note}</p>
            ) : null}

            {paper.skill === 'SPEAKING' ? (
              <SpeakingStudio
                question={question}
                format={paper.format}
                onNext={() => runTeacher('next')}
                isLast={index >= paper.questions.length - 1}
              />
            ) : (
            <form
              className="skill-exam-question"
              onSubmit={(event) => {
                event.preventDefault()
                runTeacher('grade')
              }}
            >
              <label htmlFor={`answer-${question.id}`}>
                Câu {progress}: {question.prompt}
              </label>
              {question.long ? (
                <textarea
                  id={`answer-${question.id}`}
                  rows={8}
                  value={value}
                  aria-invalid={activeMark ? !activeMark.correct : undefined}
                  onChange={(event) => setAnswers({ ...answers, [question.id]: event.target.value })}
                  placeholder="Viết bài tại đây..."
                />
              ) : (
                <input
                  id={`answer-${question.id}`}
                  value={value}
                  aria-invalid={activeMark ? !activeMark.correct : undefined}
                  onChange={(event) => setAnswers({ ...answers, [question.id]: event.target.value })}
                  placeholder="Nhập câu trả lời..."
                />
              )}
              <Button type="submit">Nộp cho Én</Button>
            </form>
            )}
          </article>

          {paper.skill === 'SPEAKING' ? null : (
          <aside className="skill-exam-teacher" aria-label="Én điều khiển phòng thi">
            <div className="skill-exam-teacher-figure" aria-hidden="true">
              <span className="skill-exam-teacher-head" />
              <span className="skill-exam-teacher-shoulders" />
            </div>
            <p className="skill-exam-teacher-name">Én · giáo viên</p>
            <p className="skill-exam-status" role="status">{notice}</p>
            <div className="skill-exam-controls" role="group" aria-label="Lệnh của giáo viên">
              {TEACHER_ACTIONS.map((action) => (
                <Button
                  key={action.id}
                  type="button"
                  variant={action.id === 'grade' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => runTeacher(action.id)}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          </aside>
          )}
        </div>
      </div>
    </section>
  )
}
