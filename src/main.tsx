import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App.tsx'

// Nettversjonen pakker skriftene med appen (virker uten nett). Artifacten henter dem fra Google Fonts.
if (import.meta.env.MODE !== 'artifact') {
  void import('@fontsource/inter/400.css')
  void import('@fontsource/inter/600.css')
  void import('@fontsource/space-grotesk/600.css')
  void import('@fontsource/space-grotesk/700.css')
}

// Offline-filen (lages bare ved bygging av nettversjonen, se vite.config.ts): appen virker uten nett.
if (import.meta.env.PROD && import.meta.env.MODE !== 'artifact' && 'serviceWorker' in navigator)
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ikke nødvendig for å bruke appen.
    })
  })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
