/* Hjälp för testerna: startar appen i en osynlig webbläsare med en egen, tom profil.
 * Användarens egen webbläsare och övningar berörs aldrig. Används av kor.js. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer-core');

/* APP_FIL gör att en annan version av appen kan testas, till exempel en gammal. */
const APP = process.env.APP_FIL || path.join(__dirname, '..', 'index.html');
const BILDER = path.join(__dirname, 'bilder');
const KEY_SAVED = 'innebandy-taktik-sparade-v1', KEY_CUR = 'innebandy-taktik-aktuell-v1';

/* Den Chrome eller Edge som redan finns på datorn. CHROME_PATH går före om den är satt. */
function browserPath() {
  const env = process.env;
  const found = [
    env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((p) => p && fs.existsSync(p));
  if (!found) throw new Error('Hittar ingen Chrome eller Edge. Sätt CHROME_PATH till sökvägen.');
  return found;
}

async function start() {
  const server = http.createServer((req, res) => {
    if (req.url !== '/') { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(APP));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await puppeteer.launch({ executablePath: browserPath(), headless: true });
  let pages = [], contexts = [];

  /* Öppnar appen. lagring = { nyckel: text } som ska finnas i webbläsaren från början. */
  async function open(lagring = {}) {
    const context = await browser.createBrowserContext();
    contexts.push(context);
    const p = await context.newPage();
    pages.push(p);
    p.fel = [];
    p.svar = [];   // svar på kommande frågerutor: true, false eller en text
    p.on('pageerror', (e) => p.fel.push(e.message));
    p.on('dialog', async (d) => {
      const s = p.svar.shift();
      if (s === undefined) p.fel.push('Oväntad fråga: ' + d.message());
      if (s === false || s === undefined) await d.dismiss(); else await d.accept(s === true ? undefined : s);
    });
    await p.setViewport({ width: 1500, height: 900 });
    await p.evaluateOnNewDocument((lagring) => {
      if (!sessionStorage.getItem('klar')) {   // bara första gången, inte vid omladdning
        for (const k in lagring) localStorage.setItem(k, lagring[k]);
        sessionStorage.setItem('klar', '1');
      }
      /* Filer som appen laddar ner fångas här i stället för att hamna på datorn. */
      window.filer = [];
      const blobs = new Map(), make = URL.createObjectURL.bind(URL), click = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = (b) => { const u = make(b); blobs.set(u, b); return u; };
      HTMLAnchorElement.prototype.click = function () {
        if (this.download) window.filer.push({ namn: this.download, blob: blobs.get(this.href) }); else click.call(this);
      };
    }, lagring);
    await p.goto(url);

    /* Planens meter till punkter på skärmen */
    const skarm = (x, y) => p.evaluate((x, y) => {
      const m = document.querySelector('#world').getScreenCTM();
      const q = new DOMPoint(x, y).matrixTransform(m);
      return [q.x, q.y];
    }, x, y);
    p.verktyg = (v) => p.click(`[data-tool="${v}"]`);
    p.satt = async (v, x, y) => { await p.verktyg(v); await p.mouse.click(...await skarm(x, y)); };
    p.dra = async (v, x1, y1, x2, y2) => {
      await p.verktyg(v);
      await p.mouse.move(...await skarm(x1, y1));
      await p.mouse.down();
      await p.mouse.move(...await skarm(x2, y2), { steps: 6 });
      await p.mouse.up();
    };
    p.skriv = (q, text) => p.$eval(q, (e, t) => { e.value = t; e.dispatchEvent(new Event('input', { bubbles: true })); }, text);
    p.text = (q) => p.$eval(q, (e) => e.textContent);
    p.varde = (q) => p.$eval(q, (e) => e.value);
    p.lagrat = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
    p.ovning = () => p.lagrat(KEY_CUR);      // övningen på planen
    p.sparade = () => p.lagrat(KEY_SAVED);   // Mina övningar
    p.oppna = async (namn) => {
      await p.click('#btnOpen');
      await p.evaluate((namn) => {
        const rad = [...document.querySelectorAll('.saved-item')].find((r) => r.querySelector('.saved-name').textContent === namn);
        if (!rad) throw new Error('Övningen finns inte i listan: ' + namn);
        rad.querySelector('button.primary').click();
      }, namn);
    };
    /* Nästa nedladdade fil: { namn, typ, text } */
    p.fil = async () => {
      await p.waitForFunction(() => window.filer.length, { timeout: 15000 });
      return p.evaluate(async () => { const f = window.filer.shift(); return { namn: f.namn, typ: f.blob.type, text: await f.blob.text() }; });
    };
    p.importera = async (text) => {
      await p.click('#btnOpen');
      await p.evaluate((text) => {
        const d = new DataTransfer(), i = document.querySelector('#importFile');
        d.items.add(new File([text], 'kopia.json', { type: 'application/json' }));
        i.files = d.files; i.dispatchEvent(new Event('change'));
      }, text);
      await p.waitForFunction(() => document.querySelector('#toast').classList.contains('show'));
      await p.click('#dlgClose');
      return p.text('#toast');
    };
    return p;
  }

  /* Skärmbild till test/bilder, för att titta på efteråt. Mappen sparas inte i Git. */
  async function bild(p, namn) {
    fs.mkdirSync(BILDER, { recursive: true });
    await p.screenshot({ path: path.join(BILDER, namn + '.png') });
  }

  /* Fel i sidans kod gör att testet misslyckas, även om inget annat märktes. */
  async function finish() {
    const fel = pages.flatMap((p) => p.fel);
    const stangs = contexts;
    pages = []; contexts = [];
    for (const c of stangs) await c.close();
    if (fel.length) throw new Error('Fel i sidan: ' + fel.join(' | '));
  }
  async function close() { await browser.close(); server.close(); }

  return { open, bild, finish, close };
}

/* Den påhittade övning som de flesta tester använder. En funktion per steg, så att
 * ångratestet kan gå fram och tillbaka mellan dem. */
const STEG = [
  (p) => p.satt('home', 22, 10),                                      // spelare 1
  (p) => p.satt('home', 28, 5),                                       // spelare 2
  (p) => p.satt('away', 26, 12),                                      // motståndare 1
  (p) => p.satt('ball', 22, 10),                                      // bollen hos spelare 1
  (p) => p.dra('arrow-pass', 22, 10, 28, 5),                          // steg 1: 1 passar 2
  (p) => p.dra('arrow-dribble', 28, 5, 31, 8),                        // steg 2: 2 driver bollen
  (p) => p.satt('home', 31, 8),                                       //         kopia av 2 vid spetsen
  (p) => p.dra('arrow-run', 22, 10, 30, 15),                          // steg 3: 1 löper …
  (p) => p.click('#stepDown'),                                        //         … flyttas till steg 2
  (p) => p.dra('arrow-shot', 31, 8, 36.3, 10),                        // steg 3: 2 skjuter
  (p) => p.satt('cone', 10, 4),
];
async function ritaOvning(p) { for (const s of STEG) await s(p); }

/* Objekten utan id:n, avrundade, för att jämföra innehållet efter export och import. */
function utanId(objects) {
  const nr = new Map(objects.map((o, i) => [o.id, i]));
  return objects.map((o) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id')
    .map(([k, v]) => [k, ['a1', 'a2', 'hold'].includes(k) ? nr.get(v) : typeof v === 'number' ? Math.round(v * 100) / 100 : v]).sort()));
}
const nara = (a, b, max, vad) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) <= max,
  `${vad}: är vid ${a.x.toFixed(1)}, ${a.y.toFixed(1)}, skulle vara vid ${b.x}, ${b.y}`);

module.exports = { start, STEG, ritaOvning, utanId, nara, KEY_SAVED, KEY_CUR };
