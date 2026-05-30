import type { FramelinkSettings } from '../../types'
import { DEFAULT_SETTINGS } from '../../types'

interface SettingsPanelProps {
  settings: FramelinkSettings
  onChange: (settings: FramelinkSettings) => void
  onClose: () => void
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="setting-group">
      <label>{label}</label>
      <div className="segmented">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={value === opt.value ? 'active' : ''}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function SettingsPanel({ settings, onChange, onClose }: SettingsPanelProps) {
  const update = (partial: Partial<FramelinkSettings>) => {
    onChange({ ...settings, ...partial })
  }

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <span>Settings</span>
          <button type="button" className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="settings-body">
          <Segmented
            label="Card style"
            options={[
              { value: 'minimal', label: 'Minimal' },
              { value: 'detailed', label: 'Detailed' },
              { value: 'compact', label: 'Compact' },
            ]}
            value={settings.cardStyle}
            onChange={(v) => update({ cardStyle: v })}
          />

          <Segmented
            label="Color theme"
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
            value={settings.colorTheme}
            onChange={(v) => update({ colorTheme: v })}
          />

          <Segmented
            label="Auto-descriptions"
            options={[
              { value: 'on', label: 'On' },
              { value: 'off', label: 'Off' },
            ]}
            value={settings.autoDescription ? 'on' : 'off'}
            onChange={(v) => update({ autoDescription: v === 'on' })}
          />

          <button
            type="button"
            className="reset-btn"
            onClick={() => onChange({ ...DEFAULT_SETTINGS })}
          >
            Reset to defaults
          </button>
        </div>
      </div>
    </div>
  )
}
