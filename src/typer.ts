import type { Chips, Valor } from './oppgjor'

// Datamodellen (PRODUCT.md §8). Alle beløp i øre.
export type SpillerData = { id: string; navn: string; sluttchips: Chips | null } // null = ikke telt ut
export type Innkjop = { id: string; spillerId: string; belop: number; tid: number }
export type Oppsett = { valorer: Valor[]; buyin: number } // Valor.farge = id fra chipfarger.ts
export type Kveld = Oppsett & { spillere: SpillerData[]; innkjop: Innkjop[]; startet?: boolean }
export type LagretKveld = Kveld & { id: string; avsluttet: number } // i historikken
