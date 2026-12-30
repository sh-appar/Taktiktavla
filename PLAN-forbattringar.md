# Plan: sex förbättringar av det som redan finns

*Skriven 2026-12-30 efter en genomgång av appen. Inget är byggt än. Ta bort filen när allt är klart.*

Filen är offentlig, precis som koden. Skriv inga namn på personer eller lag här.

## 1. Beskrivningen följer ritningen

**I dag:** ändras ritningen står den gamla texten kvar, sparas och följer med i bilden utan varning.

- Har användaren inte ändrat i den automatiska texten uppdateras den när ritningen ändras.
- Har användaren skrivit om den rör appen den inte. Då står det "Ritningen har ändrats", med valen
  **Uppdatera texten** och **Behåll min text**. Det syns också på knappen Om övningen när panelen är stängd.
- En sparad övning ändras aldrig bara för att den öppnas. Stämmer inte texten visas samma val.
- En helt egen text, som aldrig har skapats från ritningen, ger ingen varning.

Uppslag: `state.descGen` är den senast skapade texten. Skiljer den sig från `describe()` har ritningen ändrats.
Då behövs troligen inget nytt i lagringen.

## 2. Två fingrar ritar inte längre

**I dag:** en nypning med två fingrar satte ut två spelare, och med pilverktyget blev det en extra pil.

- Kommer ett andra finger ner avbryts det som pågick, och inget hamnar på planen eller i Ångra.
- En handflata som ensam nuddar skärmen kan fortfarande tolkas som ett finger. Det ingår inte.

## 3. Ångra och Gör om syns alltid

**I dag:** knapparna ligger så långt ner i verktygslistan att man måste bläddra, både på laptop och surfplatta.

- De flyttas till överkanten, bredvid Helplan/Halvplan. Resten av överkanten lämnas som den är.
- Kortkommandona fungerar som förut. I Steg för steg ska knapparna vara avstängda, som i dag.

## 4. Enklare att ändra stegens ordning

**I dag:** det går inte att skjuta in ett steg, och luckor i numreringen ger steg där inget nytt händer.

- Ny knapp, **Eget steg**, bredvid − och +. Den markerade pilen får ett eget steg. Resten av pilarna i steget
  och alla senare steg flyttas fram ett.
- Luckor stängs automatiskt när ett steg ändras.
- Gamla övningar med luckor får dem stängda när de öppnas, utan att visas som ändrade.
- Allt går att ångra i ett steg.

## 5. Byt namn på sparade övningar

**I dag:** ett nytt namn vid Spara ger en kopia, och den gamla ligger kvar.

- Ny knapp, **Byt namn**, i Mina övningar. Är namnet upptaget säger appen till och ändrar inget.
- Är övningen öppen på planen följer namnet med dit, och osparade ändringar finns kvar.
- Ett nytt namn vid Spara ger en kopia precis som i dag.

## 6. Ångra en borttagning

**I dag:** Ta bort frågar först, men går sedan inte att ångra.

- Frågan finns kvar. Efteråt visas "Övningen är borttagen" med knappen **Ångra** tills listan stängs.
- Var övningen öppen på planen återställs även kopplingen till den.

## Så görs det

- En punkt i taget, var och en sparad för sig i Git.
- Varje punkt får ett eget test. Alla tester körs efter varje ändring.
- Titta själv på resultatet i datorstorlek (1366 × 768) och surfplattestorlek (1180 × 820 och 820 × 1180).
- Lägg inte ut något i den publika appen utan att fråga.
- Tvåfingerskyddet behöver till sist provas på en riktig surfplatta.

## Ingår inte

Varning när bollen är hos fel spelare, och en städning av överkanten. De står i `IDEER-taktiktavla.md`.
