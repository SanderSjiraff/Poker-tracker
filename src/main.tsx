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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
