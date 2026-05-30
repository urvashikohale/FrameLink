/// <reference types="@figma/plugin-typings" />

import type {
  FrameSummary,
  FramelinkSettings,
  GeneratorOptions,
  MainMessage,
  UIMessage,
} from './types'
import { DEFAULT_SETTINGS } from './types'
import { generateDocPage } from './lib/docGenerator'
import { toJSON, toMarkdown } from './lib/markdownExporter'

declare const __html__: string

const SETTINGS_KEY = 'settings'

figma.showUI(__html__, { width: 380, height: 520, title: 'Framelink' })

function isSelectableNode(node: BaseNode): node is FrameNode | ComponentNode | ComponentSetNode {
  return node.type === 'FRAME' || node.type === 'COMPONENT' || node.type === 'COMPONENT_SET'
}

function toFrameSummary(node: FrameNode | ComponentNode | ComponentSetNode): FrameSummary {
  return {
    id: node.id,
    name: node.name,
    type: node.type,
    width: Math.round(node.width),
    height: Math.round(node.height),
    childCount: 'children' in node ? node.children.length : 0,
    hasDescription:
      (node.type === 'COMPONENT' || node.type === 'COMPONENT_SET') && !!node.description,
  }
}

function sendSelection(): void {
  const frames = figma.currentPage.selection.filter(isSelectableNode)
  const message: MainMessage = {
    type: 'SELECTION_UPDATED',
    frames: frames.map(toFrameSummary),
  }
  figma.ui.postMessage(message)
}

async function loadSettings(): Promise<FramelinkSettings> {
  try {
    const saved = await figma.clientStorage.getAsync(SETTINGS_KEY)
    if (saved && typeof saved === 'string') {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) }
    }
  } catch {
    // use defaults
  }
  return { ...DEFAULT_SETTINGS }
}

async function saveSettings(settings: FramelinkSettings): Promise<void> {
  await figma.clientStorage.setAsync(SETTINGS_KEY, JSON.stringify(settings))
}

function getNodesByIds(ids: string[]): SceneNode[] {
  const nodes: SceneNode[] = []
  for (const id of ids) {
    const node = figma.getNodeById(id)
    if (node && isSelectableNode(node)) {
      nodes.push(node)
    }
  }
  return nodes
}

async function handleGenerate(options: GeneratorOptions): Promise<void> {
  const frames = getNodesByIds(options.frameIds)

  if (frames.length === 0) {
    figma.ui.postMessage({
      type: 'ERROR',
      message: 'No valid frames selected. Select frames or components first.',
    } satisfies MainMessage)
    return
  }

  try {
    const result = await generateDocPage(frames, options, (current, total, currentName) => {
      figma.ui.postMessage({
        type: 'PROGRESS',
        current,
        total,
        currentName,
      } satisfies MainMessage)
    })

    const doneMessage: MainMessage = {
      type: 'DONE',
      pageId: result.pageId,
      cardCount: result.cardCount,
      updatedCount: result.updatedCount,
      newCount: result.newCount,
    }
    figma.ui.postMessage(doneMessage)

    const { exportFormat } = options.settings
    if (exportFormat === 'markdown') {
      figma.ui.postMessage({
        type: 'EXPORT_READY',
        content: toMarkdown(result.inspections),
        filename: 'framelink-docs.md',
        mimeType: 'text/markdown',
      } satisfies MainMessage)
    } else if (exportFormat === 'json') {
      figma.ui.postMessage({
        type: 'EXPORT_READY',
        content: toJSON(result.inspections),
        filename: 'framelink-docs.json',
        mimeType: 'application/json',
      } satisfies MainMessage)
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Generation failed unexpectedly.'
    figma.ui.postMessage({ type: 'ERROR', message } satisfies MainMessage)
  }
}

figma.on('selectionchange', sendSelection)

figma.ui.onmessage = async (msg: UIMessage) => {
  switch (msg.type) {
    case 'GET_SELECTION':
      sendSelection()
      break

    case 'GET_SETTINGS': {
      const settings = await loadSettings()
      figma.ui.postMessage({ type: 'SETTINGS_LOADED', settings } satisfies MainMessage)
      break
    }

    case 'SAVE_SETTINGS':
      await saveSettings(msg.settings)
      break

    case 'GENERATE_DOCS':
      await handleGenerate(msg.options)
      break

    case 'NAVIGATE_TO_PAGE': {
      const page = figma.getNodeById(msg.pageId)
      if (page && page.type === 'PAGE') {
        figma.currentPage = page
        figma.viewport.scrollAndZoomIntoView(page.children)
      }
      break
    }

    case 'CANCEL':
      figma.closePlugin()
      break
  }
}

sendSelection()
loadSettings().then((settings) => {
  figma.ui.postMessage({ type: 'SETTINGS_LOADED', settings } satisfies MainMessage)
})
