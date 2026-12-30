/* Ångra och Gör om syns utan att man bläddrar, på dator och surfplatta. */
'use strict';
const assert = require('node:assert/strict');

module.exports = async ({ open }) => {
  const p = await open();
  await p.satt('cone', 25, 4);
  for (const [width, height] of [[1366, 768], [1180, 820], [820, 1180]]) {
    await p.setViewport({ width, height });
    for (const vy of ['#viewFull', '#viewHalf']) {
      await p.click(vy);
      for (const q of ['#btnUndo', '#btnRedo']) {
        const syns = await p.$eval(q, (e) => {
          const r = e.getBoundingClientRect();
          return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
            && e.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2));
        });
        assert.ok(syns, `${q} syns inte i ${width} × ${height}, ${vy}`);
      }
    }
  }

  /* Avstängda i Steg för steg, och tillbaka efteråt. Kortkommandona fungerar. */
  const av = () => p.$$eval('#btnUndo, #btnRedo', (l) => l.map((e) => e.disabled));
  await p.dra('arrow-run', 22, 10, 30, 15);
  await p.satt('cone', 28, 4);
  await p.click('#btnUndo');
  assert.deepEqual(await av(), [false, false]);
  await p.click('#btnSteps');
  assert.deepEqual(await av(), [true, true]);
  await p.click('#stDone');
  assert.deepEqual(await av(), [false, false]);
  const tryck = async (k) => { await p.keyboard.down('Control'); await p.keyboard.press(k); await p.keyboard.up('Control'); };
  await tryck('y');
  assert.equal((await p.ovning()).objects.length, 3);
  await tryck('z');
  assert.equal((await p.ovning()).objects.length, 2);
};
