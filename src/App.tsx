import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { CHIPFARGER, fargeFor, finnFarge } from './chipfarger'
import {
  beregnOppgjor,
  chipverdi,
  formaterKr,
  igjenIPotten,
  justerBelop,
  pall,
  lesKroner,
  nettoFor,
  sum,
  totaler,
  type Chips,
  type Oppgjor,
  type Plass,
  type Rad,
  type Valor,
} from './oppgjor'
import { konto, nettleser, type Lager } from './lagring'
import type { Innkjop, Kveld, LagretKveld, Oppsett, SpillerData } from './typer'
import { testkvelder } from './testdata'
import { filnavn, lagFil, lesFil, nyeKvelder } from './sikkerhetskopi'

// Ingen pengeberegning her: alt regnes i oppgjor.ts. Design: PRODUCT.md §9.

const STEG = 2500 // ±25 kr på eget beløp

type Oppdater = (f: (k: Kveld) => Kveld) => void
// alle = «Ferdig»: tell ut alle etter tur. Ellers én spiller (går tidlig / tell på nytt).
type Skjerm =
  | { navn: 'kveld' }
  | { navn: 'chips' } // tilbake til chipvalget før runden starter
  | { navn: 'utelling'; spillerId: string; alle: boolean }
  | { navn: 'oppgjor' }
  | { navn: 'historikk' }
  | { navn: 'tidligere'; kveld: LagretKveld }

// Artifact-bygget lagrer i Claude-kontoen, nettversjonen i nettleseren (PRODUCT.md §9).
const ARTIFACT = import.meta.env.MODE === 'artifact'

const nyId = () => Date.now().toString(36) + Math.random().toString(36).slice(2)
const dato = (tid: number) =>
  new Date(tid).toLocaleDateString('nb-NO', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const klokke = (tid: number) => new Date(tid).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' })
const krTekst = (ore: number) => formaterKr(ore).replace(' kr', '')
const medFortegn = (ore: number) => (ore > 0 ? '+' : '') + formaterKr(ore)
const kjopFor = (kveld: Kveld, spillerId: string) => kveld.innkjop.filter((k) => k.spillerId === spillerId)
const sumKjop = (kjop: Innkjop[]) => sum(kjop.map((k) => k.belop))
const lesAntall = (t: string) => {
  const s = t.trim()
  return s === '' ? 0 : /^\d+$/.test(s) ? Number(s) : null
}
const tilBeregning = (kveld: Kveld, sluttchips = (s: SpillerData) => s.sluttchips) =>
  kveld.spillere.map((s) => ({ navn: s.navn, innkjop: kjopFor(kveld, s.id).map((k) => k.belop), sluttchips: sluttchips(s) }))
const oppgjorFor = (kveld: Kveld) => beregnOppgjor(kveld.valorer, tilBeregning(kveld))
const nesteUtelling = (kveld: Kveld, etter: string) => {
  const i = kveld.spillere.findIndex((s) => s.id === etter)
  const rekke = [...kveld.spillere.slice(i + 1), ...kveld.spillere.slice(0, i)]
  return rekke.find((s) => !s.sluttchips)?.id ?? null
}

export default function App() {
  const [lager, setLager] = useState<Lager | null>(null)
  const [utenKonto, setUtenKonto] = useState(false)
  const [treg, setTreg] = useState(false)
  const [feil, setFeil] = useState('')
  const [kveld, setKveld] = useState<Kveld | null>(null)
  const [forslag, setForslag] = useState<Oppsett | null>(null) // forrige oppsett
  const [skjerm, setSkjerm] = useState<Skjerm>({ navn: 'kveld' })
  const [settOppgjor, setSettOppgjor] = useState(false) // har vært på oppgjøret → knapp tilbake dit

  useEffect(() => {
    let avbrutt = false
    const tid = setTimeout(() => setTreg(true), 10000)
    ;(async () => {
      let l: Lager = nettleser
      if (ARTIFACT) {
        const k = await konto()
        if (!k) setUtenKonto(true)
        l = k ?? nettleser
      }
      const [kv, o] = await Promise.all([l.hentKveld(), l.hentOppsett()])
      if (avbrutt) return
      setKveld(kv)
      setForslag(o)
      setLager(l)
    })()
      .catch((e: unknown) => setFeil(e instanceof Error ? e.message : String(e)))
      .finally(() => clearTimeout(tid))
    return () => {
      avbrutt = true
      clearTimeout(tid)
    }
  }, [])
  useEffect(() => {
    lager?.lagreKveld(kveld)
  }, [kveld, lager])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [skjerm])

  if (!lager)
    return (
      <main className="side">
        <h1>Hvem skylder</h1>
        {feil ? (
          <p className="feil">Fikk ikke hentet lagrede data: {feil}</p>
        ) : (
          <p className="demp">{treg ? 'Får ikke kontakt med lagringen ennå. Sjekk at du er på nett.' : 'Henter kvelden …'}</p>
        )}
      </main>
    )

  const varsel = utenKonto && (
    <p className="varsel">Ikke logget inn i Claude: kvelden lagres bare i denne nettleseren.</p>
  )

  if (skjerm.navn === 'historikk')
    return (
      <>
        {varsel}
        <Historikk lager={lager} tilbake={() => setSkjerm({ navn: 'kveld' })} tilbakeTekst={kveld ? 'Kvelden' : 'Ny kveld'} apne={(k) => setSkjerm({ navn: 'tidligere', kveld: k })} />
      </>
    )
  if (skjerm.navn === 'tidligere')
    return (
      <OppgjorSide
        kveld={skjerm.kveld}
        tittel={dato(skjerm.kveld.avsluttet)}
        tilbake={() => setSkjerm({ navn: 'historikk' })}
        tilbakeTekst="Tidligere kvelder"
        slett={async () => {
          await lager.slettFraHistorikk(skjerm.kveld.id)
          setSkjerm({ navn: 'historikk' })
        }}
      />
    )

  if (!kveld)
    return (
      <>
        {varsel}
        <NyKveld
          key="ny"
          forslag={forslag}
          knapp="Start kveld"
          visHistorikk={() => setSkjerm({ navn: 'historikk' })}
          fullfor={(o) => {
            void lager.lagreOppsett(o).catch((e) => console.error(e))
            setForslag(o)
            setKveld({ ...o, spillere: [], innkjop: [] })
            setSkjerm({ navn: 'kveld' })
            setSettOppgjor(false)
          }}
        />
      </>
    )

  const oppdater: Oppdater = (f) => setKveld((k) => k && f(k))
  const tilKveld = () => setSkjerm({ navn: 'kveld' })
  const avslutt = async (lagre: boolean) => {
    if (lagre) await lager.leggIHistorikk({ ...kveld, id: nyId(), avsluttet: Date.now() })
    setKveld(null)
    setSkjerm({ navn: lagre ? 'historikk' : 'kveld' })
    setSettOppgjor(false)
  }

  if (skjerm.navn === 'chips' && !kveld.startet)
    return (
      <NyKveld
        key="chips"
        forslag={kveld}
        knapp="Videre til spillere"
        tilbake={tilKveld}
        fullfor={(o) => {
          void lager.lagreOppsett(o).catch((e) => console.error(e))
          setForslag(o)
          // Før start har hver spiller ett innkjøp. De som sto på gammel buy-in, får ny.
          oppdater((k) => ({
            ...k,
            ...o,
            innkjop: k.innkjop.map((x) => (x.belop === k.buyin ? { ...x, belop: o.buyin } : x)),
          }))
          tilKveld()
        }}
      />
    )

  const tilOppgjor = () => {
    setSettOppgjor(true)
    setSkjerm({ navn: 'oppgjor' })
  }
  const tellUt = (spillerId: string, alle = false) => setSkjerm({ navn: 'utelling', spillerId, alle })
  const tellUtAlle = () => {
    const forste = kveld.spillere.find((s) => !s.sluttchips) ?? kveld.spillere[0]
    if (forste) tellUt(forste.id, true)
  }

  if (skjerm.navn === 'utelling') {
    const spiller = kveld.spillere.find((s) => s.id === skjerm.spillerId)
    if (spiller)
      return (
        <Utelling
          key={spiller.id}
          kveld={kveld}
          spiller={spiller}
          alle={skjerm.alle}
          oppdater={oppdater}
          velg={(id) => tellUt(id, true)}
          ferdig={(lagret) => {
            if (!skjerm.alle) return tilKveld()
            const neste = lagret ? nesteUtelling(kveld, spiller.id) : null
            if (!lagret) tilKveld()
            else if (neste) tellUt(neste, true)
            else tilOppgjor()
          }}
        />
      )
  }
  if (skjerm.navn === 'oppgjor')
    return <OppgjorSide kveld={kveld} tilbake={tilKveld} tellUtAlle={tellUtAlle} avslutt={avslutt} />
  return (
    <>
      {varsel}
      <KveldSide
        kveld={kveld}
        oppdater={oppdater}
        tellUt={tellUt}
        tellUtAlle={tellUtAlle}
        visOppgjor={tilOppgjor}
        tilbakeTilOppgjor={settOppgjor}
        endreChips={() => setSkjerm({ navn: 'chips' })}
        visHistorikk={() => setSkjerm({ navn: 'historikk' })}
      />
    </>
  )
}

function Chip({ farge, tekst, stor, mini }: { farge: string; tekst?: string; stor?: boolean; mini?: boolean }) {
  const f = fargeFor(farge)
  const stil = { '--chip-bg': f.bg, '--chip-kant': f.kant, '--chip-tekst': f.tekst } as CSSProperties
  return (
    <span className={stor ? 'chip stor' : mini ? 'chip mini' : 'chip'} style={stil} aria-hidden="true">
      {tekst}
    </span>
  )
}

// Antall chips per valør, f.eks. for å se hva hver hadde til slutt.
function Sluttchips({ valorer, chips }: { valorer: Valor[]; chips: Chips }) {
  const med = valorer.filter((v) => chips[v.farge])
  if (!med.length) return <span className="sluttchips">Ingen chips</span>
  return (
    <span className="sluttchips">
      {med.map((v) => (
        <span key={v.farge} title={fargeFor(v.farge).navn}>
          <Chip farge={v.farge} mini />
          {chips[v.farge]}
        </span>
      ))}
    </span>
  )
}

const Laas = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)

// 1. Ny kveld: chipfarger, verdier og buy-in. Forrige oppsett foreslås.
function NyKveld({
  forslag,
  knapp,
  fullfor,
  tilbake,
  visHistorikk,
}: {
  forslag: Oppsett | null
  knapp: string
  fullfor: (o: Oppsett) => void
  tilbake?: () => void
  visHistorikk?: () => void
}) {
  const [rader, setRader] = useState(() =>
    (forslag?.valorer ?? []).flatMap((v) => {
      const f = finnFarge(v.farge)
      return f ? [{ id: f.id, verdi: krTekst(v.verdi) }] : []
    }),
  )
  const [buyin, setBuyin] = useState(() => (forslag ? krTekst(forslag.buyin) : ''))

  const valorer = rader.map((r) => ({ farge: r.id, verdi: lesKroner(r.verdi) }))
  const buyinOre = lesKroner(buyin)
  const mangler = valorer.some((v) => v.verdi === null)
  const klar = rader.length > 0 && !mangler && buyinOre !== null
  const brukt = new Set(rader.map((r) => r.id))
  const hint =
    rader.length === 0
      ? 'Legg til minst én chip'
      : mangler
        ? 'Gi alle chips en verdi'
        : buyinOre === null
          ? 'Skriv inn buy-in'
          : ''

  return (
    <main className="side">
      {tilbake && (
        <button className="tilbake" onClick={tilbake}>
          ‹ Spillere
        </button>
      )}
      <header className="topp">
        <div>
          <h1>{tilbake ? 'Chips og buy-in' : 'Ny kveld'}</h1>
          <p className="demp">Bestem chipsene før dere starter</p>
        </div>
        {visHistorikk && (
          <button className="pille historikk-knapp" onClick={visHistorikk}>
            Tidligere kvelder ›
          </button>
        )}
      </header>

      <section className="kort luft">
        <div className="linje">
          <h2 style={{ fontSize: 18 }}>Chips</h2>
          <span className="demp">Verdi per chip</span>
        </div>
        {rader.length > 0 && (
          <ul className="liste">
            {rader.map((r, i) => {
              const f = fargeFor(r.id)
              return (
                <li key={r.id} className="rad" style={{ padding: '8px 0', gap: 12 }}>
                  <Chip farge={r.id} tekst={r.verdi} />
                  <span className="navn" style={{ flex: 1 }}>
                    {f.navn}
                  </span>
                  <label className={r.verdi && lesKroner(r.verdi) !== null ? 'verdi' : 'verdi tom'}>
                    <span className="skjult">Verdi for {f.navn} i kroner</span>
                    <input
                      inputMode="decimal"
                      placeholder="0"
                      value={r.verdi}
                      onChange={(e) => setRader(rader.map((x, j) => (j === i ? { ...x, verdi: e.target.value } : x)))}
                    />
                    <span className="demp">kr</span>
                  </label>
                  <button
                    className="fjern"
                    aria-label={`Fjern ${f.navn}`}
                    onClick={() => setRader(rader.filter((_, j) => j !== i))}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <p className="demp" style={{ fontSize: 13 }}>
          Legg til farge
        </p>
        <div className="chipvalg">
          {CHIPFARGER.filter((f) => !brukt.has(f.id)).map((f) => (
            <button
              key={f.id}
              className="chip knapp"
              aria-label={`Legg til ${f.navn}`}
              title={f.navn}
              style={{ '--chip-bg': f.bg, '--chip-kant': f.kant, '--chip-tekst': f.tekst } as CSSProperties}
              onClick={() => setRader([...rader, { id: f.id, verdi: '' }])}
            >
              +
            </button>
          ))}
        </div>
      </section>

      <section className="kort luft" style={{ flexDirection: 'row', alignItems: 'center' }}>
        <label htmlFor="buyin" className="navn" style={{ flex: 1 }}>
          Buy-in
        </label>
        <span className={buyinOre === null ? 'verdi tom' : 'verdi'}>
          <input id="buyin" inputMode="decimal" placeholder="0" value={buyin} onChange={(e) => setBuyin(e.target.value)} />
          <span className="demp">kr</span>
        </span>
      </section>

      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {hint && (
          <p className="feil" style={{ textAlign: 'center', fontSize: 14 }}>
            {hint}
          </p>
        )}
        <button
          className="hoved"
          disabled={!klar}
          onClick={() => fullfor({ valorer: valorer.map((v) => ({ farge: v.farge, verdi: v.verdi! })), buyin: buyinOre! })}
        >
          {knapp}
        </button>
      </div>
    </main>
  )
}

// 2–3. Spillerliste og panel for valgt spiller.
// Før runden starter: nye spillere får buy-in, og beløpet kan endres fritt. Etter start: rebuy.
function KveldSide({
  kveld,
  oppdater,
  tellUt,
  tellUtAlle,
  visOppgjor,
  tilbakeTilOppgjor,
  endreChips,
  visHistorikk,
}: {
  kveld: Kveld
  oppdater: Oppdater
  tellUt: (spillerId: string) => void
  tellUtAlle: () => void
  visOppgjor: () => void
  tilbakeTilOppgjor: boolean
  endreChips: () => void
  visHistorikk: () => void
}) {
  const [valgtId, setValgtId] = useState<string | null>(null)
  const [nyttNavn, setNyttNavn] = useState('')
  const navn = nyttNavn.trim()
  const navnFinnes = kveld.spillere.some((s) => s.navn.toLowerCase() === navn.toLowerCase())
  const valgt =
    kveld.spillere.find((s) => s.id === valgtId) ?? kveld.spillere.find((s) => !s.sluttchips) ?? kveld.spillere[0]
  const startet = !!kveld.startet

  const kjop = (spillerId: string, belop: number) =>
    oppdater((k) => ({ ...k, innkjop: [...k.innkjop, { id: nyId(), spillerId, belop, tid: Date.now() }] }))
  const leggTil = () => {
    if (!navn || navnFinnes) return
    const id = nyId()
    oppdater((k) => ({
      ...k,
      spillere: [...k.spillere, { id, navn, sluttchips: null }],
      innkjop: [...k.innkjop, { id: nyId(), spillerId: id, belop: k.buyin, tid: Date.now() }],
    }))
    setValgtId(id)
    setNyttNavn('')
  }

  const r = kveld.spillere.length ? oppgjorFor(kveld) : null
  const telt = kveld.spillere.filter((s) => s.sluttchips).length
  const igjenTelle = kveld.spillere.length - telt

  return (
    <main className="side">
      {!startet && (
        <button className="tilbake" onClick={endreChips}>
          ‹ Chips og buy-in
        </button>
      )}
      {tilbakeTilOppgjor && (
        <button className="tilbake fram" onClick={visOppgjor}>
          Oppgjøret ›
        </button>
      )}
      <header className="topp">
        <div>
          <h1>{startet ? 'Kvelden' : 'Spillere'}</h1>
          <p className="demp">
            Buy-in {formaterKr(kveld.buyin)} · {kveld.spillere.length} spillere
          </p>
        </div>
        <div className="potten">
          {telt > 0 ? (
            <>
              <span className="demp">Igjen i potten</span>
              <b>{formaterKr(igjenIPotten(kveld.valorer, tilBeregning(kveld)))}</b>
              <span className="demp">av {formaterKr(sumKjop(kveld.innkjop))}</span>
            </>
          ) : (
            <>
              <span className="demp">Potten</span>
              <b>{formaterKr(sumKjop(kveld.innkjop))}</b>
            </>
          )}
        </div>
      </header>

      <ul className="kort liste">
        {kveld.spillere.map((s) => {
          const kjopt = kjopFor(kveld, s.id)
          return (
            <li key={s.id} className={s.id === valgt?.id ? 'rad valgt' : 'rad'}>
              <button className="rad-velg" onClick={() => setValgtId(s.id)} aria-pressed={s.id === valgt?.id}>
                <span className="navn">{s.navn}</span>
                {s.sluttchips ? (
                  <>
                    <span className="under laast">
                      <Laas /> Telt ut · ut {formaterKr(chipverdi(kveld.valorer, s.sluttchips))}
                    </span>
                    <Sluttchips valorer={kveld.valorer} chips={s.sluttchips} />
                  </>
                ) : (
                  kjopt.length > 1 && <span className="under">{kjopt.length} innkjøp</span>
                )}
              </button>
              <span className="total" aria-label={`${s.navn} er inne for ${formaterKr(sumKjop(kjopt))}`}>
                {formaterKr(sumKjop(kjopt))}
              </span>
            </li>
          )
        })}
        <li className="rad ny">
          <form
            style={{ display: 'flex', gap: 8, flex: 1, alignItems: 'center' }}
            onSubmit={(e) => {
              e.preventDefault()
              leggTil()
            }}
          >
            <label htmlFor="ny-spiller" className="skjult">
              Navn på ny spiller
            </label>
            <input id="ny-spiller" placeholder="+ Ny spiller" value={nyttNavn} onChange={(e) => setNyttNavn(e.target.value)} />
            <button disabled={!navn || navnFinnes}>Legg til</button>
          </form>
        </li>
      </ul>
      {navn && navnFinnes && <p className="feil">Navnet finnes allerede.</p>}

      {!startet ? (
        <button
          className="omriss"
          disabled={kveld.spillere.length < 2}
          onClick={() => oppdater((k) => ({ ...k, startet: true }))}
        >
          {kveld.spillere.length < 2 ? 'Legg til minst to spillere' : `Start runden (${kveld.spillere.length} spillere)`}
        </button>
      ) : (
        <Status r={r} igjenTelle={igjenTelle} alleTelles={igjenTelle === kveld.spillere.length} tellUtAlle={tellUtAlle} visOppgjor={visOppgjor} />
      )}

      <button className="lenke" style={{ alignSelf: 'flex-start' }} onClick={visHistorikk}>
        Tidligere kvelder
      </button>

      {valgt && (
        <Panel key={valgt.id + startet} kveld={kveld} spiller={valgt} startet={startet} oppdater={oppdater} kjop={kjop} tellUt={tellUt} />
      )}
    </main>
  )
}

// Tydelig status: hvor mange som mangler, om oppgjøret er klart, eller om det må telles på nytt.
function Status({
  r,
  igjenTelle,
  alleTelles,
  tellUtAlle,
  visOppgjor,
}: {
  r: Oppgjor | null
  igjenTelle: number
  alleTelles: boolean
  tellUtAlle: () => void
  visOppgjor: () => void
}) {
  if (!r) return null
  if (r.status === 'ok')
    return (
      <button className="melding ok" onClick={visOppgjor}>
        <b>✓ Oppgjøret er klart</b>
        <span>Alle er telt ut og det går opp. Se hvem som skylder hvem ›</span>
      </button>
    )
  if (r.status === 'avvik')
    return (
      <button className="melding feil" onClick={visOppgjor}>
        <b>! Går ikke opp: tell på nytt</b>
        <span>
          Chipsene er verdt {formaterKr(Math.abs(r.avvik))} {r.avvik > 0 ? 'mer' : 'mindre'} enn potten. Se detaljer ›
        </span>
      </button>
    )
  return (
    <>
      <button className="omriss" onClick={tellUtAlle}>
        Ferdig? Tell ut {alleTelles ? 'alle' : `resten (${igjenTelle})`}
      </button>
      <button className="status" onClick={visOppgjor}>
        <span className="prikk" />
        Oppgjør: venter på {igjenTelle} {igjenTelle === 1 ? 'utelling' : 'utellinger'} ›
      </button>
    </>
  )
}

function Stepper({
  etikett,
  tekst,
  setTekst,
  juster,
  kanTrekke,
}: {
  etikett: string
  tekst: string
  setTekst: (t: string) => void
  juster: (endring: number) => void
  kanTrekke: boolean
}) {
  return (
    <div className="stepper">
      <button className="steg" aria-label="Trekk fra 25 kr" disabled={!kanTrekke} onClick={() => juster(-STEG)}>
        −25
      </button>
      <label className="eget">
        <span>{etikett}</span>
        <input inputMode="decimal" placeholder="0" value={tekst} onChange={(e) => setTekst(e.target.value)} />
      </label>
      <button className="steg" aria-label="Legg til 25 kr" onClick={() => juster(STEG)}>
        +25
      </button>
    </div>
  )
}

function Panel({
  kveld,
  spiller,
  startet,
  oppdater,
  kjop,
  tellUt,
}: {
  kveld: Kveld
  spiller: SpillerData
  startet: boolean
  oppdater: Oppdater
  kjop: (spillerId: string, belop: number) => void
  tellUt: (spillerId: string) => void
}) {
  const innkjop = kjopFor(kveld, spiller.id)
  const [eget, setEget] = useState(() => krTekst(startet ? kveld.buyin : (innkjop[0]?.belop ?? kveld.buyin)))
  const [visKjop, setVisKjop] = useState(false)
  const egetOre = lesKroner(eget)
  const telt = spiller.sluttchips !== null

  // Før start: feltet ER spillerens innkjøp, så endringer lagres med en gang.
  const settInnkjop = (belop: number) =>
    oppdater((k) => {
      const forste = k.innkjop.find((x) => x.spillerId === spiller.id)
      return {
        ...k,
        innkjop: forste
          ? k.innkjop.map((x) => (x.id === forste.id ? { ...x, belop } : x))
          : [...k.innkjop, { id: nyId(), spillerId: spiller.id, belop, tid: Date.now() }],
      }
    })
  const skriv = (t: string) => {
    setEget(t)
    const ore = lesKroner(t)
    if (!startet && ore) settInnkjop(ore)
  }
  const juster = (endring: number) => {
    const ny = justerBelop(egetOre, endring)
    if (!startet && ny) settInnkjop(ny)
    setEget(ny ? krTekst(ny) : '')
  }
  const angre = (id: string) => oppdater((k) => ({ ...k, innkjop: k.innkjop.filter((x) => x.id !== id) }))
  const fjern = () =>
    oppdater((k) => ({
      ...k,
      spillere: k.spillere.filter((s) => s.id !== spiller.id),
      innkjop: k.innkjop.filter((x) => x.spillerId !== spiller.id),
    }))

  return (
    <section className="panel" aria-label={`Valgt spiller: ${spiller.navn}`}>
      <div className="panel-topp">
        <h2>{spiller.navn}</h2>
        <span className="demp">
          Inn {formaterKr(sumKjop(innkjop))}
          {telt && ` · Ut ${formaterKr(chipverdi(kveld.valorer, spiller.sluttchips!))}`}
        </span>
      </div>

      {!startet ? (
        <>
          <Stepper etikett="Kjøper inn for" tekst={eget} setTekst={skriv} juster={juster} kanTrekke={(egetOre ?? 0) > STEG} />
          {egetOre === null && <p className="feil" style={{ fontSize: 14, textAlign: 'center' }}>Skriv et beløp</p>}
        </>
      ) : telt ? (
        <>
          <Sluttchips valorer={kveld.valorer} chips={spiller.sluttchips!} />
          <button className="omriss" onClick={() => tellUt(spiller.id)}>
            Tell {spiller.navn} på nytt
          </button>
        </>
      ) : (
        <>
          <button className="hoved" onClick={() => kjop(spiller.id, kveld.buyin)}>
            Rebuy {formaterKr(kveld.buyin)}
          </button>
          <Stepper etikett="Annet beløp" tekst={eget} setTekst={skriv} juster={juster} kanTrekke={!!egetOre} />
          <button
            className="omriss"
            disabled={egetOre === null}
            onClick={() => {
              kjop(spiller.id, egetOre!)
              setEget(krTekst(kveld.buyin))
            }}
          >
            Legg til {egetOre ? formaterKr(egetOre) : 'annet beløp'}
          </button>
        </>
      )}

      <div className="lenker">
        {startet && innkjop.length > 0 ? (
          <button className="lenke" onClick={() => setVisKjop(!visKjop)}>
            {visKjop ? 'Skjul' : 'Vis'} innkjøp ({innkjop.length})
          </button>
        ) : (
          <button className="lenke" onClick={fjern}>
            Fjern spiller
          </button>
        )}
        {startet && !telt && (
          <button className="lenke" onClick={() => tellUt(spiller.id)}>
            Går tidlig? Tell ut
          </button>
        )}
      </div>
      {visKjop && (
        <ul className="kjop">
          {innkjop.map((k) => (
            <li key={k.id}>
              <span>
                {klokke(k.tid)} · {formaterKr(k.belop)}
              </span>
              {!telt && (
                <button className="lenke" onClick={() => angre(k.id)}>
                  Angre
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// 4. Utelling: antall chips per valør. «alle» = Ferdig: én etter én, men man kan velge hvem.
function Utelling({
  kveld,
  spiller,
  alle,
  oppdater,
  velg,
  ferdig,
}: {
  kveld: Kveld
  spiller: SpillerData
  alle: boolean
  oppdater: Oppdater
  velg: (spillerId: string) => void
  ferdig: (lagret: boolean) => void
}) {
  const [antall, setAntall] = useState<Record<string, string>>(() =>
    Object.fromEntries(kveld.valorer.map((v) => [v.farge, spiller.sluttchips?.[v.farge] ? String(spiller.sluttchips[v.farge]) : ''])),
  )
  const tall = Object.fromEntries(kveld.valorer.map((v) => [v.farge, lesAntall(antall[v.farge] ?? '')]))
  const gyldig = Object.values(tall).every((n) => n !== null)
  const chips = tall as Chips
  const innkjop = kjopFor(kveld, spiller.id).map((k) => k.belop)
  const netto = gyldig ? nettoFor(kveld.valorer, innkjop, chips) : null
  const sett = (farge: string, n: number) => setAntall({ ...antall, [farge]: n ? String(n) : '' })

  const iPotten = igjenIPotten(kveld.valorer, tilBeregning(kveld, (s) => (s.id === spiller.id ? null : s.sluttchips)))
  const igjenEtter = gyldig
    ? igjenIPotten(kveld.valorer, tilBeregning(kveld, (s) => (s.id === spiller.id ? chips : s.sluttchips)))
    : null
  const sisteSomTelles = kveld.spillere.every((s) => s.id === spiller.id || s.sluttchips)
  const neste = alle ? nesteUtelling(kveld, spiller.id) : null

  return (
    <main className="side">
      <button className="tilbake" onClick={() => ferdig(false)}>
        ‹ Kvelden
      </button>
      <header className="topp">
        <div>
          <h1>Tell ut {spiller.navn}</h1>
          <p className="demp">Inn {formaterKr(sum(innkjop))}</p>
        </div>
        <div className="potten" aria-live="polite">
          <span className="demp">Igjen i potten</span>
          <b className={igjenEtter !== null && igjenEtter < 0 ? 'minus' : ''}>
            {formaterKr(igjenEtter === null ? iPotten : Math.abs(igjenEtter))}
          </b>
          {igjenEtter !== null && igjenEtter < 0 ? (
            <span className="minus">for mye talt</span>
          ) : sisteSomTelles && igjenEtter === 0 ? (
            <span className="pluss">✓ går opp</span>
          ) : (
            <span className="demp">av {formaterKr(sumKjop(kveld.innkjop))}</span>
          )}
        </div>
      </header>

      {alle && (
        <nav className="velg-spiller" aria-label="Velg hvem du teller">
          {kveld.spillere.map((s) => (
            <button
              key={s.id}
              className={s.id === spiller.id ? 'pille valgt' : 'pille'}
              aria-current={s.id === spiller.id}
              onClick={() => s.id !== spiller.id && velg(s.id)}
            >
              {s.sluttchips && '✓ '}
              {s.navn}
            </button>
          ))}
        </nav>
      )}

      <ul className="kort liste">
        {kveld.valorer.map((v) => {
          const f = fargeFor(v.farge)
          const n = tall[v.farge]
          return (
            <li key={v.farge} className="rad" style={{ padding: '12px 12px 12px 16px', gap: 14 }}>
              <Chip farge={v.farge} tekst={krTekst(v.verdi)} stor />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="navn" style={{ fontSize: 17 }}>
                  {f.navn}
                </p>
                <p className="under">{n === null ? 'skriv hele tall' : `= ${formaterKr(chipverdi(kveld.valorer, { [v.farge]: n }))}`}</p>
              </div>
              <div className="teller">
                <button aria-label={`Én ${f.navn.toLowerCase()} mindre`} disabled={!n} onClick={() => sett(v.farge, (n ?? 0) - 1)}>
                  −
                </button>
                <label className="skjult" htmlFor={`antall-${v.farge}`}>
                  Antall {f.navn.toLowerCase()}
                </label>
                <input
                  id={`antall-${v.farge}`}
                  inputMode="numeric"
                  placeholder="0"
                  value={antall[v.farge] ?? ''}
                  onChange={(e) => setAntall({ ...antall, [v.farge]: e.target.value })}
                />
                <button aria-label={`Én ${f.navn.toLowerCase()} mer`} onClick={() => sett(v.farge, (n ?? 0) + 1)}>
                  +
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <section className="panel">
        <div className="linje">
          <span className="demp">Chipsene er verdt</span>
          <b>{gyldig ? formaterKr(chipverdi(kveld.valorer, chips)) : '–'}</b>
        </div>
        <div className="linje">
          <span className="demp">Kjøpt inn for</span>
          <b>{formaterKr(sum(innkjop))}</b>
        </div>
        <div className="linje sum">
          <span className="demp">Netto</span>
          <span className={`stort-tall ${netto !== null && netto < 0 ? 'minus' : 'pluss'}`}>
            {netto === null ? '–' : medFortegn(netto)}
          </span>
        </div>
        <button
          className="hoved"
          disabled={!gyldig}
          onClick={() => {
            oppdater((k) => ({ ...k, spillere: k.spillere.map((s) => (s.id === spiller.id ? { ...s, sluttchips: chips } : s)) }))
            ferdig(true)
          }}
        >
          {!alle
            ? 'Lagre utelling'
            : neste
              ? `Lagre, neste: ${kveld.spillere.find((s) => s.id === neste)!.navn}`
              : 'Lagre og se oppgjøret'}
        </button>
        <button className="lenke" style={{ alignSelf: 'center' }} onClick={() => ferdig(false)}>
          Avbryt
        </button>
      </section>
    </main>
  )
}

// 5. Oppgjør, avvik eller hvem som mangler.
// Uten tellUtAlle og avslutt er siden bare til å se på (en tidligere kveld).
function OppgjorSide({
  kveld,
  tilbake,
  tellUtAlle,
  avslutt,
  tittel = 'Oppgjør',
  tilbakeTekst = 'Kvelden',
  slett,
}: {
  kveld: Kveld
  tilbake: () => void
  tellUtAlle?: () => void
  avslutt?: (lagre: boolean) => Promise<void>
  tittel?: string
  tilbakeTekst?: string
  slett?: () => Promise<void>
}) {
  const [sjekk, setSjekk] = useState(false)
  const [bekreft, setBekreft] = useState(false)
  const [valg, setValg] = useState<'lagre' | 'forkast' | null>(null) // avslutt kvelden
  const [lagrer, setLagrer] = useState(false)
  const [lagreFeil, setLagreFeil] = useState('')
  const [aapen, setAapen] = useState<{ i: number; navn: string } | null>(null)
  const r: Oppgjor | null = kveld.spillere.length ? oppgjorFor(kveld) : null

  return (
    <main className="side">
      <button className="tilbake" onClick={tilbake}>
        ‹ {tilbakeTekst}
      </button>
      <h1>{tittel}</h1>

      {r?.status === 'ikke-ferdig' && (
        <>
          <div className="melding">
            <b>Ikke klart ennå</b>
            <span>Venter på utelling: {r.mangler.join(', ')}</span>
          </div>
          <button className="hoved" onClick={tellUtAlle} hidden={!tellUtAlle}>
            Tell ut {r.mangler.length === kveld.spillere.length ? 'alle' : `resten (${r.mangler.length})`}
          </button>
        </>
      )}
      {r?.status === 'avvik' && (
        <>
          <div className="melding feil">
            <b>! Går ikke opp: tell på nytt</b>
            <span>
              Chipsene er verdt {formaterKr(Math.abs(r.avvik))} {r.avvik > 0 ? 'mer' : 'mindre'} enn potten. Oppgjøret vises
              når det stemmer.
            </span>
          </div>
          <button className="hoved" onClick={tellUtAlle} hidden={!tellUtAlle}>
            Tell på nytt
          </button>
        </>
      )}
      {r?.status === 'ok' && avslutt && (
        <div className="melding ok">
          <b>✓ Oppgjøret er klart</b>
          <span>Alle er telt ut, og chipsene er verdt det samme som potten.</span>
        </div>
      )}
      {r?.status === 'ok' &&
        (r.betalinger.length ? (
          <>
          <ul className="kort liste">
            {r.betalinger.map((b, i) => {
              const navnKnapp = (navn: string) => (
                <button
                  className={aapen?.i === i && aapen.navn === navn ? 'navn-knapp aapen' : 'navn-knapp'}
                  aria-expanded={aapen?.i === i && aapen.navn === navn}
                  onClick={() => setAapen(aapen?.i === i && aapen.navn === navn ? null : { i, navn })}
                >
                  {navn}
                </button>
              )
              const vis = aapen?.i === i ? kveld.spillere.find((s) => s.navn === aapen.navn) : undefined
              return (
                <li key={b.fra + b.til}>
                  <div className="betaling">
                    {navnKnapp(b.fra)} → {navnKnapp(b.til)}
                    <span className="belop">{formaterKr(b.belop)}</span>
                  </div>
                  {vis?.sluttchips && (
                    <div className="chips-rad">
                      <span>
                        {vis.navn} hadde chips for <b>{formaterKr(chipverdi(kveld.valorer, vis.sluttchips))}</b>
                      </span>
                      <Sluttchips valorer={kveld.valorer} chips={vis.sluttchips} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="demp" style={{ marginTop: -6 }}>
            Trykk på et navn for å se chipsene til slutt.
          </p>
          </>
        ) : (
          <p>Alle gikk i null. Ingen skylder noe.</p>
        ))}

      {r?.status === 'ok' && pall(r.rader).length > 0 && <Pall plasser={pall(r.rader)} />}

      {r && r.status !== 'ikke-ferdig' && (
        <>
          {r.status === 'ok' && (
            <button className="lenke" style={{ alignSelf: 'flex-start' }} onClick={() => setSjekk(!sjekk)}>
              {sjekk ? 'Skjul' : 'Sjekk'} beregningene
            </button>
          )}
          {(sjekk || r.status === 'avvik') && <Beregninger rader={r.rader} kveld={kveld} />}
        </>
      )}

      {slett && (
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {lagreFeil && <p className="feil">Kunne ikke slette: {lagreFeil}. Prøv igjen.</p>}
          {bekreft ? (
            <>
              <p style={{ textAlign: 'center' }}>Kvelden slettes for godt fra historikken. Sikker?</p>
              <button
                className="hoved slett"
                disabled={lagrer}
                onClick={() => {
                  setLagrer(true)
                  setLagreFeil('')
                  slett().catch((e: unknown) => {
                    setLagreFeil(e instanceof Error ? e.message : String(e))
                    setLagrer(false)
                  })
                }}
              >
                {lagrer ? 'Sletter …' : 'Ja, slett kvelden'}
              </button>
              <button className="lenke" style={{ alignSelf: 'center' }} onClick={() => setBekreft(false)}>
                Avbryt
              </button>
            </>
          ) : (
            <button className="omriss slett" onClick={() => setBekreft(true)}>
              Slett kvelden
            </button>
          )}
        </div>
      )}

      {avslutt && (
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {lagreFeil && <p className="feil">Kunne ikke lagre kvelden: {lagreFeil}. Prøv igjen.</p>}
          {valg ? (
            <>
              <p style={{ textAlign: 'center' }}>
                {valg === 'lagre'
                  ? 'Kvelden avsluttes og lagres i historikken.'
                  : r?.status === 'ok'
                    ? 'Kvelden forkastes uten å lagres. Den kan ikke hentes tilbake.'
                    : 'Kvelden går ikke opp og blir ikke lagret. Den slettes.'}
              </p>
              <button
                className={valg === 'lagre' ? 'hoved' : 'hoved slett'}
                disabled={lagrer}
                onClick={() => {
                  setLagrer(true)
                  setLagreFeil('')
                  avslutt(valg === 'lagre').catch((e: unknown) => {
                    setLagreFeil(e instanceof Error ? e.message : String(e))
                    setLagrer(false)
                  })
                }}
              >
                {lagrer ? 'Lagrer …' : valg === 'lagre' ? 'Ja, avslutt og lagre' : 'Ja, forkast og start ny'}
              </button>
              <button className="lenke" style={{ alignSelf: 'center' }} onClick={() => setValg(null)}>
                Avbryt
              </button>
            </>
          ) : r?.status === 'ok' ? (
            <>
              <button className="hoved" onClick={() => setValg('lagre')}>
                Avslutt og lagre kvelden
              </button>
              <button className="lenke" style={{ alignSelf: 'center' }} onClick={() => setValg('forkast')}>
                Forkast uten å lagre
              </button>
            </>
          ) : (
            <button className="omriss" onClick={() => setValg('forkast')}>
              Ny kveld
            </button>
          )}
        </div>
      )}
    </main>
  )
}

// Tidligere kvelder: totaler per spiller og listen over kvelder.
function Historikk({
  lager,
  tilbake,
  tilbakeTekst,
  apne,
}: {
  lager: Lager
  tilbake: () => void
  tilbakeTekst: string
  apne: (k: LagretKveld) => void
}) {
  const [kvelder, setKvelder] = useState<LagretKveld[] | null>(null)
  const [feil, setFeil] = useState('')
  const [treg, setTreg] = useState(false)
  const [runde, setRunde] = useState(0) // øk for å hente på nytt
  const leggInnTestdata = async () => {
    for (const k of testkvelder(Date.now())) await lager.leggIHistorikk(k)
    setRunde((r) => r + 1)
  }
  useEffect(() => {
    let avbrutt = false
    const tid = setTimeout(() => setTreg(true), 10000)
    lager
      .hentHistorikk()
      .then((k) => !avbrutt && setKvelder(k))
      .catch((e: unknown) => !avbrutt && setFeil(e instanceof Error ? e.message : String(e)))
      .finally(() => clearTimeout(tid))
    return () => {
      avbrutt = true
      clearTimeout(tid)
    }
  }, [lager, runde])

  const medOppgjor = (kvelder ?? []).flatMap((k) => {
    const r = oppgjorFor(k)
    return r.status === 'ok' ? [{ k, r }] : []
  })
  const tot = totaler([...medOppgjor].reverse().map((x) => x.r.rader))

  return (
    <main className="side">
      <button className="tilbake" onClick={tilbake}>
        ‹ {tilbakeTekst}
      </button>
      <header>
        <h1>Tidligere kvelder</h1>
        <p className="demp">{lager.hvor === 'konto' ? 'Lagret i Claude-kontoen din' : 'Lagret i denne nettleseren'}</p>
      </header>

      {feil && <p className="feil">Fikk ikke hentet historikken: {feil}</p>}
      {!kvelder && !feil && <p className="demp">{treg ? 'Får ikke kontakt med lagringen ennå …' : 'Henter …'}</p>}
      {kvelder && medOppgjor.length === 0 && (
        <p className="demp">Ingen kvelder lagret ennå. En kveld lagres når du avslutter et oppgjør som går opp.</p>
      )}
      {import.meta.env.VITE_TESTDATA && kvelder && (
        <button className="omriss" onClick={() => void leggInnTestdata()}>
          Legg inn 5 testkvelder
        </button>
      )}

      {tot.length > 0 && (
        <section className="kort luft">
          <h2 style={{ fontSize: 18 }}>Totalt</h2>
          <table>
            <thead>
              <tr>
                <th>Spiller</th>
                <th>Kvelder</th>
                <th>Beste</th>
                <th>Sum</th>
              </tr>
            </thead>
            <tbody>
              {tot.map((t) => (
                <tr key={t.navn}>
                  <td>{t.navn}</td>
                  <td>{t.kvelder}</td>
                  <td className={t.beste < 0 ? 'minus' : t.beste > 0 ? 'pluss' : ''}>{medFortegn(t.beste)}</td>
                  <td className={t.netto < 0 ? 'minus' : t.netto > 0 ? 'pluss' : ''}>
                    <b>{medFortegn(t.netto)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {medOppgjor.length > 0 && (
        <ul className="kort liste">
          {medOppgjor.map(({ k, r }) => {
            const forst = pall(r.rader)[0]
            return (
              <li key={k.id} className="rad">
                <button className="rad-velg" onClick={() => apne(k)}>
                  <span className="navn" style={{ fontSize: 16 }}>
                    {dato(k.avsluttet)}
                  </span>
                  <span className="under">
                    {k.spillere.length} spillere
                    {forst && ` · Vinner: ${forst.navn.join(' og ')} ${medFortegn(forst.netto)}`}
                  </span>
                </button>
                <span className="total">{formaterKr(sumKjop(k.innkjop))}</span>
              </li>
            )
          })}
        </ul>
      )}

      {kvelder && <Sikkerhetskopi lager={lager} kvelder={kvelder} lagtInn={() => setRunde((r) => r + 1)} />}
    </main>
  )
}

const SIST_LAGRET = 'sikkerhetskopi.sist'

// Lagre alle kveldene som en fil, og hente dem inn igjen: backup, ny telefon, eller flytte mellom
// nettversjonen og Claude-artifacten. Kvelder som finnes fra før, hoppes over (sikkerhetskopi.ts).
function Sikkerhetskopi({ lager, kvelder, lagtInn }: { lager: Lager; kvelder: LagretKveld[]; lagtInn: () => void }) {
  const [melding, setMelding] = useState<{ tekst: string; feil?: boolean } | null>(null)
  const [jobber, setJobber] = useState(false)
  const [sist, setSist] = useState(() => Number(localStorage.getItem(SIST_LAGRET)) || null)
  const velger = useRef<HTMLInputElement>(null)

  const lagre = async () => {
    const laget = Date.now()
    const fil = new File([lagFil(kvelder, laget)], filnavn(laget), { type: 'application/json' })
    const merk = () => {
      try {
        localStorage.setItem(SIST_LAGRET, String(laget))
      } catch {
        // Bare en påminnelse.
      }
      setSist(laget)
    }
    // Mobil: delingsarket (Lagre i Filer, send til deg selv …). Ellers: vanlig nedlasting.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fil] })) {
      try {
        await navigator.share({ files: [fil], title: 'Hvem skylder – sikkerhetskopi' })
        merk()
        setMelding({ tekst: `Lagret ${kvelder.length} kvelder.` })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return // avbrutt av brukeren
      }
    }
    const url = URL.createObjectURL(fil)
    const a = document.createElement('a')
    a.href = url
    a.download = fil.name
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    merk()
    setMelding({ tekst: `Lastet ned ${fil.name} med ${kvelder.length} kvelder.` })
  }

  const hent = async (fil: File) => {
    setJobber(true)
    setMelding(null)
    try {
      const fraFil = lesFil(await fil.text())
      const nye = nyeKvelder(await lager.hentHistorikk(), fraFil)
      for (const k of nye) await lager.leggIHistorikk(k)
      const fantes = fraFil.length - nye.length
      setMelding({
        tekst:
          nye.length === 0
            ? `Ingen nye kvelder. Alle ${fraFil.length} fantes fra før.`
            : `La inn ${nye.length} ${nye.length === 1 ? 'kveld' : 'kvelder'}${fantes ? ` (${fantes} fantes fra før)` : ''}.`,
      })
      if (nye.length) lagtInn()
    } catch (e) {
      setMelding({ tekst: e instanceof Error ? e.message : String(e), feil: true })
    } finally {
      setJobber(false)
    }
  }

  return (
    <section className="kort luft">
      <h2 style={{ fontSize: 18 }}>Sikkerhetskopi</h2>
      <p className="demp">
        {lager.hvor === 'nettleser'
          ? 'Kveldene ligger bare på denne enheten. Lagre en kopi av og til, så mister du dem ikke om du bytter eller mister telefonen.'
          : 'Lagre kveldene som en fil, eller hent inn kvelder fra nettversjonen av appen.'}
        {sist && ` Sist lagret ${dato(sist)}.`}
      </p>
      <div className="knapperad">
        <button className="omriss" onClick={() => void lagre()} disabled={kvelder.length === 0 || jobber}>
          Lagre som fil
        </button>
        <button className="omriss" onClick={() => velger.current?.click()} disabled={jobber}>
          {jobber ? 'Henter …' : 'Hent fra fil'}
        </button>
      </div>
      <input
        ref={velger}
        type="file"
        accept="application/json,.json"
        className="skjult"
        onChange={(e) => {
          const fil = e.target.files?.[0]
          e.target.value = '' // samme fil kan velges igjen
          if (fil) void hent(fil)
        }}
      />
      {melding && (
        <p className={melding.feil ? 'feil' : 'demp'} role="status">
          {melding.tekst}
        </p>
      )}
    </section>
  )
}

// 1–3 med mest gevinst, gull/sølv/bronse. Flere kan dele plass. 2. til venstre, 1. i midten, 3. til høyre.
function Pall({ plasser }: { plasser: Plass[] }) {
  const rekke = [plasser[1], plasser[0], plasser[2]].filter((p): p is Plass => !!p)
  return (
    <section className="pall" aria-label="Mest gevinst">
      {rekke.map((p) => (
        <div key={p.plass} className={`trinn trinn-${p.plass}`}>
          {p.navn.map((n) => (
            <span key={n} className="pall-navn">
              {n}
            </span>
          ))}
          <span className="pluss pall-belop">{medFortegn(p.netto)}</span>
          <div className="blokk" aria-label={`${p.plass}. plass`}>
            {p.plass}
          </div>
        </div>
      ))}
    </section>
  )
}

function Beregninger({ rader, kveld }: { rader: Rad[]; kveld: Kveld }) {
  return (
    <section className="kort luft">
      <table>
        <thead>
          <tr>
            <th>Spiller</th>
            <th>Inn</th>
            <th>Ut</th>
            <th>Netto</th>
          </tr>
        </thead>
        <tbody>
          {rader.map((r) => (
            <tr key={r.navn}>
              <td>{r.navn}</td>
              <td>{formaterKr(r.inn)}</td>
              <td>{formaterKr(r.ut)}</td>
              <td className={r.netto < 0 ? 'minus' : r.netto > 0 ? 'pluss' : ''}>{medFortegn(r.netto)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Sum</td>
            <td>{formaterKr(sum(rader.map((r) => r.inn)))}</td>
            <td>{formaterKr(sum(rader.map((r) => r.ut)))}</td>
            <td>{medFortegn(sum(rader.map((r) => r.netto)))}</td>
          </tr>
        </tfoot>
      </table>
      <div>
        {kveld.spillere.map((s) => (
          <details key={s.id}>
            <summary>{s.navn}</summary>
            <ul>
              {kjopFor(kveld, s.id).map((k) => (
                <li key={k.id}>
                  {klokke(k.tid)} · innkjøp {formaterKr(k.belop)}
                </li>
              ))}
              {kveld.valorer.map((v) => {
                const n = s.sluttchips?.[v.farge] ?? 0
                return (
                  <li key={v.farge}>
                    {n} × {fargeFor(v.farge).navn.toLowerCase()} à {formaterKr(v.verdi)} ={' '}
                    {formaterKr(chipverdi(kveld.valorer, { [v.farge]: n }))}
                  </li>
                )
              })}
            </ul>
          </details>
        ))}
      </div>
    </section>
  )
}
