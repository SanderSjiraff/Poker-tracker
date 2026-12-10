---
name: oppgjor
description: Fremgangsmåte og invarianter for oppgjørsberegningen (innkjøp, sluttchips, netto og hvem som betaler hvem). Bruk når du skriver eller endrer koden som regner ut oppgjøret, eller testene for den.
---

# Oppgjørsberegningen

Reglene for hva som skal skje (chipverdi, avrunding, rebuy, spillere som går tidlig) står i PRODUCT.md §7. Står det `TODO:` der, spør brukeren før du velger. Denne skillen sier hvordan koden skal lages.

## Invarianter (skal alltid testes)
- Beløp er heltall (øre eller kroner, se §7). Aldri flyttall.
- Netto per spiller = verdien av sluttchips − sum innkjøp.
- Sum av alle netto = 0. Hvis ikke stemmer opptellingen ikke: vis differansen til brukeren, ikke fordel den i stillhet.
- Sum betalinger ut fra hver taper = taperens tap, og sum inn til hver vinner = vinnerens gevinst.
- Ingen betaler seg selv, og ingen betaling er 0 eller negativ.
- Maks n−1 betalinger for n spillere med netto ≠ 0.
- Samme input gir samme resultat (stabil rekkefølge ved likhet, f.eks. sortert på navn).

## Fremgangsmåte
1. Les §7 og de eksisterende testene.
2. **Skriv testen først** med et konkret eksempel og fasit regnet for hånd. Ta med minst ett kanttilfelle (alle går i null, én vinner mot mange tapere, opptelling som ikke går opp).
3. Endre den rene funksjonen i oppgjørsmodulen. Ingen beregning i UI-komponenter.
4. Kjør testene og `/sjekk`.
5. Rapporter hva som ble endret, med eksempelet som tabell (spiller, inn, ut, netto) og betalingslisten. Ikke commit uten at brukeren ber om det.

## Standard fremgangsmåte for hvem som betaler hvem
Grådig: sorter tapere og vinnere etter beløp, la største taper betale største vinner så mye som går opp, gjenta. Bytt bare algoritme hvis brukeren ber om det (§7).
