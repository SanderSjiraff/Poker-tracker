import type { Kveld, LagretKveld, Oppsett } from './typer'

// To steder å lagre (PRODUCT.md §9):
// - nettversjonen: bare i nettleseren (localStorage)
// - Claude-artifacten: i Claude-kontoen (db), privat for den som er logget inn
export type Lager = {
  hvor: 'nettleser' | 'konto'
  hentKveld(): Promise<Kveld | null>
  lagreKveld(kveld: Kveld | null): void // samles og skrives i bakgrunnen
  hentOppsett(): Promise<Oppsett | null>
  lagreOppsett(oppsett: Oppsett): Promise<void>
  hentHistorikk(): Promise<LagretKveld[]> // nyeste først
  leggIHistorikk(kveld: LagretKveld): Promise<void>
  slettFraHistorikk(id: string): Promise<void> // for godt
}

const nyesteForst = (a: LagretKveld, b: LagretKveld) => b.avsluttet - a.avsluttet

// --- Nettleser -------------------------------------------------------------

function les<T>(nokkel: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(nokkel) ?? 'null')
  } catch {
    return null
  }
}
function skriv(nokkel: string, verdi: unknown) {
  try {
    localStorage.setItem(nokkel, JSON.stringify(verdi))
  } catch {
    // Lagring kan mangle eller være full. Appen skal virke likevel.
  }
}

export const nettleser: Lager = {
  hvor: 'nettleser',
  hentKveld: async () => les<Kveld>('kveld'),
  lagreKveld: (kveld) => skriv('kveld', kveld),
  hentOppsett: async () => les<Oppsett>('oppsett'),
  lagreOppsett: async (o) => skriv('oppsett', o),
  hentHistorikk: async () => (les<LagretKveld[]>('historikk') ?? []).sort(nyesteForst),
  leggIHistorikk: async (k) => {
    const alle = les<LagretKveld[]>('historikk') ?? []
    skriv('historikk', [...alle.filter((x) => x.id !== k.id), k])
  },
  slettFraHistorikk: async (id) => {
    skriv('historikk', (les<LagretKveld[]>('historikk') ?? []).filter((x) => x.id !== id))
  },
}

// --- Claude-konto (artifact-databasen) -------------------------------------
// Bare de delene av API-et vi bruker. Se describe_capabilities «db» og «user».

type Snapshot = { exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } }
type QuerySnap = { docs: Snapshot[]; metadata: { fromCache: boolean } }
type DbFeil = { code: string; message: string }
type Dok = {
  set(data: Record<string, unknown>): Promise<void>
  delete(): Promise<void>
  onSnapshot(next: (s: Snapshot) => void, error: (e: DbFeil) => void): () => void
  collection(path: string): Samling
}
type Samling = {
  doc(id: string): Dok
  onSnapshot(next: (s: QuerySnap) => void, error: (e: DbFeil) => void): () => void
}
type Db = { doc(path: string): Dok }
type ClaudeVindu = { claude?: { use(navn: string): Promise<unknown> } }

// Les én gang, men vent på svar fra lagringen selv (ikke en gammel kopi i hurtigbufferen).
function lesSikkert<S extends { metadata: { fromCache: boolean } }>(
  lytt: (next: (s: S) => void, error: (e: DbFeil) => void) => () => void,
): Promise<S> {
  return new Promise((ok, feil) => {
    let stopp: (() => void) | null = null
    let ferdig = false
    stopp = lytt(
      (s) => {
        if (ferdig || s.metadata.fromCache) return
        ferdig = true
        ok(s)
        queueMicrotask(() => stopp?.())
      },
      (e) => {
        ferdig = true
        feil(new Error(e.message || e.code))
      },
    )
  })
}

// Én skriving om gangen per dokument, bare når noe er endret, og samlet opp ved raske trykk.
function lagSkriver(dok: Dok, forsinkelse: number, sist: string) {
  let venter: string | null = null
  let skriver = false
  let tidtaker: ReturnType<typeof setTimeout> | undefined
  const kjor = async () => {
    if (skriver) return
    skriver = true
    while (venter !== null) {
      const neste = venter
      venter = null
      if (neste === sist) continue
      try {
        await dok.set(JSON.parse(neste))
        sist = neste
      } catch (e) {
        console.error('Kunne ikke lagre', e)
      }
    }
    skriver = false
  }
  const toem = () => {
    clearTimeout(tidtaker)
    void kjor()
  }
  addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && toem())
  return (data: Record<string, unknown>) => {
    venter = JSON.stringify(data)
    clearTimeout(tidtaker)
    tidtaker = setTimeout(toem, forsinkelse)
  }
}

export async function konto(): Promise<Lager | null> {
  const c = (window as unknown as ClaudeVindu).claude
  if (!c) return null
  const [db, user] = (await Promise.all([c.use('db'), c.use('user')])) as [Db | null, { id(): Promise<string | null> } | null]
  const id = await user?.id()
  if (!db || !id) return null

  const rot = `data/users/${id}`
  const aktiv = db.doc(`${rot}/aktiv`)
  const oppsett = db.doc(`${rot}/oppsett`)
  const historikk = db.doc(`${rot}/historikk`).collection('kvelder')

  const forste = await lesSikkert<Snapshot>((n, e) => aktiv.onSnapshot(n, e))
  const startKveld = (forste.exists ? (forste.data()?.kveld as Kveld | null) : null) ?? null
  const lagreAktiv = lagSkriver(aktiv, 600, JSON.stringify({ kveld: startKveld }))

  return {
    hvor: 'konto',
    hentKveld: async () => startKveld,
    lagreKveld: (kveld) => lagreAktiv({ kveld }),
    hentOppsett: async () => {
      const s = await lesSikkert<Snapshot>((n, e) => oppsett.onSnapshot(n, e))
      return s.exists ? (s.data() as Oppsett) : null
    },
    lagreOppsett: (o) => oppsett.set(o),
    hentHistorikk: async () => {
      const s = await lesSikkert<QuerySnap>((n, e) => historikk.onSnapshot(n, e))
      return s.docs.filter((d) => d.exists).map((d) => d.data() as LagretKveld).sort(nyesteForst)
    },
    leggIHistorikk: (k) => historikk.doc(k.id).set(k),
    slettFraHistorikk: (id) => historikk.doc(id).delete(),
  }
}
