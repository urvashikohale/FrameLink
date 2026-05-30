import type { ExtractedFill, ExtractedFont, ExtractedSpacing } from '../types'
import { extractFills, extractFonts } from './nodeInspector'

export interface DesignTokens {
  colors: ExtractedFill[]
  fonts: ExtractedFont[]
  spacing: ExtractedSpacing[]
}

function extractSpacingFromNode(node: SceneNode): ExtractedSpacing | null {
  if (node.type !== 'FRAME' && node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET') {
    return null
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

function collectFromTree(node: SceneNode, tokens: DesignTokens): void {
  tokens.colors.push(...extractFills(node))
  tokens.fonts.push(...extractFonts(node))

  const spacing = extractSpacingFromNode(node)
  if (spacing) {
    tokens.spacing.push(spacing)
  }

  if ('children' in node) {
    node.children.forEach((child) => collectFromTree(child, tokens))
  }
}

function dedupeColors(colors: ExtractedFill[]): ExtractedFill[] {
  return [...new Map(colors.map((c) => [c.hex + c.opacity, c])).values()]
}

function dedupeFonts(fonts: ExtractedFont[]): ExtractedFont[] {
  return [...new Map(fonts.map((f) => [f.family + f.size + f.weight, f])).values()]
}

export function extractTokens(node: SceneNode): DesignTokens {
  const tokens: DesignTokens = { colors: [], fonts: [], spacing: [] }
  collectFromTree(node, tokens)
  return {
    colors: dedupeColors(tokens.colors),
    fonts: dedupeFonts(tokens.fonts),
    spacing: tokens.spacing,
  }
}

export function extractTokensFromNodes(nodes: SceneNode[]): DesignTokens {
  const merged: DesignTokens = { colors: [], fonts: [], spacing: [] }
  nodes.forEach((node) => {
    const tokens = extractTokens(node)
    merged.colors.push(...tokens.colors)
    merged.fonts.push(...tokens.fonts)
    merged.spacing.push(...tokens.spacing)
  })
  return {
    colors: dedupeColors(merged.colors),
    fonts: dedupeFonts(merged.fonts),
    spacing: merged.spacing,
  }
}
