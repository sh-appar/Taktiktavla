/* Steg för steg och uppspelning: spelare, pilar och boll är på rätt plats i varje steg. */
'use strict';
const assert = require('node:assert/strict');
const { ritaOvning, nara } = require('./hjalp');

module.exports = async ({ open, bild }) => {
  const p = await open();
  await ritaOvning(p);
  const { objects } = await p.ovning();
  const spelare = objects.filter((o) => o.type === 'player' && o.team === 'home');
  const [ett, tva, kopia] = spelare.map((o) => o.id);
  const boll = objects.find((o) => o.type === 'ball').id;
  const pilar = objects.filter((o) => o.type === 'arrow').map((o) => o.id);   // passning, dribbling, löpning, skott

  const plats = (id) => p.$eval(`#objs [data-id="${id}"]`, (e) => {
    const m = e.transform.baseVal.consolidate().matrix; return { x: m.e, y: m.f };
  });
  const syns = (id) => p.$eval(`#objs [data-id="${id}"]`, (e) => e.style.display === 'none' ? 'dold' : e.style.opacity ? 'blek' : 'syns');
  const klart = () => p.waitForFunction(() => !document.querySelector('mask'), { timeout: 5000 });   // rörelsen är slut
  const kolla = async (steg, vantat) => {
    assert.equal(await p.text('#stLabel'), steg);
    assert.deepEqual(await Promise.all([ett, tva, kopia].map(syns)), vantat.spelare, steg + ': spelarna');
    assert.deepEqual(await Promise.all(pilar.map(syns)), vantat.pilar, steg + ': pilarna');
    nara(await plats(boll), vantat.boll, vantat.inom, steg + ': bollen');
  };
  /* Bollen ligger strax utanför spelaren som har den. Efter skottet ligger den vid pilens spets. */
  const LAGEN = [
    ['Utgångsläge', { spelare: ['syns', 'syns', 'dold'], pilar: ['dold', 'dold', 'dold', 'dold'], boll: { x: 22, y: 10 }, inom: 1.1 }],
    ['Steg 1 av 3', { spelare: ['syns', 'syns', 'dold'], pilar: ['syns', 'dold', 'dold', 'dold'], boll: { x: 28, y: 5 }, inom: 1.1 }],
    ['Steg 2 av 3', { spelare: ['blek', 'blek', 'syns'], pilar: ['blek', 'syns', 'syns', 'dold'], boll: { x: 31, y: 8 }, inom: 1.1 }],
    ['Steg 3 av 3', { spelare: ['blek', 'blek', 'syns'], pilar: ['blek', 'blek', 'blek', 'syns'], boll: { x: 36.3, y: 10 }, inom: 0.3 }],
  ];

  /* Framåt och bakåt för hand */
  await p.click('#btnSteps');
  await kolla(...LAGEN[0]);
  for (const l of LAGEN.slice(1)) { await p.click('#stNext'); await klart(); await kolla(...l); }
  await bild(p, 'steg-3');
  for (const l of LAGEN.slice(0, 3).reverse()) { await p.click('#stPrev'); await kolla(...l); }

  /* Planen går inte att ändra så länge läget är på */
  await p.keyboard.down('Control'); await p.keyboard.press('z'); await p.keyboard.up('Control');
  assert.deepEqual((await p.ovning()).objects, objects);
  await p.click('#stDone');
  assert.equal(await syns(kopia), 'syns');

  /* Uppspelningen: löparen rör sig på vägen och allt slutar rätt */
  await p.click('#btnPlay');
  await p.waitForFunction(() => document.querySelector('#stLabel').textContent === 'Steg 2 av 3', { timeout: 10000 });
  await p.waitForFunction((id) => {
    const e = document.querySelector(`#objs [data-id="${id}"]`), m = e.transform.baseVal.consolidate().matrix;
    return m.e > 28.5 && m.e < 30.5;
  }, { timeout: 5000 }, kopia);
  await p.waitForFunction(() => document.querySelector('#stLabel').textContent === 'Steg 3 av 3'
    && document.querySelector('#stPlay').textContent === '▶ Spela', { timeout: 15000 });
  await kolla(...LAGEN[3]);
  await p.click('#stDone');
  assert.deepEqual((await p.ovning()).objects, objects, 'Uppspelningen ändrade övningen');
};
