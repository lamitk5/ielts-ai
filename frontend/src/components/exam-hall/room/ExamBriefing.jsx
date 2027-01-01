import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Headphones,
  Layers,
  Mic,
  PenTool,
  Play,
  ShieldCheck,
} from 'lucide-react'
import Button from '../../common/Button'

const SKILL_BRIEFING = {
  READING: {
    icon: BookOpen,
    subtitle: 'IELTS Computer-Delivered · Reading Room',
    rules: [
      'Đề bài hiển thị song song: bài đọc bên trái (đánh chữ đoạn A, B, C...) và câu hỏi bên phải.',
      'Bôi đen cụm từ trong bài đọc để đánh dấu ý chính; bấm lại vào phần tô sáng để gỡ.',
      'Đọc kỹ giới hạn từ (ONE WORD ONLY / NO MORE THAN THREE WORDS) và chính tả trước khi nộp.',
      'Phòng này tập trung riêng kỹ năng Reading. Điểm số hiển thị là Ước lượng tham khảo.',
    ],
  },
  LISTENING: {
    icon: Headphones,
    subtitle: 'IELTS Computer-Delivered · Listening Room',
    rules: [
      'Trình phát audio được cố định ở đầu khung trái với nút phát, tạm dừng và điều chỉnh tốc độ.',
      'Tapescript được ẩn trong lúc làm bài theo đúng quy chuẩn thi máy và tự mở sau khi chấm/nộp.',
      'Kiểm tra kỹ chính tả, số đếm và giới hạn từ cho từng câu hỏi điền từ.',
      'Phòng này tập trung riêng kỹ năng Listening. Điểm số hiển thị là Ước lượng tham khảo.',
    ],
  },
  WRITING: {
    icon: PenTool,
    subtitle: 'IELTS Computer-Delivered · Writing Room',
    rules: [
      'Đề bài và bảng hướng dẫn cấu trúc ở khung trái; trình soạn thảo có đếm từ & đoạn trực tiếp bên phải.',
      'Bài viết được tự động lưu tạm trong phiên hiện tại để tránh mất dữ liệu khi chỉnh sửa.',
      'Đảm bảo số từ tối thiểu (150 từ cho Task 1, 250 từ cho Task 2) và trả lời trọn vẹn mọi vế đề.',
      'Kết quả chấm là Ước lượng tham khảo theo 4 tiêu chí IELTS Rubric, không phải điểm thi chính thức.',
    ],
  },
  SPEAKING: {
    icon: Mic,
    subtitle: 'IELTS Computer-Delivered · Speaking Interview Room',
    rules: [
      'Phỏng vấn trực tiếp theo luồng Part 1 → Part 2 (1 phút chuẩn bị, 2 phút nói) → Part 3.',
      'Cho phép quyền micro trong trình duyệt để ghi âm và nghe lại câu trả lời của bạn.',
      'Ở Part 2, hãy dùng đồng hồ chuẩn bị 01:00 để ghi nhanh các từ khóa bám sát cue card.',
      'Phản hồi nội dung và ngữ âm là Ước lượng tham khảo cục bộ, không tương đương giám khảo thật.',
    ],
  },
}

export default function ExamBriefing({ paper, groups, onStart }) {
  const meta = SKILL_BRIEFING[paper.skill] ?? SKILL_BRIEFING.READING
  const Icon = meta.icon
  const partSummary =
    groups.length > 1
      ? `${groups.length} phần (${groups.map((g) => g.label).join(' → ')})`
      : groups[0]?.label || '1 phần'

  return (
    <section className="exam-briefing-overlay" aria-label="Hướng dẫn trước khi làm bài">
      <div className="exam-briefing-card">
        <div className="exam-briefing-head">
          <span className="exam-briefing-icon" aria-hidden="true">
            <Icon size={22} />
          </span>
          <div>
            <p className="exam-briefing-eyebrow">{meta.subtitle}</p>
            <p className="font-display exam-briefing-heading">{paper.intro?.heading || paper.title}</p>
            {paper.format ? <p className="exam-briefing-format">{paper.format}</p> : null}
          </div>
        </div>

        <div className="exam-briefing-stats">
          <div className="exam-briefing-stat">
            <Clock size={16} aria-hidden="true" />
            <div>
              <span>Thời gian</span>
              <strong>{paper.minutes} phút</strong>
            </div>
          </div>
          <div className="exam-briefing-stat">
            <FileText size={16} aria-hidden="true" />
            <div>
              <span>Số lượng</span>
              <strong>
                {paper.skill === 'WRITING'
                  ? '1 bài viết'
                  : `${paper.questions.length} câu hỏi`}
              </strong>
            </div>
          </div>
          <div className="exam-briefing-stat">
            <Layers size={16} aria-hidden="true" />
            <div>
              <span>Cấu trúc</span>
              <strong>{partSummary}</strong>
            </div>
          </div>
          <div className="exam-briefing-stat">
            <ShieldCheck size={16} aria-hidden="true" />
            <div>
              <span>Thang điểm</span>
              <strong>Ước lượng tham khảo</strong>
            </div>
          </div>
        </div>

        <div className="exam-briefing-rules">
          <p className="exam-briefing-rules-title">Quy định phòng thi</p>
          <ul>
            {meta.rules.map((rule) => (
              <li key={rule}>
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="exam-briefing-actions">
          <Button type="button" variant="primary" onClick={onStart}>
            <Play size={15} aria-hidden="true" />
            <span>Bắt đầu làm bài</span>
          </Button>
          <Link to="/practice/exam" className="button button-secondary">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Chọn đề khác</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
