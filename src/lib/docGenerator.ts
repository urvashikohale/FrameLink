import type { FramelinkSettings, GeneratorOptions, GenerationResult, NodeInspection } from '../types'
import { inspectNode } from './nodeInspector'

const DOCS_PAGE_NAME = '📄 Framelink Docs'
const CARD_WIDTH = 480
const CARD_GAP = 40
const MARGIN = 80
const CARD_PADDING = 24

const THEME = {
  light: {
    bg: { r: 1, g: 1, b: 1 },
    border: { r: 0.9, g: 0.9, b: 0.92 },
    title: { r: 0.1, g: 0.1, b: 0.12 },
    body: { r: 0.4, g: 0.4, b: 0.45 },
    muted: { r: 0.6, g: 0.6, b: 0.65 },
    badge: { r: 0.93, g: 0.95, b: 1 },
    badgeText: { r: 0.2, g: 0.35, b: 0.85 },
    divider: { r: 0.92, g: 0.92, b: 0.94 },
    previewBg: { r: 0.97, g: 0.97, b: 0.98 },
  },
  dark: {
    bg: { r: 0.12, g: 0.12, b: 0.14 },
    border: { r: 0.22, g: 0.22, b: 0.26 },
    title: { r: 0.95, g: 0.95, b: 0.97 },
    body: { r: 0.75, g: 0.75, b: 0.78 },
    muted: { r: 0.55, g: 0.55, b: 0.6 },
    badge: { r: 0.18, g: 0.22, b: 0.35 },
    badgeText: { r: 0.6, g: 0.75, b: 1 },
    divider: { r: 0.25, g: 0.25, b: 0.28 },
    previewBg: { r: 0.08, g: 0.08, b: 0.1 },
  },
}

const FONT = { family: 'Inter', style: 'Regular' }
const FONT_MEDIUM = { family: 'Inter', style: 'Medium' }
const FONT_BOLD = { family: 'Inter', style: 'Bold' }

async function loadFonts(): Promise<void> {
  await Promise.all([
    figma.loadFontAsync(FONT),
    figma.loadFontAsync(FONT_MEDIUM),
    figma.loadFontAsync(FONT_BOLD),
  ])
}

function solidPaint(color: RGB): SolidPaint {
  return { type: 'SOLID', color }
}

function createText(
  text: string,
  size: number,
  color: RGB,
  font: FontName = FONT,
): TextNode {
  const node = figma.createText()
  node.fontName = font
  node.fontSize = size
  node.characters = text
  node.fills = [solidPaint(color)]
  return node
}

function estimateCardHeight(settings: FramelinkSettings, inspection: NodeInspection): number {
  let height = CARD_PADDING * 2 + 40
  if (settings.includePreview) height += 180
  height += 48
  if (settings.autoDescription && inspection.description) height += 40
  if (settings.includeSpecs) height += 56
  if (settings.includeVariants && inspection.variants?.length) height += 36
  if (settings.cardStyle === 'compact') height -= 40
  if (settings.cardStyle === 'minimal') height -= 60
  return Math.max(height, 200)
}

async function buildPreview(source: SceneNode, maxWidth: number, maxHeight: number): Promise<FrameNode> {
  const preview = figma.createFrame()
  preview.name = 'Preview'
  preview.resize(maxWidth, maxHeight)
  preview.clipsContent = true
  preview.layoutMode = 'HORIZONTAL'
  preview.primaryAxisAlignItems = 'CENTER'
  preview.counterAxisAlignItems = 'CENTER'

  const clone = source.clone()
  const scale = Math.min(
    (maxWidth - 32) / source.width,
    (maxHeight - 32) / source.height,
    1,
  )
  if ('resize' in clone) {
    clone.resize(source.width * scale, source.height * scale)
  }
  preview.appendChild(clone)
  clone.x = (maxWidth - clone.width) / 2
  clone.y = (maxHeight - clone.height) / 2
  return preview
}

function buildVariantChips(variants: string[], theme: (typeof THEME)['light']): FrameNode {
  const row = figma.createFrame()
  row.name = 'Variants'
  row.layoutMode = 'HORIZONTAL'
  row.itemSpacing = 8
  row.fills = []
  row.counterAxisAlignItems = 'CENTER'

  variants.slice(0, 8).forEach((variant) => {
    const chip = figma.createFrame()
    chip.layoutMode = 'HORIZONTAL'
    chip.paddingLeft = 10
    chip.paddingRight = 10
    chip.paddingTop = 4
    chip.paddingBottom = 4
    chip.cornerRadius = 6
    chip.fills = [solidPaint(theme.badge)]
    const label = createText(variant, 11, theme.badgeText, FONT_MEDIUM)
    chip.appendChild(label)
    row.appendChild(chip)
  })

  return row
}

async function buildDocCard(
  sourceFrame: SceneNode,
  settings: FramelinkSettings,
): Promise<FrameNode> {
  const theme = THEME[settings.colorTheme]
  const inspection = inspectNode(sourceFrame)

  const card = figma.createFrame()
  card.name = `Doc — ${sourceFrame.name}`
  card.resize(CARD_WIDTH, estimateCardHeight(settings, inspection))
  card.layoutMode = 'VERTICAL'
  card.itemSpacing = settings.cardStyle === 'compact' ? 8 : 12
  card.paddingLeft = CARD_PADDING
  card.paddingRight = CARD_PADDING
  card.paddingTop = CARD_PADDING
  card.paddingBottom = CARD_PADDING
  card.cornerRadius = settings.cardStyle === 'minimal' ? 4 : 12
  card.fills = [solidPaint(theme.bg)]
  card.strokes = [solidPaint(theme.border)]
  card.strokeWeight = 1

  card.setPluginData('frameId', sourceFrame.id)
  card.setPluginData('generatedAt', new Date().toISOString())

  if (settings.includePreview) {
    const previewContainer = figma.createFrame()
    previewContainer.name = 'Preview Container'
    previewContainer.resize(CARD_WIDTH - CARD_PADDING * 2, 160)
    previewContainer.fills = [solidPaint(theme.previewBg)]
    previewContainer.cornerRadius = 8
    previewContainer.clipsContent = true

    const preview = await buildPreview(sourceFrame, CARD_WIDTH - CARD_PADDING * 2, 160)
    previewContainer.appendChild(preview)
    card.appendChild(previewContainer)
  }

  const header = figma.createFrame()
  header.name = 'Header'
  header.layoutMode = 'HORIZONTAL'
  header.primaryAxisAlignItems = 'SPACE_BETWEEN'
  header.counterAxisAlignItems = 'CENTER'
  header.resize(CARD_WIDTH - CARD_PADDING * 2, 28)
  header.fills = []

  const titleSize = settings.cardStyle === 'compact' ? 14 : 16
  const title = createText(sourceFrame.name, titleSize, theme.title, FONT_BOLD)
  header.appendChild(title)

  const badge = figma.createFrame()
  badge.layoutMode = 'HORIZONTAL'
  badge.paddingLeft = 8
  badge.paddingRight = 8
  badge.paddingTop = 3
  badge.paddingBottom = 3
  badge.cornerRadius = 4
  badge.fills = [solidPaint(theme.badge)]
  const badgeText = createText(sourceFrame.type, 10, theme.badgeText, FONT_MEDIUM)
  badge.appendChild(badgeText)
  header.appendChild(badge)
  card.appendChild(header)

  if (settings.cardStyle !== 'minimal') {
    const divider = figma.createRectangle()
    divider.name = 'Divider'
    divider.resize(CARD_WIDTH - CARD_PADDING * 2, 1)
    divider.fills = [solidPaint(theme.divider)]
    card.appendChild(divider)
  }

  if (settings.autoDescription) {
    const descText = inspection.description || 'No description provided.'
    const desc = createText(`Description: ${descText}`, 12, theme.body)
    desc.textAutoResize = 'HEIGHT'
    desc.resize(CARD_WIDTH - CARD_PADDING * 2, desc.height)
    card.appendChild(desc)
  }

  if (settings.includeSpecs) {
    const specs = figma.createFrame()
    specs.name = 'Specs'
    specs.layoutMode = 'VERTICAL'
    specs.itemSpacing = 6
    specs.fills = []

    const dimLine = createText(
      `📐 W: ${inspection.width}  H: ${inspection.height}`,
      11,
      theme.muted,
    )
    specs.appendChild(dimLine)

    const primaryFill = inspection.fills[0]
    const fillLine = createText(
      `🎨 Fill: ${primaryFill ? primaryFill.hex : 'None'}`,
      11,
      theme.muted,
    )
    specs.appendChild(fillLine)

    const primaryFont = inspection.fonts[0]
    const fontLine = createText(
      `✏️ Font: ${primaryFont ? `${primaryFont.size}px / ${primaryFont.weight}` : 'None'}`,
      11,
      theme.muted,
    )
    specs.appendChild(fontLine)

    if (settings.cardStyle === 'detailed' && inspection.cornerRadius) {
      specs.appendChild(
        createText(`↔ Radius: ${inspection.cornerRadius}px`, 11, theme.muted),
      )
    }

    card.appendChild(specs)
  }

  if (settings.includeVariants && inspection.variants?.length) {
    const variantsLabel = createText('Variants:', 11, theme.body, FONT_MEDIUM)
    card.appendChild(variantsLabel)
    card.appendChild(buildVariantChips(inspection.variants, theme))
  }

  return card
}

function findOrCreateDocsPage(): PageNode {
  let docsPage = figma.root.children.find((p) => p.name === DOCS_PAGE_NAME) as PageNode | undefined
  if (!docsPage) {
    docsPage = figma.createPage()
    docsPage.name = DOCS_PAGE_NAME
  }
  return docsPage
}

function findExistingCard(docsPage: PageNode, frameId: string): SceneNode | undefined {
  return docsPage.children.find((child) => child.getPluginData('frameId') === frameId)
}

function relayoutCards(docsPage: PageNode, settings: FramelinkSettings): void {
  const cards = docsPage.children.filter(
    (c) => c.getPluginData('frameId').length > 0,
  ) as FrameNode[]

  cards.forEach((card, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x = MARGIN + col * (CARD_WIDTH + CARD_GAP)
    const y = MARGIN + row * (card.height + CARD_GAP)
    card.x = x
    card.y = y
  })
}

export async function generateDocPage(
  frames: SceneNode[],
  options: GeneratorOptions,
  onProgress?: (current: number, total: number, name: string) => void,
): Promise<GenerationResult> {
  await loadFonts()

  const docsPage = findOrCreateDocsPage()
  figma.currentPage = docsPage

  if (!options.resync) {
    docsPage.children.forEach((child) => child.remove())
  }

  let updatedCount = 0
  let newCount = 0
  const inspections: NodeInspection[] = []

  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i]
    onProgress?.(i + 1, frames.length, frame.name)

    const existingCard = options.resync ? findExistingCard(docsPage, frame.id) : undefined
    if (existingCard) {
      existingCard.remove()
      updatedCount++
    } else {
      newCount++
    }

    const card = await buildDocCard(frame, options.settings)
    docsPage.appendChild(card)
    inspections.push(inspectNode(frame))
  }

  relayoutCards(docsPage, options.settings)

  return {
    pageId: docsPage.id,
    cardCount: frames.length,
    updatedCount,
    newCount,
    inspections,
  }
}

export { DOCS_PAGE_NAME }
