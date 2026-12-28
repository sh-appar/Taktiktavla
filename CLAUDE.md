# Taktiktavla för innebandy

App där en ledare ritar och sparar innebandyövningar: spelare, boll, mål, hinder, löpningar,
passningar och skott. Övningen kan spelas upp steg för steg och exporteras som bild.
Används på dator och surfplatta. Den är inte utlagd på nätet (2026-12-20).

## Uppbyggnad
- Hela appen är en enda fil, `index.html`, utan paket eller installation. Behåll det så.
- Koden är indelad med rubriker som `/* ===== Objekt ===== */`. Sök på dem i stället för att läsa hela filen.
- Mått är i meter. Planen är 40 × 20 m.

## Regler
- Övningarna finns bara i webbläsaren. Äldre sparade övningar och säkerhetskopior måste alltid gå
  att öppna. Byt inte namn på lagringsnycklarna (`innebandy-taktik-…`).
- Varje ändring av planen ska gå att ångra.
- Nya funktioner ska fungera även i Steg för steg, uppspelningen, beskrivningen och bildexporten.
- Texterna i appen är på svenska.

## Testa
- Det finns inga automatiska tester. Öppna `index.html` i webbläsaren och prova det som ändrats.
- Prova alltid också: rita en löpning och en passning, ångra, spara, öppna igen och spela upp.
- Testa inte i användarens egen webbläsare, där de riktiga övningarna finns.
