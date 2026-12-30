/* Byta namn på en sparad övning i Mina övningar. */
'use strict';
const assert = require('node:assert/strict');

module.exports = async ({ open }) => {
  const p = await open();
  const byt = async (fran, till) => {
    if (!await p.$eval('#dlg', (e) => e.open)) await p.click('#btnOpen');
    p.svar.push(till);
    await p.evaluate((namn) => [...document.querySelectorAll('.saved-item')]
      .find((r) => r.querySelector('.saved-name').textContent === namn).querySelector('[data-rename]').click(), fran);
    assert.equal(p.svar.length, 0);
  };
  const namnen = async () => (await p.sparade()).map((x) => x.name).sort();
  await p.satt('cone', 5, 5);
  await p.skriv('#name', 'Annan');
  await p.click('#btnSave');
  await p.click('#btnNew');
  await p.satt('home', 22, 10);
  await p.skriv('#name', 'Kontring');
  await p.click('#btnSave');

  /* Öppen övning med en osparad ändring: namnet följer med, ändringen finns kvar */
  await p.satt('cone', 25, 3);
  const fore = await p.ovning(), sparad = (await p.sparade()).find((x) => x.name === 'Kontring');
  await byt('Kontring', '  Snabb kontring ');
  assert.deepEqual(await namnen(), ['Annan', 'Snabb kontring']);
  assert.deepEqual((await p.sparade()).find((x) => x.name === 'Snabb kontring'), { ...sparad, name: 'Snabb kontring' });
  assert.deepEqual(await p.ovning(), { ...fore, name: 'Snabb kontring', loadedName: 'Snabb kontring' });
  assert.equal(await p.varde('#name'), 'Snabb kontring');
  assert.equal(await p.text('#saveStatus'), 'Ändrad sedan du sparade');

  /* Upptaget, tomt eller avbrutet: inget ändras. Bara stora bokstäver går bra. */
  await byt('Snabb kontring', 'ANNAN');
  assert.match(await p.text('#toast'), /finns redan/);
  await byt('Snabb kontring', ' ');
  await byt('Snabb kontring', false);
  assert.deepEqual(await namnen(), ['Annan', 'Snabb kontring']);
  await byt('Snabb kontring', 'SNABB kontring');
  assert.deepEqual(await namnen(), ['Annan', 'SNABB kontring']);

  /* En övning som inte är öppen påverkar inte planen */
  const plan = await p.ovning();
  await byt('Annan', 'Uppvärmning');
  assert.deepEqual(await p.ovning(), plan);

  /* Spara skriver över den omdöpta. Ett nytt namn vid Spara ger en kopia, som förut. */
  await p.click('#dlgClose');
  await p.click('#btnSave');
  assert.deepEqual(await namnen(), ['SNABB kontring', 'Uppvärmning']);
  await p.skriv('#name', 'Kopia');
  await p.click('#btnSave');
  assert.deepEqual(await namnen(), ['Kopia', 'SNABB kontring', 'Uppvärmning']);

  /* Ångra tillbaka till en övning som döpts om under tiden: den nya kopplingen gäller */
  await p.click('#btnNew');
  await byt('Kopia', 'Kopia 2');
  await p.click('#dlgClose');
  await p.click('#btnUndo');
  assert.equal(await p.varde('#name'), 'Kopia 2');
  assert.equal(await p.text('#saveStatus'), '✓ Sparad');
};
