/* Exportera PNG: en riktig bild med hela övningen, namnet och texterna. */
'use strict';
const assert = require('node:assert/strict');
const { ritaOvning } = require('./hjalp');

module.exports = async ({ open }) => {
  const p = await open();
  await ritaOvning(p);

  /* Exporterar och läser bilden: storlek, och färgen på några ställen (i meter på planen) */
  const exportera = async (titel) => {
    await p.click('#btnPng');
    await p.waitForFunction(() => window.filer.length, { timeout: 15000 });
    return p.evaluate(async (titel) => {
      const f = window.filer.shift(), b = await createImageBitmap(f.blob);
      const c = document.createElement('canvas'); c.width = b.width; c.height = b.height;
      const g = c.getContext('2d'); g.drawImage(b, 0, 0);
      const farg = (x, y) => [...g.getImageData(Math.round((x + 1.2) * 2400 / 42.4), Math.round((y + 1.2) * 2400 / 42.4) + titel, 1, 1).data].slice(0, 3);
      const svart = (y, h) => { const d = g.getImageData(0, y, b.width, h).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 90 && d[i + 1] < 90 && d[i + 2] < 90) n++; return n; };
      return { namn: f.namn, typ: f.blob.type, bredd: b.width, hojd: b.height,
        spelare: [farg(21.6, 10), farg(28, 5.4), farg(31, 8.4)], kon: farg(10, 4.1),
        namntext: titel ? svart(0, titel) : 0, texter: b.height > 1268 + titel ? svart(1268 + titel + 40, b.height - 1308 - titel) : 0 };
    }, titel);
  };
  const BLA = [31, 111, 235], ORANGE = [255, 122, 0];
  const planen = (b) => { for (const f of b.spelare) assert.deepEqual(f, BLA, 'En medspelare saknas i bilden'); assert.deepEqual(b.kon, ORANGE, 'Konan saknas i bilden'); };

  const utan = await exportera(0);
  assert.deepEqual([utan.namn, utan.typ, utan.bredd, utan.hojd], ['innebandy-ovning.png', 'image/png', 2400, 1268]);
  planen(utan);

  await p.skriv('#name', 'Kontring');
  await p.click('#btnDesc');
  await p.skriv('#purposeText', 'Snabba omställningar');
  /* Även från Steg för steg ska hela övningen vara med */
  await p.click('#btnSteps');
  const med = await exportera(150);
  assert.equal(med.namn, 'Kontring.png');
  assert.ok(med.namntext > 500, 'Namnet saknas i bilden');
  assert.ok(med.texter > 5000, 'Texterna saknas i bilden');
  planen(med);
};
