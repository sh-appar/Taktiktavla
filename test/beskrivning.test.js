/* Rita en övning och få rätt beskrivning av den. */
'use strict';
const assert = require('node:assert/strict');
const { ritaOvning } = require('./hjalp');

module.exports = async ({ open, bild }) => {
  const p = await open();
  await ritaOvning(p);
  await p.click('#btnDesc');
  assert.equal(await p.varde('#descText'), [
    'Uppställning',
    'Spelform: 2 mot 1.',
    'Medspelare: spelare 1 centralt i mittzonen (startar med bollen) och spelare 2 på vänsterkanten i anfallszonen.',
    'Motståndare: motståndare 1 centralt i mittzonen.',
    'Redskap: 1 kon.',
    '',
    'Genomförande',
    'Steg 1: Spelare 1 passar till spelare 2.',
    'Steg 2: Spelare 2 driver bollen till ytan framför mål, samtidigt som spelare 1 löper till högerkanten i anfallszonen.',
    'Steg 3: Spelare 2 skjuter mot mål från ytan framför mål.',
  ].join('\n'));
  await bild(p, 'beskrivning');

  /* En egen text skrivs inte över utan att appen frågar */
  await p.skriv('#descText', 'Min egen text');
  p.svar.push(false);
  await p.click('#btnDescGen');
  assert.equal(await p.varde('#descText'), 'Min egen text');
  assert.equal(p.svar.length, 0, 'Appen frågade inte innan den ersatte texten');

  /* Passningen går till den spelare pilen sitter fast i, även om en motståndare står närmare spetsen */
  const q = await open();
  await q.satt('home', 22, 10);
  await q.satt('home', 28, 5);
  await q.satt('away', 27, 5.9);
  await q.dra('arrow-pass', 22, 10, 28, 5);
  assert.equal((await q.ovning()).objects.length, 4);
  await q.click('#btnDesc');
  assert.match(await q.varde('#descText'), /Steg 1: Spelare 1 passar till spelare 2\./);
};
