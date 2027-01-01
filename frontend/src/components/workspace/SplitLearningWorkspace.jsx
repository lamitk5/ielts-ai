import { useState } from 'react'
import { useOptionalPreferences } from '../../features/preferences/PreferenceProvider'
import { DEFAULT_PREFERENCES } from '../../features/preferences/preferenceDefaults'
import { getWorkspaceRatio, saveWorkspaceRatio } from '../../features/workspace/workspacePreferences'
import { MobileWorkspaceTabs } from './MobileWorkspaceTabs'
import { WorkspaceDivider } from './WorkspaceDivider'
import { WorkspacePresetControls } from './WorkspacePresetControls'
import './workspace.css'

export function SplitLearningWorkspace({
  left,
  right,
  leftLabel,
  rightLabel,
  ratio,
  onRatioChange,
  mobileMode = false,
  workspace = 'reading',
  examMode = false,
  toolbar = null,
  mobileMiniBar = null,
  textScale = 1,
}) {
  const prefContext = useOptionalPreferences()
  const preferences = prefContext?.preferences ?? DEFAULT_PREFERENCES
  const updatePreference = prefContext?.updatePreference
  const canPersistRatio = workspace === 'reading' || workspace === 'writing'
  const [localRatio, setLocalRatio] = useState(40)
  const currentRatio = ratio ?? (canPersistRatio ? getWorkspaceRatio(preferences, workspace) : localRatio)
  const changeRatio = (nextRatio) => {
    onRatioChange?.(nextRatio)
    if (canPersistRatio && updatePreference) saveWorkspaceRatio(updatePreference, workspace, nextRatio)
    else setLocalRatio(nextRatio)
  }

  return (
    <div
      className={`split-learning-workspace${workspace === 'reading' ? ' reading-workspace-editorial' : ''}${workspace === 'writing' ? ' writing-workspace-editorial' : ''}${workspace === 'listening' ? ' listening-workspace-editorial' : ''}${examMode ? ' split-learning-workspace-exam' : ''}${mobileMode ? ' split-learning-workspace-mobile' : ''}`}
      style={{
        '--workspace-left-ratio': `${currentRatio}fr`,
        '--workspace-right-ratio': `${100 - currentRatio}fr`,
        '--exam-text-scale': String(textScale),
      }}
    >
      <div className="workspace-desktop-controls">
        {toolbar ? <div className="workspace-toolbar-slot">{toolbar}</div> : null}
        <WorkspacePresetControls value={currentRatio} onChange={changeRatio} />
      </div>
      <MobileWorkspaceTabs
        leftLabel={leftLabel}
        rightLabel={rightLabel}
        left={left}
        right={right}
        integrated
        forceMobile={mobileMode}
        mobileMiniBar={mobileMiniBar}
        divider={<WorkspaceDivider value={currentRatio} min={40} max={60} onChange={changeRatio} />}
      />
    </div>
  )
}

export default SplitLearningWorkspace
