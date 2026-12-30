/* Varje ändring går att ångra och göra om, även Rensa, Ny övning och Öppna. */
'use strict';
const assert = require('node:assert/strict');
const { STEG } = require('./hjalp');

module.exports = async ({ open }) => {
  const p = await open();
  const lagen = [(await p.ovning()).objects];
  const gor = async (f) => { await f(p); lagen.push((await p.ovning()).objects); };
  for (const s of STEG) await gor(s);
  await gor(() => p.dra('select', 10, 4, 13, 6));   // flytta konan
  await gor(() => p.click('#btnDup'));
  await gor(() => p.click('#btnDelete'));

  /* Hela vägen tillbaka och hela vägen fram, ett steg i taget */
  for (let i = lagen.length - 2; i >= 0; i--) {
    await p.click('#btnUndo');
    assert.deepEqual((await p.ovning()).objects, lagen[i], 'Ångra till läge ' + i);
  }
  for (let i = 1; i < lagen.length; i++) {
    await p.click('#btnRedo');
    assert.deepEqual((await p.ovning()).objects, lagen[i], 'Gör om till läge ' + i);
  }

  /* Rensa, Ny övning och Öppna byter ut allt. Ångra ska ta tillbaka även namn och texter. */
  await p.skriv('#name', 'Kontring');
  await p.skriv('#purposeText', 'Snabba omställningar');
  await p.skriv('#pointsText', 'Huvudet uppe');
  await p.click('#btnSave');
  const fore = await p.ovning();
  const tillbaka = async (vad) => {
    assert.notDeepEqual((await p.ovning()).objects, fore.objects, vad + ' gjorde ingenting');
    await p.click('#btnUndo');
    assert.deepEqual(await p.ovning(), fore, 'Ångra efter ' + vad);
    assert.equal(await p.varde('#name'), 'Kontring', vad);
    assert.equal(await p.varde('#purposeText'), 'Snabba omställningar', vad);
    assert.equal(await p.text('#saveStatus'), '✓ Sparad', vad);
  };
  p.svar.push(true);
  await p.click('#btnClear');
  await tillbaka('Rensa');
  await p.click('#btnNew');
  await tillbaka('Ny övning');

  await p.click('#btnNew');
  await p.satt('cone', 5, 5);
  await p.skriv('#name', 'Annan');
  await p.click('#btnSave');
  await p.oppna('Kontring');
  await p.oppna('Annan');
  await tillbaka('Öppna');
};
