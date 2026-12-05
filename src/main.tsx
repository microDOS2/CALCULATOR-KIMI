import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

type BuildManifestEntry = {
  file?: string;
  css?: string[];
  assets?: string[];
};

const getBuildAssets = async (): Promise<string[]> => {
  try {
    const base = new URL(import.meta.env.BASE_URL, window.location.href);
    const response = await fetch(new URL('.vite/manifest.json', base), { cache: 'no-cache' });
    if (!response.ok) return [];

    const manifest = await response.json() as Record<string, BuildManifestEntry>;
    return Object.values(manifest).flatMap((entry) => [
      entry.file,
      ...(entry.css || []),
      ...(entry.assets || []),
    ]).filter((file): file is string => typeof file === 'string')
      .map((file) => new URL(file, base).href);
  } catch {
    // The normal runtime cache still supports previously loaded assets offline.
    return [];
  }
};

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      .then(() => navigator.serviceWorker.ready)
      .then(async (registration) => {
        const assets = [
          ...Array.from(document.querySelectorAll<HTMLScriptElement>('script[src]')).map((el) => el.src),
          ...Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')).map((el) => el.href),
          ...performance.getEntriesByType('resource')
            .map((entry) => entry.name)
            .filter((url) => new URL(url).origin === window.location.origin && /\/assets\/.+\.(?:js|css)$/.test(url)),
          ...await getBuildAssets(),
        ]
        // The first page load is not controlled by the new worker. Warm the runtime
        // cache after activation so every lazy tab and exporter also works offline.
        registration.active?.postMessage({ type: 'WARM_APP_SHELL', assets: [...new Set(assets)] })
      })
      .catch((error) => {
        console.warn('Offline support could not be enabled:', error)
      })
  })
}
