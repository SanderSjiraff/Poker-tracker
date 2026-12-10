# Poker Hvem Skylder: produktbibel

Versjon 1.6, 2026-12-10. Fylles ut med `/intervju` og holdes oppdatert med `/oppdater-bibel`.

## §1 Hva og hvorfor
En app som holder styr på hvor mye hver spiller har kjøpt seg inn for i et pokerparti, og hvor mange chips hver har igjen til slutt, slik at det er lett å se hvem som skylder hvem.

## §2 Brukere og situasjon
- v1: Én person («bank») fører alt på én telefon.
- Senere: flere kan registrere (se §4 Neste).
- Vanligvis 2–8 spillere, men appen må tåle opptil 15.

## §3 Flyt
1. Ny kveld: bank setter opp valører (farge + kroneverdi) og fast buy-in-beløp. Forrige kvelds oppsett foreslås.
2. Legg til spillere. En ny spiller starter på buy-in, og beløpet kan endres fritt (−25/+25 eller tastatur) frem til runden starter. Frem til da kan man også gå tilbake til chips og buy-in («‹ Chips og buy-in»). Spillere som sto på gammel buy-in, får ny.
3. «Start runden». Underveis: rebuy med ett trykk (buy-in), eller annet beløp, i panelet under listen. I listen står totalen hver spiller er inne for til høyre, både før og etter start.
4. Spiller som går tidlig: telles ut (antall per valør) og låses.
5. Slutt: «Ferdig? Tell ut alle». Spillerne telles én etter én i rekkefølge, men man kan velge selv hvem man teller. Hele tiden vises hvor mye som er igjen i potten, øverst i hjørnet, og tallet følger trykkene mens man teller.
6. Går opptellingen opp, vises «Oppgjøret er klart». Hvis ikke, vises tydelig «Går ikke opp: tell på nytt» med avviket.
7. «Avslutt og lagre kvelden» lagrer kvelden i historikken. En kveld som ikke går opp, lagres ikke (den kan slettes med «Ny kveld»).

## §4 Omfang
### Må ha (v1)
- Registrere innkjøp per spiller.
- Registrere sluttchips per spiller.
- Vise hvem som skylder hvem, og hvor mye.
- Rette eller angre et innkjøp (feiltrykk).
- Sjekke beregningene: inn, ut og netto per spiller, og alt som er registrert. Innkjøpenes klokkeslett vises hvis man vil sjekke.
- Se hvor mange chips (per valør) hver spiller hadde til slutt. På oppgjøret vises det når man trykker på personen i betalingslisten øverst.
- Pall på oppgjøret: de tre største gevinstene (bare de som gikk i pluss), med gull, sølv og bronse på trappene. Flere kan dele plass ved likt beløp, og neste beløp får neste plass.
- Går man tilbake fra oppgjøret, er det en knapp i hjørnet («Oppgjøret ›») tilbake dit.
- Historikk: en side med tidligere kvelder (dato, antall spillere, vinner, potten) og sum per spiller over alle kvelder (antall kvelder, beste kveld, sum gevinst). Trykk på en kveld for å se oppgjøret og beregningene, og for å slette den for godt (med bekreftelse). En kveld har bare dato. Samme navn (uansett store/små bokstaver) regnes som samme spiller. «Tidligere kvelder» nås fra «Ny kveld» og fra «Kvelden».

### Neste
- Flere kan registrere på hver sin telefon (krever felles database).
- Mørk modus (utkast «Leire mørk» finnes på designlerretet).

### Fint å ha
- Vipps: helst importere oppgjøret rett inn i et oppgjør i Vipps. Droppet for nå, trolig ikke mulig (se §5, §9).

### Bevisst utelatt
- Egen innlogging og egne kontoer. (Claude-versjonen bruker Claude-kontoen, se §9.)
- Turneringsmodus (blinds, klokke, premiepotter). Kun cash game.

## §5 Hva produktet ikke er
- Ikke en betalingstjeneste. Appen flytter ingen penger. **[grunnlag]** Vipps MobilePay sitt API krever bedriftsavtale med organisasjonsnummer og er laget for betaling til bedrifter, ikke mellom privatpersoner.

## §6 Prinsipper
1. **Rask ved bordet.** Et innkjøp tar to trykk og kan gjøres med én hånd.
2. **Pengene stemmer alltid.** Appen gjetter aldri. Går ikke tallene opp, vises det.
3. **Ingenting går tapt.** Kvelden lagres hele tiden og overlever at nettleseren lukkes eller telefonen dør.
4. **Virker uten nett.** Nettversjonen: alt skjer på telefonen, og ingen data sendes noe sted. Unntak: Claude-versjonen (§9) trenger nett og lagrer i Claude-kontoen.
5. **Enkelt å forstå.** Hver spiller ser hvorfor de skylder det de skylder (inn, ut, netto).
6. **Alt kan sjekkes.** Man kan sjekke beregningene og gå tilbake og se alt som er registrert.

## §7 Oppgjørsregler
- Chipverdi: appen kjenner valørene, og sluttelling skjer ved å taste antall chips av hver valør.
- Valørene (farge og kroneverdi) settes opp ved starten av hver kveld. Forrige oppsett huskes som forslag.
- Fargen velges fra en fast liste med vanlige chipfarger: hvit, rød, grønn, blå, svart, gul, lilla, rosa, oransje, lyseblå, grå, brun, burgunder. Hver farge kan bare brukes én gang per kveld.
- Beløp: helst hele kroner, men en valør kan være verdt øre (f.eks. 50 øre). Appen regner derfor i øre (heltall). Beløp vises i hele kroner når de går opp, ellers med øre (f.eks. 12,50 kr). Ingen avrunding, så det er ingen differanse å fordele.
- Innkjøp: kvelden har et fast buy-in-beløp (ett trykk), men man kan også skrive inn eget beløp, med knapper for +25 og −25 kr. Hvert innkjøp (også rebuy og add-on) er en egen linje.
- Spiller som går tidlig: telles ut da og låses. Oppgjøret regnes først når alle er telt ut.
- Igjen i potten (under utelling): sum innkjøp minus verdien av chipsene som er telt så langt. Er det negativt, er det telt for mye.
- Hvem betaler hvem: færrest mulig overføringer. Tapere betaler vinnere direkte (ikke via bank).
- Når opptellingen ikke går opp (verdi av sluttchips ≠ sum innkjøp): appen viser avviket og viser ikke oppgjøret før det går opp. Man teller på nytt.

## §8 Datamodell
- **Kveld:** valører (farge + verdi i øre), fast buy-in (øre), om runden er startet, om kvelden er avsluttet.
- **Spiller:** navn (ikke mer), om spilleren er telt ut og låst.
- **Innkjøp:** spiller, beløp (øre), klokkeslett. Én linje per kjøp. Klokkeslett vises bare når man vil sjekke.
- **Sluttelling:** spiller, antall chips per valør.
- **Historikk:** hver avsluttet kveld lagres hel (alt over), med når den ble avsluttet.

## §9 Teknisk
- Stack: Vite + React + TypeScript, Vitest for oppgjørstestene. Samme kode bygges i to versjoner som utvikles samtidig:
  - **Nettversjon (PWA):** lagrer bare i nettleseren (`localStorage`). Skriftene pakkes med appen.
  - **Claude-artifact:** lagrer i Claude-kontoen (artifactens database, privat for den som er logget inn). Trenger nett. Skriftene hentes fra Google Fonts. Ikke logget inn: lagres bare i nettleseren, med varsel. https://claude.ai/artifact/1eZHRihascHV8TTCdfnzq5
  - **[grunnlag]** På iPhone kan Safari slette det en nettside har lagret etter 7 dager uten bruk, unntatt for apper lagt til på hjemskjermen.
- Vipps er ikke med i v1, og Vipps-hjelp er droppet for nå. Oppgjøret vises som «A → B: beløp». **[grunnlag]** Hvis det tas opp igjen: uten bedriftsavtale finnes ingen kjent måte å lage et oppgjør i Vipps fra en annen app. Alternativet er å vise telefonnummer og kopier-knapp ved hver betaling, og la hver betale i Vipps selv.
- Design: retning «C» (én hånd, valgt spiller styres fra panel nederst, spillere i liste), palett «Leire» med aksent hsl(23°, 72 %, 53 %) = `#dd7331` (mørk tekst `#2b1a12` på aksent, lenker `#b7561a`). Pokerchips brukes ved utelling og oppsett, ikke på ±25. Utkast: https://claude.ai/artifact/BBxCW9eTq34EqLWAqoSsmv
- v1 bygges i lys modus. Skrifter: Space Grotesk og Inter.

## §10 Åpne spørsmål
- TODO: Deling av Claude-versjonen med gjengen kommer senere. Avklar da: skal de andre se historikken (krever at den flyttes fra den private delen av kontoen til en delt del), og skal de bare lese, eller også føre?

## §11 Ordliste
- **Innkjøp:** penger en spiller legger inn for chips (første kjøp og rebuy).
- **Buy-in:** kveldens faste innkjøpsbeløp.
- **Rebuy:** nytt innkjøp etter at runden har startet.
- **Igjen i potten:** det som gjenstår å telle ut: sum innkjøp minus verdien av chipsene som er telt.
- **Sluttchips:** antall chips (per valør) en spiller har når kvelden er ferdig.
- **Valør:** en chiptype (farge) med fast kroneverdi.
- **Bank:** personen som fører kvelden i appen.
- **Avvik:** forskjellen mellom verdien av alle sluttchips og summen av alle innkjøp.
- **Netto:** verdien av sluttchips minus sum innkjøp.
- **Oppgjør:** listen over hvem som betaler hvem.
- **Pall:** de tre med mest gevinst, vist under oppgjøret.
- **Historikk:** tidligere, avsluttede kvelder og sum per spiller over dem.
