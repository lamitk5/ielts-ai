import { BookmarkPlus, Check } from 'lucide-react'
import { useState } from 'react'
import GlassCard from '../common/GlassCard'
import { createVocabularyItem } from '../../services/vocabularyApi'

function QuestionResultList({ results = [] }) {
  const [savedIds, setSavedIds] = useState(() => new Set())
  const [savingId, setSavingId] = useState('')

  if (!results.length) return <p className="practice-result-empty">Chưa có dữ liệu câu hỏi để xem lại.</p>

  async function handleSaveVocab(item, index) {
    const key = item.questionId || `q-${index}`
    setSavingId(key)
    const raw = String(item.evidenceQuote || item.evidenceReference || item.explanation || '').trim()
    const word = raw.split(/[.,;:!?]/)[0].trim().slice(0, 68) || `Câu ${index + 1}`
    try {
      await createVocabularyItem({
        word,
        meaning: item.explanation || `Đáp án đúng: ${item.correctAnswer}`,
        exampleSentence: item.evidenceQuote || item.evidenceReference || '',
        note: `Xem lại kết quả · Câu ${index + 1}`,
        source: 'review',
      })
      setSavedIds((prev) => new Set(prev).add(key))
    } catch {
      // ignore offline error
    } finally {
      setSavingId('')
    }
  }

  return (
    <section aria-labelledby="question-results-title" className="objective-question-results">
      <h2 id="question-results-title" className="font-display">Xem lại từng câu</h2>
      <div className="objective-question-results-list practice-review-list">
        {results.map((item, index) => {
          const key = item.questionId || `q-${index}`
          const isSaved = savedIds.has(key)
          const evidence = item.evidenceQuote || item.evidenceReference
          return (
            <GlassCard
              key={key}
              className={`objective-question-result practice-review-item ${item.correct ? 'is-correct' : 'is-incorrect is-wrong'}`}
            >
              <div className="objective-question-result-header">
                <strong>Câu {index + 1}</strong>
                <span className={`status-pill ${item.correct ? 'status-mastered' : 'status-new'}`}>
                  {item.correct ? 'Đúng' : 'Chưa đúng'}
                </span>
              </div>
              <p>Đáp án của bạn: <b>{item.learnerAnswer || 'Chưa trả lời'}</b></p>
              {!item.correct && <p>Đáp án đúng: <b>{item.correctAnswer}</b></p>}
              {item.explanation && <p className="objective-question-evidence">{item.explanation}</p>}
              {evidence ? (
                <blockquote className="evidence-quote-box">
                  <small>Evidence: {evidence}</small>
                </blockquote>
              ) : null}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.45rem' }}>
                <button
                  type="button"
                  className="button button-secondary button-sm"
                  disabled={savingId === key || isSaved}
                  onClick={() => handleSaveVocab(item, index)}
                >
                  <span className="button-label">
                    {isSaved ? (
                      <><Check size={14} aria-hidden="true" /> Đã lưu</>
                    ) : (
                      <><BookmarkPlus size={14} aria-hidden="true" /> Lưu từ vựng</>
                    )}
                  </span>
                </button>
              </div>
            </GlassCard>
          )
        })}
      </div>
    </section>
  )
}

export default QuestionResultList
