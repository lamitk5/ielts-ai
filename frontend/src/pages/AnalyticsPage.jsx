import { Link } from 'react-router-dom'
import { TrendingDown } from 'lucide-react'
import Icon from '../components/common/Icon'
import LottieSlot from '../components/common/LottieSlot'
import { useEffect, useState } from 'react'
import GlassCard from '../components/common/GlassCard'
import { getLearningAnalytics } from '../services/learningEnhancementsApi'

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    getLearningAnalytics().then(setAnalytics).catch((cause) => setError(cause.message))
  }, [])

  const questionTypes = Array.isArray(analytics?.questionTypes) ? analytics.questionTypes : []

  return (
    <section className="learning-page analytics-page" aria-labelledby="analytics-title">
      <div className="search-page-header">
        <p className="eyebrow">LEARNING ANALYTICS</p>
        <h1 id="analytics-title" className="font-display">Tiến độ &amp; phân tích</h1>
        <p className="foundation-copy">Chỉ hiển thị những gì đã có từ kết quả luyện tập thực tế của bạn.</p>
      </div>
      {error ? <div className="inline-error" role="alert">{error}</div> : null}
      {!analytics ? (
        <p role="status" className="search-status"><LottieSlot name="loading" size={20} /> Đang tải phân tích…</p>
      ) : analytics.hasEvidence ? (
        <>
          <div className="analytics-skill-grid">
            {analytics.skills.map((item) => (
              <GlassCard key={item.skill}>
                <p className="eyebrow">{item.skill}</p>
                <strong>{item.accuracyPercent == null ? 'Chưa đủ dữ liệu' : `${Math.round(item.accuracyPercent)}% chính xác`}</strong>
                <span>{item.completedAttempts} lượt hoàn thành</span>
              </GlassCard>
            ))}
          </div>
          <GlassCard className="analytics-question-types">
            <h2>Hiệu suất theo dạng câu hỏi</h2>
            {questionTypes.length > 0 ? (
              <>
                {questionTypes.map((item) => (
                  <div className="analytics-row" key={item.questionType}>
                    <span>{item.questionType}</span>
                    <strong>{Math.round(item.accuracyPercent)}%</strong>
                    <div className="analytics-bar">
                      <span style={{ width: `${item.accuracyPercent}%` }} />
                    </div>
                  </div>
                ))}
                <p className="analytics-callout">
                  <TrendingDown size={16} /> Điểm cần chú ý: {analytics.weakestArea ?? 'Chưa xác định'}
                </p>
              </>
            ) : (
              <div style={{ display: 'grid', gap: '0.85rem', justifyItems: 'start', marginTop: '0.5rem' }}>
                <p className="foundation-copy" style={{ margin: 0 }}>
                  Hoàn thành thêm bài luyện Reading/Listening để xem chi tiết độ chính xác theo từng dạng câu hỏi.
                </p>
                <Link className="button button-secondary button-sm" to="/practice">
                  Luyện thêm đề ngay
                </Link>
              </div>
            )}
          </GlassCard>
        </>
      ) : (
        <GlassCard className="learning-empty-state">
          <LottieSlot name="empty" size={32} fallback={<Icon name="bar-chart-2" size={32} />} />
          <h2>Chưa đủ dữ liệu để phân tích</h2>
          <p>Hoàn thành thêm bài luyện để mở khóa xu hướng.</p>
          <Link to="/practice">Luyện tập ngay</Link>
        </GlassCard>
      )}
    </section>
  )
}
