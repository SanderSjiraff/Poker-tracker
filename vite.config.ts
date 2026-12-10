import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// To bygg av samme app (PRODUCT.md §9):
// - vanlig (`npm run build`): nettversjonen, skrifter pakket med appen, lagring i nettleseren
// - artifact (`npm run build:artifact`): Claude-artifact, relative stier, skrifter fra Google Fonts
//   (artifacten trenger nett uansett), lagring i Claude-kontoen
const artifactHtml: Plugin = {
  name: 'artifact-html',
  transformIndexHtml: (html) =>
    html
      .replace(/\s*<link rel="icon"[^>]*>/, '')
      .replace(
        '</head>',
        '  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Space+Grotesk:wght@600;700&display=swap" />\n  </head>',
      ),
}

export default defineConfig(({ mode }) =>
  mode === 'artifact'
    ? { plugins: [react(), artifactHtml], base: './', publicDir: false, build: { outDir: 'dist-artifact' } }
    : { plugins: [react()] },
)
