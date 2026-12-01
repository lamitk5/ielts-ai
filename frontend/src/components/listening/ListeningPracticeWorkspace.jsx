import GlassCard from '../common/GlassCard'

export function ListeningPracticeWorkspace({ questions = [], answers = {}, onAnswer, passage = null }) {
  const lines = (passage?.paragraphs ?? []).filter((item) => item?.text)
  return (
    <div className="listening-practice-workspace">
      <GlassCard className="practice-boundary listening-media-boundary" role="status">
        <strong>Phát audio chưa được cấu hình</strong>
        <span>
          {lines.length
            ? 'Chưa có file nghe. Hãy đọc lời thoại đã phê duyệt bên dưới, rồi chọn đáp án.'
            : 'Bộ đề này chưa có media được phê duyệt. Không hiển thị nội dung nghe hay kết quả giả.'}
        </span>
      </GlassCard>
      {lines.length ? (
        <GlassCard className="listening-script" aria-label="Lời thoại">
          <p className="eyebrow">LỜI THOẠI</p>
          {passage.title ? <h2 className="font-display" lang="en">{passage.title}</h2> : null}
          {lines.map((line) => (
            <p key={line.id ?? line.text} lang="en">{line.text}</p>
          ))}
        </GlassCard>
      ) : null}
      {questions.map((question, index) => (
        <GlassCard className="practice-question" key={question.id}>
          <p className="practice-question-number">CÂU {index + 1}</p>
          <h2>{question.prompt}</h2>
          <div className="practice-options" role="radiogroup" aria-label={`Đáp án cho câu ${index + 1}`}>
            {(question.options ?? []).map((option, optionIndex) => {
              const value = String.fromCharCode(65 + optionIndex)
              return (
                <label key={option} className="practice-option">
                  <input
                    type="radio"
                    name={question.id}
                    value={value}
                    checked={answers[question.id] === value}
                    onChange={() => onAnswer?.(question.id, value)}
                  />
                  <span>{value}. {option}</span>
                </label>
              )
            })}
          </div>
        </GlassCard>
      ))}
    </div>
  )
}

export default ListeningPracticeWorkspace
