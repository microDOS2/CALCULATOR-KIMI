import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        const assets = [
          ...Array.from(document.querySelectorAll<HTMLScriptElement>('script[src]')).map((el) => el.src),
          ...Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')).map((el) => el.href),
          ...performance.getEntriesByType('resource')
            .map((entry) => entry.name)
            .filter((url) => new URL(url).origin === window.location.origin && /\/assets\/.+\.(?:js|css)$/.test(url)),
        ]
        // The first page load is not controlled by the new worker. Warm the runtime
        // cache after activation so the first offline reload already has HTML + assets.
        registration.active?.postMessage({ type: 'WARM_APP_SHELL', assets: [...new Set(assets)] })
      })
      .catch((error) => {
        console.warn('Offline support could not be enabled:', error)
      })
  })
}
