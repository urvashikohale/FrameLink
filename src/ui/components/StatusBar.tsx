interface StatusBarProps {
  progress?: { current: number; total: number; currentName: string }
  error?: string
  lastSynced?: string
}

export default function StatusBar({ progress, error, lastSynced }: StatusBarProps) {
  if (error) {
    return <div className="error-banner">{error}</div>
  }

  if (progress) {
    const pct = Math.round((progress.current / progress.total) * 100)
    return (
      <div className="progress-bar-wrap">
        <div className="progress-label">
          Processing {progress.current} / {progress.total} — {progress.currentName}
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
    )
  }

  if (lastSynced) {
    return <div className="last-synced">Last synced: {lastSynced}</div>
  }

  return null
}
