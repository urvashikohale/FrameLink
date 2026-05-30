// UI → Main
export type UIMessage =
  | { type: 'GENERATE_DOCS'; options: GeneratorOptions }
  | { type: 'GET_SELECTION' }
  | { type: 'SAVE_SETTINGS'; settings: FramelinkSettings }
  | { type: 'GET_SETTINGS' }
  | { type: 'NAVIGATE_TO_PAGE'; pageId: string }
  | { type: 'CANCEL' }

// Main → UI
export type MainMessage =
  | { type: 'SELECTION_UPDATED'; frames: FrameSummary[] }
  | { type: 'PROGRESS'; current: number; total: number; currentName: string }
  | { type: 'DONE'; pageId: string; cardCount: number; updatedCount: number; newCount: number }
  | { type: 'EXPORT_READY'; content: string; filename: string; mimeType: string }
  | { type: 'SETTINGS_LOADED'; settings: FramelinkSettings }
  | { type: 'ERROR'; message: string }

export interface FrameSummary {
  id: string
  name: string
  type: 'FRAME' | 'COMPONENT' | 'COMPONENT_SET'
  width: number
  height: number
  childCount: number
  hasDescription: boolean
}

export interface FramelinkSettings {
  includePreview: boolean
  includeSpecs: boolean
  includeVariants: boolean
  autoDescription: boolean
  cardStyle: 'minimal' | 'detailed' | 'compact'
  colorTheme: 'light' | 'dark'
  exportFormat: 'none' | 'json' | 'markdown'
}

export const DEFAULT_SETTINGS: FramelinkSettings = {
  includePreview: true,
  includeSpecs: true,
  includeVariants: true,
  autoDescription: true,
  cardStyle: 'detailed',
  colorTheme: 'light',
  exportFormat: 'none',
}

export interface GeneratorOptions {
  frameIds: string[]
  settings: FramelinkSettings
  resync: boolean
}

export interface ExtractedFill {
  type: 'solid' | 'gradient' | 'image'
  hex: string
  opacity: number
}

export interface ExtractedFont {
  family: string
  size: number
  weight: string
}

export interface ExtractedSpacing {
  paddingTop?: number
  paddingRight?: number
  paddingBottom?: number
  paddingLeft?: number
  itemSpacing?: number
}

export interface NodeInspection {
  name: string
  type: string
  width: number
  height: number
  fills: ExtractedFill[]
  fonts: ExtractedFont[]
  effects: string[]
  variants?: string[]
  description?: string
  cornerRadius?: number
  spacing?: ExtractedSpacing
}

export interface GenerationResult {
  pageId: string
  cardCount: number
  updatedCount: number
  newCount: number
  inspections: NodeInspection[]
}
