import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'

const rootEl = document.getElementById('root')
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(<App />)
} else {
  document.body.innerHTML =
    '<div style="padding:16px;font-family:sans-serif;color:#d93025;">Framelink failed to load UI.</div>'
}
