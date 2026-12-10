# Poker-Oppgjør («Hvem skylder»)

En app som gjør det lett å telle chips og gjøre opp etter en pokerkveld. Én person, «banken», fører alt på én telefon: hvem som har kjøpt inn for hva, og hvor mange chips hver har igjen til slutt. Appen regner ut hvem som skylder hvem, med færrest mulig overføringer.

Appen flytter aldri penger. Den regner bare ut og viser oppgjøret.

## Hva den gjør

- **Ny kveld:** velg chipfarger og verdi per chip (13 vanlige farger) og buy-in. Forrige oppsett foreslås.
- **Spillere:** nye spillere starter på buy-in. Beløpet kan endres med −25/+25 før runden starter, og man kan gå tilbake og endre chips og buy-in.
- **Underveis:** rebuy med ett trykk, eller annet beløp. Feiltrykk kan angres. Spillere som går tidlig, telles ut og låses.
- **Utelling:** «Ferdig? Tell ut alle» går gjennom spillerne én etter én. «Igjen i potten» oppdateres for hvert trykk, så det er lett å se når tellingen går opp.
- **Oppgjør:** hvem betaler hvem, chips per spiller og en pall med gull, sølv og bronse. Går ikke tellingen opp, vises avviket i stedet, og man teller på nytt.
- **Alt kan sjekkes:** inn, ut og netto per spiller, med klokkeslett for hvert innkjøp.
- **Tidligere kvelder:** liste over avsluttede kvelder og sum per spiller over alle kvelder (antall kvelder, beste kveld, sum gevinst). Kvelder kan slettes.

## To versjoner av samme kode

| | Nettversjon | Claude-artifact |
|---|---|---|
| Bygg | `npm run build` → `dist/` | `npm run build:artifact` → `dist-artifact/` |
| Lagring | Bare i nettleseren (`localStorage`) | I Claude-kontoen (artifactens database, privat per bruker) |
| Uten nett | Ja, skriftene er pakket med appen | Nei |

All lagring går gjennom `src/lagring.ts`, så resten av appen er lik i begge.

## Kom i gang

Krever Node.js.

```sh
npm install
npm run dev        # utviklingsserver på http://localhost:5173
npm test           # tester (Vitest)
npm run lint       # oxlint
npm run build      # typesjekk og bygg nettversjonen
```

Vil du se historikken med innhold? Start med `VITE_TESTDATA=1`. Da får siden «Tidligere kvelder» en knapp som legger inn fem oppdiktede kvelder.

## Slik regnes det

- Alle beløp regnes i øre som heltall, aldri flyttall. Det er ingen avrunding, så ingenting må fordeles.
- Netto per spiller er verdien av sluttchipsene minus summen av innkjøpene.
- Summen av alle netto skal være 0. Er den ikke det, vises avviket, og oppgjøret holdes tilbake til tellingen stemmer.
- Hvem betaler hvem: største taper betaler største vinner så mye som går opp, og så gjentas det. Det gir aldri mer enn n−1 overføringer. Ved likt beløp sorteres det på navn, så samme kveld alltid gir samme svar.

All pengelogikk ligger i rene funksjoner i `src/oppgjor.ts`, med tester i `src/oppgjor.test.ts`. Testene sjekker blant annet 500 tilfeldige kvelder mot reglene over.

## Struktur

```
src/
  oppgjor.ts      pengelogikken (rene funksjoner)
  App.tsx         skjermene, uten egne beregninger
  lagring.ts      lagring i nettleseren eller i Claude-kontoen
  typer.ts        datamodellen
  chipfarger.ts   de faste chipfargene
  testdata.ts     fem oppdiktede kvelder
  styles.css      fargepaletten «Leire»
docs/
  PRODUCT.md      produktbibelen: hva appen skal og ikke skal gjøre
  notater/        beslutningslogg
```

## Teknologi

Vite, React 19, TypeScript, Vitest og oxlint. Skrifter: Space Grotesk og Inter.

Utviklet sammen med [Claude Code](https://claude.com/claude-code). `CLAUDE.md` og `.claude/skills/` inneholder arbeidsreglene som ble brukt.
