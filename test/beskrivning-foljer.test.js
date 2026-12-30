/* Beskrivningen följer ritningen, men en text man skrivit själv rörs aldrig utan att man valt det. */
'use strict';
const assert = require('node:assert/strict');
const { ritaOvning, KEY_SAVED } = require('./hjalp');

module.exports = async ({ open, bild }) => {
  const p = await open();
  const varnar = () => p.$eval('#descChanged', (e) => !e.hidden);
  const prick = () => p.$eval('#btnDesc', (e) => e.classList.contains('has-dot'));
  await ritaOvning(p);
  await p.click('#btnDesc');
  const auto = await p.varde('#descText');

  /* Orörd text följer med, även när panelen är stängd, och tillbaka med Ångra */
  await p.click('#descClose');
  await p.satt('cone', 12, 4);
  assert.equal((await p.ovning()).desc, auto.replace('1 kon.', '2 konor.'));
  assert.equal(await p.varde('#descText'), (await p.ovning()).desc);
  assert.equal(await prick(), false);
  await p.click('#btnUndo');
  assert.equal(await p.varde('#descText'), auto);

  /* Raderas allt försvinner texten. Den kommer tillbaka med Ångra. */
  await p.verktyg('select');
  await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control');
  await p.keyboard.press('Delete');
  assert.equal(await p.varde('#descText'), '');
  await p.click('#btnUndo');
  assert.equal(await p.varde('#descText'), auto);

  /* Omskriven text rörs inte. Appen säger till, i panelen och på knappen. */
  await p.click('#btnDesc');
  const egen = auto + '\nTänk på farten.';
  await p.skriv('#descText', egen);
  assert.equal(await varnar(), false);
  await p.satt('cone', 12, 4);
  assert.equal(await p.varde('#descText'), egen);
  assert.equal(await varnar(), true);
  await bild(p, 'ritningen-har-andrats');
  assert.equal(await prick(), false, 'pricken syns bara när panelen är stängd');
  await p.click('#descClose');
  assert.equal(await prick(), true);
  await p.click('#btnUndo');
  assert.equal(await prick(), false, 'ritningen är tillbaka och stämmer med texten');
  await p.click('#btnRedo');

  /* Uppdatera texten går att ångra och göra om */
  await p.click('#btnDesc');
  await p.click('#btnDescUpdate');
  const ny = auto.replace('1 kon.', '2 konor.');
  assert.equal(await p.varde('#descText'), ny);
  assert.equal(await varnar(), false);
  await p.click('#btnUndo');
  assert.equal(await p.varde('#descText'), egen);
  assert.equal(await varnar(), true);
  await p.click('#btnRedo');
  assert.equal(await p.varde('#descText'), ny);
  await p.click('#btnUndo');

  /* Behåll min text gäller tills ritningen ändras igen */
  await p.click('#btnDescKeep');
  assert.equal(await p.varde('#descText'), egen);
  assert.equal(await varnar(), false);
  await p.satt('cone', 14, 4);
  assert.equal(await varnar(), true);
  await p.click('#btnUndo');

  /* En egen text som aldrig skapats från ritningen ger ingen varning */
  const q = await open();
  await q.click('#btnDesc');
  await q.skriv('#descText', 'Helt egen text');
  await q.satt('home', 20, 10);
  assert.equal(await q.varde('#descText'), 'Helt egen text');
  assert.equal(await q.$eval('#descChanged', (e) => e.hidden), true);

  /* En sparad övning med gammal text ändras inte när den öppnas, men valet visas */
  await p.skriv('#name', 'Kontring');
  await p.click('#btnSave');
  const [x] = await p.sparade();
  x.desc = x.descGen = 'Gammal text';
  const r = await open({ [KEY_SAVED]: JSON.stringify([x]) });
  await r.oppna('Kontring');
  assert.equal(await r.text('#saveStatus'), '✓ Sparad');
  assert.equal(await r.varde('#descText'), 'Gammal text');
  assert.equal(await r.$eval('#btnDesc', (e) => e.classList.contains('has-dot')), true);
  assert.deepEqual(await r.sparade(), [x]);
  await r.reload();
  assert.equal(await r.varde('#descText'), 'Gammal text');
  /* Valet att behålla texten ligger kvar nästa gång övningen öppnas */
  await r.click('#btnDesc');
  await r.click('#btnDescKeep');
  assert.equal(await r.text('#saveStatus'), '✓ Sparad');
  await r.click('#btnNew');
  await r.oppna('Kontring');
  assert.equal(await r.varde('#descText'), 'Gammal text');
  assert.equal(await r.$eval('#descChanged', (e) => e.hidden), true);
};
