import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import AnimatedSection from '../common/AnimatedSection'

function CTASection() {
  return (
    <AnimatedSection className="final-cta-section final-cta-atelier" aria-labelledby="final-cta-title">
      <div className="final-cta-inner">
        <h2 id="final-cta-title" className="font-display">Sẵn sàng bắt đầu lộ trình IELTS?</h2>
        <p>Đánh giá nhanh 10 phút và mở lộ trình 4 kỹ năng.</p>
        <div className="final-cta-actions">
          <Link className="button btn-liquid button-primary button-lg" to="/assessment">
            <span className="button-label">Bắt đầu đánh giá năng lực</span>
          </Link>
          <Link className="final-cta-secondary" to="#skills">
            Luyện tập 4 kỹ năng
            <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </div>
    </AnimatedSection>
  )
}

export default CTASection
