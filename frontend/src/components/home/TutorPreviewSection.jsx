import { useState } from 'react'
import { MessageSquareText, Sparkles } from 'lucide-react'
import AnimatedSection from '../common/AnimatedSection'
import SectionTitle from '../common/SectionTitle'

const previewConversations = [
  {
    prompt: 'Giải thích lỗi Writing của tôi',
    reply: 'Câu mở đoạn lặp từ “important” — đổi sang “pivotal” để nâng Lexical Resource.',
    tag: 'Writing Task 2',
  },
  {
    prompt: 'Vì sao đáp án Reading này sai?',
    reply: 'Đoạn B nói bản tóm tắt chính xác hơn, không nhắc tới tốc độ đọc nên D sai phạm vi.',
    tag: 'Reading',
  },
  {
    prompt: 'Luyện Speaking Part 2',
    reply: 'Nêu thẳng địa điểm trong 10 giây đầu, kèm 1 kỷ niệm cụ thể rồi chốt cảm giác tập trung.',
    tag: 'Speaking Part 2',
  },
]

function TutorPreviewSection() {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const active = previewConversations[selectedIndex]

  return (
    <AnimatedSection id="ai-tutor" className="tutor-preview-section tutor-preview-studio" aria-label="Én">
      <div className="tutor-preview-inner">
        <div className="tutor-studio-grid">
          <div className="tutor-studio-intro">
            <SectionTitle
              eyebrow="TRỢ GIẢNG ÉN"
              title="Học sâu hơn với phản hồi đúng lúc"
            />
            <div className="tutor-prompt-picker" aria-label="Ví dụ câu hỏi cho Én">
              {previewConversations.map((item, idx) => (
                <button
                  key={item.prompt}
                  type="button"
                  className={`tutor-prompt-option ${idx === selectedIndex ? 'is-active' : ''}`.trim()}
                  onClick={() => setSelectedIndex(idx)}
                >
                  <MessageSquareText size={15} aria-hidden="true" />
                  <span>{item.prompt}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="tutor-preview-card tutor-studio-stage" aria-live="polite">
            <div className="tutor-stage-head">
              <span className="tutor-stage-tag">{active.tag}</span>
            </div>

            <div className="tutor-dialogue-user">
              <span className="tutor-dialogue-role">Bạn hỏi</span>
              <p>{active.prompt}</p>
            </div>

            <div className="tutor-dialogue-en">
              <span className="tutor-dialogue-role">
                <Sparkles size={12} aria-hidden="true" />
                Én phân tích
              </span>
              <p>{active.reply}</p>
            </div>
          </div>
        </div>
      </div>
    </AnimatedSection>
  )
}

export default TutorPreviewSection
