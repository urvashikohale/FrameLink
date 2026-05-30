import { existsSync, readFileSync, writeFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dist = resolve(__dirname, '..', 'dist')

const uiPath = [resolve(dist, 'index.html'), resolve(dist, 'ui.html')].find((p) => existsSync(p))
if (!uiPath) {
  console.error('Could not find built UI HTML in dist/')
  process.exit(1)
}

function fixUiHtmlForFigma(html) {
  const scriptMatch =
    html.match(/<script type="module" crossorigin>([\s\S]*?)<\/script>/) ||
    html.match(/<script type="module">([\s\S]*?)<\/script>/) ||
    html.match(/<script>([\s\S]*?)<\/script>/)

  const styleMatch = html.match(/<style[^>]*>([\s\S]*?)<\/style>/)
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/)

  if (!scriptMatch || !bodyMatch) return html

  const script = scriptMatch[1]
  const style = styleMatch ? styleMatch[1] : ''
  const bodyInner = bodyMatch[1].replace(/<script[\s\S]*?<\/script>/g, '').trim()

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Framelink</title>
    ${style ? `<style>${style}</style>` : ''}
  </head>
  <body style="margin:0;width:380px;height:520px;overflow:hidden;">
    ${bodyInner}
    <script>${script}</script>
  </body>
</html>`
}

const targetUiPath = resolve(dist, 'ui.html')
const rawHtml = readFileSync(uiPath, 'utf-8')
const fixedHtml = fixUiHtmlForFigma(rawHtml)
writeFileSync(targetUiPath, fixedHtml)

const mainPath = resolve(dist, 'main.js')
if (!existsSync(mainPath)) {
  console.error('Could not find dist/main.js')
  process.exit(1)
}

const uiHtml = readFileSync(targetUiPath, 'utf-8')
let mainJs = readFileSync(mainPath, 'utf-8')
mainJs = mainJs.replace(/__html__/g, JSON.stringify(uiHtml))
writeFileSync(mainPath, mainJs)

console.log(`UI ready (${Math.round(uiHtml.length / 1024)}KB) and injected into main.js`)
