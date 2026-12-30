/* Spara, öppna igen, säkerhetskopiera och läsa in: samma övning kommer tillbaka. */
'use strict';
const assert = require('node:assert/strict');
const { ritaOvning, utanId } = require('./hjalp');

module.exports = async ({ open }) => {
  const p = await open();
  await ritaOvning(p);
  await p.click('#viewHalf');
  await p.click('#rotR');
  await p.click('#btnDesc');
  await p.skriv('#purposeText', 'Snabba omställningar');
  await p.skriv('#pointsText', 'Huvudet uppe\nAvsluta snabbt');
  await p.skriv('#name', 'Kontring');
  assert.equal(await p.text('#saveStatus'), 'Ny övning – inte sparad');
  await p.click('#btnSave');
  assert.equal(await p.text('#saveStatus'), '✓ Sparad');
  const facit = await p.ovning();
  assert.equal(facit.objects.length, 10);
  assert.equal(facit.rot, 90);

  /* Öppna igen efter Ny övning, och efter att sidan har stängts */
  await p.click('#btnNew');
  assert.equal((await p.ovning()).objects.length, 0);
  await p.oppna('Kontring');
  assert.deepEqual(await p.ovning(), facit);
  await p.reload();
  assert.deepEqual(await p.ovning(), facit);
  assert.equal(await p.text('#saveStatus'), '✓ Sparad');
  assert.equal(await p.varde('#purposeText'), 'Snabba omställningar');

  /* En ändring märks, och går att spara över */
  await p.satt('cone', 25, 3);
  assert.equal(await p.text('#saveStatus'), 'Ändrad sedan du sparade');
  await p.click('#btnSave');
  assert.equal((await p.sparade()).length, 1);
  assert.equal((await p.sparade())[0].objects.length, 11);

  /* En annan övning med samma namn skriver inte över utan att fråga */
  await p.click('#btnNew');
  await p.satt('cone', 30, 3);
  await p.skriv('#name', 'Kontring');
  p.svar.push(false);
  await p.click('#btnSave');
  assert.equal(p.svar.length, 0, 'Appen frågade inte innan den skrev över');
  assert.equal((await p.sparade())[0].objects.length, 11);

  /* Säkerhetskopian går att läsa in i en tom webbläsare, och bara en gång */
  await p.click('#btnOpen');
  await p.click('#btnExportAll');
  const fil = await p.fil();
  assert.match(fil.namn, /^innebandy-sakerhetskopia-\d{4}-\d\d-\d\d-\d{4}\.json$/);
  const q = await open();
  assert.equal(await q.importera(fil.text), '1 ny övning');
  const [a] = await p.sparade(), [b] = await q.sparade();
  assert.deepEqual(utanId(b.objects), utanId(a.objects));
  for (const k of ['name', 'view', 'rot', 'desc', 'purpose', 'points']) assert.equal(b[k], a[k], k);
  assert.match(await q.importera(fil.text), /Inga nya övningar/);
  assert.equal((await q.sparade()).length, 1);
  assert.match(await q.importera('trasig fil'), /gick inte att läsa/);
};
