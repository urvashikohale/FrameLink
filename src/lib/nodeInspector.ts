import type { ExtractedFill, ExtractedFont, ExtractedSpacing, NodeInspection } from '../types'

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

function extractFills(node: SceneNode): ExtractedFill[] {
  const fills: ExtractedFill[] = []
  if ('fills' in node && Array.isArray(node.fills)) {
    const nodeFills = node.fills as readonly Paint[]
    nodeFills.forEach((fill) => {
      if (fill.type === 'SOLID' && fill.visible !== false) {
        fills.push({
          type: 'solid',
          hex: rgbToHex(fill.color),
          opacity: fill.opacity ?? 1,
        })
      } else if (fill.type === 'GRADIENT_LINEAR' && fill.visible !== false) {
        fills.push({
          type: 'gradient',
          hex: fill.gradientStops.map((s) => rgbToHex(s.color)).join(' → '),
          opacity: 1,
        })
      } else if (fill.type === 'IMAGE' && fill.visible !== false) {
        fills.push({
          type: 'image',
          hex: 'Image fill',
          opacity: fill.opacity ?? 1,
        })
      }
    })
  }
  return fills
}

function extractEffects(node: SceneNode): string[] {
  const effects: string[] = []
  if ('effects' in node && Array.isArray(node.effects)) {
    node.effects.forEach((effect) => {
      if (effect.visible === false) return
      if (effect.type === 'DROP_SHADOW') {
        effects.push(`Shadow ${Math.round(effect.radius)}px`)
      } else if (effect.type === 'LAYER_BLUR') {
        effects.push(`Blur ${Math.round(effect.radius)}px`)
      } else if (effect.type === 'INNER_SHADOW') {
        effects.push(`Inner shadow ${Math.round(effect.radius)}px`)
      }
    })
  }
  return effects
}

function extractSpacing(node: SceneNode): ExtractedSpacing | undefined {
  if (node.type !== 'FRAME' && node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET') {
    return undefined
  }
  const frame = node as FrameNode
  return {
    paddingTop: frame.paddingTop,
    paddingRight: frame.paddingRight,
    paddingBottom: frame.paddingBottom,
    paddingLeft: frame.paddingLeft,
    itemSpacing: 'itemSpacing' in frame ? frame.itemSpacing : undefined,
  }
}

function extractFonts(node: SceneNode): ExtractedFont[] {
  const fonts: ExtractedFont[] = []
  if (node.type === 'TEXT') {
    fonts.push({
      family: node.fontName !== figma.mixed ? (node.fontName as FontName).family : 'Mixed',
      size: node.fontSize !== figma.mixed ? (node.fontSize as number) : 0,
      weight: node.fontName !== figma.mixed ? (node.fontName as FontName).style : 'Regular',
    })
  }
  if ('children' in node) {
    node.children.forEach((child) => fonts.push(...extractFonts(child)))
  }
  return [...new Map(fonts.map((f) => [f.family + f.size + f.weight, f])).values()]
}

export function inspectNode(node: SceneNode): NodeInspection {
  const base = {
    name: node.name,
    type: node.type,
    width: Math.round(node.width),
    height: Math.round(node.height),
  }

  const fills = extractFills(node)
  const fonts = extractFonts(node)
  const effects = extractEffects(node)
  const spacing = extractSpacing(node)

  let variants: string[] | undefined
  if (node.type === 'COMPONENT_SET') {
    variants = node.children.map((c) => c.name)
  }

  let description: string | undefined
  if (node.type === 'COMPONENT' || node.type === 'COMPONENT_SET') {
    description = node.description || undefined
  }

  let cornerRadius: number | undefined
  if ('cornerRadius' in node && typeof node.cornerRadius === 'number') {
    cornerRadius = node.cornerRadius
  }

  return { ...base, fills, fonts, variants, description, effects, cornerRadius, spacing }
}

export { rgbToHex, extractFills, extractFonts }
