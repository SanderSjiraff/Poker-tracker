# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Poker Hvem Skylder

App som holder styr på innkjøp og sluttchips i et pokerparti og regner ut hvem som skylder hvem. Produktbibel: @docs/PRODUCT.md. Les den før du foreslår eller endrer funksjoner.

## Kjøreregler
- Svar på norsk. Hold deg kort og konkret.
- Ikke finn på krav. Hvis noe er uavklart, legg det til som `TODO:` i PRODUCT.md og spør.
- Hold v1 liten (se PRODUCT.md §4). Nye ideer går til «Neste» eller «Fint å ha», ikke rett i koden.
- Prinsippene i PRODUCT.md §6 gjelder alltid.
- Appen flytter aldri penger selv. Den regner ut og viser oppgjøret (PRODUCT.md §5).
- All pengelogikk ligger i rene funksjoner med tester. Regn i øre (heltall), aldri flyttall (PRODUCT.md §7).
- Stack: se PRODUCT.md §9. Er den ikke besluttet ennå, spør før du setter opp prosjektet.

## Verktøy i repoet
- Første økt → `/intervju` for å fylle ut produktbibelen.
- Beslutning tatt → `/oppdater-bibel`.
- Endring i oppgjørsberegningen → følg skillen `oppgjor`.
- Før commit → `/sjekk`.
- Ved bygging → minste løsning som fungerer.

## Kommandoer
- Dev: `npm run dev`
- Bygg + typesjekk: `npm run build` (nettversjonen → `dist/`)
- Bygg Claude-artifacten: `npm run build:artifact` (→ `dist-artifact/`, publiseres med `publish_files` til artifact `053e6a2b-6d49-46c7-9c2c-beeef752f190`, mode replace)
- Lint: `npm run lint` (oxlint)
- Test: `npm test`
- Én test: `npx vitest run src/oppgjor.test.ts -t "<navn på test>"`

## Fallgruver
- Heredoc i Bash gjør om `\n` i strenger til ekte linjeskift. Bruk Edit-verktøyet for kode med escape-tegn.

## Arkitektur
Vite + React + TypeScript, Vitest. To bygg av samme kode (`vite.config.ts`, mode `artifact`): nettversjon (PWA, lagrer i nettleseren) og Claude-artifact (lagrer i Claude-kontoen).
- `src/oppgjor.ts`: all pengelogikk (chipverdi, netto, avvik, igjen i potten, pall, totaler over kvelder, hvem betaler hvem, kr↔øre). Rene funksjoner, ingen React. Tester i `src/oppgjor.test.ts`.
- `src/App.tsx`: UI (Ny kveld, Kvelden, Utelling, Oppgjør). Ingen beregning her, bare kall til `oppgjor.ts`.
- `src/lagring.ts`: lagringslaget (`nettleser` og `konto`). All lesing og skriving av kvelder, oppsett og historikk går hit. `src/typer.ts`: datamodellen.
- `src/chipfarger.ts`: den faste listen med chipfarger.
- `src/testdata.ts`: fem oppdiktede kvelder (id `test-…`). Bygg med `VITE_TESTDATA=1` for en knapp i historikken som legger dem inn. `src/styles.css`: Leire-paletten som CSS-variabler.
