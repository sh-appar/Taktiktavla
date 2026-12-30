/* Stegens ordning: skjuta in ett steg, luckor stängs, och äldre övningar med luckor. */
'use strict';
const assert = require('node:assert/strict');
const { KEY_SAVED, KEY_CUR } = require('./hjalp');

module.exports = async ({ open }) => {
  const p = await open();
  const steg = async () => (await p.ovning()).objects.filter((o) => o.type === 'arrow').map((o) => o.step);
  const av = (q) => p.$eval(q, (e) => e.disabled);
  const Y = [3, 7, 11, 15];
  const markera = async (i) => { await p.verktyg('select'); await p.dra('select', 22, Y[i] - 1, 32, Y[i] + 1); };
  for (const y of Y) await p.dra('arrow-run', 23, y, 31, y);
  assert.deepEqual(await steg(), [1, 2, 3, 4]);
  assert.equal(await av('#stepUp'), true, 'ensam sist: finns inget senare');
  assert.equal(await av('#stepOwn'), true, 'har redan ett eget steg');

  /* Pil 3 till steg 2: luckan efter den stängs, i samma ångra-steg */
  await markera(2);
  await p.click('#stepDown');
  assert.deepEqual(await steg(), [1, 2, 2, 3]);
  await p.click('#btnUndo');
  assert.deepEqual(await steg(), [1, 2, 3, 4]);
  await p.click('#btnRedo');

  /* Eget steg: den markerade pilen först, resten av steget och de senare flyttas fram */
  await markera(2);
  await p.click('#stepOwn');
  assert.deepEqual(await steg(), [1, 3, 2, 4]);
  assert.equal(await p.text('#stepVal'), '2');
  assert.equal(await av('#stepOwn'), true);
  await p.click('#btnUndo');
  assert.deepEqual(await steg(), [1, 2, 2, 3]);
  await p.click('#btnRedo');

  /* + och siffertangent lämnar inga luckor. Händer inget läggs inget i Ångra. */
  await markera(0);
  await p.click('#stepUp');
  assert.deepEqual(await steg(), [1, 2, 1, 3]);
  await p.click('#stepUp');
  assert.deepEqual(await steg(), [2, 2, 1, 3]);
  await p.keyboard.press('9');
  assert.deepEqual(await steg(), [4, 2, 1, 3]);
  await p.keyboard.press('9');
  assert.deepEqual(await steg(), [4, 2, 1, 3]);
  await p.click('#btnUndo');
  assert.deepEqual(await steg(), [2, 2, 1, 3]);
  await p.click('#btnRedo');

  /* Uppspelningen har lika många steg som pilarna */
  await p.click('#btnSteps');
  await p.click('#stNext');
  assert.equal(await p.text('#stLabel'), 'Steg 1 av 4');
  await p.click('#stDone');

  /* En äldre övning med luckor, som automatisk och som omskriven text */
  await p.click('#btnDesc');
  await p.skriv('#name', 'Luckor');
  await p.click('#btnSave');
  const glesa = (x) => {
    const y = JSON.parse(JSON.stringify(x)), nr = [0, 1, 4, 5, 9];
    for (const o of y.objects) if (o.type === 'arrow') o.step = nr[o.step];
    for (const k of ['desc', 'descGen']) y[k] = y[k].replace(/^Steg (\d):/gm, (m, n) => `Steg ${nr[n]}:`);
    return y;
  };
  const [bra] = await p.sparade(), gles = glesa(bra);
  assert.match(gles.desc, /Steg 9:/);
  for (const egen of ['', '\nEgen rad.']) {
    const x = { ...gles, desc: gles.desc + egen };
    const kontroll = async (q, hur) => {
      const o = await q.ovning();
      assert.deepEqual(o.objects.filter((a) => a.type === 'arrow').map((a) => a.step), [4, 2, 1, 3], hur);
      assert.equal(o.desc, bra.desc + egen, hur);
      assert.equal(await q.text('#saveStatus'), '✓ Sparad', hur);
      assert.equal(await q.$eval('#btnDesc', (e) => e.classList.contains('has-dot')), false, hur);
    };
    const q = await open({ [KEY_SAVED]: JSON.stringify([x]) });
    await q.oppna('Luckor');
    await kontroll(q, 'öppnad');
    assert.deepEqual(await q.sparade(), [x], 'den sparade övningen är orörd');

    /* Samma övning låg på planen när appen uppdaterades */
    const sig = JSON.stringify({ objects: x.objects, view: x.view, rot: x.rot, desc: x.desc },
      (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v);
    for (const savedSig of [sig, null]) {
      const r = await open({ [KEY_SAVED]: JSON.stringify([x]), [KEY_CUR]: JSON.stringify({ ...x, loadedName: 'Luckor', savedSig }) });
      await kontroll(r, 'på planen, fingeravtryck ' + !!savedSig);
    }
  }
};
