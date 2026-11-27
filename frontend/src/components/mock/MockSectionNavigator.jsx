import React from 'react'

const SKILL_LABELS = {
  LISTENING: 'Listening (Nghe)',
  READING: 'Reading (Đọc)',
  WRITING: 'Writing (Viết)',
  SPEAKING: 'Speaking (Nói)',
}

const ROOM_NAMES = {
  LISTENING: 'Phòng Nghe',
  READING: 'Phòng Đọc',
  WRITING: 'Phòng Viết',
  SPEAKING: 'Phòng Vấn Đáp',
}

export default function MockSectionNavigator({
  sections = [],
  currentSectionIndex = 0,
  onSelectSection,
  disabled = false,
}) {
  return (
    <nav aria-label="Mock Test Sections" className="flex items-center gap-1.5 md:gap-2 overflow-x-auto py-1 px-1">
      {sections.map((section, idx) => {
        const isCurrent = idx === currentSectionIndex
        const isCompleted = section.status === 'COMPLETED'
        const skillKey = (section.skill || '').toUpperCase()
        const label = SKILL_LABELS[skillKey] || section.skill
        const roomShort = ROOM_NAMES[skillKey] || `Phòng ${idx + 1}`

        let badgeClass = 'border-[var(--border,rgba(229,201,130,0.16))] bg-[var(--surface-alt,#101b30)]/60 text-[var(--text-secondary,#b7c0cf)] hover:border-[var(--gold)]/50 hover:text-[var(--text,#f5f7fa)]'
        if (isCurrent) {
          badgeClass = 'border-[var(--gold-light,#e5c982)] bg-[rgba(207,174,103,0.18)] text-[var(--gold-light,#e5c982)] font-semibold shadow-[0_0_12px_rgba(207,174,103,0.2)]'
        } else if (isCompleted) {
          badgeClass = 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
        }

        return (
          <button
            key={section.id || idx}
            type="button"
            disabled={disabled}
            onClick={() => onSelectSection && onSelectSection(idx)}
            aria-current={isCurrent ? 'step' : undefined}
            title={`${roomShort}: ${label}`}
            className={`group flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs sm:text-sm whitespace-nowrap transition-all focus:outline-none focus:ring-2 focus:ring-[var(--gold,#cfae67)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${badgeClass}`}
          >
            <span className={`flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-mono font-bold shrink-0 transition-colors ${
              isCurrent
                ? 'bg-[var(--gold,#cfae67)] text-[#071426]'
                : isCompleted
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-[var(--surface-elevated,#17253d)] text-[var(--text-muted,#929cad)] group-hover:text-[var(--text,#f5f7fa)]'
            }`}>
              {idx + 1}
            </span>
            <span className="font-medium">{label}</span>
            {isCompleted && (
              <svg
                className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-0.5"
                fill="currentColor"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            )}
          </button>
        )
      })}
    </nav>
  )
}
