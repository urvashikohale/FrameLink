# Framelink

**Select frames. Generate docs. Stay in sync.**

Framelink is a Figma plugin that automatically generates living design documentation pages directly inside Figma. Select frames or components, run the plugin, and get a structured documentation page with previews, specs, variants, and export options.

## Features

- Auto-generate documentation cards from selected frames, components, and component sets
- Re-sync docs when designs change (no duplicate cards)
- Extract colors, typography, dimensions, and variants
- Export to JSON or Markdown
- Configurable card styles (minimal, detailed, compact) and light/dark themes
- Settings persist across sessions via `figma.clientStorage`

## Setup

```bash
npm install
npm run dev    # watch mode — rebuilds on save
# or
npm run build  # one-time build
```

## Load in Figma

1. Open the **Figma desktop app**
2. Go to **Plugins → Development → Import plugin from manifest**
3. Select `manifest.json` from this project folder
4. Open any Figma file
5. Run **Plugins → Development → Framelink**

## Usage

1. Select one or more frames, components, or component sets on the canvas
2. Choose which items to include via checkboxes
3. Configure options (preview, specs, variants, export format)
4. Click **Generate Docs**
5. A new page called **📄 Framelink Docs** is created (or updated on re-run)

## Development

```bash
npm run dev     # build in watch mode
npm test        # run unit tests (pure logic only)
```

### Project structure

```
src/
├── main.ts              # Plugin main thread (Figma API)
├── ui/                  # React UI (iframe)
├── lib/                 # Core logic
│   ├── docGenerator.ts  # Builds doc cards in Figma
│   ├── nodeInspector.ts # Extracts node properties
│   ├── tokenExtractor.ts
│   └── markdownExporter.ts
└── types/               # Shared types + message protocol
```

## Tech stack

- TypeScript
- React 18
- Vite
- Figma Plugin API
- Vitest
