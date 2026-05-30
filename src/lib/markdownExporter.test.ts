import { describe, it, expect } from 'vitest'
import { toMarkdown } from './markdownExporter'

describe('toMarkdown', () => {
  it('generates correct heading from node name', () => {
    const result = toMarkdown([
      {
        name: 'Button/Primary',
        type: 'COMPONENT',
        width: 120,
        height: 40,
        fills: [{ type: 'solid', hex: '#0066FF', opacity: 1 }],
        fonts: [{ family: 'Inter', size: 14, weight: 'Medium' }],
        effects: [],
      },
    ])
    expect(result).toContain('## Button/Primary')
    expect(result).toContain('#0066FF')
  })

  it('includes variants when present', () => {
    const result = toMarkdown([
      {
        name: 'Button',
        type: 'COMPONENT_SET',
        width: 200,
        height: 100,
        fills: [],
        fonts: [],
        effects: [],
        variants: ['default', 'hover'],
      },
    ])
    expect(result).toContain('### Variants')
    expect(result).toContain('- default')
    expect(result).toContain('- hover')
  })
})
