# Taktiktavla för innebandy

App där en ledare ritar och sparar innebandyövningar: spelare, boll, mål, hinder, löpningar,
passningar och skott. Övningen kan spelas upp steg för steg och exporteras som bild.
Används på dator och surfplatta. Appen är utlagd på https://sh-appar.github.io/Taktiktavla/ och koden är offentlig.

## Uppbyggnad
- Hela appen är en enda fil, `index.html`, utan paket eller installation. Behåll det så.
  `package.json` och `puppeteer-core` är bara för testerna.
- Koden är indelad med rubriker. Sök på till exempel `=== Objekt` i stället för att läsa hela filen.
- Mått är i meter. Planen är 40 × 20 m.
- `IDEER-taktiktavla.md`: önskemål som inte är byggda. Lägg nya idéer där. Bygg dem först när användaren har bett om det. Ta bort det som är byggt.

## Regler
- Övningarna finns bara i webbläsaren. Äldre sparade övningar och säkerhetskopior måste alltid gå
  att öppna. Byt inte namn på lagringsnycklarna (`innebandy-taktik-…`).
- Varje ändring av planen ska gå att ångra.
- Nya funktioner ska fungera även i Steg för steg, uppspelningen, beskrivningen och bildexporten.
- Texterna i appen är på svenska.

## Testa
- `npm test` kör alla tester i en osynlig webbläsare med tom profil. `node test/kor.js angra` kör bara ett. Saknas
  `node_modules`: kör `npm install`.
- Kör alla tester efter varje ändring i `index.html` och före uppladdning. Nya funktioner får egna tester i `test/`.
- Misslyckas ett test: ta reda på varför. Ändra testet bara om appen ska bete sig annorlunda.
- `test/gamla/` är övningar sparade med äldre versioner av appen. Ändra dem aldrig. Ändras lagringen: lägg till en ny fil.
- Testerna ser inte om något är fult eller krångligt. Titta också själv på det som ändrats.
- Testa inte i användarens egen webbläsare, där de riktiga övningarna finns.

## Publicera
- Att skicka upp till GitHub uppdaterar den publika appen. Fråga alltid först.
- Allt i projektet blir offentligt vid uppladdning, även versionsbeskrivningarna. Skriv inga namn på personer eller lag,
  och lägg inte in användarens egna övningar eller säkerhetskopior utan att fråga.
- Flytta eller döp inte om `index.html`, då slutar adressen att fungera.
