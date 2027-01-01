import Icon from '../common/Icon'
import { useOptionalPreferences } from '../../features/preferences/PreferenceProvider'

export default function SettingsButton({ openerRef, onClick, expanded }) {
  const preferenceContext = useOptionalPreferences()
  const label = preferenceContext?.translate?.('settings', 'Cài đặt') ?? 'Cài đặt'
  return (
    <button ref={openerRef} type="button" className="settings-trigger settings-trigger-utility settings-trigger-interactive" title={label} aria-label={label} aria-haspopup="dialog" aria-expanded={expanded} onClick={onClick}>
      <Icon name="settings" />
    </button>
  )
}
