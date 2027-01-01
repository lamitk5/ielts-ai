import React from 'react'

const SKILL_LABELS = {
  LISTENING: 'Listening (Nghe)',
  READING: 'Reading (Đọc)',
  WRITING: 'Writing (Viết)',
  SPEAKING: 'Speaking (Nói)',
}

const ROOM_NAMES = {
  LISTENING: 'Phần Nghe',
  READING: 'Phần Đọc',
  WRITING: 'Phần Viết',
  SPEAKING: 'Phần Nói',
}

export default function MockSectionNavigator({
  sections = [],
  currentSectionIndex = 0,
  onSelectSection,
  disabled = false,
}) {
  return (
    <nav aria-label="Mock Test Sections" className="mock-stepper-nav">
      {sections.map((section, idx) => {
        const isCurrent = idx === currentSectionIndex
        const isCompleted = section.status === 'COMPLETED'
        const isUpcoming = !isCurrent && !isCompleted
        const skillKey = (section.skill || '').toUpperCase()
        const label = SKILL_LABELS[skillKey] || section.skill
        const roomShort = ROOM_NAMES[skillKey] || `Phần ${idx + 1}`
        const minutes = section.timeLimitSeconds ? `${Math.round(section.timeLimitSeconds / 60)}p` : null

        const stateClass = isCurrent ? 'is-current' : isCompleted ? 'is-done' : 'is-locked'
        const statusText = isCurrent ? 'Đang làm' : isCompleted ? 'Hoàn tất' : minutes || 'Chờ mở'

        return (
          <button
            key={section.id || idx}
            type="button"
            disabled={disabled}
            onClick={() => onSelectSection && onSelectSection(idx)}
            aria-current={isCurrent ? 'step' : undefined}
            title={`${roomShort}: ${label} (${statusText})`}
            className={`mock-step-btn ${stateClass}`}
          >
            <span className="mock-step-index" aria-hidden="true">
              {isCompleted ? (
                <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                idx + 1
              )}
            </span>

            <span>{label}</span>

            <span className="mock-step-state">
              {isUpcoming && !minutes ? 'Chờ' : statusText}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
