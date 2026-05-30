import { useCallback, useEffect, useState } from 'react'
import type { MainMessage, UIMessage } from '../../types'

export function usePluginMessage(onMessage: (msg: MainMessage) => void) {
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const msg = event.data.pluginMessage as MainMessage | undefined
      if (msg) onMessage(msg)
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [onMessage])
}

export function postToPlugin(message: UIMessage) {
  parent.postMessage({ pluginMessage: message }, '*')
}

export function usePluginReady() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setReady(true)
  }, [])

  const send = useCallback((message: UIMessage) => {
    postToPlugin(message)
  }, [])

  return { ready, send }
}

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  return `${hours} hr ago`
}

export { formatRelativeTime }
