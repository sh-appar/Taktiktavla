/* Övningar, säkerhetskopior och påbörjat arbete från äldre versioner av appen går att öppna.
 * Filerna i gamla/ är skapade med appen som den såg ut det datumet. Ändra dem aldrig.
 * Ändras lagringen i appen: skapa en ny fil med den nya versionen och låt de gamla vara kvar. */
'use strict';
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { utanId, KEY_SAVED, KEY_CUR } = require('./hjalp');

const GAMLA = path.join(__dirname, 'gamla');

module.exports = async ({ open }) => {
  const filer = fs.readdirSync(GAMLA).sort();
  assert.ok(filer.length >= 3, 'Testfilerna i gamla/ saknas');
  for (const namn of filer) {
    const gammal = JSON.parse(fs.readFileSync(path.join(GAMLA, namn), 'utf8'));
    const facit = gammal.sparade[0];

    /* Allt som fanns i den gamla övningen ska finnas kvar, på samma plats */
    const kontroll = (o, hur) => {
      const vad = `${namn}, ${hur}`;
      const nu = utanId(o.objects), da = utanId(facit.objects);
      assert.equal(nu.length, da.length, vad + ': antal objekt');
      da.forEach((d, i) => {
        if (d.type === 'player' && d.label === 'C') d.pos = true;   // positioner märktes inte ut i det äldsta formatet
        assert.deepEqual(nu[i], d, vad);
      });
      for (const k of ['name', 'view', 'rot', 'desc']) assert.equal(o[k], facit[k], `${vad}: ${k}`);
      for (const k of ['purpose', 'points']) assert.equal(o[k], facit[k] || '', `${vad}: ${k}`);
    };
    const beskrivning = async (p, hur) => {
      if (await p.$eval('#descPanel', (e) => e.hidden)) await p.click('#btnDesc');
      await p.click('#btnDescGen');
      assert.equal(await p.varde('#descText'), facit.desc, `${namn}, ${hur}: beskrivningen från ritningen`);
    };

    /* Från Mina övningar */
    let p = await open({ [KEY_SAVED]: JSON.stringify(gammal.sparade) });
    await p.oppna(facit.name);
    kontroll(await p.ovning(), 'Mina övningar');
    assert.equal(await p.text('#saveStatus'), '✓ Sparad', namn);
    await beskrivning(p, 'Mina övningar');

    /* Från en säkerhetskopia */
    p = await open();
    assert.equal(await p.importera(JSON.stringify(gammal.fil)), '1 ny övning', namn);
    await p.oppna(facit.name);
    kontroll(await p.ovning(), 'säkerhetskopia');
    await beskrivning(p, 'säkerhetskopia');

    /* Övningen som låg på planen när appen uppdaterades */
    p = await open({ [KEY_SAVED]: JSON.stringify(gammal.sparade), [KEY_CUR]: JSON.stringify(gammal.aktuell) });
    kontroll(await p.ovning(), 'övningen på planen');
    assert.equal(await p.text('#saveStatus'), '✓ Sparad', namn);
    await p.click('#btnSteps');
    assert.equal(await p.text('#stLabel'), 'Utgångsläge', namn);
  }
};
