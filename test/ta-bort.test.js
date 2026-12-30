/* Ta bort en övning i Mina övningar och ångra det. */
'use strict';
const assert = require('node:assert/strict');

module.exports = async ({ open }) => {
  const p = await open();
  const taBort = async (namn, svar = true) => {
    if (!await p.$eval('#dlg', (e) => e.open)) await p.click('#btnOpen');
    p.svar.push(svar);
    await p.evaluate((namn) => [...document.querySelectorAll('.saved-item')]
      .find((r) => r.querySelector('.saved-name').textContent === namn).querySelector('[data-del]').click(), namn);
    assert.equal(p.svar.length, 0, 'appen frågar först');
  };
  const syns = () => p.$eval('#removedNote', (e) => !e.hidden);
  for (const [i, namn] of ['Ett', 'Två', 'Tre'].entries()) {
    await p.click('#btnNew');
    await p.satt('cone', 5 + i, 5);
    await p.skriv('#name', namn);
    await p.click('#btnSave');
  }
  const alla = await p.sparade();

  /* Nej tar inte bort något */
  await taBort('Två', false);
  assert.deepEqual(await p.sparade(), alla);
  assert.equal(await syns(), false);

  /* En öppen övning med osparad ändring: kopplingen och ändringen kommer tillbaka */
  await p.click('#dlgClose');
  await p.satt('cone', 25, 3);
  const plan = await p.ovning();
  await taBort('Tre');
  assert.equal((await p.sparade()).length, 2);
  assert.match(await p.text('#removedText'), /Övningen är borttagen/);
  assert.equal((await p.ovning()).loadedName, null);
  assert.equal((await p.ovning()).objects.length, 2, 'planen är kvar');
  await p.click('#btnUndoRemove');
  assert.deepEqual(await p.sparade(), alla);
  assert.deepEqual(await p.ovning(), plan);
  assert.equal(await p.text('#saveStatus'), 'Ändrad sedan du sparade');
  assert.equal(await syns(), false);

  /* Flera borttagna, även alla: de kommer tillbaka en i taget */
  for (const namn of ['Ett', 'Två', 'Tre']) await taBort(namn);
  assert.deepEqual(await p.sparade(), []);
  for (let i = 0; i < 3; i++) await p.click('#btnUndoRemove');
  assert.deepEqual(await p.sparade(), alla);
  assert.deepEqual(await p.ovning(), plan);

  /* Har namnet blivit upptaget skrivs inget över */
  await taBort('Ett');
  p.svar.push('Ett');
  await p.evaluate(() => [...document.querySelectorAll('.saved-item')]
    .find((r) => r.querySelector('.saved-name').textContent === 'Två').querySelector('[data-rename]').click());
  await p.click('#btnUndoRemove');
  assert.deepEqual((await p.sparade()).map((x) => x.name).sort(), ['Ett', 'Ett (2)', 'Tre']);

  /* När listan stängs går det inte längre att ångra */
  await taBort('Tre');
  await p.keyboard.press('Escape');
  await p.click('#btnOpen');
  assert.equal(await syns(), false);
  assert.equal((await p.sparade()).length, 2);

  /* Ångra på planen kopplar inte till en övning som är borttagen */
  await p.click('#dlgClose');
  p.svar.push(true);   // Tre togs bort medan den låg på planen, så den är osparad
  await p.oppna('Ett');
  await p.click('#btnNew');
  await taBort('Ett');
  await p.click('#dlgClose');
  await p.click('#btnUndo');
  assert.equal(await p.varde('#name'), 'Ett');
  assert.equal(await p.text('#saveStatus'), 'Ny övning – inte sparad');
};
