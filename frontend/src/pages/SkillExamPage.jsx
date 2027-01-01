import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FileText,
  Headphones,
  Highlighter,
  Layers,
  Mic,
  PenTool,
  PlusCircle,
  Search,
  ShieldCheck,
  SpellCheck,
  Timer,
} from 'lucide-react'
import UiIcon from '../components/common/Icon'
import GlassCard from '../components/common/GlassCard'
import SkillExamRoom from '../components/exam-hall/SkillExamRoom'
import { SKILL_EXAMS, BANK_NOTE, findPaper, findSkillExam, papersFor } from '../features/exam-hall/skillLessons'
import { listContributedPapers } from '../features/exam-hall/userPaper'
import '../styles/skill-exam.css'
import '../styles/exam-lobby.css'

const SKILL_META = {
  LISTENING: {
    icon: Headphones,
    difficulty: 'Band 5.0 – 8.5',
    questionTypes: ['Form / Note', 'Map / Plan', 'Matching', 'Multiple Choice'],
    guide: 'Luyện nghe 4 phần với trình phát audio tích hợp, ẩn tapescript trong lúc thi và đối chiếu dẫn chứng sau khi nộp.',
    filters: [
      { id: 'ALL', label: 'Tất cả' },
      { id: 'PART_1_2', label: 'Part 1–2', match: (p) => /part [12]\b/i.test(p.format || '') },
      { id: 'PART_3_4', label: 'Part 3–4', match: (p) => /part [34]\b/i.test(p.format || '') },
      { id: 'FORM_MAP', label: 'Form / Map', match: (p) => /form|map|plan|notes|short answer/i.test(p.format || '') },
      { id: 'MATCH_MCQ', label: 'Matching / MCQ', match: (p) => /matching|multiple choice/i.test(p.format || '') },
    ],
  },
  READING: {
    icon: BookOpen,
    difficulty: 'Band 5.5 – 8.5',
    questionTypes: ['TFNG / YNNG', 'Matching Headings', 'Summary', 'Multiple Choice'],
    guide: 'Màn hình chia đôi chuẩn thi máy: bài đọc đánh số đoạn (A, B, C...) bên trái, câu hỏi & bảng nhảy câu bên phải.',
    filters: [
      { id: 'ALL', label: 'Tất cả' },
      { id: 'TFNG', label: 'TFNG / YNNG', match: (p) => /true\/false|yes\/no/i.test(p.format || '') },
      { id: 'MATCH', label: 'Matching', match: (p) => /matching/i.test(p.format || '') },
      { id: 'SUMMARY', label: 'Completion', match: (p) => /summary|completion|short answer/i.test(p.format || '') },
      { id: 'MCQ', label: 'Multiple Choice', match: (p) => /multiple choice/i.test(p.format || '') },
    ],
  },
  WRITING: {
    icon: PenTool,
    difficulty: 'Band 5.5 – 8.0',
    questionTypes: ['Task 1 Chart / Process', 'Task 1 Letter', 'Task 2 Essay'],
    guide: 'Đọc đề bài kèm thông số tối thiểu bên trái, soạn thảo với bộ đếm từ thực, số đoạn văn và tự động lưu bên phải.',
    filters: [
      { id: 'ALL', label: 'Tất cả' },
      { id: 'TASK_1', label: 'Task 1', match: (p) => /task 1/i.test(`${p.format || ''} ${p.intro?.heading || ''}`) },
      { id: 'TASK_2', label: 'Task 2', match: (p) => /task 2/i.test(`${p.format || ''} ${p.intro?.heading || ''}`) },
    ],
  },
  SPEAKING: {
    icon: Mic,
    difficulty: 'Band 5.0 – 8.5',
    questionTypes: ['Part 1 Interview', 'Part 2 Cue Card', 'Part 3 Discussion', 'Full Interview'],
    guide: 'Quy trình phỏng vấn chuẩn Part 1 → 2 → 3 với thẻ gợi ý, đồng hồ chuẩn bị 1 phút và trình ghi âm trực tiếp.',
    filters: [
      { id: 'ALL', label: 'Tất cả' },
      { id: 'PART_1', label: 'Part 1', match: (p) => /part 1\b/i.test(`${p.format || ''} ${p.intro?.heading || ''}`) },
      { id: 'PART_2', label: 'Part 2', match: (p) => /part 2\b/i.test(`${p.format || ''} ${p.intro?.heading || ''}`) },
      { id: 'PART_3', label: 'Part 3', match: (p) => /part 3\b/i.test(`${p.format || ''} ${p.intro?.heading || ''}`) },
      { id: 'FULL', label: 'Full 3 Parts', match: (p) => /full speaking/i.test(p.format || '') },
    ],
  },
}

const COMPUTER_STEPS = [
  {
    icon: Layers,
    title: 'Chia đôi màn hình độc lập',
    desc: 'Bài đọc, audio hoặc đề bài cố định bên trái; phiếu trả lời cuộn riêng bên phải.',
  },
  {
    icon: Timer,
    title: 'Đồng hồ & thanh nhảy câu',
    desc: 'Theo dõi thời gian còn lại, trạng thái đã làm / gắn cờ và chuyển nhanh từng câu.',
  },
  {
    icon: Highlighter,
    title: 'Đánh dấu & cỡ chữ linh hoạt',
    desc: 'Tùy chỉnh cỡ chữ A-/A+, bôi vàng dẫn chứng trong bài đọc và ghi chú nhanh.',
  },
  {
    icon: CheckCircle2,
    title: 'Kiểm tra trước khi nộp',
    desc: 'Hệ thống nhắc các câu bỏ trống hoặc đang gắn cờ trước khi chấm và gạch dẫn chứng.',
  },
]

const EXAM_RULES = [
  {
    icon: Clock,
    title: 'Thời gian chuẩn',
    desc: 'Listening 30 phút, Reading 60 phút, Writing 60 phút (Task 1 ~20\', Task 2 ~40\'), Speaking 11–14 phút.',
  },
  {
    icon: FileText,
    title: 'Định dạng đáp án',
    desc: 'Không phân biệt chữ hoa/thường; cần giữ đúng số ít/số nhiều và viết đúng TRUE/FALSE/NOT GIVEN.',
  },
  {
    icon: SpellCheck,
    title: 'Chính tả & ký hiệu',
    desc: 'Từ sai chính tả trong Listening/Reading không được tính điểm; kiểm tra kỹ số liệu, ngày tháng và đơn vị.',
  },
  {
    icon: AlertCircle,
    title: 'Giới hạn số từ',
    desc: 'Luôn đọc kỹ yêu cầu (vd: NO MORE THAN TWO WORDS AND/OR A NUMBER). Writing cần đạt tối thiểu 150 / 250 từ.',
  },
]

const FEATURED_COUNT = 3

function SkillRoomCard({ item }) {
  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('ALL')

  const meta = SKILL_META[item.skill] ?? SKILL_META.READING
  const Icon = meta.icon
  const allPapers = useMemo(() => papersFor(item.skill), [item.skill])

  const isFiltered = query.trim().length > 0 || activeFilter !== 'ALL'

  const filteredPapers = useMemo(() => {
    const filterDef = meta.filters.find((entry) => entry.id === activeFilter)
    const needle = query.trim().toLowerCase()

    return allPapers.filter((paper) => {
      if (filterDef && filterDef.match && !filterDef.match(paper)) return false
      if (!needle) return true
      const haystack = `${paper.intro?.heading ?? ''} ${paper.format ?? ''} ${paper.paperId ?? ''}`.toLowerCase()
      return haystack.includes(needle)
    })
  }, [allPapers, activeFilter, meta.filters, query])

  const featuredPapers = isFiltered ? filteredPapers : allPapers.slice(0, FEATURED_COUNT)
  const extraPapers = isFiltered ? [] : allPapers.slice(FEATURED_COUNT)

  return (
    <GlassCard className="exam-centre-card exam-skill-card">
      <div className="exam-skill-card-head">
        <div className="exam-skill-card-badges">
          <span className="exam-skill-icon" aria-hidden="true">
            {item.skill === 'LISTENING' ? <UiIcon name="headphones" size={18} /> : item.skill === 'READING' ? <UiIcon name="book-open" size={18} /> : item.skill === 'SPEAKING' ? <UiIcon name="microphone" size={18} /> : <Icon size={18} />}
          </span>
          <span className="exam-meta-pill">
            <Clock size={12} aria-hidden="true" />
            {item.minutes} phút
          </span>
          <span className="exam-meta-pill exam-meta-pill-accent">
            {meta.difficulty}
          </span>
        </div>
        <span className="exam-meta-pill">{allPapers.length} đề</span>
      </div>

      <div className="exam-skill-title-row">
        <h2>{item.title}</h2>
        <p>{meta.guide}</p>
      </div>

      <div className="exam-type-filter-row" role="group" aria-label={`Lọc dạng bài ${item.title}`}>
        {meta.filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            className={`exam-type-chip ${activeFilter === filter.id ? 'is-active' : ''}`.trim()}
            aria-pressed={activeFilter === filter.id}
            onClick={() => setActiveFilter(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="exam-paper-browser">
        <div className="exam-paper-search-wrap">
          <Search size={14} className="exam-paper-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="exam-paper-search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Tìm nhanh trong ${allPapers.length} đề ${item.title}...`}
            aria-label={`Tìm đề ${item.title}`}
          />
        </div>

        {featuredPapers.length === 0 ? (
          <p className="exam-paper-empty">Không có đề phù hợp bộ lọc hiện tại.</p>
        ) : (
          <ul className="exam-paper-list">
            {featuredPapers.map((paper) => (
              <li key={paper.paperId}>
                <Link className="exam-paper-link" to={`/practice/exam/${item.id}/${paper.paperId}`}>
                  <span className="exam-paper-title">{paper.intro.heading}</span>
                  {paper.format ? <span className="exam-paper-format">{paper.format}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {extraPapers.length > 0 ? (
          <details className="exam-paper-drawer">
            <summary className="exam-paper-drawer-summary">
              <ChevronDown size={15} aria-hidden="true" />
              <span>Xem thêm {extraPapers.length} đề {item.title}</span>
            </summary>
            <ul className="exam-paper-list">
              {extraPapers.map((paper) => (
                <li key={paper.paperId}>
                  <Link className="exam-paper-link" to={`/practice/exam/${item.id}/${paper.paperId}`}>
                    <span className="exam-paper-title">{paper.intro.heading}</span>
                    {paper.format ? <span className="exam-paper-format">{paper.format}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>

      <div className="exam-skill-card-footer">
        <Link
          to={`/practice/exam/${item.id}`}
          className="exam-lobby-btn"
        >
          Vào phòng {item.title}
        </Link>
      </div>
    </GlassCard>
  )
}

export default function SkillExamPage() {
  const { skill, paperId } = useParams()
  const [contributed, setContributed] = useState([])
  const exam = paperId ? findPaper(skill, paperId) : findSkillExam(skill)

  useEffect(() => {
    if (skill) return undefined
    let active = true
    listContributedPapers().then((items) => {
      if (active) setContributed(Array.isArray(items) ? items : [])
    })
    return () => { active = false }
  }, [skill])

  if (exam) return <SkillExamRoom key={`${exam.skill}-${exam.paperId}`} exam={exam} />

  return (
    <section className="exam-lobby-page skill-exam-lobby" aria-labelledby="skill-lobby-title">
      <GlassCard className="exam-centre-card exam-centre-hero">
        <header className="exam-centre-hero-head">
          <p className="eyebrow">Phòng thi ảo chuẩn IELTS trên máy</p>
          <h1 id="skill-lobby-title">Chọn một kỹ năng</h1>
          <p className="exam-centre-lead">
            Mỗi phòng thi tách biệt một kỹ năng theo đúng trải nghiệm Computer-Delivered IELTS: đồng hồ đếm ngược, bảng nhảy câu hỏi, tách đề và phiếu trả lời độc lập. {BANK_NOTE}
          </p>
        </header>

        <div className="exam-centre-steps" aria-label="Cách hoạt động phòng thi trên máy">
          {COMPUTER_STEPS.map((step) => {
            const StepIcon = step.icon
            return (
              <div key={step.title} className="exam-centre-step">
                <span className="exam-centre-step-icon" aria-hidden="true">
                  <StepIcon size={16} />
                </span>
                <div>
                  <strong>{step.title}</strong>
                  <span>{step.desc}</span>
                </div>
              </div>
            )
          })}
        </div>
      </GlassCard>

      <div className="exam-centre-strip">
        <GlassCard className="exam-centre-card exam-strip-card">
          <div className="exam-strip-copy">
            <p className="eyebrow">Phiên thi đầy đủ 4 kỹ năng</p>
            <h2>Thi thử toàn bài</h2>
            <p>
              Làm liền mạch Listening, Reading, Writing và Speaking trong một phiên thi có tính giờ và báo cáo band ước lượng tham khảo.
            </p>
          </div>
          <Link to="/mock-tests" className="exam-lobby-btn">
            <ClipboardCheck size={16} aria-hidden="true" />
            <span>Thi thử toàn bài</span>
          </Link>
        </GlassCard>

        <GlassCard className="exam-centre-card exam-strip-card">
          <div className="exam-strip-copy">
            <p className="eyebrow">Kho đề cá nhân</p>
            <h2>Tự nhập đề</h2>
            <p>
              Dán nội dung đề bài hoặc tải ảnh đề Reading, Listening, Writing, Speaking để luyện ngay trong phòng thi ảo.
            </p>
          </div>
          <Link to="/practice/exam/new" className="exam-lobby-btn exam-lobby-btn-secondary">
            <PlusCircle size={16} aria-hidden="true" />
            <span>Thêm đề từ bài viết hoặc ảnh</span>
          </Link>
        </GlassCard>
      </div>

      <div className="exam-skill-grid">
        {SKILL_EXAMS.map((item) => (
          <SkillRoomCard key={item.id} item={item} />
        ))}
      </div>

      <GlassCard className="exam-centre-card exam-rules-panel" aria-labelledby="exam-rules-title">
        <div className="exam-rules-head">
          <p className="eyebrow">Quy tắc &amp; Mẹo phòng thi</p>
          <h2 id="exam-rules-title">Lưu ý trước khi bấm bắt đầu</h2>
        </div>
        <div className="exam-rules-grid">
          {EXAM_RULES.map((rule) => {
            const RuleIcon = rule.icon
            return (
              <article key={rule.title} className="exam-rule-item">
                <h3>
                  <RuleIcon size={15} aria-hidden="true" />
                  <span>{rule.title}</span>
                </h3>
                <p>{rule.desc}</p>
              </article>
            )
          })}
        </div>
      </GlassCard>

      <GlassCard className="exam-centre-card exam-contributed-panel">
        <p className="eyebrow">Đóng góp từ cộng đồng</p>
        <h2>Đề người học đã thêm</h2>
        {contributed.length === 0 ? (
          <p>Chưa có đề nào được nhận. Chỉ đề hợp lệ mới vào kho, kèm tên người thêm.</p>
        ) : (
          <ul className="exam-paper-list">
            {contributed.map((item) => (
              <li key={item.id}>
                <Link className="exam-paper-link" to={`/practice/exam/shared/${item.id}`}>
                  <span className="exam-paper-title">
                    {item.paper?.exam?.intro?.heading || item.paper?.exam?.title}
                  </span>
                  <span className="exam-paper-format">
                    <ShieldCheck size={12} aria-hidden="true" style={{ display: 'inline', marginRight: 4 }} />
                    Nguồn: {item.contributorName}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </section>
  )
}
