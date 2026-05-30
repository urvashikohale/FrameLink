import { spawn } from 'child_process'
import { watch } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const srcDir = resolve(root, 'src')

let building = false
let pending = false
let timer = null

function runBuild() {
  return new Promise((resolve, reject) => {
    const proc = spawn('npm', ['run', 'build'], { cwd: root, stdio: 'inherit', shell: true })
    proc.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`build failed: ${code}`))))
  })
}

async function rebuild() {
  if (building) {
    pending = true
    return
  }
  building = true
  try {
    console.log('\n[framelink] rebuilding…')
    await runBuild()
    console.log('[framelink] build complete — reload plugin in Figma\n')
  } catch (err) {
    console.error('[framelink] build failed:', err.message)
  } finally {
    building = false
    if (pending) {
      pending = false
      rebuild()
    }
  }
}

function scheduleRebuild() {
  clearTimeout(timer)
  timer = setTimeout(rebuild, 200)
}

console.log('[framelink] initial build…')
await rebuild()
console.log('[framelink] watching src/ for changes…')
watch(srcDir, { recursive: true }, scheduleRebuild)
