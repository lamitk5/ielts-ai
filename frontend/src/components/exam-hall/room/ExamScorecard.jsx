import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Eye,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import Button from '../../common/Button'
import { formatClock } from './examUtils'

export default function ExamScorecard({
  paper,
  summaryStats,
  elapsedSeconds,
  savedVocab,
  onSaveVocab,
  onInspectQuestion,
  onCloseScorecard,
  onGeneratePaper,
}) {
  if (!summaryStats) return null

  return (
    <section className="exam-scorecard-shell" aria-label="Tổng kết bài thi">
      <div className="exam-scorecard-inner">
        <header className="exam-scorecard-header">
          <div>
            <p className="exam-scorecard-eyebrow">TỔNG KẾT PHÒNG THI · ƯỚC LƯỢNG THAM KHẢO</p>
            <h2 className="font-display">
              Đúng {summaryStats.correct}/{summaryStats.total} câu ({summaryStats.accuracy}%)
            </h2>
            <p className="exam-scorecard-meta">
              {paper.intro?.heading || paper.title} · Thời gian làm bài: {formatClock(elapsedSeconds)} · Kết quả chỉ mang tính ước lượng tham khảo, không phải điểm IELTS chính thức.
            </p>
          </div>
          <div className="exam-scorecard-band">
            <span>Band ước lượng</span>
            <strong className="font-display">{summaryStats.bandEstimate.toFixed(1)}</strong>
            <small>Ước lượng tham khảo</small>
          </div>
        </header>

        <div className="exam-scorecard-toolbar">
          <Button type="button" variant="primary" size="sm" onClick={onCloseScorecard}>
            <Eye size={14} aria-hidden="true" />
            <span>Xem lại đề &amp; dẫn chứng</span>
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={onGeneratePaper}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>Làm đề mới</span>
          </Button>
          <Link to="/practice/exam" className="button button-secondary button-sm">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Chọn đề khác</span>
          </Link>
        </div>

        <div className="exam-review-list">
          {summaryStats.items.map((item) => {
            const vocabTerm = item.mark.span || item.mark.answer
            const isSaved = Boolean(vocabTerm && savedVocab[vocabTerm])
            return (
              <article
                key={item.question.id}
                className={`exam-review-item${item.mark.correct ? ' is-correct' : ' is-wrong'}`}
              >
                <div className="exam-review-top">
                  <span className="exam-review-status">
                    {item.mark.correct ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : (
                      <XCircle size={16} aria-hidden="true" />
                    )}
                    <strong>Câu {item.index}</strong> · {item.mark.correct ? 'Chính xác' : 'Cần xem lại'}
                  </span>
                  <div className="exam-review-answers">
                    <span>Bạn trả lời: <strong>{item.mark.written}</strong></span>
                    <span>Đáp án chuẩn: <strong>{item.mark.answer}</strong></span>
                  </div>
                </div>

                <p className="exam-review-prompt">{item.question.prompt}</p>
                <p className="exam-review-note">{item.mark.note}</p>

                {item.evidenceQuote ? (
                  <blockquote className="exam-evidence-quote" lang="en">
                    “{item.evidenceQuote}”
                  </blockquote>
                ) : null}

                <div className="exam-review-actions">
                  <button
                    type="button"
                    className="exam-tool-btn"
                    onClick={() => onInspectQuestion(item.index - 1)}
                  >
                    <Eye size={13} aria-hidden="true" />
                    <span>Xem dẫn chứng trên đề</span>
                  </button>

                  {vocabTerm && !item.question.long ? (
                    <button
                      type="button"
                      className="exam-tool-btn"
                      disabled={isSaved}
                      onClick={() =>
                        onSaveVocab(
                          vocabTerm,
                          item.mark.note,
                          item.evidenceQuote ?? item.question.prompt,
                        )
                      }
                    >
                      {isSaved ? <Check size={13} aria-hidden="true" /> : <BookmarkPlus size={13} aria-hidden="true" />}
                      <span>{isSaved ? 'Đã lưu ✓' : `Lưu "${vocabTerm}" vào Sổ từ vựng`}</span>
                    </button>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
