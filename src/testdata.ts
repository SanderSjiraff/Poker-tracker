import type { LagretKveld } from './typer'

// Fem oppdiktede kvelder for å se hvordan historikken ser ut. Id-ene starter med «test-».
// Beløp i kroner her for lesbarhetens skyld, gjøres om til øre under.
// Hver kveld: sum ut = antall innkjøp × 200 kr, så alle oppgjør går opp.
const VALORER = [
  { farge: 'hvit', verdi: 500 },
  { farge: 'rod', verdi: 1000 },
  { farge: 'gronn', verdi: 2500 },
  { farge: 'svart', verdi: 10000 },
]
const BUYIN = 20000

type Rad = [navn: string, innkjop: number, utKr: number]
const KVELDER: { dagerSiden: number; rader: Rad[] }[] = [
  { dagerSiden: 35, rader: [['Anna', 1, 350], ['Bjørn', 2, 75], ['Cecilie', 1, 425], ['David', 1, 150], ['Emil', 1, 200]] },
  { dagerSiden: 28, rader: [['Anna', 1, 125], ['Bjørn', 1, 480], ['Cecilie', 2, 210], ['Frida', 1, 305], ['Emil', 1, 80]] },
  {
    dagerSiden: 21,
    rader: [['Anna', 1, 260], ['Bjørn', 1, 190], ['Cecilie', 1, 335], ['David', 2, 510], ['Frida', 1, 45], ['Gustav', 2, 260]],
  },
  { dagerSiden: 14, rader: [['Anna', 2, 150], ['Bjørn', 1, 395], ['Cecilie', 1, 405], ['Emil', 1, 50]] },
  {
    dagerSiden: 7,
    rader: [['Anna', 1, 420], ['Bjørn', 2, 160], ['Cecilie', 1, 230], ['David', 1, 180], ['Emil', 1, 335], ['Frida', 1, 275], ['Gustav', 1, 0]],
  },
]

// Største valør først. Alle beløp over er delelige med 5 kr, så det går alltid opp.
function tilChips(ore: number) {
  const chips: Record<string, number> = {}
  let rest = ore
  for (const v of [...VALORER].sort((a, b) => b.verdi - a.verdi)) {
    const n = Math.floor(rest / v.verdi)
    if (n) chips[v.farge] = n
    rest -= n * v.verdi
  }
  if (rest) throw new Error(`Går ikke opp i chips: ${ore}`)
  return chips
}

export function testkvelder(na: number): LagretKveld[] {
  return KVELDER.map((k, i) => {
    const slutt = new Date(na - k.dagerSiden * 86400000)
    slutt.setHours(23, 45, 0, 0)
    const start = slutt.getTime() - 4 * 3600000
    const spillere = k.rader.map(([navn, , ut], j) => ({ id: `p${j}`, navn, sluttchips: tilChips(ut * 100) }))
    const innkjop = k.rader.flatMap(([, antall], j) =>
      Array.from({ length: antall }, (_, n) => ({
        id: `k${j}-${n}`,
        spillerId: `p${j}`,
        belop: BUYIN,
        tid: start + n * 5400000 + j * 60000,
      })),
    )
    return { id: `test-${i + 1}`, avsluttet: slutt.getTime(), valorer: VALORER, buyin: BUYIN, spillere, innkjop, startet: true }
  })
}
