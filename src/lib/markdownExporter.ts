import type { NodeInspection } from '../types'

export function toMarkdown(inspections: NodeInspection[]): string {
  return inspections
    .map((node) => {
      const sections = [
        `## ${node.name}`,
        '',
        `**Type:** ${node.type}`,
        `**Dimensions:** ${node.width}×${node.height}px`,
        '',
        '### Colors',
        node.fills.length
          ? node.fills.map((f) => `- \`${f.hex}\` — opacity ${f.opacity}`).join('\n')
          : '- _None_',
        '',
        '### Typography',
        node.fonts.length
          ? node.fonts.map((f) => `- ${f.family} ${f.size}px / ${f.weight}`).join('\n')
          : '- _None_',
      ]

      if (node.effects.length) {
        sections.push('', '### Effects', node.effects.map((e) => `- ${e}`).join('\n'))
      }

      if (node.variants?.length) {
        sections.push('', '### Variants', node.variants.map((v) => `- ${v}`).join('\n'))
      }

      if (node.description) {
        sections.push('', '### Description', node.description)
      }

      return sections.join('\n').trim()
    })
    .join('\n\n---\n\n')
}

export function toJSON(inspections: NodeInspection[]): string {
  return JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      componentCount: inspections.length,
      components: inspections,
    },
    null,
    2,
  )
}
