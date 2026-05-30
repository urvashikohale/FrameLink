import type { FrameSummary } from '../../types'

interface FrameListProps {
  frames: FrameSummary[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
  onToggleAll: (checked: boolean) => void
}

export default function FrameList({ frames, selectedIds, onToggle, onToggleAll }: FrameListProps) {
  if (frames.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">🖼</div>
        <p>Select frames or components in Figma to get started</p>
      </div>
    )
  }

  const allChecked = frames.every((f) => selectedIds.has(f.id))

  return (
    <div>
      <div className="section-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>Selected Frames ({frames.length})</span>
        <label className="checkbox-row" style={{ textTransform: 'none', fontWeight: 400 }}>
          <input
            type="checkbox"
            checked={allChecked}
            onChange={(e) => onToggleAll(e.target.checked)}
          />
          All
        </label>
      </div>
      <div className="frame-list">
        {frames.map((frame) => (
          <label key={frame.id} className="frame-item">
            <input
              type="checkbox"
              checked={selectedIds.has(frame.id)}
              onChange={() => onToggle(frame.id)}
            />
            <div className="frame-info">
              <div className="frame-name">{frame.name}</div>
              <div className="frame-meta">
                <span>
                  {frame.width}×{frame.height}
                </span>
                <span className="badge">{frame.type.replace('_', ' ')}</span>
                {frame.hasDescription && <span>📝</span>}
              </div>
            </div>
          </label>
        ))}
      </div>
    </div>
  )
}
