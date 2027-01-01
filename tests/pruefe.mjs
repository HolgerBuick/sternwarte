// Prüft die Seite im Handyformat: node tests/pruefe.mjs [Suchwort]. Bilder: BILDER=ordner node tests/pruefe.mjs
import { createRequire } from 'node:module'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs'; import { starte } from './server.mjs';
import { planet, julian } from '../js/bahnen.js';
import * as R from '../js/rechnen.js';
import { blickAus } from '../js/himmel.js';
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
pruefe('Ceres, Vesta, Halley stehen, wo sie laut Horizons stehen: höchstens 1 Grad daneben', async () => {
  for (const [n, jd, ...soll] of lies('tests/klein.json')) {
    const ist = planet(n, (jd - 2440587.5) * 86400000);
    const w = Math.acos(Math.min(1, ist.reduce((s, x, i) => s + x * soll[i], 0) / Math.hypot(...ist) / Math.hypot(...soll))) * 180 / Math.PI;
    assert(w < 1, `${n} ${jd}: ${w.toFixed(2)} Grad`);
  }
});
pruefe('Missweisung: der Kompass wird auf den wahren Norden umgerechnet', async p => {
  await dunkel(p);
  const [de, ny] = await p.evaluate(async () => { const { missweisung } = await import('./js/nordweisung.js'), t = Date.UTC(2027, 0, 1); return [missweisung({ breite:51.2, laenge:10.4 }, t), missweisung({ breite:40.7, laenge:-74 }, t)]; });
  assert(Math.abs(de - 4.3) < .5 && Math.abs(ny + 12.5) < .5, `${de} ${ny}`);
  await p.evaluate(() => DeviceOrientationEvent.requestPermission = async () => 'granted'); await p.locator('#kompass').click(); await p.waitForFunction(() => sternwarte.himmel.horcher);
  const az = await p.evaluate(async () => { const R = await import('./js/rechnen.js'); for (let i = 0; i < 150; i++) dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha:270, beta:90, gamma:0, absolute:true })); return R.hoehe(sternwarte.himmel.lage.f).az; });
  // Magnetisch Ost (90°) liegt in Deutschland gut vier Grad weiter südlich
  assert(Math.abs(az - 94.3) < .6, String(az));
});
pruefe('Starlink: Kette in der Übersicht, eigene Karte mit Überflügen', async p => {
  await dunkel(p, '#himmel/starlink'); await titel(p, 'Starlink-Ketten'); await p.locator('.zeilen button', { hasText:'Satelliten' }).first().click();
  await titel(p, 'Starlink-Kette'); await p.getByText(/dicht hintereinander/).waitFor(); await p.getByText(/zum Äquator/).waitFor(); await p.getByText(/zu sehen/i).first().waitFor();
});
pruefe('Helle Überflüge melden: bestellen, auffrischen, abbestellen', async p => {
  // Über Deutschland steht in diesen Tagen nichts Helles an; von Mexiko aus schon
  await p.addInitScript(() => localStorage.setItem('sternwarte-ort', JSON.stringify({ name:'Mexiko', breite:19, laenge:-99 })));
  const an = [];
  await p.route('https://insel.tsoo.de/api/wecker', r => { const q = r.request(); an.push([q.method(), q.postDataJSON()]); r.fulfill({ status:200, headers:{ 'Access-Control-Allow-Origin':'*' }, json:{ schluessel:'AAAA', anzahl:1 } }); });
  await p.addInitScript(() => {
    const abo = { options:{ applicationServerKey:new Uint8Array([0, 0, 0]).buffer }, toJSON:() => ({ endpoint:'https://fcm.googleapis.com/x', keys:{ p256dh:'a', auth:'b' } }), unsubscribe:async () => {} };
    Object.defineProperty(navigator, 'serviceWorker', { value:{ ready:Promise.resolve({ pushManager:{ getSubscription:async () => abo, subscribe:async () => abo } }), register:async () => {}, addEventListener:() => {} } });
    window.PushManager = window.PushManager ?? function () {}; Notification.requestPermission = async () => 'granted'; Object.defineProperty(Notification, 'permission', { get:() => 'granted' });
  });
  await dunkel(p, '#himmel/satellit'); await p.locator('#helleMelden').click(); await p.getByText(/Bestellt:|keinen hellen Überflug/).waitFor();
  assert.equal(await p.locator('#helleMelden').getAttribute('aria-pressed'), 'true');
  const liste = an.find(a => a[0] === 'PUT')?.[1].termine ?? []; assert(liste.length && liste.length <= 10 && liste.every(t => t.auto && t.titel.endsWith('zu sehen')), JSON.stringify(liste));
  await p.reload(); await da(p); await p.waitForTimeout(1500); assert(an.filter(a => a[0] === 'PUT').length >= 2, 'nicht aufgefrischt');
  await p.locator('#helleMelden').click(); await p.getByText('Abbestellt.').waitFor(); assert.equal(an.at(-1)[0], 'DELETE');
});
pruefe('Kompass: wie durch eine Kamera, der Horizont bleibt gerade und Sterne bleiben darauf liegen', async p => {
  await dunkel(p);
  // Der Prüfbrowser hat keine Sensoren und erlaubt sie nicht: nachgestellt
  await p.evaluate(() => DeviceOrientationEvent.requestPermission = async () => 'granted'); await p.locator('#kompass').click(); await p.waitForFunction(() => sternwarte.himmel.horcher);
  for (const [beta, gamma] of [[100, 0], [70, 25], [125, -20]]) {
    // mehrmals, bis die Dämpfung angekommen ist
    const lage = await p.evaluate(async ([beta, gamma]) => {
      for (let i = 0; i < 150; i++) { dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha:30, beta, gamma, absolute:true })); }
      return sternwarte.himmel.lage;
    }, [beta, gamma]);
    const soll = blickAus(30 - await p.evaluate(() => sternwarte.himmel.nord), beta, gamma, 0);
    for (const n of ['f', 'r', 'o']) soll[n].forEach((x, i) => assert(Math.abs(x - lage[n][i]) < .001, n));
    await p.waitForTimeout(100); if (process.env.BILDER) await p.screenshot({ path:`${process.env.BILDER}/kompass-${beta}.png` });
  }
});
pruefe('Satelliten: Übersicht, eigene Seite mit Bahn, Flugbahn am Himmel', async p => {
  await dunkel(p, '#himmel/satellit'); await titel(p, 'Satelliten'); await p.locator('.zeilen button', { hasText:'Envisat' }).last().click();
  await steht(p, 'envisat', 'live'); await titel(p, 'Envisat'); await p.getByText(/Minuten$/).first().waitFor(); await p.getByText(/zum Äquator/).waitFor();
  await p.getByRole('button', { name:'Am Himmel zeigen' }).click(); await steht(p, 'envisat', 'himmel');
});
pruefe('Kamera: Bild hinter dem Himmel, schieben, am hellen Punkt abgleichen, Bewegtes erkennen', async p => {
  await p.clock.setFixedTime(new Date('2027-01-01T23:00:00+01:00')); await p.goto(ADR + '#himmel/sternbild'); await da(p);
  await p.evaluate(() => {
    DeviceOrientationEvent.requestPermission = async () => 'granted';
    // Nachgestellte Kamera: schwarzer Himmel mit einem hellen Punkt, den die Prüfung setzt
    const c = document.createElement('canvas'); c.width = 720; c.height = 1280; const g = c.getContext('2d'); window.punkt = [360, 640];
    setInterval(() => { g.fillStyle = '#000'; g.fillRect(0, 0, 720, 1280); g.fillStyle = '#fff'; g.beginPath(); g.arc(...window.punkt, 7, 0, 7); g.fill(); }, 40);
    navigator.mediaDevices.getUserMedia = async () => c.captureStream(25);
  });
  await p.locator('#kamera').click(); await p.waitForFunction(() => sternwarte.himmel.video?.videoWidth && sternwarte.himmel.horcher);
  // Das Handy zielt ein paar Grad neben den Jupiter
  await p.evaluate(async () => {
    const R = await import('./js/rechnen.js'), h = sternwarte.himmel, { hoch, az } = R.hoehe(h.wandler.find(w => w.id === 'jupiter').v);
    const e = () => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha:360 - az - 6, beta:90 + hoch - 4, gamma:0, absolute:true })); e(); setInterval(e, 100);
  });
  await p.waitForTimeout(800);
  assert.equal(await p.evaluate(() => sternwarte.himmel.gleicheAb()), 'Jupiter');
  const ab = await p.evaluate(() => { const h = sternwarte.himmel, q = h.punkt('jupiter'); return Math.hypot(q.x - 195, q.y - 380); }); assert(ab < 12, 'daneben: ' + ab);
  const vor = await p.evaluate(() => sternwarte.himmel.schub.az);
  await p.mouse.move(100, 300); await p.mouse.down(); await p.mouse.move(160, 300, { steps:4 }); await p.mouse.up(); assert(await p.evaluate(v => sternwarte.himmel.schub.az < v - 2, vor));
  // Der Punkt wandert
  await p.evaluate(() => { let x = 150; window.zug = setInterval(() => window.punkt = [x += 5, 500], 60); });
  await p.waitForFunction(() => sternwarte.himmel.bewegt, null, { timeout:8000 });
  if (process.env.BILDER) await p.screenshot({ path:`${process.env.BILDER}/kamera.png` });
  await p.locator('#arten [data-id=mond]').click(); await p.waitForFunction(() => !sternwarte.himmel.video && document.querySelector('#abgleich').hidden);
});
pruefe('Begriffe aus dem Buch: Jedes Beispiel gibt es, als Ding oder als Punkt am Himmel', async () => {
  const d = lies('daten/himmel.json').dinge, s = lies('daten/sterne.json'), ids = new Set([...d.map(x => x.id), ...Object.keys(s.orte), ...s.sterne.map(x => x[5]).filter(Boolean)]);
  for (const x of d.filter(x => x.art === 'begriff')) assert(ids.has(x.zeigt), x.id);
});
pruefe('Bewegte Bilder: Tag und Nacht, Jahreszeiten, Gezeiten; Regler und Abspielen', async p => {
  await p.goto(ADR + '#himmel/tag-nacht'); await da(p);
  for (const [id, wort] of [['tag-nacht', 'Hell an diesem Tag'], ['jahreszeiten', 'Im Norden'], ['gezeiten', 'Flut']]) {
    await p.evaluate(id => location.hash = 'himmel/' + id, id); await steht(p, id, 'modell'); await p.locator('#karte dt', { hasText:wort }).first().waitFor();
    const vorher = await p.locator('#uhr').textContent(); await p.locator('#los').click();
    await p.waitForFunction(t => document.querySelector('#uhr').textContent !== t, vorher); await p.locator('#los').click();
  }
  await p.evaluate(() => location.hash = 'himmel/jahreszeiten'); await steht(p, 'jahreszeiten', 'modell'); await p.locator('#tag').fill('2027-07-15');
  await p.locator('#karte dd', { hasText:'Sommer' }).first().waitFor();
});
pruefe('Erinnern: Termin antippen, Meldung bestellen und abbestellen; Server ohne Antwort wird gesagt', async p => {
  const an = []; let geht = true;
  await p.route('https://insel.tsoo.de/api/wecker', r => { const q = r.request(); if (!geht) return r.abort(); an.push([q.method(), q.postDataJSON()]); r.fulfill({ status:200, headers:{ 'Access-Control-Allow-Origin':'*' }, json:{ schluessel:'AAAA', anzahl:1 } }); });
  // Der Prüfbrowser kennt keinen Push-Dienst: Anmeldung nachgestellt
  await p.addInitScript(() => {
    const abo = { options:{ applicationServerKey:new Uint8Array(3).buffer }, toJSON:() => ({ endpoint:'https://fcm.googleapis.com/x', keys:{ p256dh:'A', auth:'B' } }), unsubscribe:async () => true };
    Object.defineProperty(navigator, 'serviceWorker', { value:{ ready:Promise.resolve({ pushManager:{ getSubscription:async () => abo, subscribe:async () => abo } }), register:() => new Promise(() => {}) } });
    window.PushManager = window.PushManager || function () {}; window.Notification = { requestPermission:async () => 'granted' };
  });
  await dunkel(p, '#himmel/sternschnuppe');
  await p.locator('#karte .zeilen button').first().click(); await p.locator('#karte button', { hasText:'Erinnern' }).click();
  assert.match(await p.locator('#google').getAttribute('href'), /^https:\/\/calendar\.google\.com\//);
  await p.locator('#melden').click(); await p.locator('#meldestand', { hasText:'Bestellt' }).waitFor();
  assert.equal(an.at(-1)[0], 'PUT'); assert.equal(an.at(-1)[1].termine[0].titel, 'Sternschnuppen: Quadrantiden');
  await p.locator('#abbestellen').click(); await p.locator('#meldestand', { hasText:'abbestellt' }).waitFor(); assert.equal(an.at(-1)[0], 'DELETE');
  geht = false; await p.locator('#probe').click(); await p.locator('#meldestand', { hasText:'Server antwortet gerade nicht' }).waitFor();
}, { egal:/ERR_FAILED/ });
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
pruefe('Mond: Ort und Entfernung wie bei der NASA (Horizons), auf 0,05 Grad und 100 km', async () => {
  // Horizons: Rektaszension und Deklination zum Äquator des Tages, Entfernung in AE
  for (const [t, ra, dek, ae] of [['2024-07-09T00:00Z', 146.58989, 17.34220, .00266298502], ['2026-01-01T00:00Z', 63.92031, 26.40370, .00241343753], ['2026-07-28T18:00Z', 298.67515, -23.79271, .00268545226],
    ['2027-07-14T06:00Z', 239.70592, -25.52271, .00265462767], ['2028-08-17T00:00Z', 98.28075, 24.60820, .00249037908]]) {
    const ms = Date.parse(t), RAD = Math.PI / 180, h = R.horizont(ms, { breite:0, laenge:0 });
    const H = (280.46061837 + 360.98564736629 * (julian(ms) - 2451545) - ra) * RAD, soll = [-Math.cos(dek * RAD) * Math.sin(H), Math.sin(dek * RAD), Math.cos(dek * RAD) * Math.cos(H)];
    assert(R.winkel(h(R.mond(ms)), soll) / RAD < .05, t); assert(Math.abs(Math.hypot(...R.mond(ms)) - ae * 149597870.7) < 100, t);
  }
});
pruefe('Finsternisse und Mondphasen: die bekannten Termine', async () => {
  const f = R.finsternisse(Date.parse('2026-01-01'), { breite:50, laenge:10 }, 14).map(f => `${new Date(f.ms).toISOString().slice(0, 10)} ${f.art} ${f.typ}`);
  for (const soll of ['2026-02-17 sonne ringförmig', '2026-03-03 mond total', '2026-08-12 sonne total', '2026-08-28 mond partiell', '2027-02-06 sonne ringförmig', '2027-08-02 sonne total', '2028-01-26 sonne ringförmig', '2028-07-22 sonne total', '2028-12-31 mond total']) assert(f.includes(soll), soll);
  assert.deepEqual(R.naechstePhasen(Date.parse('2027-01-01'), 2).map(p => [new Date(p.ms).toISOString().slice(0, 10), p.nr]), [['2027-01-07', 0], ['2027-01-15', 1]]);
});
pruefe('Kompass: Die Rückseite des Handys bestimmt den Blick', async () => {
  const nah = (a, b) => a.forEach((x, i) => assert(Math.abs(x - b[i]) < 1e-9, `${a} statt ${b}`));
  // flach auf dem Tisch: man sieht nach unten; aufrecht nach Norden; gedreht nach Osten
  nah(blickAus(0, 0, 0).f, [0, 0, -1]); const auf = blickAus(0, 90, 0); nah(auf.f, [0, 1, 0]); nah(auf.o, [0, 0, 1]); nah(auf.r, [1, 0, 0]); nah(blickAus(270, 90, 0).f, [1, 0, 0]);
});
pruefe('Speicherliste in sw.js nennt nur vorhandene Dateien, und alle Skripte, Daten und Bilder', async () => {
  const liste = [...readFileSync(new URL('sw.js', WURZEL), 'utf8').split('DATEIEN = [')[1].split(']')[0].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const f of liste) assert(f === './' || existsSync(new URL(f.startsWith('/baukasten/') ? '..' + f : f, WURZEL)), f);
  const { readdirSync } = await import('node:fs');
  for (const o of ['js', 'daten', 'bilder', 'bilder/sat', 'lib']) for (const f of readdirSync(new URL(o, WURZEL))) if (f !== 'sat') assert(liste.includes(o + '/' + f), o + '/' + f);
});
const dunkel = async (p, wo = '#himmel/sternbild') => { await p.clock.setFixedTime(new Date('2027-01-01T20:00:00+01:00')); await p.goto(ADR + wo); await da(p); };
pruefe('Himmel: heute Nacht, Planeten antippen, aus der Nähe ansehen und zurück', async p => {
  await dunkel(p); await steht(p, 'sternbild', 'himmel'); await titel(p, 'Sternenhimmel');
  await p.locator('.zeilen button', { hasText:'Venus' }).waitFor(); await p.locator('.zeilen button', { hasText:'Jupiter' }).click(); await steht(p, 'jupiter', 'himmel'); await titel(p, 'Jupiter');
  await p.waitForTimeout(500); assert(await p.evaluate(() => sternwarte.himmel.punkt('jupiter')));
  await p.getByRole('button', { name:'Aus der Nähe ansehen' }).click(); await steht(p, 'jupiter', 'globus');
  await p.getByRole('button', { name:'Am Himmel zeigen' }).click(); await steht(p, 'jupiter', 'himmel'); assert(p.url().endsWith('#himmel/jupiter'));
});
pruefe('Himmel: ziehen dreht, Stern antippen, Regler und „Jetzt“, Linien aus', async p => {
  await dunkel(p); await p.locator('#zuKarte').click(); const az = await p.evaluate(() => sternwarte.himmel.az);
  await p.mouse.move(100, 250); await p.mouse.down(); await p.mouse.move(250, 250, { steps:5 }); await p.mouse.up(); assert(await p.evaluate(v => sternwarte.himmel.az !== v, az));
  await p.evaluate(() => location.hash = '#himmel/sirius'); await titel(p, 'Sirius'); await p.getByText('Aufgang').waitFor(); await p.waitForTimeout(300);
  const q = await p.evaluate(() => sternwarte.himmel.punkt('sirius')); await p.locator('#zuKarte').click(); await p.mouse.click(q.x, q.y); await titel(p, 'Sirius');
  const r = p.locator('#regler'), vor = await p.evaluate(() => sternwarte.himmelT); await r.fill(String(vor + 3600000)); assert.equal(await p.evaluate(() => sternwarte.himmelT), vor + 3600000);
  await p.locator('#heute').click(); assert.equal(await p.evaluate(() => sternwarte.himmelT), vor);
  await p.locator('#linien').click(); assert.equal(await p.evaluate(() => sternwarte.himmel.linien), false);
});
pruefe('Himmel: Standort wählen, er bleibt gemerkt', async p => {
  await dunkel(p); await p.locator('#wahlOrt').click(); await p.locator('#orte button', { hasText:'Kapstadt' }).click(); await p.getByText('Kapstadt · Nacht').waitFor();
  await p.reload(); await da(p); await p.getByText('Kapstadt · Nacht').waitFor();
});
pruefe('Finsternisse und Mondphasen: Liste, Antippen springt dorthin', async p => {
  await dunkel(p, '#himmel/sonnenfinsternis'); await titel(p, 'Sonnenfinsternisse'); await p.locator('.zeilen button', { hasText:'2. August 2027' }).click();
  assert.equal(await p.evaluate(() => new Date(sternwarte.himmelT).toISOString().slice(0, 10)), '2027-08-02');
  await p.getByRole('button', { name:'Mondfinsternisse' }).click(); await titel(p, 'Mondfinsternisse');
  await p.evaluate(() => location.hash = '#himmel/mondphasen'); await titel(p, 'Mondphasen'); await p.locator('.zeilen button', { hasText:'Vollmond' }).first().click();
  assert(await p.evaluate(() => sternwarte.himmel.phase.hell > .99));
});
pruefe('ISS: über der Erde, mit Höhe und Tempo, und am Himmel', async p => {
  await dunkel(p, '#himmel/iss'); await p.getByRole('button', { name:'Wo ist sie gerade?' }).click(); await steht(p, 'iss', 'live'); await p.getByText(/^27\.\d{3} km\/h$/).waitFor();
  assert.match(await p.locator('#issWerte').textContent(), /Höhe4\d\d km/);
  await p.getByRole('button', { name:'Am Himmel zeigen' }).click(); await steht(p, 'iss', 'himmel');
});
pruefe('Tiangong und Hubble: live über der Erde, mit eigenem Modell', async p => {
  for (const [id, titelText, frage] of [['tiangong', 'Raumstation Tiangong', 'Wo ist sie gerade?'], ['hubble', 'Teleskop Hubble', 'Wo ist es gerade?']]) {
    await dunkel(p, '#himmel/' + id); await p.getByRole('button', { name:frage }).click(); await steht(p, id, 'live'); await titel(p, titelText); await p.locator('#issWerte').waitFor();
    await p.getByRole('button', { name:'Am Himmel zeigen' }).click(); await steht(p, id, 'himmel'); await p.goto('about:blank');
  }
});
pruefe('ISS ohne Netz: kein Fehler, nur ein Hinweis', async p => {
  await p.route('https://celestrak.org/**', r => r.fulfill({ status:200, contentType:'text/plain', headers:{ 'access-control-allow-origin':'*' }, body:'No GP data found' }));
  await dunkel(p, '#himmel/iss'); await p.getByRole('button', { name:'Wo ist sie gerade?' }).click(); await p.getByText('Ohne Netz sind keine aktuellen Bahndaten da.').waitFor();
});
pruefe('Große Monde und Pluto: über den Planeten erreichbar, mit Karte und Ortsnamen', async p => {
  await p.goto(ADR + '#himmel/jupiter'); await da(p);
  await p.locator('#karte').getByRole('button', { name:'Io', exact:true }).click();
  await p.waitForFunction(() => sternwarte.koerper === 'io');
  assert.match(await p.locator('#karte').innerText(), /Mond von Jupiter/);
  await p.locator('.schild.ortsname', { hasText:'Pele' }).waitFor({ state:'attached' });
  await p.getByRole('button', { name:'Zu Jupiter' }).click();
  await p.waitForFunction(() => sternwarte.wahl === 'jupiter');
  const dinge = lies('daten/himmel.json').dinge;
  for (const d of dinge.filter(d => d.bild)) assert(existsSync(new URL('bilder/' + d.bild + '.jpg', WURZEL)), 'Bild fehlt: ' + d.id);
  for (const [id, namen] of Object.entries(lies('daten/namen.json'))) { assert(dinge.some(d => d.id === id), id); for (const [n, b, l] of namen) assert(n && Math.abs(b) <= 90 && Math.abs(l) <= 180, n); }
  await p.evaluate(() => location.hash = '#himmel/pluto');
  await p.waitForFunction(() => sternwarte.koerper === 'pluto');
  await p.locator('.schild.ortsname', { hasText:'Sputnik Planitia' }).waitFor({ state:'attached' });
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
for (const { name, tu, egal } of pruefungen) {
  if (process.argv[2] && !name.includes(process.argv[2])) continue;
  const c = await browser.newContext({ viewport:{ width:390, height:760 }, hasTouch:false, serviceWorkers:'block' }), p = await c.newPage(), fehler = [];
  // Die Bahn der ISS kommt in der Prüfung aus einer gespeicherten Antwort
  await p.route('https://celestrak.org/**', r => r.fulfill({ contentType:'application/json', headers:{ 'access-control-allow-origin':'*' }, body:readFileSync(new URL(r.request().url().includes('last-30-days') ? 'tests/neu.json' : r.request().url().includes('GROUP=') ? 'tests/sichtbar.json' : 'tests/iss.json', WURZEL)) }));
  p.on('pageerror', e => fehler.push(e.message)); p.on('console', m => m.type() === 'error' && fehler.push(m.text()));
  try { await tu(p); assert.deepEqual(egal ? fehler.filter(f => !egal.test(f)) : fehler, []); console.log('gut    ', name); if (process.env.BILDER) await p.screenshot({ path:`${process.env.BILDER}/${pruefungen.findIndex(x => x.name === name)}.png` }); }
  catch (f) { schlecht++; console.log('FEHLER ', name, '\n', f.message, fehler.slice(0, 3)); }
  await c.close();
}
await browser.close(); server.close(); console.log(schlecht ? `${schlecht} Fehler` : 'Alles gut'); process.exit(schlecht ? 1 : 0);
