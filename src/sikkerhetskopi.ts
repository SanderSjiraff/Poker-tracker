import type { Chips, Valor } from './oppgjor'
import type { Innkjop, LagretKveld, SpillerData } from './typer'

// Sikkerhetskopi av historikken som en JSON-fil. Rene funksjoner, ingen lagring her.
// Brukes til backup (nettversjonen lagrer bare på telefonen) og til å flytte kvelder mellom
// nettversjonen og Claude-artifacten. Filen sjekkes grundig før noe legges inn, så en feil eller
// redigert fil aldri kan ødelegge historikken.

const APP = 'hvem-skylder'
const VERSJON = 1

export type Fil = { app: typeof APP; versjon: number; laget: number; kvelder: LagretKveld[] }

export function lagFil(kvelder: LagretKveld[], laget: number): string {
  const fil: Fil = { app: APP, versjon: VERSJON, laget, kvelder }
  return JSON.stringify(fil, null, 1)
}

export const filnavn = (laget: number) => {
  const d = new Date(laget)
  const to = (n: number) => String(n).padStart(2, '0')
  return `hvem-skylder-${d.getFullYear()}-${to(d.getMonth() + 1)}-${to(d.getDate())}.json`
}

// Leser filen og gir kveldene tilbake, eller kaster en feil med en forklaring som kan vises.
export function lesFil(tekst: string): LagretKveld[] {
  let data: unknown
  try {
    data = JSON.parse(tekst)
  } catch {
    throw new Error('Filen er ikke en sikkerhetskopi fra Hvem skylder.')
  }
  if (!erObjekt(data) || data.app !== APP || !Array.isArray(data.kvelder))
    throw new Error('Filen er ikke en sikkerhetskopi fra Hvem skylder.')
  if (typeof data.versjon !== 'number' || data.versjon > VERSJON)
    throw new Error('Filen er laget av en nyere versjon av appen. Oppdater appen og prøv igjen.')
  return data.kvelder.map((k, i) => {
    const feil = sjekkKveld(k)
    if (feil) throw new Error(`Kveld nr. ${i + 1} i filen er ødelagt (${feil}). Ingenting ble lagt inn.`)
    return k as LagretKveld
  })
}

// Kveldene som ikke finnes fra før (samme id = samme kveld). Da kan samme fil hentes inn flere
// ganger uten at noe blir dobbelt, og ingen kveld som finnes blir overskrevet.
export function nyeKvelder(finnes: LagretKveld[], fraFil: LagretKveld[]): LagretKveld[] {
  const sett = new Set(finnes.map((k) => k.id))
  const ut: LagretKveld[] = []
  for (const k of fraFil) {
    if (sett.has(k.id)) continue
    sett.add(k.id)
    ut.push(k)
  }
  return ut
}

// --- Sjekk av innholdet ------------------------------------------------------

const erObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const erTekst = (x: unknown): x is string => typeof x === 'string' && x.length > 0
const erHeltall = (x: unknown, min = 0): x is number => typeof x === 'number' && Number.isInteger(x) && x >= min

function sjekkValor(v: unknown): v is Valor {
  return erObjekt(v) && erTekst(v.farge) && erHeltall(v.verdi, 1)
}
function sjekkChips(c: unknown, farger: Set<string>): c is Chips {
  return erObjekt(c) && Object.entries(c).every(([f, n]) => farger.has(f) && erHeltall(n))
}
function sjekkSpiller(s: unknown, farger: Set<string>): s is SpillerData {
  return erObjekt(s) && erTekst(s.id) && typeof s.navn === 'string' && (s.sluttchips === null || sjekkChips(s.sluttchips, farger))
}
function sjekkInnkjop(k: unknown, spillere: Set<string>): k is Innkjop {
  return erObjekt(k) && erTekst(k.id) && typeof k.spillerId === 'string' && spillere.has(k.spillerId) && erHeltall(k.belop, 1) && erHeltall(k.tid)
}

// Gir en kort feilbeskrivelse, eller null når kvelden er i orden.
function sjekkKveld(k: unknown): string | null {
  if (!erObjekt(k)) return 'ikke en kveld'
  if (!erTekst(k.id) || !erHeltall(k.avsluttet)) return 'mangler id eller dato'
  if (!Array.isArray(k.valorer) || !k.valorer.every(sjekkValor)) return 'feil i chipverdiene'
  if (!erHeltall(k.buyin, 1)) return 'feil buy-in'
  const farger = new Set((k.valorer as Valor[]).map((v) => v.farge))
  if (!Array.isArray(k.spillere) || !k.spillere.every((s) => sjekkSpiller(s, farger))) return 'feil i spillerne'
  const spillere = new Set((k.spillere as SpillerData[]).map((s) => s.id))
  if (!Array.isArray(k.innkjop) || !k.innkjop.every((x) => sjekkInnkjop(x, spillere))) return 'feil i innkjøpene'
  return null
}
