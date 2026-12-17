import { describe, expect, it } from 'vitest'
import { filnavn, lagFil, lesFil, nyeKvelder } from './sikkerhetskopi'
import { testkvelder } from './testdata'

const na = new Date('2026-12-10T12:00:00').getTime()
const kvelder = testkvelder(na)

// En kopi av filen der én ting i kveld nr. 2 er endret.
function medFeil(endre: (k: Record<string, unknown>) => void): string {
  const fil = JSON.parse(lagFil(kvelder, na))
  endre(fil.kvelder[1])
  return JSON.stringify(fil)
}

describe('sikkerhetskopi', () => {
  it('lagFil og lesFil gir tilbake nøyaktig de samme kveldene', () => {
    expect(lesFil(lagFil(kvelder, na))).toEqual(kvelder)
  })

  it('tom historikk går også', () => {
    expect(lesFil(lagFil([], na))).toEqual([])
  })

  it('filnavnet har datoen', () => {
    expect(filnavn(na)).toBe('hvem-skylder-2026-12-10.json')
  })

  it('avviser filer som ikke er fra appen', () => {
    expect(() => lesFil('ikke json')).toThrow('ikke en sikkerhetskopi')
    expect(() => lesFil('{"kvelder": []}')).toThrow('ikke en sikkerhetskopi')
    expect(() => lesFil('[1,2,3]')).toThrow('ikke en sikkerhetskopi')
  })

  it('avviser filer fra en nyere versjon', () => {
    expect(() => lesFil('{"app": "hvem-skylder", "versjon": 2, "kvelder": []}')).toThrow('nyere versjon')
  })

  it('avviser hele filen når én kveld er ødelagt, og sier hvilken', () => {
    const feil = [
      medFeil((k) => delete k.id),
      medFeil((k) => (k.buyin = -100)),
      medFeil((k) => ((k.valorer as { verdi: number }[])[0].verdi = 2.5)),
      medFeil((k) => ((k.innkjop as { belop: number }[])[0].belop = 0)),
      medFeil((k) => ((k.innkjop as { spillerId: string }[])[0].spillerId = 'finnes-ikke')),
      medFeil((k) => ((k.spillere as { sluttchips: unknown }[])[0].sluttchips = { lilla: 3 })), // ukjent farge
      medFeil((k) => ((k.spillere as { sluttchips: unknown }[])[0].sluttchips = { hvit: -1 })),
    ]
    for (const f of feil) expect(() => lesFil(f)).toThrow('Kveld nr. 2')
  })

  it('nyeKvelder hopper over kvelder som finnes, og dobler ikke innenfor filen', () => {
    const [a, b, c] = kvelder
    expect(nyeKvelder([a], [a, b, c]).map((k) => k.id)).toEqual([b.id, c.id])
    expect(nyeKvelder([], [a, a, b]).map((k) => k.id)).toEqual([a.id, b.id])
    expect(nyeKvelder(kvelder, kvelder)).toEqual([])
  })
})
