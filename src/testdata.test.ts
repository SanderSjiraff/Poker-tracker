import { describe, expect, it } from 'vitest'
import { beregnOppgjor, totaler, type Rad } from './oppgjor'
import { testkvelder } from './testdata'

const na = new Date('2026-12-10T12:00:00').getTime()
const oppgjor = (k: ReturnType<typeof testkvelder>[number]) =>
  beregnOppgjor(
    k.valorer,
    k.spillere.map((s) => ({
      navn: s.navn,
      innkjop: k.innkjop.filter((x) => x.spillerId === s.id).map((x) => x.belop),
      sluttchips: s.sluttchips,
    })),
  )

describe('testkvelder', () => {
  it('fem kvelder der alle oppgjør går opp', () => {
    const kvelder = testkvelder(na)
    expect(kvelder).toHaveLength(5)
    for (const k of kvelder) expect(oppgjor(k).status).toBe('ok')
  })
  it('id-ene starter med test-, og kveldene ligger før i dag', () => {
    for (const k of testkvelder(na)) {
      expect(k.id).toMatch(/^test-/)
      expect(k.avsluttet).toBeLessThan(na)
    }
  })
  it('totalene stemmer med fasit regnet for hånd', () => {
    // Anna: +150 −75 +60 −250 +220 = +105. Gustav: −140 −200 = −340.
    const rader = testkvelder(na).map((k) => {
      const r = oppgjor(k)
      return r.status === 'ok' ? r.rader : ([] as Rad[])
    })
    const t = totaler(rader)
    expect(t.find((x) => x.navn === 'Anna')).toEqual({ navn: 'Anna', kvelder: 5, netto: 10500, beste: 22000 })
    expect(t.find((x) => x.navn === 'Gustav')).toEqual({ navn: 'Gustav', kvelder: 2, netto: -34000, beste: -14000 })
  })
})
