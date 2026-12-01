import { useEffect, useState } from 'react'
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
    duration: 'Băng mẫu · 4 câu',
    standard: 'Giọng đọc của trình duyệt, không phải file audio thi',
    icon: '🎧',
  },
  READING: {
    roomNumber: '02',
    name: 'Phòng Thi Đọc',
    subtitle: 'Academic Reading Examination Hall',
    duration: '60 phút · 40 câu hỏi',
    standard: 'Định dạng 2 cột Computer-Delivered',
    icon: '📖',
  },
  WRITING: {
    roomNumber: '03',
    name: 'Phòng Thi Viết',
    subtitle: 'Academic Writing Examination Studio',
    duration: '60 phút · Task 1 & Task 2',
    standard: 'Bộ đếm từ thực & Tự động lưu trữ',
    icon: '✍️',
  },
  SPEAKING: {
    roomNumber: '04',
    name: 'Phòng Thi Vấn Đáp',
    subtitle: '1-on-1 Speaking Interview Studio',
    duration: '11 - 14 phút · Đối thoại 3 Parts',
    standard: 'Giám khảo ảo AI chuẩn British Council',
    icon: '🎙️',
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

  return (
    <section className="exam-hall" aria-label="Phòng thi ảo">
      {/* Room Selection Hub / Top Station Doors */}
      <div className="exam-hall-hub mb-6">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold,#cfae67)]">
              Khu Vực Thi Ảo Chuẩn IELTS
            </span>
            <p className="text-xs text-[var(--text-muted,#929cad)]">
              4 phòng thi chuyên biệt — Lựa chọn phòng hoặc chuyển tiếp theo trình tự thi
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 font-medium">Hệ thống giám thị ảo: Đang kết nối</span>
          </div>
        </div>

        {/* 4 Dedicated Room Doors */}
        <div className="exam-hall-stations" role="group" aria-label="Trạm kỹ năng">
          {EXAM_STATIONS.map((station) => {
            const isActive = station.skill === skill
            const meta = ROOM_METADATA[station.skill] || {}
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
                  <span className="text-base">{meta.icon}</span>
                </div>
                <span className="exam-hall-station-label block text-sm font-semibold">{station.label}</span>
                <span className="exam-hall-station-meta text-[11px] block mt-1 opacity-80">
                  {isActive ? 'Đang làm bài' : isCompleted ? 'Đã hoàn tất ✓' : meta.duration?.split('·')[0]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Virtual Examiner Monitoring Status */}
      <div className="exam-hall-examiner-bar flex items-center justify-between p-3.5 rounded-xl border border-[rgba(229,201,130,0.2)] bg-[var(--surface,#0c1424)]/80 mb-6">
        <figure className="exam-hall-examiner flex items-center gap-3 m-0">
          <div className="exam-hall-examiner-avatar relative w-10 h-10 rounded-full border-2 border-[var(--gold,#cfae67)] bg-gradient-to-br from-[#102746] to-[#071426] flex items-center justify-center shrink-0 shadow-md">
            <span className="text-base">🎓</span>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-[#071426]" />
          </div>
          <div>
            <figcaption className="text-xs sm:text-sm font-serif font-bold text-[var(--gold-light,#e5c982)]">
              Giám khảo ảo
            </figcaption>
            <p className="text-[11px] text-[var(--text-muted,#929cad)] m-0">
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
              className="text-xs"
              title={skill === 'LISTENING' ? 'Đọc lời thoại mẫu' : 'Kiểm tra âm thanh giám khảo'}
            >
              {skill === 'LISTENING' ? '🔊 Nghe băng mẫu' : '🔊 Nghe giám khảo chào'}
            </Button>
          )}
          <span className="hidden sm:inline-block px-2.5 py-1 rounded text-[11px] font-medium bg-[rgba(207,174,103,0.12)] text-[var(--gold-light,#e5c982)] border border-[rgba(229,201,130,0.25)]">
            Phòng {currentRoom.roomNumber} / 04
          </span>
        </div>
      </div>

      {/* DISTINCT VIRTUAL ROOM ENVIRONMENTS */}

      {/* ROOM 1: PHÒNG THI NGHE (LISTENING LAB) */}
      {skill === 'LISTENING' && (
        <div className="exam-hall-room-view exam-hall-listening-room space-y-6">
          <GlassCard className="exam-hall-room-header p-5 border-l-4 border-l-[var(--gold,#cfae67)] bg-[var(--surface,#0c1424)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl">🎧</span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold,#cfae67)]">
                    Phòng {currentRoom.roomNumber} · {currentRoom.subtitle}
                  </span>
                </div>
                <h2 className="font-serif text-2xl font-bold text-[var(--text,#f5f7fa)] mt-1">
                  Phòng Thi Nghe · Listening Lab
                </h2>
                <p className="text-xs text-[var(--text-secondary,#b7c0cf)] mt-1">
                  Đây là lời thoại in trên màn hình. Trình duyệt có thể đọc to; không có file ghi âm của kỳ thi.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={speakSampleScript}
                  disabled={!speechReady}
                  className="shadow-md"
                >
                  ▶ Đọc lời thoại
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

            {/* Audio Script Drawer */}
            {showListeningScript && (
              <div className="mt-4 pt-4 border-t border-[var(--border,rgba(229,201,130,0.16))]">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--gold-light,#e5c982)]">
                    Lời thoại (không phải file ghi âm)
                  </h4>
                  <span className="text-[11px] text-[var(--text-muted,#929cad)]">
                    Chủ đề: {SAMPLE_LISTENING.title}
                  </span>
                </div>
                <div className="exam-hall-transcript p-3.5 rounded-lg bg-[#071426]/70 border border-[rgba(229,201,130,0.18)] font-sans text-xs sm:text-sm text-[var(--text-secondary,#b7c0cf)] space-y-1.5" lang="en">
                  {SAMPLE_LISTENING.script.map((line, idx) => (
                    <p key={idx} className="leading-relaxed">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </GlassCard>

          {/* Listening Workspace / Questions Sheet */}
          <div className="exam-hall-workspace">{children}</div>
        </div>
      )}

      {/* ROOM 2: PHÒNG THI ĐỌC (READING HALL - 2 COLUMN SPLIT DESK) */}
      {skill === 'READING' && (
        <div className="exam-hall-room-view exam-hall-reading-room space-y-6">
          <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--surface,#0c1424)] border border-[rgba(229,201,130,0.2)] border-l-4 border-l-[var(--gold,#cfae67)]">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">📖</span>
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold,#cfae67)]">
                  Phòng {currentRoom.roomNumber} · {currentRoom.subtitle}
                </span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-[var(--text,#f5f7fa)] mt-1">
                Phòng Thi Đọc · Reading Hall
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-muted,#929cad)] hidden md:inline">Cỡ chữ bài đọc:</span>
              <button
                type="button"
                onClick={() => setReadingZoom(Math.max(0.9, readingZoom - 0.1))}
                className="px-2.5 py-1 rounded border border-[var(--border,rgba(229,201,130,0.2))] bg-[var(--surface-alt,#101b30)] text-xs text-[var(--text,#f5f7fa)] hover:border-[var(--gold,#cfae67)]"
                title="Giảm cỡ chữ"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setReadingZoom(Math.min(1.3, readingZoom + 0.1))}
                className="px-2.5 py-1 rounded border border-[var(--border,rgba(229,201,130,0.2))] bg-[var(--surface-alt,#101b30)] text-xs text-[var(--text,#f5f7fa)] hover:border-[var(--gold,#cfae67)]"
                title="Tăng cỡ chữ"
              >
                A+
              </button>
            </div>
          </div>

          {/* IELTS Split Desk Layout: Left Passage, Right Questions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Pane: Academic Reading Passage */}
            <GlassCard className="lg:col-span-6 p-5 sm:p-6 bg-[var(--surface,#0c1424)] border-[rgba(229,201,130,0.22)] shadow-lg space-y-4 max-h-[750px] overflow-y-auto">
              <div className="border-b border-[var(--border,rgba(229,201,130,0.18))] pb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--gold,#cfae67)]">
                  Reading Passage 1
                </span>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[var(--gold-light,#e5c982)] mt-1">
                  {SAMPLE_READING.title}
                </h3>
                <p className="text-xs text-[var(--text-muted,#929cad)] mt-1">
                  Đọc đoạn văn sau và trả lời các câu hỏi ở bàn làm bài bên phải.
                </p>
              </div>

              <article
                className="exam-hall-passage space-y-4 text-[var(--text,#f5f7fa)] leading-relaxed font-sans"
                style={{ fontSize: `${readingZoom}rem` }}
                lang="en"
              >
                {SAMPLE_READING.paragraphs.map((paragraph, idx) => (
                  <div key={idx} className="flex gap-3">
                    <span className="font-mono text-xs font-bold text-[var(--gold,#cfae67)] pt-1 select-none">
                      [{String.fromCharCode(65 + idx)}]
                    </span>
                    <p className="m-0 leading-relaxed text-[var(--text-secondary,#b7c0cf)]">{paragraph}</p>
                  </div>
                ))}
              </article>
            </GlassCard>

            {/* Right Pane: Question Workspace */}
            <div className="lg:col-span-6 exam-hall-workspace">{children}</div>
          </div>
        </div>
      )}

      {/* ROOM 3: PHÒNG THI VIẾT (WRITING STUDIO - 2 COLUMN SPLIT DESK) */}
      {skill === 'WRITING' && (
        <div className="exam-hall-room-view exam-hall-writing-room space-y-6">
          <div className="p-4 rounded-xl bg-[var(--surface,#0c1424)] border border-[rgba(229,201,130,0.2)] border-l-4 border-l-[var(--gold,#cfae67)] flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">✍️</span>
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold,#cfae67)]">
                  Phòng {currentRoom.roomNumber} · {currentRoom.subtitle}
                </span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-[var(--text,#f5f7fa)] mt-1">
                Phòng Thi Viết · Writing Studio
              </h2>
            </div>
            <span className="hidden sm:inline-block px-3 py-1 rounded text-xs font-semibold bg-[rgba(207,174,103,0.15)] text-[var(--gold-light,#e5c982)] border border-[rgba(229,201,130,0.3)]">
              Task 2 Academic Essay
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Writing Prompt & Requirements */}
            <GlassCard className="lg:col-span-5 p-5 sm:p-6 bg-[var(--surface,#0c1424)] border-[rgba(229,201,130,0.22)] shadow-lg space-y-4">
              <div className="border-b border-[var(--border,rgba(229,201,130,0.18))] pb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--gold,#cfae67)]">
                  Writing Task 2 Prompt
                </span>
                <h3 className="font-serif text-lg font-bold text-[var(--gold-light,#e5c982)] mt-1">
                  Đề bài chính thức
                </h3>
              </div>

              <div className="p-4 rounded-xl bg-[rgba(207,174,103,0.08)] border border-[rgba(229,201,130,0.25)] text-sm leading-relaxed text-[var(--text,#f5f7fa)]" lang="en">
                {SAMPLE_WRITING_PROMPT.prompt}
              </div>

              <div className="space-y-2 text-xs text-[var(--text-secondary,#b7c0cf)]">
                <div className="flex items-center justify-between py-1 border-b border-[var(--border,rgba(229,201,130,0.1))]">
                  <span>Yêu cầu tối thiểu:</span>
                  <span className="font-bold text-[var(--gold-light,#e5c982)]">250 từ</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-[var(--border,rgba(229,201,130,0.1))]">
                  <span>Thời gian khuyến nghị:</span>
                  <span className="font-bold text-[var(--gold-light,#e5c982)]">40 phút</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span>Hình thức:</span>
                  <span className="font-bold text-[var(--gold-light,#e5c982)]">Academic Essay</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#071426]/70 border border-[rgba(229,201,130,0.15)] text-[11px] text-[var(--gold-light,#e5c982)] leading-relaxed">
                {ESTIMATE_DISCLAIMER}
              </div>
            </GlassCard>

            {/* Right: Writing Workspace */}
            <div className="lg:col-span-7 exam-hall-workspace">{children}</div>
          </div>
        </div>
      )}

      {/* ROOM 4: PHÒNG THI VẤN ĐÁP (SPEAKING INTERVIEW CHAMBER) */}
      {skill === 'SPEAKING' && (
        <div className="exam-hall-room-view exam-hall-speaking-room space-y-6">
          <div className="p-4 rounded-xl bg-[var(--surface,#0c1424)] border border-[rgba(229,201,130,0.2)] border-l-4 border-l-[var(--gold,#cfae67)] flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">🎙️</span>
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold,#cfae67)]">
                  Phòng {currentRoom.roomNumber} · {currentRoom.subtitle}
                </span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-[var(--text,#f5f7fa)] mt-1">
                Phòng Thi Vấn Đáp · Speaking Chamber
              </h2>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={speakExaminerGreeting}
              disabled={!speechReady}
            >
              🔊 Lời chào Giám khảo
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Cue Card and Notes */}
            <GlassCard className="lg:col-span-5 p-5 sm:p-6 bg-[var(--surface,#0c1424)] border-[rgba(229,201,130,0.22)] shadow-lg space-y-4">
              <div className="border-b border-[var(--border,rgba(229,201,130,0.18))] pb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--gold,#cfae67)]">
                  Speaking Part 2 Cue Card
                </span>
                <h3 className="font-serif text-lg font-bold text-[var(--gold-light,#e5c982)] mt-1">
                  Chủ đề vấn đáp trực tiếp
                </h3>
              </div>

              <div className="p-4 rounded-xl bg-[rgba(207,174,103,0.08)] border border-[rgba(229,201,130,0.25)] text-sm leading-relaxed text-[var(--text,#f5f7fa)] font-medium" lang="en">
                {SAMPLE_SPEAKING.prompt}
              </div>

              <div className="space-y-2 text-xs text-[var(--text-secondary,#b7c0cf)] leading-relaxed">
                <p className="p-2.5 rounded bg-[#071426]/70 border border-[rgba(229,201,130,0.15)]">
                  📌 <strong className="text-[var(--gold-light,#e5c982)]">Ghi chú chuẩn bị:</strong> {SAMPLE_SPEAKING.sttNote}
                </p>
                <p className="p-2.5 rounded bg-[#071426]/70 border border-[rgba(229,201,130,0.15)]">
                  🎯 <strong className="text-[var(--gold-light,#e5c982)]">Lời khuyên phát âm:</strong> {SAMPLE_SPEAKING.pronunciationNote}
                </p>
              </div>
            </GlassCard>

            {/* Right: Speaking Workspace & Transcript Desk */}
            <div className="lg:col-span-7 exam-hall-workspace">{children}</div>
          </div>
        </div>
      )}
    </section>
  )
}
