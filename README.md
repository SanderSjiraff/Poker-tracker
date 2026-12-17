# Poker-Oppgjør («Hvem skylder»)

En app som gjør det lett å telle chips og gjøre opp etter en pokerkveld. Én person, «banken», fører alt på én telefon: hvem som har kjøpt inn for hva, og hvor mange chips hver har igjen til slutt. Appen regner ut hvem som skylder hvem, med færrest mulig overføringer.

Appen er laget som en **Claude-app (artifact)**: den kjører inne i Claude på claude.ai, i Claude-appen på mobil og på desktop, og lagrer kveldene i Claude-kontoen din. Den samme koden bygges også som en vanlig nettside som lagrer i nettleseren.

Appen flytter aldri penger. Den regner bare ut og viser oppgjøret.

| Ny kveld | Kvelden | Utelling |
|---|---|---|
| <img src="docs/skjermbilder/1-ny-kveld.png" width="240" alt="Ny kveld: chipfarger med verdi og buy-in"> | <img src="docs/skjermbilder/2-kvelden.png" width="240" alt="Kvelden: spillerliste med beløp og panel med rebuy"> | <img src="docs/skjermbilder/3-utelling.png" width="240" alt="Utelling: antall chips per farge og igjen i potten"> |

| Oppgjør | Tidligere kvelder |
|---|---|
| <img src="docs/skjermbilder/4-oppgjor.png" width="240" alt="Oppgjør: hvem betaler hvem og pall"> | <img src="docs/skjermbilder/5-tidligere-kvelder.png" width="240" alt="Tidligere kvelder: sum per spiller og liste over kvelder"> |

Skjermbildene viser oppdiktede testdata.

## Hva den gjør

- **Ny kveld:** velg chipfarger og verdi per chip (13 vanlige farger) og buy-in. Forrige oppsett foreslås.
- **Spillere:** nye spillere starter på buy-in. Beløpet kan endres med −25/+25 før runden starter, og man kan gå tilbake og endre chips og buy-in.
- **Underveis:** rebuy med ett trykk, eller annet beløp. Feiltrykk kan angres. Spillere som går tidlig, telles ut og låses.
- **Utelling:** «Ferdig? Tell ut alle» går gjennom spillerne én etter én. «Igjen i potten» oppdateres for hvert trykk, så det er lett å se når tellingen går opp.
- **Oppgjør:** hvem betaler hvem, chips per spiller og en pall med gull, sølv og bronse. Går ikke tellingen opp, vises avviket i stedet, og man teller på nytt. En ferdig kveld kan lagres i historikken eller forkastes.
- **Alt kan sjekkes:** inn, ut og netto per spiller, med klokkeslett for hvert innkjøp.
- **Tidligere kvelder:** liste over avsluttede kvelder og sum per spiller over alle kvelder (antall kvelder, beste kveld, sum gevinst). Kvelder kan slettes.

## Laget som Claude-artifact

En Claude-artifact er en nettside som ligger på claude.ai og kan bruke Claude sine tjenester. Denne appen bruker artifactens database: hver person som er logget inn, får sin egen private lagring, så kvelder og historikk følger kontoen og ikke telefonen. Er man ikke logget inn, lagres det bare i nettleseren, og appen sier fra om det.

Artifacten bygges med `npm run build:artifact` og lastes opp som filene i `dist-artifact/`. Den trenger databasen (`db`) og brukerinfo (`user`) fra Claude. Appen er utviklet med [Claude Code](https://claude.com/claude-code).

## Som app på telefonen

Nettversjonen ligger på **https://sandersjiraff.github.io/Poker-tracker/** og kan legges på hjemskjermen. Da åpner den i fullskjerm med eget ikon, uten innlogging, og virker uten nett:

- **iPhone (Safari):** Del-knappen → «Legg til på Hjem-skjerm».
- **Android (Chrome):** menyen ⋮ → «Installer app» eller «Legg til på startsiden».

Kveldene lagres da bare på den telefonen. Under «Tidligere kvelder» → **Sikkerhetskopi** kan alle kveldene lagres som en fil og hentes inn igjen, for eksempel på en ny telefon. Kvelder som finnes fra før, hoppes over, så samme fil kan hentes inn flere ganger uten at noe blir dobbelt.

## To versjoner av samme kode

| | Claude-artifact | Nettversjon |
|---|---|---|
| Bygg | `npm run build:artifact` → `dist-artifact/` | `npm run build` → `dist/` |
| Lagring | I Claude-kontoen (privat per bruker) | Bare i nettleseren (`localStorage`) |
| Uten nett | Nei | Ja, skriftene er pakket med appen |
| Publiseres | Lastes opp til Claude | Automatisk på GitHub Pages ved push til `main` (`.github/workflows/pages.yml`), bare når test, lint og bygg går gjennom |

All lagring går gjennom `src/lagring.ts`, så resten av appen er lik i begge. Nettversjonen har også en offline-fil (`sw.js`), som `vite.config.ts` lager ved bygging med lista over alle filene.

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
  sikkerhetskopi.ts  lagre og hente kveldene som fil (sjekker filen før noe legges inn)
  typer.ts        datamodellen
  chipfarger.ts   de faste chipfargene
  testdata.ts     fem oppdiktede kvelder
  styles.css      fargepaletten «Leire»
docs/
  skjermbilder/   bildene i denne README-en
```

## Teknologi

Vite, React 19, TypeScript, Vitest og oxlint. Skrifter: Space Grotesk og Inter.
