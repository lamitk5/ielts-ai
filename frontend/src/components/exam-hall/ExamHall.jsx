import { useEffect, useState } from 'react'
import {
  BookOpen,
  GraduationCap,
  Headphones,
  Mic,
  PenTool,
  Pin,
  Play,
  Target,
  Volume2,
} from 'lucide-react'
import GlassCard from '../common/GlassCard'
import Button from '../common/Button'
import {
  ESTIMATE_DISCLAIMER,
  EXAM_STATIONS,
  SAMPLE_LISTENING,
  SAMPLE_READING,
  SAMPLE_SPEAKING,
  SAMPLE_WRITING_PROMPT,
} from '../../features/exam-hall/examHallContract'
import '../../styles/exam-hall.css'

function canSpeakSample() {
  return typeof window !== 'undefined'
    && typeof window.speechSynthesis?.speak === 'function'
    && typeof window.SpeechSynthesisUtterance === 'function'
}

function speakSampleScript() {
  const synth = window.speechSynthesis
  if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return
  synth.cancel()
  const utterance = new window.SpeechSynthesisUtterance(SAMPLE_LISTENING.script.join(' '))
  utterance.lang = 'en-GB'
  synth.speak(utterance)
}

function speakExaminerGreeting() {
  const synth = window.speechSynthesis
  if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return
  synth.cancel()
  const utterance = new window.SpeechSynthesisUtterance(
    'Good afternoon. My name is Dr. Victoria Sinclair. Welcome to your IELTS Speaking test. Let us begin.'
  )
  utterance.lang = 'en-GB'
  synth.speak(utterance)
}

const ROOM_METADATA = {
  LISTENING: {
    roomNumber: '01',
    name: 'Phòng Thi Nghe',
    subtitle: 'Listening Audio Examination Lab',
    duration: '30 phút · 40 câu hỏi',
    standard: 'Âm thanh chuẩn quốc tế UK/US',
    Icon: Headphones,
  },
  READING: {
    roomNumber: '02',
    name: 'Phòng Thi Đọc',
    subtitle: 'Academic Reading Examination Hall',
    duration: '60 phút · 40 câu hỏi',
    standard: 'Định dạng 2 cột Computer-Delivered',
    Icon: BookOpen,
  },
  WRITING: {
    roomNumber: '03',
    name: 'Phòng Thi Viết',
    subtitle: 'Academic Writing Examination Studio',
    duration: '60 phút · Task 1 & Task 2',
    standard: 'Bộ đếm từ thực & Tự động lưu trữ',
    Icon: PenTool,
  },
  SPEAKING: {
    roomNumber: '04',
    name: 'Phòng Thi Vấn Đáp',
    subtitle: '1-on-1 Speaking Interview Studio',
    duration: '11 - 14 phút · Đối thoại 3 Parts',
    standard: 'Giám khảo ảo AI chuẩn British Council',
    Icon: Mic,
  },
}

export default function ExamHall({
  skill = 'LISTENING',
  sectionIndex = 0,
  sectionCount = 4,
  onSelectStation,
  children,
}) {
  const [readingZoom, setReadingZoom] = useState(1)
  const [showListeningScript, setShowListeningScript] = useState(true)

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [skill])

  const speechReady = canSpeakSample()
  const currentRoom = ROOM_METADATA[skill] || ROOM_METADATA.LISTENING
  const RoomIcon = currentRoom.Icon

  return (
    <section className="exam-hall" aria-label="Phòng thi ảo">
      <div className="exam-hall-hub mb-6">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--hall-accent)]">
              Khu Vực Thi Ảo Chuẩn IELTS
            </span>
            <p className="text-xs text-[var(--hall-muted)] m-0">
              4 phòng thi chuyên biệt — Lựa chọn phòng hoặc chuyển tiếp theo trình tự thi
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="exam-hall-status-dot w-2 h-2 rounded-full" />
            <span className="exam-hall-status-text font-medium">Hệ thống giám thị ảo: Đang kết nối</span>
          </div>
        </div>

        <div className="exam-hall-stations" role="group" aria-label="Trạm kỹ năng">
          {EXAM_STATIONS.map((station) => {
            const isActive = station.skill === skill
            const meta = ROOM_METADATA[station.skill] || ROOM_METADATA.LISTENING
            const StationIcon = meta.Icon
            const isCompleted = station.order < sectionIndex

            return (
              <button
                key={station.id}
                type="button"
                className={`exam-hall-station${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                aria-label={station.label}
                onClick={() => onSelectStation && onSelectStation(station.order)}
              >
                <div className="flex items-start justify-between gap-1 mb-1">
                  <span className="exam-hall-station-index" aria-hidden="true">
                    Phòng {meta.roomNumber || String(station.order + 1).padStart(2, '0')}
                  </span>
                  <StationIcon size={16} aria-hidden="true" style={{ color: 'var(--hall-accent)' }} />
                </div>
                <span className="exam-hall-station-label block text-sm font-semibold">{station.label}</span>
                <span className="exam-hall-station-meta text-[11px] block mt-1">
                  {isActive ? 'Đang làm bài' : isCompleted ? 'Đã hoàn tất' : meta.duration?.split('·')[0]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="exam-hall-examiner-bar flex items-center justify-between flex-wrap gap-3 p-3.5 rounded-xl mb-6">
        <figure className="exam-hall-examiner flex items-center gap-3 m-0">
          <div className="exam-hall-examiner-avatar relative w-10 h-10 rounded-full flex items-center justify-center shrink-0">
            <GraduationCap size={18} aria-hidden="true" />
            <span className="exam-hall-status-dot absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full" />
          </div>
          <div>
            <figcaption className="text-xs sm:text-sm font-serif font-bold text-[var(--hall-accent)]">
              Giám khảo ảo
            </figcaption>
            <p className="text-[11px] text-[var(--hall-muted)] m-0">
              Mô phỏng tiêu chuẩn British Council / IDP • Giám sát phiên thi {sectionIndex + 1}/{sectionCount}
            </p>
          </div>
        </figure>

        <div className="flex items-center gap-2">
          {speechReady && (
            <Button
              variant="secondary"
              size="sm"
              onClick={skill === 'LISTENING' ? speakSampleScript : speakExaminerGreeting}
              className="text-xs inline-flex items-center gap-1.5"
              title="Kiểm tra âm thanh giám khảo"
            >
              <Volume2 size={14} aria-hidden="true" />
              <span>Nghe giám khảo chào</span>
            </Button>
          )}
          <span className="hidden sm:inline-block px-2.5 py-1 rounded text-[11px] font-medium bg-[var(--hall-accent-bg)] text-[var(--hall-accent)] border border-[var(--hall-border)]">
            Phòng {currentRoom.roomNumber} / 04
          </span>
        </div>
      </div>

      {skill === 'LISTENING' && (
        <div className="exam-hall-room-view exam-hall-listening-room space-y-6">
          <GlassCard className="exam-hall-room-header p-5 border-l-4 border-l-[var(--hall-accent)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <RoomIcon size={18} aria-hidden="true" style={{ color: 'var(--hall-accent)' }} />
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--hall-accent)]">
                    Phòng {currentRoom.roomNumber} · {currentRoom.subtitle}
                  </span>
                </div>
                <h2 className="font-serif text-2xl font-bold text-[var(--hall-ink)] mt-1">
                  Phòng Thi Nghe · Listening Lab
                </h2>
                <p className="text-xs text-[var(--hall-muted)] mt-1">
                  Đoạn băng mô phỏng đoạn hội thoại mẫu. Nghe cẩn thận và điền câu trả lời vào phiếu bài làm.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={speakSampleScript}
                  disabled={!speechReady}
                  className="inline-flex items-center gap-1.5"
                >
                  <Play size={14} aria-hidden="true" />
                  <span>Phát audio mẫu</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowListeningScript(!showListeningScript)}
                >
                  {showListeningScript ? 'Ẩn Script' : 'Xem Script'}
                </Button>
              </div>
            </div>

            {showListeningScript && (
              <div className="mt-4 pt-4 border-t border-[var(--hall-border)]">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--hall-accent)]">
                    Băng ghi âm mẫu (Transcript)
                  </h4>
                  <span className="text-[11px] text-[var(--hall-muted)]">
                    Chủ đề: {SAMPLE_LISTENING.title}
                  </span>
                </div>
                <div className="exam-hall-transcript font-sans text-xs sm:text-sm space-y-1.5" lang="en">
                  {SAMPLE_LISTENING.script.map((line, idx) => (
                    <p key={idx} className="leading-relaxed">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </GlassCard>

          <div className="exam-hall-workspace">{children}</div>
        </div>
      )}

      {skill === 'READING' && (
        <div className="exam-hall-room-view exam-hall-reading-room space-y-6">
          <div className="exam-hall-room-banner flex items-center justify-between p-4 rounded-xl">
            <div>
              <div className="flex items-center gap-2">
                <RoomIcon size={18} aria-hidden="true" style={{ color: 'var(--hall-accent)' }} />
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--hall-accent)]">
                  Phòng {currentRoom.roomNumber} · {currentRoom.subtitle}
                </span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-[var(--hall-ink)] mt-1">
                Phòng Thi Đọc · Reading Hall
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--hall-muted)] hidden md:inline">Cỡ chữ bài đọc:</span>
              <button
                type="button"
                onClick={() => setReadingZoom(Math.max(0.9, readingZoom - 0.1))}
                className="exam-hall-zoom-btn"
                title="Giảm cỡ chữ"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setReadingZoom(Math.min(1.3, readingZoom + 0.1))}
                className="exam-hall-zoom-btn"
                title="Tăng cỡ chữ"
              >
                A+
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <GlassCard className="exam-hall-pane-card lg:col-span-6 p-5 sm:p-6 space-y-4 max-h-[750px] overflow-y-auto">
              <div className="border-b border-[var(--hall-border)] pb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--hall-accent)]">
                  Reading Passage 1
                </span>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[var(--hall-ink)] mt-1">
                  {SAMPLE_READING.title}
                </h3>
                <p className="text-xs text-[var(--hall-muted)] mt-1">
                  Đọc đoạn văn sau và trả lời các câu hỏi ở bàn làm bài bên phải.
                </p>
              </div>

              <article
                className="exam-hall-passage space-y-4 leading-relaxed font-sans"
                style={{ fontSize: `${readingZoom}rem` }}
                lang="en"
              >
                {SAMPLE_READING.paragraphs.map((paragraph, idx) => (
                  <div key={idx} className="flex gap-3">
                    <span className="font-mono text-xs font-bold text-[var(--hall-accent)] pt-1 select-none">
                      [{String.fromCharCode(65 + idx)}]
                    </span>
                    <p className="m-0 leading-relaxed text-[var(--hall-ink)]">{paragraph}</p>
                  </div>
                ))}
              </article>
            </GlassCard>

            <div className="lg:col-span-6 exam-hall-workspace">{children}</div>
          </div>
        </div>
      )}

      {skill === 'WRITING' && (
        <div className="exam-hall-room-view exam-hall-writing-room space-y-6">
          <div className="exam-hall-room-banner p-4 rounded-xl flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <RoomIcon size={18} aria-hidden="true" style={{ color: 'var(--hall-accent)' }} />
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--hall-accent)]">
                  Phòng {currentRoom.roomNumber} · {currentRoom.subtitle}
                </span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-[var(--hall-ink)] mt-1">
                Phòng Thi Viết · Writing Studio
              </h2>
            </div>
            <span className="hidden sm:inline-block px-3 py-1 rounded text-xs font-semibold bg-[var(--hall-accent-bg)] text-[var(--hall-accent)] border border-[var(--hall-border)]">
              Task 2 Academic Essay
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <GlassCard className="exam-hall-pane-card lg:col-span-5 p-5 sm:p-6 space-y-4">
              <div className="border-b border-[var(--hall-border)] pb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--hall-accent)]">
                  Writing Task 2 Prompt
                </span>
                <h3 className="font-serif text-lg font-bold text-[var(--hall-ink)] mt-1">
                  Đề bài chính thức
                </h3>
              </div>

              <div className="exam-hall-callout p-4 rounded-xl text-sm leading-relaxed" lang="en">
                {SAMPLE_WRITING_PROMPT.prompt}
              </div>

              <div className="space-y-2 text-xs text-[var(--hall-muted)]">
                <div className="flex items-center justify-between py-1 border-b border-[var(--hall-border)]">
                  <span>Yêu cầu tối thiểu:</span>
                  <span className="font-bold text-[var(--hall-accent)]">250 từ</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-[var(--hall-border)]">
                  <span>Thời gian khuyến nghị:</span>
                  <span className="font-bold text-[var(--hall-accent)]">40 phút</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span>Hình thức:</span>
                  <span className="font-bold text-[var(--hall-accent)]">Academic Essay</span>
                </div>
              </div>

              <div className="exam-hall-note-box p-3 rounded-lg text-[11px] leading-relaxed">
                {ESTIMATE_DISCLAIMER}
              </div>
            </GlassCard>

            <div className="lg:col-span-7 exam-hall-workspace">{children}</div>
          </div>
        </div>
      )}

      {skill === 'SPEAKING' && (
        <div className="exam-hall-room-view exam-hall-speaking-room space-y-6">
          <div className="exam-hall-room-banner p-4 rounded-xl flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="flex items-center gap-2">
                <RoomIcon size={18} aria-hidden="true" style={{ color: 'var(--hall-accent)' }} />
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--hall-accent)]">
                  Phòng {currentRoom.roomNumber} · {currentRoom.subtitle}
                </span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-[var(--hall-ink)] mt-1">
                Phòng Thi Vấn Đáp · Speaking Chamber
              </h2>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={speakExaminerGreeting}
              disabled={!speechReady}
              className="inline-flex items-center gap-1.5"
            >
              <Volume2 size={14} aria-hidden="true" />
              <span>Lời chào Giám khảo</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <GlassCard className="exam-hall-pane-card lg:col-span-5 p-5 sm:p-6 space-y-4">
              <div className="border-b border-[var(--hall-border)] pb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--hall-accent)]">
                  Speaking Part 2 Cue Card
                </span>
                <h3 className="font-serif text-lg font-bold text-[var(--hall-ink)] mt-1">
                  Chủ đề vấn đáp trực tiếp
                </h3>
              </div>

              <div className="exam-hall-callout p-4 rounded-xl text-sm leading-relaxed font-medium" lang="en">
                {SAMPLE_SPEAKING.prompt}
              </div>

              <div className="space-y-2 text-xs leading-relaxed">
                <p className="exam-hall-note-box p-2.5 rounded flex items-start gap-2 m-0">
                  <Pin size={14} aria-hidden="true" className="shrink-0 mt-0.5" style={{ color: 'var(--hall-accent)' }} />
                  <span>
                    <strong className="text-[var(--hall-accent)]">Ghi chú chuẩn bị:</strong> {SAMPLE_SPEAKING.sttNote}
                  </span>
                </p>
                <p className="exam-hall-note-box p-2.5 rounded flex items-start gap-2 m-0">
                  <Target size={14} aria-hidden="true" className="shrink-0 mt-0.5" style={{ color: 'var(--hall-accent)' }} />
                  <span>
                    <strong className="text-[var(--hall-accent)]">Lời khuyên phát âm:</strong> {SAMPLE_SPEAKING.pronunciationNote}
                  </span>
                </p>
              </div>
            </GlassCard>

            <div className="lg:col-span-7 exam-hall-workspace">{children}</div>
          </div>
        </div>
      )}
    </section>
  )
}
