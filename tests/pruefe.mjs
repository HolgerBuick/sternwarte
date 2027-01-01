// Prüft die Seite im Handyformat: node tests/pruefe.mjs [Suchwort]. Bilder: BILDER=ordner node tests/pruefe.mjs
import { createRequire } from 'node:module'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs'; import { starte } from './server.mjs';
import { planet, julian } from '../js/bahnen.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = new URL('..', import.meta.url), ADR = 'http://localhost:8822/sternwarte/', server = await starte(8822);
const browser = await chromium.launch({ args:['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), pruefungen = [];
const pruefe = (name, tu, was = {}) => pruefungen.push({ name, tu, ...was });
const lies = f => JSON.parse(readFileSync(new URL(f, WURZEL)));
const da = p => p.waitForFunction(() => window.sternwarte, null, { timeout:60000 });
const steht = (p, id, modus) => p.waitForFunction(([id, m]) => sternwarte.wahl === id && sternwarte.modus === m, [id, modus], { timeout:20000 });
const titel = (p, t) => p.locator('#karte h1', { hasText:t }).waitFor({ timeout:20000 });
const tippe = async (p, id) => { const q = await p.evaluate(id => sternwarte.szene.punkt(id), id); assert(q, id); await p.mouse.click(q.x, q.y); };

pruefe('Daten: Kennungen, Texte; Orte haben Breite und Länge', async () => {
  const d = lies('daten/himmel.json').dinge;
  assert.equal(new Set(d.map(x => x.id)).size, d.length);
  for (const x of d) { assert(/^[a-z0-9-]+$/.test(x.id) && x.name && x.art, x.id); assert(!x.text && !x.werte, 'Erzählt wird in der Library: ' + x.id); if (['landung', 'krater', 'gegend'].includes(x.art) || x.id === 'apollo-11') assert(Math.abs(x.breite) <= 90 && Math.abs(x.laenge) <= 180, x.id); }
});
pruefe('Planeten stehen, wo sie laut NASA (Horizons) stehen: höchstens 1 Grad daneben', async () => {
  for (const [n, jd, ...soll] of lies('tests/horizons.json')) {
    const ist = planet(n, (jd - 2440587.5) * 86400000); assert(Math.abs(julian((jd - 2440587.5) * 86400000) - jd) < 1e-6);
    const w = Math.acos(Math.min(1, ist.reduce((s, x, i) => s + x * soll[i], 0) / Math.hypot(...ist) / Math.hypot(...soll))) * 180 / Math.PI;
    assert(w < 1, `${n} ${jd}: ${w.toFixed(2)} Grad`);
  }
});
pruefe('Apollo 11: Die Bahn passt zum Missionsbericht und läuft nie durch Erde oder Mond', async () => {
  const d = lies('daten/apollo11.json'), ort = (l, t) => { let i = l.findIndex(p => p[0] >= t); if (i < 1) i = 1; const a = l[i - 1], b = l[i], s = (t - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * s); };
  const st = Object.fromEntries(d.stationen.map(s => [s.id, s.t])), mondab = t => Math.hypot(...ort(d.schiff, t).map((x, i) => x - ort(d.mond, t)[i])), erdab = t => Math.hypot(...ort(d.schiff, t));
  assert(Math.abs(mondab(st.mondbahn) - 1737 - 111) < 25, 'Ankunft in 111 km Höhe');
  assert(erdab(61.66 * 3600) > 330000 && erdab(61.66 * 3600) < 360000);
  for (let t = st['zum-mond']; t <= d.ende; t += 300) { assert(erdab(t) > 6370, 'Erde ' + t / 3600); assert(mondab(t) > 1737, 'Mond ' + t / 3600); }
  assert(Math.abs(erdab(d.ende) - 6378) < 20); assert(erdab(st.eintritt) < 6378 + 160);
  assert(d.stationen.every((s, i) => !i || s.t > d.stationen[i - 1].t));
});
pruefe('Missionen: Modelle, Ziele, Bahnen und Flüge passen zusammen', async () => {
  const d = lies('daten/himmel.json'), ids = new Set(d.dinge.map(x => x.id)), bahnen = lies('daten/bahnen.json');
  const modelle = readFileSync(new URL('js/schiffe.js', WURZEL), 'utf8').split('const BAU = {')[1].split('};')[0].split(',').map(x => x.split(':')[0].trim());
  for (const x of d.dinge) { if (x.schiff) assert(modelle.includes(x.schiff), x.id + ' ' + x.schiff); if (x.ziel) assert(ids.has(x.ziel), x.id); if (x.art === 'mission') assert(x.schiff && x.jahr, x.id); if (x.horizons) assert(bahnen[x.id]?.length > 10 && x.stationen?.length > 1, x.id); }
  for (const [g, name, liste] of d.gruppen) { assert(g && name && liste.length); for (const id of liste) assert(ids.has(id), id); }
  for (const x of d.dinge.filter(x => x.art === 'mission')) assert(d.gruppen.some(g => g[2].includes(x.id)), 'nicht in der Liste: ' + x.id);
  for (const [id, b] of Object.entries(bahnen)) { assert(b.every((p, i) => p.length === 4 && p.every(Number.isFinite) && (!i || p[0] > b[i - 1][0])), id); assert(Math.abs(Math.hypot(...b[0].slice(1)) - 1) < .03, id + ' beginnt an der Erde'); }
  assert(Math.hypot(...bahnen['voyager-1'].at(-1).slice(1)) > 150, 'Voyager 1 ist weit draußen');
  for (const f of ['artemis1', 'artemis2']) {
    const a = lies(`daten/${f}.json`), ort = (l, t) => { let i = Math.max(1, l.findIndex(p => p[0] >= t)); const x = l[i - 1], y = l[i], s = (t - x[0]) / (y[0] - x[0]); return [1, 2, 3].map(k => x[k] + (y[k] - x[k]) * s); };
    assert(a.schiff.every((p, i) => !i || p[0] >= a.schiff[i - 1][0]), f); assert(a.stationen.every((s, i) => !i || s.t > a.stationen[i - 1].t), f);
    for (let t = 3600; t < a.ende - 900; t += 600) { const p = ort(a.schiff, t); assert(Math.hypot(...p) > 6370, f + ' Erde ' + t / 3600); assert(Math.hypot(...p.map((x, i) => x - ort(a.mond, t)[i])) > 1737, f + ' Mond ' + t / 3600); }
    assert(Math.hypot(...ort(a.schiff, a.mitte).map((x, i) => x - ort(a.mond, a.mitte)[i])) < 12000, f + ' Vorbeiflug am Mond');
  }
});
pruefe('Speicherliste in sw.js nennt nur vorhandene Dateien, und alle Skripte, Daten und Bilder', async () => {
  const liste = [...readFileSync(new URL('sw.js', WURZEL), 'utf8').split('DATEIEN = [')[1].split(']')[0].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const f of liste) assert(f === './' || existsSync(new URL(f.startsWith('/baukasten/') ? '..' + f : f, WURZEL)), f);
  const { readdirSync } = await import('node:fs');
  for (const o of ['js', 'daten', 'bilder', 'lib']) for (const f of readdirSync(new URL(o, WURZEL))) assert(liste.includes(o + '/' + f), o + '/' + f);
});
pruefe('Start: Sonnensystem, keine Fehler, nichts ragt heraus', async p => {
  await p.goto(ADR); await da(p); await steht(p, 'sonnensystem', 'system'); await titel(p, 'Sonnensystem');
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});
pruefe('Planet antippen zeigt die Karte, das Bild bleibt stehen; „Aus der Nähe“ öffnet ihn', async p => {
  await p.goto(ADR); await da(p); await p.waitForTimeout(800);
  const vor = await p.evaluate(() => sternwarte.szene.kamera.position.toArray()); await tippe(p, 'jupiter');
  await steht(p, 'jupiter', 'system'); await titel(p, 'Jupiter'); assert.deepEqual(await p.evaluate(() => sternwarte.szene.kamera.position.toArray()), vor);
  assert(p.url().endsWith('#himmel/jupiter'));
  await p.getByRole('button', { name:'Aus der Nähe ansehen' }).click(); await steht(p, 'jupiter', 'globus');
});
pruefe('Zeit: Datum setzen, „Heute“, Abspielen', async p => {
  await p.goto(ADR); await da(p); await p.locator('#tag').fill('1969-07-20'); await p.locator('#tag').dispatchEvent('change');
  assert.equal(await p.evaluate(() => new Date(sternwarte.tag).toISOString().slice(0, 10)), '1969-07-20');
  await p.locator('#los').click(); await p.waitForFunction(() => new Date(sternwarte.tag).getUTCDate() !== 20, null, { timeout:20000 }); await p.locator('#los').click();
  await p.locator('#heute').click(); assert(Math.abs(await p.evaluate(() => sternwarte.tag - Date.now())) < 60000);
});
pruefe('Mond: Landeplatz antippen; Apollo 11 führt zum Flug', async p => {
  await p.goto(ADR + '#himmel/apollo-12'); await da(p); await steht(p, 'apollo-12', 'globus'); await titel(p, 'Apollo 12'); await p.waitForTimeout(800);
  await tippe(p, 'apollo-11'); await steht(p, 'apollo-11', 'globus'); await p.getByRole('button', { name:'Flug ansehen' }).click(); await steht(p, 'apollo-11', 'flug'); await titel(p, 'Start');
});
pruefe('Mars: Knopf zeigt die Kugel mit ihren Orten; ein Ort vom Mond wechselt zurück', async p => {
  await p.goto(ADR); await da(p); await p.locator('#arten [data-id=mars]').click(); await steht(p, 'mars', 'globus');
  await p.evaluate(() => location.hash = '#himmel/olympus-mons'); await steht(p, 'olympus-mons', 'globus'); await titel(p, 'Olympus Mons'); await p.waitForTimeout(800);
  assert(await p.evaluate(() => sternwarte.szene.punkt('olympus-mons'))); assert.equal(await p.evaluate(() => sternwarte.szene.punkt('apollo-12')), null);
  await p.evaluate(() => location.hash = '#himmel/apollo-12'); await steht(p, 'apollo-12', 'globus'); await p.waitForTimeout(800);
  assert(await p.evaluate(() => sternwarte.szene.punkt('apollo-12'))); assert.equal(await p.evaluate(() => sternwarte.szene.punkt('olympus-mons')), null);
});
pruefe('Library: Jedes Ding steht mit derselben Kennung im Astronomie-Buch, mit Text; kein eigener Knopf dorthin', async p => {
  const buch = new Map(lies('../colab-knowledge-graph/buecher/de/astronomy.json').nodes.map(n => [n.id, n]));
  assert.deepEqual(lies('daten/himmel.json').dinge.filter(d => !(buch.get(d.id)?.function.length > 40)).map(d => d.id), []);
  await p.goto(ADR + '#himmel/viking-1'); await da(p); await titel(p, 'Viking 1'); await p.getByText('Landung auf dem Mars').first().waitFor();
  assert.equal(await p.getByText('In der Library lesen').count(), 0);
});
pruefe('Missionen: Liste öffnen, Sonde wählen, Reise abspielen, Raumfahrzeug ansehen und zurück', async p => {
  await p.goto(ADR); await da(p); await p.getByRole('button', { name:'Missionen' }).click(); await p.locator('#missionen [data-id=voyager-1]').click();
  await steht(p, 'voyager-1', 'reise'); await titel(p, 'Start'); await p.locator('#danach').click(); await titel(p, 'Am Jupiter'); assert.match(await p.locator('#uhr').textContent(), /5\. März 1979/);
  const vor = await p.evaluate(() => sternwarte.reiseT); await p.locator('#los').click(); await p.waitForFunction(v => sternwarte.reiseT > v + 100, vor, { timeout:20000 }); await p.locator('#los').click();
  await p.getByRole('button', { name:'Raumfahrzeug ansehen' }).click(); await steht(p, 'voyager-1', 'schiff'); assert(!await p.locator('#zeit').isVisible());
  await p.getByRole('button', { name:'Reise ansehen' }).click(); await steht(p, 'voyager-1', 'reise');
  await p.getByRole('button', { name:'Missionen' }).click(); await p.locator('#missionen [data-id=hubble]').click(); await steht(p, 'hubble', 'schiff');
  await p.getByRole('button', { name:'Ziel ansehen' }).click(); await steht(p, 'erde', 'globus');
});
pruefe('Missionen: Jede Reise und jedes Fahrzeug lässt sich zeigen', async p => {
  await p.goto(ADR); await da(p);
  for (const d of lies('daten/himmel.json').dinge.filter(d => d.schiff)) {
    await p.evaluate(id => location.hash = '#himmel/' + id, d.id); await p.waitForFunction(id => sternwarte.wahl === id, d.id, { timeout:20000 });
    const k = p.getByRole('button', { name:'Raumfahrzeug ansehen' }); if (await k.count()) await k.click();
    await p.waitForFunction(id => sternwarte.modus === 'schiff' && sternwarte.koerper === id, d.id, { timeout:20000 });
  }
});
pruefe('Artemis II: Flug mit Stationen bis zur Wasserung', async p => {
  await p.goto(ADR + '#himmel/artemis-2'); await da(p); await steht(p, 'artemis-2', 'flug'); await titel(p, 'Start');
  for (const t of ['Kurs auf den Mond', 'Unterwegs', 'Hinter dem Mond', 'Heimflug', 'Eintritt in die Luft', 'Wasserung']) { await p.locator('#danach').click(); await titel(p, t); }
  for (const b of ['erde', 'mond', 'schiff', 'alles']) await p.locator(`[data-blick=${b}]`).click();
});
pruefe('Apollo 11: In der Fähre zählt die Fähre, am Boden steht „Auf dem Mond“', async p => {
  await p.goto(ADR + '#himmel/apollo-11'); await da(p); await titel(p, 'Start');
  await p.locator('#regler').fill(String(103 * 3600)); await titel(p, 'Landung'); await p.getByText('Auf dem Mond', { exact:true }).waitFor();
});
pruefe('Flug: Stationen vor und zurück, Regler, Blicke, Abspielen', async p => {
  await p.goto(ADR + '#himmel/apollo-11'); await da(p); await titel(p, 'Start');
  for (const t of ['Kurs auf den Mond', 'Unterwegs', 'In der Mondbahn']) { await p.locator('#danach').click(); await titel(p, t); }
  await p.locator('#davor').click(); await titel(p, 'Unterwegs');
  await p.locator('#regler').fill(String(103 * 3600)); await titel(p, 'Landung'); assert.match(await p.locator('#uhr').textContent(), /20\. Juli 1969/);
  for (const b of ['erde', 'mond', 'schiff', 'alles']) await p.locator(`[data-blick=${b}]`).click();
  const vor = await p.evaluate(() => sternwarte.flugT); await p.locator('#los').click(); await p.waitForFunction(v => sternwarte.flugT > v + 600, vor, { timeout:20000 });
});
pruefe('Suche: Zweitname findet, Auswahl zeigt', async p => {
  await p.goto(ADR); await da(p); await p.locator('hb-suche .hb-lupe').click(); await p.locator('.hb-suchzeile input').fill('Mondlandung');
  await p.locator('.hb-fund', { hasText:'Apollo 11' }).click(); await steht(p, 'apollo-11', 'flug');
  assert.equal(await p.evaluate(async () => (await window.hbSuche('Tycho'))[0].id), 'himmel/tycho');
});
pruefe('Jedes Ding lässt sich über die Adresse öffnen; Unbekanntes führt ins Sonnensystem', async p => {
  await p.goto(ADR); await da(p);
  for (const d of lies('daten/himmel.json').dinge) { await p.evaluate(id => location.hash = '#himmel/' + id, d.id); await p.waitForFunction(id => sternwarte.wahl === id, d.id, { timeout:20000 }); }
  await p.evaluate(() => location.hash = '#himmel/gibtsnicht'); await steht(p, 'sonnensystem', 'system');
});
pruefe('Im Rahmen: meldet „bereit“ und Angetipptes, folgt der Adresse, ohne zurückzumelden; kein Konsolen-Knopf', async p => {
  await p.goto('http://localhost:8822/rahmen?h=700'); const f = p.frameLocator('#f'), r = p.frames()[1];
  await p.waitForFunction(() => gehoert.some(m => m.method === 'bereit'), null, { timeout:60000 });
  assert(!await f.locator('#kasten').isVisible());
  await r.evaluate(() => location.hash = '#himmel/mond'); await r.waitForFunction(() => sternwarte.wahl === 'mond');
  assert(!await p.evaluate(() => gehoert.some(m => m.method === 'gewaehlt')));
  await f.getByRole('button', { name:'Sonnensystem' }).click();
  await p.waitForFunction(() => gehoert.some(m => m.method === 'gewaehlt' && m.params.id === 'himmel/sonnensystem'));
});
pruefe('Niedriger Rahmen: nur Bild und Knopf, keine Fehler', async p => {
  await p.goto('http://localhost:8822/rahmen?h=300'); const f = p.frameLocator('#f');
  await p.waitForFunction(() => gehoert.some(m => m.method === 'bereit'), null, { timeout:60000 });
  assert(!await f.locator('#arten').isVisible()); assert(await f.locator('#los').isVisible());
});

let schlecht = 0;
for (const { name, tu } of pruefungen) {
  if (process.argv[2] && !name.includes(process.argv[2])) continue;
  const c = await browser.newContext({ viewport:{ width:390, height:760 }, hasTouch:false, serviceWorkers:'block' }), p = await c.newPage(), fehler = [];
  p.on('pageerror', e => fehler.push(e.message)); p.on('console', m => m.type() === 'error' && fehler.push(m.text()));
  try { await tu(p); assert.deepEqual(fehler, []); console.log('gut    ', name); if (process.env.BILDER) await p.screenshot({ path:`${process.env.BILDER}/${pruefungen.findIndex(x => x.name === name)}.png` }); }
  catch (f) { schlecht++; console.log('FEHLER ', name, '\n', f.message, fehler.slice(0, 3)); }
  await c.close();
}
await browser.close(); server.close(); console.log(schlecht ? `${schlecht} Fehler` : 'Alles gut'); process.exit(schlecht ? 1 : 0);
