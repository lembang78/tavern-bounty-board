import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// The Gno JS client uses Node's Buffer at runtime (base64 decoding of
// RPC responses). Browsers don't provide it, so polyfill it before
// anything else runs — without this the board can never load data.
import { Buffer } from 'buffer'

if (typeof window !== 'undefined' && !(window as unknown as { Buffer?: unknown }).Buffer) {
  ;(window as unknown as { Buffer: typeof Buffer }).Buffer = Buffer
}

import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
