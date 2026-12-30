/* Två fingrar på planen ritar ingenting. Ett finger fungerar som vanligt. */
'use strict';
const assert = require('node:assert/strict');
const { KEY_CUR } = require('./hjalp');

module.exports = async ({ open }) => {
  const p = await open();
  const cdp = await p.createCDPSession();
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const punkt = (x, y, id) => p.evaluate((x, y, id) => {
    const q = new DOMPoint(x, y).matrixTransform(document.querySelector('#world').getScreenCTM());
    return { x: q.x, y: q.y, id };
  }, x, y, id);
  /* Fingrarna som är nere just nu: [x, y] på planen */
  const rora = async (type, ...f) => cdp.send('Input.dispatchTouchEvent',
    { type, touchPoints: await Promise.all(f.map(([x, y], i) => punkt(x, y, i + 1))) });
  const nyp = async (fore) => {
    await rora('touchStart', [22, 10]);
    if (fore) await rora('touchMove', fore);
    const ett = fore || [22, 10];
    await rora('touchStart', ett, [28, 12]);
    await rora('touchMove', [ett[0] - 2, ett[1] - 2], [31, 14]);
    await rora('touchEnd', [ett[0] - 2, ett[1] - 2]);   // ett finger kvar: får inte börja rita
    await rora('touchMove', [15, 5]);
    await rora('touchEnd');
  };
  const antal = async () => (await p.ovning()).objects.length;
  const angraAv = () => p.$eval('#btnUndo', (e) => e.disabled);

  /* Tom plan: inget verktyg lämnar något efter sig, varken på planen eller i Ångra */
  for (const v of ['home', 'away', 'ball', 'cone', 'goal', 'hurdle', 'text', 'arrow-run', 'arrow-pass', 'select']) {
    await p.verktyg(v);
    await nyp();
    await new Promise((ok) => setTimeout(ok, 30));   // textfrågan skulle ha hunnit komma (och ge fel)
    assert.equal(await antal(), 0, v);
    assert.equal(await angraAv(), true, v + ': Ångra');
  }
  await p.verktyg('home');
  assert.equal(await p.varde('#label'), '1', 'numreringen har inte räknats upp');

  /* Ett finger fungerar, även direkt efter en nypning */
  const tryck = async (x, y) => { await rora('touchStart', [x, y]); await rora('touchEnd'); };
  await tryck(22, 10);
  await p.verktyg('cone');
  await tryck(10, 4);
  assert.equal(await antal(), 2);
  await p.verktyg('arrow-run');
  await rora('touchStart', [22, 10]); await rora('touchMove', [27, 14]); await rora('touchMove', [30, 15]); await rora('touchEnd');
  assert.equal(await antal(), 3);

  /* En flytt eller en pil som pågår avbryts, och Gör om finns kvar */
  await p.verktyg('cone');
  await tryck(5, 15);
  await p.click('#btnUndo');
  const fore = await p.evaluate((k) => localStorage.getItem(k), KEY_CUR);
  for (const v of ['select', 'arrow-pass', 'home']) {
    await p.verktyg(v);
    await nyp([25, 6]);
    assert.equal(await p.evaluate((k) => localStorage.getItem(k), KEY_CUR), fore, v);
    assert.equal(await p.$eval('#btnRedo', (e) => e.disabled), false, v + ': Gör om');
  }

  /* Text: ett tryck frågar när fingret släpps, dubbeltryck på en spelare ändrar etiketten */
  await p.verktyg('text');
  p.svar.push('Press');
  await tryck(8, 8);
  await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).objects.some((o) => o.text === 'Press'), {}, KEY_CUR);
  await p.verktyg('select');
  p.svar.push('7');
  await tryck(22, 10); await tryck(22, 10);
  await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).objects[0].label === '7', {}, KEY_CUR);

  /* Avbryter surfplattan själv gesten hamnar inget på planen */
  const n = await antal();
  await p.verktyg('cone');
  await rora('touchStart', [30, 4]);
  await rora('touchCancel');
  assert.equal(await antal(), n);
};
