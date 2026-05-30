import type { FrameSummary, FramelinkSettings, MainMessage, UIMessage } from '../types'
import { DEFAULT_SETTINGS } from '../types'

const $ = (id: string) => document.getElementById(id)!

let frames: FrameSummary[] = []
let selectedIds = new Set<string>()
let settings: FramelinkSettings = { ...DEFAULT_SETTINGS }
let hasExistingDocs = false
let donePageId = ''
let generating = false

function post(message: UIMessage) {
  parent.postMessage({ pluginMessage: message }, '*')
}

function show(el: HTMLElement) {
  el.classList.remove('hidden')
}
function hide(el: HTMLElement) {
  el.classList.add('hidden')
}

function readOptionsFromDom(): FramelinkSettings {
  return {
    ...settings,
    includePreview: ($('opt-preview') as HTMLInputElement).checked,
    includeSpecs: ($('opt-specs') as HTMLInputElement).checked,
    includeVariants: ($('opt-variants') as HTMLInputElement).checked,
    exportFormat: ($('export-format') as HTMLSelectElement).value as FramelinkSettings['exportFormat'],
  }
}

function applySettingsToDom() {
  ;($('opt-preview') as HTMLInputElement).checked = settings.includePreview
  ;($('opt-specs') as HTMLInputElement).checked = settings.includeSpecs
  ;($('opt-variants') as HTMLInputElement).checked = settings.includeVariants
  ;($('export-format') as HTMLSelectElement).value = settings.exportFormat

  document.querySelectorAll('.segmented').forEach((group) => {
    const key = (group as HTMLElement).dataset.setting as keyof FramelinkSettings
    group.querySelectorAll('button').forEach((btn) => {
      const val = btn.getAttribute('data-value')
      let active = false
      if (key === 'autoDescription') {
        active = settings.autoDescription ? val === 'on' : val === 'off'
      } else {
        active = settings[key as 'cardStyle' | 'colorTheme'] === val
      }
      btn.classList.toggle('active', active)
    })
  })
}

function renderFrames() {
  const list = $('frame-list')
  list.innerHTML = ''

  if (frames.length === 0) {
    show($('empty-state'))
    hide($('frame-section'))
    hide($('options-section'))
    ;($('generate-btn') as HTMLButtonElement).disabled = true
    return
  }

  hide($('empty-state'))
  show($('frame-section'))
  show($('options-section'))
  $('frame-count-label').textContent = `Selected Frames (${frames.length})`

  frames.forEach((frame) => {
    const label = document.createElement('label')
    label.className = 'frame-item'

    const input = document.createElement('input')
    input.type = 'checkbox'
    input.checked = selectedIds.has(frame.id)
    input.addEventListener('change', () => {
      if (input.checked) selectedIds.add(frame.id)
      else selectedIds.delete(frame.id)
      updateGenerateButton()
      updateSelectAll()
    })

    const info = document.createElement('div')
    info.className = 'frame-info'
    info.innerHTML = `
      <div class="frame-name">${escapeHtml(frame.name)}</div>
      <div class="frame-meta">
        <span>${frame.width}×${frame.height}</span>
        <span class="badge">${frame.type.replace('_', ' ')}</span>
        ${frame.hasDescription ? '<span>📝</span>' : ''}
      </div>
    `

    label.appendChild(input)
    label.appendChild(info)
    list.appendChild(label)
  })

  updateSelectAll()
  updateGenerateButton()
}

function updateSelectAll() {
  const all = frames.length > 0 && frames.every((f) => selectedIds.has(f.id))
  ;($('select-all') as HTMLInputElement).checked = all
}

function updateGenerateButton() {
  ;($('generate-btn') as HTMLButtonElement).disabled =
    generating || selectedIds.size === 0
}

function escapeHtml(text: string) {
  const d = document.createElement('div')
  d.textContent = text
  return d.innerHTML
}

function showError(message: string) {
  $('status-area').innerHTML = `<div class="error-banner">${escapeHtml(message)}</div>`
}

function showProgress(current: number, total: number, name: string) {
  const pct = Math.round((current / total) * 100)
  $('status-area').innerHTML = `
    <div class="progress-bar-wrap">
      <div class="progress-label">Processing ${current} / ${total} — ${escapeHtml(name)}</div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    </div>
  `
}

function showDone(newCount: number, updatedCount: number, pageId: string) {
  donePageId = pageId
  hide($('view-main'))
  show($('view-done'))
  hide($('footer'))

  let stats = `${newCount} card${newCount !== 1 ? 's' : ''} created`
  if (updatedCount > 0) {
    stats += ` · ${updatedCount} card${updatedCount !== 1 ? 's' : ''} updated`
  }
  $('done-stats').textContent = stats

  const exportBtn = $('export-again-btn')
  if (settings.exportFormat !== 'none') {
    show(exportBtn)
    exportBtn.textContent = `Export ${settings.exportFormat.toUpperCase()}`
  } else {
    hide(exportBtn)
  }
}

function showMainView() {
  show($('view-main'))
  hide($('view-done'))
  show($('footer'))
  $('status-area').innerHTML = ''
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function handleMessage(msg: MainMessage) {
  switch (msg.type) {
    case 'SELECTION_UPDATED':
      frames = msg.frames
      selectedIds = new Set(msg.frames.map((f) => f.id))
      renderFrames()
      break
    case 'SETTINGS_LOADED':
      settings = msg.settings
      applySettingsToDom()
      break
    case 'PROGRESS':
      generating = true
      ;($('generate-btn') as HTMLButtonElement).textContent = 'Generating…'
      updateGenerateButton()
      showProgress(msg.current, msg.total, msg.currentName)
      break
    case 'DONE':
      generating = false
      hasExistingDocs = true
      ;($('generate-btn') as HTMLButtonElement).textContent = 'Generate Docs'
      updateGenerateButton()
      showDone(msg.newCount, msg.updatedCount, msg.pageId)
      break
    case 'EXPORT_READY':
      downloadFile(msg.content, msg.filename, msg.mimeType)
      break
    case 'ERROR':
      generating = false
      ;($('generate-btn') as HTMLButtonElement).textContent = 'Generate Docs'
      updateGenerateButton()
      showError(msg.message)
      break
  }
}

window.onmessage = (event: MessageEvent) => {
  const msg = event.data.pluginMessage as MainMessage | undefined
  if (msg) handleMessage(msg)
}

$('generate-btn').addEventListener('click', () => {
  settings = readOptionsFromDom()
  post({ type: 'SAVE_SETTINGS', settings })
  generating = true
  updateGenerateButton()
  ;($('generate-btn') as HTMLButtonElement).textContent = 'Generating…'
  $('status-area').innerHTML = ''
  post({
    type: 'GENERATE_DOCS',
    options: {
      frameIds: Array.from(selectedIds),
      settings,
      resync: hasExistingDocs,
    },
  })
})

$('select-all').addEventListener('change', (e) => {
  const checked = (e.target as HTMLInputElement).checked
  selectedIds = checked ? new Set(frames.map((f) => f.id)) : new Set()
  renderFrames()
})

;['opt-preview', 'opt-specs', 'opt-variants', 'export-format'].forEach((id) => {
  $(id).addEventListener('change', () => {
    settings = readOptionsFromDom()
    post({ type: 'SAVE_SETTINGS', settings })
  })
})

$('settings-btn').addEventListener('click', () => show($('settings-overlay')))
$('settings-close').addEventListener('click', () => hide($('settings-overlay')))
$('settings-overlay').addEventListener('click', (e) => {
  if (e.target === $('settings-overlay')) hide($('settings-overlay'))
})

document.querySelectorAll('.segmented button').forEach((btn) => {
  btn.addEventListener('click', () => {
    const group = btn.parentElement as HTMLElement
    const key = group.dataset.setting as keyof FramelinkSettings
    const val = btn.getAttribute('data-value')!

    if (key === 'autoDescription') {
      settings.autoDescription = val === 'on'
    } else if (key === 'cardStyle') {
      settings.cardStyle = val as FramelinkSettings['cardStyle']
    } else if (key === 'colorTheme') {
      settings.colorTheme = val as FramelinkSettings['colorTheme']
    }

    applySettingsToDom()
    post({ type: 'SAVE_SETTINGS', settings })
  })
})

$('reset-settings').addEventListener('click', () => {
  settings = { ...DEFAULT_SETTINGS }
  applySettingsToDom()
  post({ type: 'SAVE_SETTINGS', settings })
})

$('view-docs-btn').addEventListener('click', () => {
  post({ type: 'NAVIGATE_TO_PAGE', pageId: donePageId })
})

$('export-again-btn').addEventListener('click', () => $('generate-btn').click())
$('back-btn').addEventListener('click', showMainView)

post({ type: 'GET_SELECTION' })
post({ type: 'GET_SETTINGS' })
