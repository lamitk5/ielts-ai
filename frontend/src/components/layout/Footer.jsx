import { Link } from 'react-router-dom'

const primaryFooterLinks = [
  { label: 'Trang chủ', to: '/' },
  { label: '4 kỹ năng', to: '/#skills' },
  { label: 'Én', to: '/#ai-tutor' },
  { label: 'Tiến độ', to: '/#progress' },
]

const workspaceFooterLinks = [
  { label: 'Kho đề luyện tập', to: '/practice' },
  { label: 'Phòng thi ảo', to: '/practice/exam' },
  { label: 'Sổ tay từ vựng', to: '/vocabulary' },
  { label: 'Lộ trình & Phân tích', to: '/analytics' },
]

function Footer() {
  return (
    <footer className="site-footer site-footer-atelier">
      <div className="footer-content footer-content-atelier">
        <div className="footer-brand-block">
          <Link className="footer-brand" to="/">
            IELTS AI Tutor
          </Link>
          <p className="footer-description">
            Én hỗ trợ luyện tập Reading, Listening, Writing và Speaking.
          </p>
        </div>

        <div className="footer-columns">
          <nav aria-label="Footer navigation" className="footer-column">
            <p className="footer-column-title">Khám phá</p>
            <div className="footer-links">
              {primaryFooterLinks.map((link) => (
                <Link key={link.label} to={link.to}>
                  {link.label}
                </Link>
              ))}
            </div>
          </nav>

          <div className="footer-column">
            <p className="footer-column-title">Không gian học</p>
            <div className="footer-links">
              {workspaceFooterLinks.map((link) => (
                <Link key={link.label} to={link.to}>
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className="footer-meta">A focused foundation for four-skill IELTS learning.</p>
    </footer>
  )
}

export default Footer
