import { useCallback, useEffect, useState } from 'react'
import type { FrameSummary, FramelinkSettings, MainMessage } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import FrameList from './components/FrameList'
import SettingsPanel from './components/SettingsPanel'
import ExportPanel from './components/ExportPanel'
import StatusBar from './components/StatusBar'
import {
  downloadFile,
  formatRelativeTime,
  postToPlugin,
  usePluginMessage,
} from './hooks/usePluginMessage'

type AppState = 'idle' | 'hasSelection' | 'generating' | 'done' | 'error'

export default function App() {
  const [appState, setAppState] = useState<AppState>('idle')
  const [frames, setFrames] = useState<FrameSummary[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [settings, setSettings] = useState<FramelinkSettings>(DEFAULT_SETTINGS)
  const [showSettings, setShowSettings] = useState(false)
  const [progress, setProgress] = useState<{ current: number; total: number; currentName: string }>()
  const [error, setError] = useState<string>()
  const [doneResult, setDoneResult] = useState<{
    pageId: string
    cardCount: number
    updatedCount: number
    newCount: number
  }>()
  const [lastSynced, setLastSynced] = useState<string>()
  const [lastExport, setLastExport] = useState<{ filename: string; at: string }>()
  const [hasExistingDocs, setHasExistingDocs] = useState(false)

  const handleMessage = useCallback((msg: MainMessage) => {
    switch (msg.type) {
      case 'SELECTION_UPDATED':
        setFrames(msg.frames)
        setSelectedIds(new Set(msg.frames.map((f) => f.id)))
        setAppState(msg.frames.length > 0 ? 'hasSelection' : 'idle')
        break

      case 'SETTINGS_LOADED':
        setSettings(msg.settings)
        break

      case 'PROGRESS':
        setProgress({ current: msg.current, total: msg.total, currentName: msg.currentName })
        setAppState('generating')
        break

      case 'DONE':
        setProgress(undefined)
        setDoneResult({
          pageId: msg.pageId,
          cardCount: msg.cardCount,
          updatedCount: msg.updatedCount,
          newCount: msg.newCount,
        })
        setLastSynced(formatRelativeTime(new Date().toISOString()))
        setHasExistingDocs(true)
        setAppState('done')
        break

      case 'EXPORT_READY':
        downloadFile(msg.content, msg.filename, msg.mimeType)
        setLastExport({ filename: msg.filename, at: new Date().toISOString() })
        break

      case 'ERROR':
        setProgress(undefined)
        setError(msg.message)
        setAppState('error')
        break
    }
  }, [])

  usePluginMessage(handleMessage)

  useEffect(() => {
    postToPlugin({ type: 'GET_SELECTION' })
    postToPlugin({ type: 'GET_SETTINGS' })
  }, [])

  const handleSettingsChange = (next: FramelinkSettings) => {
    setSettings(next)
    postToPlugin({ type: 'SAVE_SETTINGS', settings: next })
  }

  const handleToggle = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleToggleAll = (checked: boolean) => {
    setSelectedIds(checked ? new Set(frames.map((f) => f.id)) : new Set())
  }

  const handleGenerate = () => {
    setError(undefined)
    setDoneResult(undefined)
    setAppState('generating')
    postToPlugin({
      type: 'GENERATE_DOCS',
      options: {
        frameIds: Array.from(selectedIds),
        settings,
        resync: hasExistingDocs,
      },
    })
  }

  const handleViewDocs = () => {
    if (doneResult?.pageId) {
      postToPlugin({ type: 'NAVIGATE_TO_PAGE', pageId: doneResult.pageId })
    }
  }

  const handleExportAgain = () => {
    if (settings.exportFormat === 'none') return
    handleGenerate()
  }

  const canGenerate = selectedIds.size > 0 && appState !== 'generating'

  return (
    <div className="app">
      <header className="header">
        <div className="header-title">
          <span>🔗</span> Framelink
        </div>
        <button
          type="button"
          className="icon-btn"
          title="Settings"
          onClick={() => setShowSettings(true)}
        >
          ⚙
        </button>
      </header>

      <div className="content">
        {appState === 'done' && doneResult ? (
          <div className="done-state">
            <div className="done-icon">✅</div>
            <div className="done-title">Docs generated!</div>
            <div className="done-stats">
              {doneResult.newCount} card{doneResult.newCount !== 1 ? 's' : ''} created
              {doneResult.updatedCount > 0 && (
                <> · {doneResult.updatedCount} card{doneResult.updatedCount !== 1 ? 's' : ''} updated</>
              )}
            </div>
            <div className="done-actions">
              <button type="button" className="btn-secondary" onClick={handleViewDocs}>
                View Docs Page
              </button>
              {settings.exportFormat !== 'none' && (
                <button type="button" className="btn-secondary" onClick={handleExportAgain}>
                  Export {settings.exportFormat.toUpperCase()}
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn-secondary"
              style={{ marginTop: 12, width: '100%' }}
              onClick={() => {
                setAppState(frames.length > 0 ? 'hasSelection' : 'idle')
                setDoneResult(undefined)
              }}
            >
              Back
            </button>
          </div>
        ) : (
          <>
            <FrameList
              frames={frames}
              selectedIds={selectedIds}
              onToggle={handleToggle}
              onToggleAll={handleToggleAll}
            />

            {frames.length > 0 && (
              <>
                <div>
                  <div className="section-label">Options</div>
                  <div className="options-group">
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={settings.includePreview}
                        onChange={(e) =>
                          handleSettingsChange({ ...settings, includePreview: e.target.checked })
                        }
                      />
                      Include preview
                    </label>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={settings.includeSpecs}
                        onChange={(e) =>
                          handleSettingsChange({ ...settings, includeSpecs: e.target.checked })
                        }
                      />
                      Include specs (color/font/size)
                    </label>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={settings.includeVariants}
                        onChange={(e) =>
                          handleSettingsChange({ ...settings, includeVariants: e.target.checked })
                        }
                      />
                      Include variants
                    </label>
                  </div>
                </div>

                <ExportPanel
                  format={settings.exportFormat}
                  onFormatChange={(exportFormat) => handleSettingsChange({ ...settings, exportFormat })}
                  lastExport={lastExport}
                />
              </>
            )}

            <StatusBar progress={progress} error={error} />
          </>
        )}
      </div>

      {appState !== 'done' && (
        <footer className="footer">
          <button
            type="button"
            className="btn-primary"
            disabled={!canGenerate}
            onClick={handleGenerate}
          >
            {appState === 'generating' ? 'Generating…' : 'Generate Docs'}
          </button>
          {lastSynced && !progress && !error && (
            <div className="last-synced">Last synced: {lastSynced}</div>
          )}
        </footer>
      )}

      {showSettings && (
        <SettingsPanel
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}
