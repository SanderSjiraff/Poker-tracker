import { describe, expect, it } from 'vitest'
import {
  beregnOppgjor,
  betalinger,
  chipverdi,
  formaterKr,
  igjenIPotten,
  pall,
  justerBelop,
  lesKroner,
  nettoFor,
  sum,
  totaler,
  type Spiller,
  type Valor,
} from './oppgjor'

// Alle beløp i øre.
const valorer: Valor[] = [
  { farge: 'hvit', verdi: 100 }, // 1 kr
  { farge: 'rød', verdi: 500 }, // 5 kr
  { farge: 'grønn', verdi: 2500 }, // 25 kr
]

describe('chipverdi', () => {
  it('summerer antall × verdi per valør', () => {
    expect(chipverdi(valorer, { hvit: 10, rød: 8, grønn: 10 })).toBe(30000)
  })
  it('manglende valør teller som 0', () => {
    expect(chipverdi(valorer, { grønn: 4 })).toBe(10000)
  })
  it('valør på 50 øre', () => {
    expect(chipverdi([{ farge: 'blå', verdi: 50 }], { blå: 3 })).toBe(150)
  })
  it('avviser ukjent valør og ikke-heltall', () => {
    expect(() => chipverdi(valorer, { lilla: 1 })).toThrow()
    expect(() => chipverdi(valorer, { hvit: 1.5 })).toThrow()
    expect(() => chipverdi(valorer, { hvit: -1 })).toThrow()
  })
})

describe('nettoFor', () => {
  it('chipverdi minus sum innkjøp', () => {
    expect(nettoFor(valorer, [20000], { hvit: 10, rød: 8, grønn: 10 })).toBe(10000)
    expect(nettoFor(valorer, [20000, 20000], { grønn: 4 })).toBe(-30000)
    expect(nettoFor(valorer, [], {})).toBe(0)
  })
})

describe('igjenIPotten', () => {
  // Fasit for hånd: potten er 200 + 400 + 200 + 200 = 1000 kr.
  // Anna (ut 300) og Bjørn (ut 100) er telt: igjen 1000 − 400 = 600 kr.
  const spillere: Spiller[] = [
    { navn: 'Anna', innkjop: [20000], sluttchips: { hvit: 10, rød: 8, grønn: 10 } },
    { navn: 'Bjørn', innkjop: [20000, 20000], sluttchips: { grønn: 4 } },
    { navn: 'Cecilie', innkjop: [20000], sluttchips: null },
    { navn: 'David', innkjop: [20000], sluttchips: null },
  ]
  it('sum innkjøp minus verdien av chipsene som er telt', () => {
    expect(igjenIPotten(valorer, spillere)).toBe(60000)
  })
  it('ingen telt: hele potten er igjen', () => {
    expect(igjenIPotten(valorer, spillere.map((s) => ({ ...s, sluttchips: null })))).toBe(100000)
  })
  it('alle telt og det går opp: 0 igjen', () => {
    const alle = [...spillere.slice(0, 2), { ...spillere[2], sluttchips: { grønn: 12, rød: 10 } }, { ...spillere[3], sluttchips: { grønn: 10 } }]
    expect(igjenIPotten(valorer, alle)).toBe(0)
  })
  it('talt for mye gir negativt tall', () => {
    expect(igjenIPotten(valorer, [{ navn: 'A', innkjop: [20000], sluttchips: { grønn: 9 } }])).toBe(-2500)
  })
})

describe('pall', () => {
  const rad = (navn: string, netto: number) => ({ navn, inn: 0, ut: 0, netto })
  it('de tre største gevinstene, størst først', () => {
    const rader = [rad('Anna', 10000), rad('Bjørn', -30000), rad('Cecilie', 15000), rad('David', 5000), rad('Erik', 2000)]
    expect(pall(rader)).toEqual([
      { plass: 1, netto: 15000, navn: ['Cecilie'] },
      { plass: 2, netto: 10000, navn: ['Anna'] },
      { plass: 3, netto: 5000, navn: ['David'] },
    ])
  })
  it('likt beløp deler plass, sortert på navn, og neste beløp får neste plass', () => {
    // Fasit: 150, 150, 100, 50, 50, 20 → 1: Anna og Bjørn, 2: Cecilie, 3: David og Erik. Frida (20) er utenfor.
    const rader = [rad('Bjørn', 15000), rad('Anna', 15000), rad('Cecilie', 10000), rad('Erik', 5000), rad('David', 5000), rad('Frida', 2000)]
    expect(pall(rader)).toEqual([
      { plass: 1, netto: 15000, navn: ['Anna', 'Bjørn'] },
      { plass: 2, netto: 10000, navn: ['Cecilie'] },
      { plass: 3, netto: 5000, navn: ['David', 'Erik'] },
    ])
  })
  it('bare de som vant: ingen på pallen med null eller tap', () => {
    expect(pall([rad('A', 20000), rad('B', 0), rad('C', -20000)])).toEqual([{ plass: 1, netto: 20000, navn: ['A'] }])
  })
  it('ingen vinnere gir tom pall', () => {
    expect(pall([rad('A', 0), rad('B', 0)])).toEqual([])
  })
})

describe('totaler', () => {
  const rad = (navn: string, netto: number) => ({ navn, inn: 0, ut: 0, netto })
  // Fasit for hånd (eldste kveld først):
  // Kveld 1: Anna +100, Bjørn −300, Cecilie +150, David +50
  // Kveld 2: anna −50, Bjørn +80, Erik −30
  // Anna: 2 kvelder, sum +50, beste +100. Bjørn: 2, −220, beste +80.
  // Cecilie: 1, +150. David: 1, +50. Erik: 1, −30, beste −30.
  const kvelder = [
    [rad('Anna', 10000), rad('Bjørn', -30000), rad('Cecilie', 15000), rad('David', 5000)],
    [rad('anna', -5000), rad('Bjørn', 8000), rad('Erik', -3000)],
  ]
  it('summerer netto per spiller, størst først, likt beløp sortert på navn', () => {
    expect(totaler(kvelder)).toEqual([
      { navn: 'Cecilie', kvelder: 1, netto: 15000, beste: 15000 },
      { navn: 'anna', kvelder: 2, netto: 5000, beste: 10000 },
      { navn: 'David', kvelder: 1, netto: 5000, beste: 5000 },
      { navn: 'Erik', kvelder: 1, netto: -3000, beste: -3000 },
      { navn: 'Bjørn', kvelder: 2, netto: -22000, beste: 8000 },
    ])
  })
  it('samme navn med ulik skrivemåte er samme spiller, siste skrivemåte vises', () => {
    expect(totaler([[rad(' Anna ', 100)], [rad('ANNA', 200)]])).toEqual([{ navn: 'ANNA', kvelder: 2, netto: 300, beste: 200 }])
  })
  it('summen av alle totaler er 0 når hver kveld går opp', () => {
    expect(sum(totaler(kvelder).map((t) => t.netto))).toBe(15000 + 5000 + 5000 - 3000 - 22000)
    const balansert = [[rad('A', 500), rad('B', -500)], [rad('B', 200), rad('C', -200)]]
    expect(sum(totaler(balansert).map((t) => t.netto))).toBe(0)
  })
  it('ingen kvelder gir tom liste', () => {
    expect(totaler([])).toEqual([])
  })
})

describe('beregnOppgjor', () => {
  // Fasit for hånd:
  // Anna    inn 200  ut 300 (10 grønn + 8 rød + 10 hvit)  netto +100
  // Bjørn   inn 400  ut 100 (4 grønn)                      netto -300
  // Cecilie inn 200  ut 350 (12 grønn + 10 rød)            netto +150
  // David   inn 200  ut 250 (10 grønn)                     netto  +50
  // Sum inn 1000 = sum ut 1000.
  // Bjørn betaler Cecilie 150, Anna 100, David 50.
  const spillere: Spiller[] = [
    { navn: 'Anna', innkjop: [20000], sluttchips: { hvit: 10, rød: 8, grønn: 10 } },
    { navn: 'Bjørn', innkjop: [20000, 20000], sluttchips: { grønn: 4 } },
    { navn: 'Cecilie', innkjop: [20000], sluttchips: { grønn: 12, rød: 10 } },
    { navn: 'David', innkjop: [20000], sluttchips: { grønn: 10 } },
  ]

  it('regner inn, ut, netto og betalinger', () => {
    const r = beregnOppgjor(valorer, spillere)
    expect(r.status).toBe('ok')
    if (r.status !== 'ok') return
    expect(r.rader).toEqual([
      { navn: 'Anna', inn: 20000, ut: 30000, netto: 10000 },
      { navn: 'Bjørn', inn: 40000, ut: 10000, netto: -30000 },
      { navn: 'Cecilie', inn: 20000, ut: 35000, netto: 15000 },
      { navn: 'David', inn: 20000, ut: 25000, netto: 5000 },
    ])
    expect(r.betalinger).toEqual([
      { fra: 'Bjørn', til: 'Cecilie', belop: 15000 },
      { fra: 'Bjørn', til: 'Anna', belop: 10000 },
      { fra: 'Bjørn', til: 'David', belop: 5000 },
    ])
  })

  it('alle går i null gir ingen betalinger', () => {
    const r = beregnOppgjor(valorer, [
      { navn: 'A', innkjop: [20000], sluttchips: { grønn: 8 } },
      { navn: 'B', innkjop: [20000], sluttchips: { grønn: 8 } },
    ])
    expect(r).toMatchObject({ status: 'ok', betalinger: [] })
  })

  it('viser avvik når opptellingen ikke går opp, uten betalinger', () => {
    const r = beregnOppgjor(valorer, [
      { navn: 'A', innkjop: [20000], sluttchips: { grønn: 8 } },
      { navn: 'B', innkjop: [20000], sluttchips: { grønn: 6, hvit: 10 } }, // 160 kr
    ])
    expect(r.status).toBe('avvik')
    if (r.status !== 'avvik') return
    expect(r.avvik).toBe(-4000) // 40 kr for lite
    expect(r.rader.map((x) => x.netto)).toEqual([0, -4000])
    expect(r).not.toHaveProperty('betalinger')
  })

  it('venter til alle er telt ut', () => {
    const r = beregnOppgjor(valorer, [
      { navn: 'A', innkjop: [20000], sluttchips: { grønn: 8 } },
      { navn: 'B', innkjop: [20000], sluttchips: null },
    ])
    expect(r).toEqual({ status: 'ikke-ferdig', mangler: ['B'] })
  })

  it('avviser like navn og ugyldige innkjøp', () => {
    expect(() =>
      beregnOppgjor(valorer, [
        { navn: 'A', innkjop: [100], sluttchips: {} },
        { navn: 'A', innkjop: [100], sluttchips: {} },
      ]),
    ).toThrow()
    expect(() => beregnOppgjor(valorer, [{ navn: 'A', innkjop: [12.5], sluttchips: {} }])).toThrow()
    expect(() => beregnOppgjor(valorer, [{ navn: 'A', innkjop: [0], sluttchips: {} }])).toThrow()
  })
})

describe('betalinger', () => {
  it('flere tapere og vinnere: største taper betaler største vinner', () => {
    // A +70, B +30, C -50, D -50 (kr). Likt tap: C før D (navn).
    // C → A 50, D → A 20, D → B 30.
    expect(
      betalinger([
        { navn: 'A', netto: 7000 },
        { navn: 'B', netto: 3000 },
        { navn: 'C', netto: -5000 },
        { navn: 'D', netto: -5000 },
      ]),
    ).toEqual([
      { fra: 'C', til: 'A', belop: 5000 },
      { fra: 'D', til: 'A', belop: 2000 },
      { fra: 'D', til: 'B', belop: 3000 },
    ])
  })

  it('én vinner mot mange tapere, med øre', () => {
    const b = betalinger([
      { navn: 'Vinner', netto: 4050 },
      { navn: 'T1', netto: -1350 },
      { navn: 'T2', netto: -1350 },
      { navn: 'T3', netto: -1350 },
    ])
    expect(b).toEqual([
      { fra: 'T1', til: 'Vinner', belop: 1350 },
      { fra: 'T2', til: 'Vinner', belop: 1350 },
      { fra: 'T3', til: 'Vinner', belop: 1350 },
    ])
  })

  it('holder invariantene for mange tilfeldige kvelder (opptil 15 spillere)', () => {
    let seed = 42
    const tilfeldig = (maks: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed % maks
    }
    for (let runde = 0; runde < 500; runde++) {
      const n = 2 + tilfeldig(14)
      const netto = Array.from({ length: n - 1 }, () => (tilfeldig(2001) - 1000) * 50)
      netto.push(-netto.reduce((a, b) => a + b, 0))
      const input = netto.map((x, i) => ({ navn: `S${String(i).padStart(2, '0')}`, netto: x }))
      const b = betalinger(input)

      const ikkeNull = netto.filter((x) => x !== 0).length
      expect(b.length).toBeLessThanOrEqual(Math.max(0, ikkeNull - 1))
      for (const p of b) {
        expect(Number.isInteger(p.belop)).toBe(true)
        expect(p.belop).toBeGreaterThan(0)
        expect(p.fra).not.toBe(p.til)
      }
      for (const s of input) {
        const ut = b.filter((p) => p.fra === s.navn).reduce((a, p) => a + p.belop, 0)
        const inn = b.filter((p) => p.til === s.navn).reduce((a, p) => a + p.belop, 0)
        expect(inn - ut).toBe(s.netto)
      }
      expect(betalinger([...input].reverse())).toEqual(b) // samme svar uansett rekkefølge
    }
  })

  it('avviser netto som ikke summerer til 0', () => {
    expect(() => betalinger([{ navn: 'A', netto: 100 }])).toThrow()
  })
})

describe('formaterKr', () => {
  it('hele kroner uten øre, ellers med øre', () => {
    expect(formaterKr(15000)).toBe('150 kr')
    expect(formaterKr(1250)).toBe('12,50 kr')
    expect(formaterKr(50)).toBe('0,50 kr')
    expect(formaterKr(0)).toBe('0 kr')
    expect(formaterKr(-1250)).toBe('-12,50 kr')
    expect(formaterKr(150000)).toBe('1500 kr')
  })
})

describe('justerBelop', () => {
  it('legger til og trekker fra, aldri under 0', () => {
    expect(justerBelop(null, 2500)).toBe(2500)
    expect(justerBelop(20000, 2500)).toBe(22500)
    expect(justerBelop(20000, -2500)).toBe(17500)
    expect(justerBelop(1000, -2500)).toBe(0)
    expect(justerBelop(null, -2500)).toBe(0)
  })
})

describe('lesKroner', () => {
  it('gjør tekst om til øre uten flyttall', () => {
    expect(lesKroner('200')).toBe(20000)
    expect(lesKroner('12,50')).toBe(1250)
    expect(lesKroner('12.5')).toBe(1250)
    expect(lesKroner(' 0,5 ')).toBe(50)
    expect(lesKroner('0,10')).toBe(10)
  })
  it('gir null for ugyldig eller tomt', () => {
    for (const t of ['', 'abc', '-5', '1,234', '1,2,3', ',5', '0']) expect(lesKroner(t)).toBeNull()
  })
})
