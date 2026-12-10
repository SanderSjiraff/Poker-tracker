---
name: oppdater-bibel
description: Oppdaterer produktbibelen (docs/PRODUCT.md) og beslutningsloggen når brukeren tar en beslutning, endrer et krav eller avklarer en TODO. Bruk når brukeren sier noe som endrer hva produktet skal være eller gjøre.
---

# Oppdater produktbibelen

Bruk denne når en beslutning er tatt. Ikke bruk den for ideer som bare diskuteres.

1. **Finn beslutningen.** Formuler den med brukerens egne ord. Hvis den er uklar eller motsier noe som allerede står i bibelen, spør først. Ikke gjett.
2. **Finn riktig sted** i `docs/PRODUCT.md`: hva og hvorfor (§1), brukere (§2), flyt (§3), omfang (§4), ikke-listen (§5), prinsipper (§6), oppgjørsregler (§7), datamodell (§8), teknisk (§9), åpne spørsmål (§10) eller ordliste (§11).
3. **Endre bibelen:**
   - Skriv det inn kort, med brukerens ord der det går.
   - Hvis beslutningen avklarer en `TODO:`, fjern den der og i listen over åpne spørsmål (§10).
   - Er noe fortsatt uavklart, skriv `TODO:`. Ikke fyll inn detaljer brukeren ikke har sagt.
   - Flyttes en funksjon mellom «Må ha», «Neste», «Fint å ha» og «Bevisst utelatt», flytt den. Ikke dupliser den.
   - Nytt begrep? Legg det til i ordlisten (§11).
   - Merk innhold som ikke kommer fra brukeren selv (research, forslag) med **[grunnlag]**.
4. **Oppdater versjonslinjen øverst** (f.eks. 0.1 → 0.2) med dagens dato.
5. **Loggfør beslutningen** nederst i `docs/notater/beslutninger.md`: `- ÅÅÅÅ-MM-DD: <beslutning> (→ PRODUCT.md §X)`.
6. **Hvis beslutningen påvirker `CLAUDE.md` eller skillen `oppgjor`,** oppdater dem også, eller si fra om at de må oppdateres.
7. **Avslutt** med én linje per endret seksjon. Ikke commit uten at brukeren ber om det.
