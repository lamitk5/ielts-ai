import { ArrowRight, Clock, Compass, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import GlassCard from '../components/common/GlassCard'

const assessmentPaths = [
  { name: 'Reading', route: '/practice/reading', copy: 'Làm quen với bài đọc học thuật, dạng câu hỏi và đo độ chính xác theo từng bộ đề.' },
  { name: 'Listening', route: '/practice/listening', copy: 'Luyện nghe audio chuẩn IELTS và đối chiếu đáp án chi tiết ngay sau khi nộp.' },
  { name: 'Writing', route: '/practice/writing', copy: 'Viết bài Task 1 / Task 2 và nhận phân tích ngữ pháp, cấu trúc lập luận minh bạch.' },
  { name: 'Speaking', route: '/practice/speaking', copy: 'Ghi âm trực tiếp, phân tích phát âm & ngữ pháp cục bộ theo chủ đề Part 1–3.' },
]

function AssessmentPage() {
  return (
    <section className="assessment-page" aria-labelledby="assessment-title">
      <div className="assessment-page-header">
        <p className="eyebrow">LỘ TRÌNH CÁ NHÂN</p>
        <h1 id="assessment-title" className="font-display">Đánh giá năng lực IELTS</h1>
        <p className="foundation-copy" style={{ marginInline: 0 }}>
          Làm bài kiểm tra nhanh 10 phút để ước lượng Band khởi điểm và nhận lộ trình học cá nhân hóa, hoặc chọn trực tiếp một kỹ năng bên dưới.
        </p>
      </div>

      <GlassCard
        className="diagnostic-card"
        style={{
          marginBottom: '1.5rem',
          padding: 'clamp(1.25rem, 3vw, 1.85rem)',
          display: 'grid',
          gap: '0.9rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <span className="status-pill status-new">
            <Sparkles size={13} aria-hidden="true" /> KHUYÊN DÙNG CHO NGƯỜI MỚI
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            <Clock size={14} aria-hidden="true" /> 10 phút · 12 câu hỏi
          </span>
        </div>
        <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(1.45rem, 2.6vw, 2rem)' }}>
          Bài kiểm tra đầu vào IELTS (10 phút)
        </h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.65, maxWidth: '62ch' }}>
          Đo nhanh Reading, Listening ngữ cảnh, Từ vựng &amp; Ngữ pháp học thuật, và Tư duy Writing Task 2. Hệ thống tự động lưu ước lượng Band để xây dựng lộ trình 3 giai đoạn trên trang Lộ trình.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <Link className="button btn-liquid button-primary button-lg" to="/diagnostic">
            <span className="button-label">
              Làm bài test đầu vào ngay <ArrowRight size={16} aria-hidden="true" />
            </span>
          </Link>
          <Link className="button button-secondary button-md" to="/study-plan">
            <span className="button-label">
              <Compass size={15} aria-hidden="true" /> Xem lộ trình nâng band
            </span>
          </Link>
        </div>
      </GlassCard>

      <div className="assessment-paths">
        {assessmentPaths.map((path) => (
          <GlassCard className="assessment-path" key={path.name}>
            <p className="assessment-path-label">{path.name}</p>
            <p>{path.copy}</p>
            <Link className="button btn-liquid button-secondary button-md" to={path.route}>
              Bắt đầu với {path.name}
            </Link>
          </GlassCard>
        ))}
      </div>
    </section>
  )
}

export default AssessmentPage
