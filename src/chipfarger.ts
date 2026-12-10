// Faste chipfarger (PRODUCT.md §7). Valørens `farge` lagres som id.

export type Chipfarge = { id: string; navn: string; bg: string; kant: string; tekst: string }

const lys = 'rgba(255,255,255,.75)'

export const CHIPFARGER: Chipfarge[] = [
  { id: 'hvit', navn: 'Hvit', bg: '#e8e3d7', kant: 'rgba(60,55,45,.45)', tekst: '#2a2720' },
  { id: 'rod', navn: 'Rød', bg: '#a65552', kant: lys, tekst: '#ffffff' },
  { id: 'gronn', navn: 'Grønn', bg: '#4e8a6a', kant: lys, tekst: '#ffffff' },
  { id: 'bla', navn: 'Blå', bg: '#4d6f9c', kant: lys, tekst: '#ffffff' },
  { id: 'svart', navn: 'Svart', bg: '#2b2b2e', kant: 'rgba(255,255,255,.6)', tekst: '#ffffff' },
  { id: 'gul', navn: 'Gul', bg: '#d8b24a', kant: 'rgba(60,45,10,.45)', tekst: '#2a2410' },
  { id: 'lilla', navn: 'Lilla', bg: '#7a5a9a', kant: lys, tekst: '#ffffff' },
  { id: 'rosa', navn: 'Rosa', bg: '#d48aa0', kant: 'rgba(70,30,40,.4)', tekst: '#2e1a20' },
  { id: 'oransje', navn: 'Oransje', bg: '#d9894a', kant: 'rgba(60,30,10,.4)', tekst: '#2a1708' },
  { id: 'lysebla', navn: 'Lyseblå', bg: '#8fbcd6', kant: 'rgba(20,45,60,.4)', tekst: '#13283a' },
  { id: 'gra', navn: 'Grå', bg: '#6f7379', kant: lys, tekst: '#ffffff' },
  { id: 'brun', navn: 'Brun', bg: '#7a5a43', kant: lys, tekst: '#ffffff' },
  { id: 'burgunder', navn: 'Burgunder', bg: '#7d2f3a', kant: lys, tekst: '#ffffff' },
]

// Tåler gamle kvelder der fargen ble skrevet inn fritt ("rød", "Grønn").
export function finnFarge(farge: string): Chipfarge | undefined {
  const f = farge.toLowerCase()
  return CHIPFARGER.find((c) => c.id === f || c.navn.toLowerCase() === f)
}

export function fargeFor(farge: string): Chipfarge {
  return finnFarge(farge) ?? { id: farge, navn: farge, bg: '#6f7379', kant: lys, tekst: '#ffffff' }
}
