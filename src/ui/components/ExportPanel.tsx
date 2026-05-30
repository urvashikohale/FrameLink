interface ExportPanelProps {
  format: 'none' | 'json' | 'markdown'
  onFormatChange: (format: 'none' | 'json' | 'markdown') => void
  lastExport?: { filename: string; at: string }
}

export default function ExportPanel({ format, onFormatChange, lastExport }: ExportPanelProps) {
  return (
    <div>
      <div className="select-row">
        <span>Export</span>
        <select
          value={format}
          onChange={(e) => onFormatChange(e.target.value as 'none' | 'json' | 'markdown')}
        >
          <option value="none">None</option>
          <option value="json">JSON</option>
          <option value="markdown">Markdown</option>
        </select>
      </div>
      {lastExport && (
        <div className="export-panel" style={{ marginTop: 8 }}>
          Last export: <strong>{lastExport.filename}</strong>
        </div>
      )}
    </div>
  )
}
