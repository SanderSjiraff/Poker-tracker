// Oppgjørsberegningen. Rene funksjoner, alle beløp i øre (heltall). Regler: docs/PRODUCT.md §7.

export type Valor = { farge: string; verdi: number }
export type Chips = Record<string, number> // farge → antall
export type Spiller = { navn: string; innkjop: number[]; sluttchips: Chips | null } // null = ikke telt ut
export type Rad = { navn: string; inn: number; ut: number; netto: number }
export type Betaling = { fra: string; til: string; belop: number }

export type Oppgjor =
  | { status: 'ikke-ferdig'; mangler: string[] }
  | { status: 'avvik'; avvik: number; rader: Rad[] } // avvik = sum ut − sum inn
  | { status: 'ok'; rader: Rad[]; betalinger: Betaling[] }

function krevHeltall(x: number, min: number, hva: string) {
  if (!Number.isInteger(x) || x < min) throw new Error(`Ugyldig ${hva}: ${x}`)
}

export const sum = (belop: number[]) => belop.reduce((a, b) => a + b, 0)

export function chipverdi(valorer: Valor[], chips: Chips): number {
  let sum = 0
  for (const [farge, antall] of Object.entries(chips)) {
    const valor = valorer.find((v) => v.farge === farge)
    if (!valor) throw new Error(`Ukjent valør: ${farge}`)
    krevHeltall(antall, 0, 'antall chips')
    krevHeltall(valor.verdi, 1, 'valørverdi')
    sum += antall * valor.verdi
  }
  return sum
}

// Netto for én spiller mens man teller (vises før oppgjøret).
export function nettoFor(valorer: Valor[], innkjop: number[], chips: Chips): number {
  return chipverdi(valorer, chips) - sum(innkjop)
}

// Under utellingen: sum innkjøp minus verdien av chipsene som er telt så langt.
// Negativt betyr at det er telt mer enn det er kjøpt inn for.
export function igjenIPotten(valorer: Valor[], spillere: Spiller[]): number {
  const inn = sum(spillere.flatMap((s) => s.innkjop))
  const ut = sum(spillere.map((s) => (s.sluttchips ? chipverdi(valorer, s.sluttchips) : 0)))
  return inn - ut
}

// Pallen: de tre største gevinstene (netto > 0). Likt beløp deler plass (navn sortert),
// og neste beløp får neste plass (1, 1, 2, ...).
export type Plass = { plass: number; netto: number; navn: string[] }
export function pall(rader: Rad[]): Plass[] {
  const ut: Plass[] = []
  const vinnere = rader
    .filter((r) => r.netto > 0)
    .sort((a, b) => b.netto - a.netto || a.navn.localeCompare(b.navn, 'nb'))
  for (const r of vinnere) {
    const siste = ut[ut.length - 1]
    if (siste?.netto === r.netto) siste.navn.push(r.navn)
    else if (ut.length < 3) ut.push({ plass: ut.length + 1, netto: r.netto, navn: [r.navn] })
    else break
  }
  return ut
}

// Historikk: netto per spiller over flere kvelder (eldste først). Samme navn uansett
// store/små bokstaver og mellomrom er samme spiller; siste skrivemåte vises.
export type Total = { navn: string; kvelder: number; netto: number; beste: number }
export function totaler(kvelder: Rad[][]): Total[] {
  const per = new Map<string, Total>()
  for (const rader of kvelder)
    for (const r of rader) {
      const navn = r.navn.trim()
      const nokkel = navn.toLocaleLowerCase('nb')
      const t = per.get(nokkel)
      if (t) per.set(nokkel, { navn, kvelder: t.kvelder + 1, netto: t.netto + r.netto, beste: Math.max(t.beste, r.netto) })
      else per.set(nokkel, { navn, kvelder: 1, netto: r.netto, beste: r.netto })
    }
  return [...per.values()].sort((a, b) => b.netto - a.netto || a.navn.localeCompare(b.navn, 'nb'))
}

export function beregnOppgjor(valorer: Valor[], spillere: Spiller[]): Oppgjor {
  if (new Set(spillere.map((s) => s.navn)).size !== spillere.length) throw new Error('Like navn')
  spillere.forEach((s) => s.innkjop.forEach((b) => krevHeltall(b, 1, 'innkjøp')))

  const mangler = spillere.filter((s) => s.sluttchips === null).map((s) => s.navn)
  if (mangler.length) return { status: 'ikke-ferdig', mangler }

  const rader = spillere.map((s) => {
    const inn = sum(s.innkjop)
    const ut = chipverdi(valorer, s.sluttchips!)
    return { navn: s.navn, inn, ut, netto: ut - inn }
  })
  const avvik = sum(rader.map((r) => r.netto))
  if (avvik !== 0) return { status: 'avvik', avvik, rader }
  return { status: 'ok', rader, betalinger: betalinger(rader) }
}

// Grådig: største taper betaler største vinner så mye som går opp, gjenta.
// Likt beløp sorteres på navn, så samme input alltid gir samme svar.
export function betalinger(netto: { navn: string; netto: number }[]): Betaling[] {
  if (sum(netto.map((s) => s.netto)) !== 0) throw new Error('Netto summerer ikke til 0')
  const sorter = (a: { navn: string; rest: number }, b: { navn: string; rest: number }) =>
    b.rest - a.rest || a.navn.localeCompare(b.navn, 'nb')
  const vinnere = netto.filter((s) => s.netto > 0).map((s) => ({ navn: s.navn, rest: s.netto })).sort(sorter)
  const tapere = netto.filter((s) => s.netto < 0).map((s) => ({ navn: s.navn, rest: -s.netto })).sort(sorter)

  const ut: Betaling[] = []
  let v = 0
  let t = 0
  while (v < vinnere.length && t < tapere.length) {
    const belop = Math.min(vinnere[v].rest, tapere[t].rest)
    ut.push({ fra: tapere[t].navn, til: vinnere[v].navn, belop })
    vinnere[v].rest -= belop
    tapere[t].rest -= belop
    if (vinnere[v].rest === 0) v++
    if (tapere[t].rest === 0) t++
  }
  return ut
}

export function formaterKr(ore: number): string {
  const fortegn = ore < 0 ? '-' : ''
  const abs = Math.abs(ore)
  const kr = Math.floor(abs / 100)
  const rest = abs % 100
  return `${fortegn}${kr}${rest ? ',' + String(rest).padStart(2, '0') : ''} kr`
}

// For +25/−25-knappene: tomt felt regnes som 0, og resultatet går aldri under 0.
export function justerBelop(ore: number | null, endring: number): number {
  return Math.max(0, (ore ?? 0) + endring)
}

// "12,50" → 1250. Null hvis tomt, ugyldig, negativt, 0 eller mer enn to desimaler.
export function lesKroner(tekst: string): number | null {
  const m = tekst.trim().match(/^(\d+)(?:[.,](\d{1,2}))?$/)
  if (!m) return null
  const ore = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'))
  return ore > 0 ? ore : null
}
