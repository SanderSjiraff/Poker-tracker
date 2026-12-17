import { createHash } from 'node:crypto'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// To bygg av samme app (PRODUCT.md §9):
// - vanlig (`npm run build`): nettversjonen på GitHub Pages, installerbar som app og virker uten
//   nett, skrifter pakket med appen, lagring i nettleseren
// - artifact (`npm run build:artifact`): Claude-artifact, relative stier, skrifter fra Google Fonts
//   (artifacten trenger nett uansett), lagring i Claude-kontoen
const artifactHtml: Plugin = {
  name: 'artifact-html',
  transformIndexHtml: (html) =>
    html
      .replace(/\s*<link rel="(icon|manifest|apple-touch-icon)"[^>]*>/g, '')
      .replace(
        '</head>',
        '  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Space+Grotesk:wght@600;700&display=swap" />\n  </head>',
      ),
}

// Filene i public/ som også skal virke uten nett.
const OFFENTLIGE = ['favicon.svg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']

// Offline-filen (sw.js) lages ved bygging, med lista over alle filene appen trenger (også
// skriftene). Siden selv hentes fra nettet først, så en ny versjon kommer med en gang appen åpnes
// med nett. Gammel versjon slettes når den nye er klar.
const offline: Plugin = {
  name: 'offline',
  apply: 'build',
  generateBundle(_, bunt) {
    const filer = [...new Set(['./', ...[...Object.keys(bunt), 'index.html', ...OFFENTLIGE].map((f) => `./${f}`)])].sort()
    const versjon = createHash('sha256').update(filer.join('\n')).digest('hex').slice(0, 12)
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: lagSw(versjon, filer) })
  },
}

// Cachen heter «hvem-skylder-…»: pokerspillet ligger på samme domene (sandersjiraff.github.io)
// og rydder bare sine egne «pokerbord-…».
const lagSw = (versjon: string, filer: string[]) => `// Laget av vite.config.ts ved bygging. Ikke rediger.
const CACHE = 'hvem-skylder-${versjon}'
const FILER = ${JSON.stringify(filer)}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILER)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((navn) => Promise.all(navn.filter((n) => n.startsWith('hvem-skylder-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return
  if (r.mode === 'navigate') {
    // Siden: nettet først (ny versjon), lagret kopi uten nett.
    e.respondWith(
      fetch(r)
        .then((svar) => {
          if (svar.ok) {
            const kopi = svar.clone()
            caches.open(CACHE).then((c) => c.put('./', kopi))
          }
          return svar
        })
        .catch(() => caches.match('./', { ignoreVary: true })),
    )
    return
  }
  // Resten (filnavn med hash, skrifter, ikoner): lagret kopi først. ignoreVary: JS, CSS og skrifter
  // hentes med en Origin-header som ikke var med da filene ble lagret.
  e.respondWith(caches.match(r, { ignoreVary: true }).then((lagret) => lagret ?? fetch(r)))
})
`

export default defineConfig(({ mode }) =>
  mode === 'artifact'
    ? { plugins: [react(), artifactHtml], base: './', publicDir: false, build: { outDir: 'dist-artifact' } }
    : { plugins: [react(), offline], base: './' },
)
