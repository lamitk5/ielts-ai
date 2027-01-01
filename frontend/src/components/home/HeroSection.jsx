import { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Clock,
  Headphones,
  Mic2,
  PenLine,
  Target,
  Volume2,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import AnimatedSection from '../common/AnimatedSection'
import Icon from '../common/Icon'
import Button from '../common/Button'
import HeroSearch, { HeroSuggestions } from './HeroSearch'
import HeroBackground from './HeroBackground'
import HeroVisual from './HeroVisual'
import { useOptionalPreferences } from '../../features/preferences/PreferenceProvider'

const STUDIO_MODES = [
  {
    id: 'reading',
    label: 'Reading',
    icon: BookOpen,
    accent: 'sapphire',
    title: 'Bắt đúng dẫn chứng trong đoạn đọc',
    route: '/practice/reading',
    cta: 'Vào phòng Reading',
    highlight: 'more accurate summaries',
    highlightHint: 'Khớp ý "improve recall" → Đáp án B',
    meterLabel: 'Độ khớp dẫn chứng',
    meterValue: '92%',
    meterPercent: 92,
    coachNote: 'Khoanh sẵn mệnh đề chốt đáp án B.',
  },
  {
    id: 'listening',
    label: 'Listening',
    icon: Headphones,
    accent: 'emerald',
    title: 'Bắt bẫy chuyển ý trên sóng âm',
    route: '/practice/listening',
    cta: 'Vào phòng Listening',
    cue: '00:42 · “Opens at eight, though Sunday starts at nine.”',
    answerTag: 'normally → though',
    meterLabel: 'Tiến độ đoạn nghe',
    meterValue: '00:42 / 02:10',
    meterPercent: 38,
    coachNote: 'Khung nghe và câu hỏi tách riêng như phòng thi.',
  },
  {
    id: 'writing',
    label: 'Writing',
    icon: PenLine,
    accent: 'gold',
    title: 'Nâng cấp diễn đạt theo từng câu',
    route: '/practice/writing',
    cta: 'Vào phòng Writing',
    before: 'A very important way to fix big traffic problems.',
    after: 'A pivotal measure to mitigate severe urban congestion.',
    meterLabel: 'Lexical Resource',
    meterValue: 'Chuẩn học thuật',
    meterPercent: 84,
    coachNote: 'Gợi ý thay từ chuẩn theo 4 tiêu chí IELTS.',
  },
  {
    id: 'speaking',
    label: 'Speaking',
    icon: Mic2,
    accent: 'burgundy',
    title: 'Luyện phản xạ mạch lạc 2 phút',
    route: '/practice/speaking',
    cta: 'Vào phòng Speaking',
    cueTopic: 'Describe a quiet place where you enjoy studying.',
    cuePoints: ['Where it is', 'How often you visit', 'Why it helps you focus'],
    meterLabel: 'Thời lượng Part 2',
    meterValue: '01:45 / 02:00',
    meterPercent: 88,
    coachNote: 'Phát hiện từ đệm và gợi ý mở rộng ý tự nhiên.',
  },
]

const WAVE_BARS = [24, 52, 76, 40, 88, 62, 34, 94, 58, 74, 46, 82, 38, 66, 90, 48, 30, 72]

function EnMiniAvatar() {
  return (
    <span className="studio-en-avatar" aria-hidden="true">
      <svg viewBox="0 0 40 40" width="28" height="28" focusable="false">
        <circle cx="20" cy="20" r="19" fill="#162b4a" />
        <path d="M7 14 20 8l13 6-13 6Z" fill="#e5c16c" />
        <path d="M12 16h16v4l-8 4-8-4Z" fill="#0e1e36" />
        <circle cx="15" cy="23" r="4.2" fill="#fffdf8" />
        <circle cx="25" cy="23" r="4.2" fill="#fffdf8" />
        <circle cx="15.6" cy="23" r="2.1" fill="#10223d" />
        <circle cx="25.6" cy="23" r="2.1" fill="#10223d" />
        <path d="m18.2 27.5 1.8-2 1.8 2-1.8 3Z" fill="#d9a13b" />
      </svg>
    </span>
  )
}

function HeroSection() {
  const navigate = useNavigate()
  const preferenceContext = useOptionalPreferences()
  const translate = preferenceContext?.translate ?? ((_key, fallback) => fallback)
  const [activeModeId, setActiveModeId] = useState('reading')
  const activeMode = STUDIO_MODES.find((item) => item.id === activeModeId) ?? STUDIO_MODES[0]

  return (
    <AnimatedSection className="hero-section hero-section-full-bleed hero-editorial hero-atelier" aria-labelledby="hero-title">
      <HeroBackground />
      <div className="hero-ambient" aria-hidden="true">
        <span className="hero-ambient-grid" />
        <span className="hero-ambient-spotlight" />
        <span className="hero-ambient-vignette" />
      </div>
      <div className="hero-grid hero-grid-atelier">
        <div className="hero-content">
          <p className="eyebrow hero-eyebrow">{translate('heroEyebrow', 'IELTS 4 KỸ NĂNG • AI TUTOR 24/7')}</p>
          <h1 id="hero-title" className="font-display hero-title">
            <span className="hero-title-line">{translate('heroTitleLine1', 'Bứt phá Band điểm IELTS')}</span>{' '}
            <span className="hero-title-line">{translate('heroTitleLine2', 'cùng')} <span className="hero-title-phrase">{translate('heroTitlePhrase', 'Én')}</span></span>{' '}
            <span className="hero-title-line">{translate('heroTitleLine3', 'Độc quyền')}</span>
          </h1>
          <p className="hero-description">
            {preferenceContext?.preferences?.language === 'en'
              ? 'Practice Reading, Listening, Writing, and Speaking with instant guidance from Én.'
              : 'Luyện Reading, Listening, Writing và Speaking với phản hồi tức thì từ Én.'}
          </p>
          <HeroSearch />
          <div className="hero-cta-block">
            <div className="hero-actions" aria-label="Assessment actions">
              <Button size="lg" onClick={() => navigate('/assessment')}>
                {translate('assessment', 'Làm bài Test đánh giá năng lực')}
              </Button>
              <Link className="hero-secondary-action" to="/#skills">
                {translate('exploreSkills', 'Khám phá 4 kỹ năng')}
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </div>
            <p className="hero-cta-benefit">
              <Clock size={14} aria-hidden="true" />
              <span>10 phút · Biết ngay Band ước lượng</span>
            </p>
          </div>
          <HeroSuggestions />
        </div>

        <div className="hero-stage hero-stage-atelier">
          <HeroVisual />
          <div className="hero-studio-stack">
            <span className="studio-paper-sheet studio-paper-sheet-back" aria-hidden="true" />
            <span className="studio-paper-sheet studio-paper-sheet-mid" aria-hidden="true" />

            <div className="studio-float-chip studio-float-chip-live" aria-hidden="true">
              <span className="studio-live-dot" />
              <span>Én trực tuyến</span>
            </div>

            <div className="hero-studio-deck" data-accent={activeMode.accent} aria-label="Trải nghiệm nhanh 4 phòng học IELTS">
              <div className="hero-studio-glow" aria-hidden="true" />

              <div className="hero-studio-topbar">
                <div className="hero-studio-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="hero-studio-label">LUMEN LIVE STUDIO</span>
                <Link className="hero-studio-diagnostic" to="/diagnostic">
                  <Target size={13} aria-hidden="true" />
                  <span>Test 10 phút</span>
                </Link>
              </div>

              <div className="hero-studio-tabs" role="tablist" aria-label="Xem trước 4 kỹ năng">
                {STUDIO_MODES.map((mode) => {
                  const Icon = mode.icon
                  const selected = mode.id === activeMode.id
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={`hero-studio-tab ${selected ? 'is-selected' : ''}`.trim()}
                      data-accent={mode.accent}
                      onClick={() => setActiveModeId(mode.id)}
                    >
                      <Icon size={14} aria-hidden="true" />
                      <span>{mode.label}</span>
                    </button>
                  )
                })}
              </div>

              <div key={activeMode.id} className="hero-studio-canvas" aria-live="polite">
                <h2 className="font-display hero-studio-title">{activeMode.title}</h2>

                {activeMode.id === 'reading' ? (
                  <div className="studio-mock-paper">
                    <p>
                      “Participants using spaced retrieval produced{' '}
                      <mark className="studio-highlighter" tabIndex={0}>
                        {activeMode.highlight}
                        <span className="studio-highlighter-tip" role="note">
                          {activeMode.highlightHint}
                        </span>
                      </mark>{' '}
                      than those who reread once.”
                    </p>
                    <div className="studio-mock-answer">
                      <span className="studio-mock-pill">Đáp án B</span>
                    </div>
                  </div>
                ) : null}

                {activeMode.id === 'listening' ? (
                  <div className="studio-mock-audio">
                    <div className="studio-wave-row" aria-hidden="true">
                      <span className="studio-play-dot">
                        <Volume2 size={14} />
                      </span>
                      <div className="studio-wave-bars">
                        {WAVE_BARS.map((height, idx) => (
                          <span key={idx} style={{ height: `${height}%` }} />
                        ))}
                      </div>
                    </div>
                    <p className="studio-mock-cue">{activeMode.cue}</p>
                    <span className="studio-mock-pill">{activeMode.answerTag}</span>
                  </div>
                ) : null}

                {activeMode.id === 'writing' ? (
                  <div className="studio-mock-diff">
                    <p className="studio-diff-before">{activeMode.before}</p>
                    <p className="studio-diff-after">{activeMode.after}</p>
                  </div>
                ) : null}

                {activeMode.id === 'speaking' ? (
                  <div className="studio-mock-speaking">
                    <div className="studio-speaking-ring" aria-hidden="true">
                      <Icon name="microphone" size={18} />
                    </div>
                    <div>
                      <p className="studio-speaking-topic">{activeMode.cueTopic}</p>
                      <ul className="studio-speaking-points">
                        {activeMode.cuePoints.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : null}

                <div className="studio-micro-meter" aria-hidden="true">
                  <div className="studio-micro-meter-head">
                    <span>{activeMode.meterLabel}</span>
                    <strong>{activeMode.meterValue}</strong>
                  </div>
                  <div className="studio-micro-meter-track">
                    <span style={{ width: `${activeMode.meterPercent}%` }} />
                  </div>
                </div>

                <div className="hero-studio-coach studio-en-note">
                  <EnMiniAvatar />
                  <p>
                    <strong>Én:</strong> {activeMode.coachNote}
                  </p>
                </div>
              </div>

              <div className="hero-studio-footer hero-studio-footer-clean">
                <Link className="hero-studio-enter" to={activeMode.route}>
                  <span>{activeMode.cta}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AnimatedSection>
  )
}

export default HeroSection
