// Bedienung: verbindet Daten, Ansicht und Adresse.
import { Szene } from './szene.js';
import { planet, AE, PLANETEN } from './bahnen.js';
import * as R from './rechnen.js';
import { modell, sonnenpunkt } from './modelle.js';
import { Himmel, WANDLER } from './himmel.js';
import * as ISS from './iss.js';
import * as Wecker from './wecker.js';
import { DRIN, sage, imBaukasten } from './baukasten.js';

const $ = s => document.querySelector(s), P = 'himmel/', ADRESSE = 'https://holgerbuick.github.io/sternwarte/';
const el = (name, was = {}, ...kinder) => { const e = document.createElement(name); for (const [k, w] of Object.entries(was)) if (k.startsWith('on')) e[k] = w; else e.setAttribute(k, w); e.append(...kinder.filter(k => k != null && k !== false)); return e; };
const zahl = n => Math.round(n).toLocaleString('de-DE');
const datum = ms => new Date(ms).toLocaleDateString('de-DE', { timeZone:'UTC', day:'numeric', month:'long', year:'numeric' });

let stelleModell, daten, nach, fluege, bahnen, flug, szene;
// modus: system | globus | flug | reise | schiff | himmel | live (ISS, Tiangong oder Hubble über der Erde). koerper: wessen Kugel, Flug, Reise oder Fahrzeug. wahl: das gewählte Ding
let modus = null, koerper = null, wahl = null, zu = false;
let tag = Date.now(), flugT = 0, reiseT = 0, laeuft = false, tempoSystem = 7, tempoFlug = 3600, tempoReise = 30, blick = 'alles';
const REISETEMPO = [[7, '1 Woche/s'], [30, '1 Monat/s'], [91, '3 Monate/s'], [365, '1 Jahr/s']];
const TAG = 86400000, STUNDE = 3600000;
const AM_HIMMEL = d => ['himmel', 'sternbild', 'fixstern', 'nebel', 'ereignis', 'punkt'].includes(d.art);
/** Ein Begriff aus dem Buch zeigt ein Beispiel: ein anderes Ding oder einen Punkt am Himmel */
const gezeigt = d => !d?.zeigt ? d : nach.get(d.zeigt) ?? { id:d.zeigt, art:'punkt' };
// Der Himmel: gewählter Zeitpunkt (jetzt: läuft mit der Uhr) und der Standort
let himmel, himmelT = Date.now(), jetzt = true, ziel = null, tempoHimmel = STUNDE, termine = null, termin = null;
const ORT_SPEICHER = 'sternwarte-ort', MITTE = { name:'Mitte Deutschlands', breite:51.2, laenge:10.4 };
const STAEDTE = [['Berlin', 52.52, 13.41], ['Hamburg', 53.55, 9.99], ['München', 48.14, 11.58], ['Köln', 50.94, 6.96], ['Frankfurt am Main', 50.11, 8.68], ['Stuttgart', 48.78, 9.18],
  ['Leipzig', 51.34, 12.37], ['Dresden', 51.05, 13.74], ['Hannover', 52.37, 9.73], ['Nürnberg', 49.45, 11.08], ['Wien', 48.21, 16.37], ['Zürich', 47.37, 8.54],
  ['Tromsø', 69.65, 18.96], ['Kairo', 30.04, 31.24], ['Quito', -0.18, -78.47], ['Kapstadt', -33.92, 18.42], ['Sydney', -33.87, 151.21], ['New York', 40.71, -74.01], ['Tokio', 35.68, 139.69]];
let standort = MITTE;
try { const o = JSON.parse(localStorage.getItem(ORT_SPEICHER)); if (Math.abs(o.breite) <= 90 && Math.abs(o.laenge) <= 180) standort = o; } catch {}
const uhrzeit = ms => new Date(ms).toLocaleTimeString('de-DE', { hour:'2-digit', minute:'2-digit' });
const kurzTag = ms => new Date(ms).toLocaleDateString('de-DE', { weekday:'short', day:'numeric', month:'short' });
const langTag = ms => new Date(ms).toLocaleDateString('de-DE', { day:'numeric', month:'long', year:'numeric' });
// Fotos zu den Satelliten (bilder/sat/), mit Urheber und Lizenz
const FOTOS = {
  envisat: 'Modell. Foto: abrev, gemeinfrei',
  terra: 'Zeichnung: NASA, gemeinfrei',
  aqua: 'Zeichnung: NASA, gemeinfrei',
  landsat: 'Beim Bau. Foto: Orbital Sciences Corporation, gemeinfrei',
  'sentinel-1': 'Modell. Foto: Rama, CC BY-SA 2.0 FR',
  'sentinel-2': 'Modell. Foto: Rama, CC BY-SA 2.0 FR',
  fermi: 'Zeichnung: NASA, gemeinfrei',
  xrism: 'Zeichnung: ESA, CC BY-SA 3.0 IGO',
  sonnensegel: 'Vor dem Start, noch ohne Segel. Foto: NASA/Brandon Torres, gemeinfrei',
};
const ORTE = d => ['landung', 'krater', 'gegend'].includes(d.art) || d.id === 'apollo-11';
const AUF = d => d.auf ?? 'mond';   // auf welcher Kugel ein Ort liegt
const orte = k => daten.dinge.filter(d => ORTE(d) && AUF(d) === k).sort((a, b) => (b.id === 'apollo-11') - (a.id === 'apollo-11'));
const name = id => nach.get(id)?.name ?? id;

// ---------- Zeigen ----------
/** Zeigt ein Ding. getippt: in der Ansicht angetippt, dann bleibt alles, wo es ist. */
function zeige(id, { getippt = false, ansicht = false } = {}) {
  const selbst = nach.get(id); if (!selbst) return;
  const d = gezeigt(selbst), z = d.id;
  wahl = id; zu = false; termin = null;
  if (getippt && !ansicht) { if (modus === 'globus') szene.markiere(id); }
  else if (AM_HIMMEL(d)) { if (!(modus === 'himmel' && getippt)) { setze('himmel'); ziel = ['sternbild', 'fixstern', 'nebel', 'punkt'].includes(d.art) && z !== 'sternbild' ? { id:z, ding:z, name:selbst.name, art:{ sternbild:'bild', fixstern:'stern', nebel:'nebel', punkt:'nebel' }[d.art] } : null; himmel.wahl = z; richte(z); } }
  else if (d.art === 'system' || d.bahn) setze('system');
  else if (fluege[z]) { if (!(modus === 'flug' && koerper === z && getippt)) setze('flug', z); }
  else if (ORTE(d)) { if (modus !== 'globus' || koerper !== AUF(d)) setze('globus', AUF(d)); else { szene.zuOrt(d); szene.markiere(z); } }
  else if (d.art === 'modell') setze('modell', z);
  else if (d.art === 'mission') setze(bahnen[z] ? 'reise' : 'schiff', z);
  else if (d.art === 'fahrzeug') setze('schiff', z);
  else if (d.art === 'erdsatellit') setze('live', z);
  else setze('globus', z);
  male(); adresse();
}
/** Wechselt die Ansicht zu dem Ding, das schon gewählt ist */
function ansehen(art, id) { wahl = id; zu = false; setze(art, id); male(); adresse(); }
function setze(neu, was = null) {
  if (modus === neu && koerper === was) return;
  modus = neu; koerper = was; laeuft = false;
  himmel.c.hidden = neu !== 'himmel'; document.documentElement.classList.toggle('am-himmel', neu === 'himmel');
  if (neu !== 'himmel') { if (himmel.video) kamera(false); if (himmel.lage) himmel.kompass(false); }
  if (neu === 'himmel') { if (jetzt) himmelT = Date.now(); himmel.stelle(himmelT, standort); stelleIss(); ISS.lade().then(() => { if (modus === 'himmel') { stelleHimmel(); male(); } }); }
  else if (neu === 'live') { szene.live(was, ISS.SATS[was].name, nach.get(was).schiff); stelleLive(true); ISS.lade().then(() => { if (modus === 'live') { stelleLive(true); male(); } }); }
  else if (neu === 'system') szene.system(tag);
  else if (neu === 'modell') { stelleModell = modell(szene, was, standort); stelleModell(tag); }
  else if (neu === 'globus') szene.globus(nach.get(was), orte(was), wahl);
  else if (neu === 'schiff') szene.schau(nach.get(was).schiff);
  else if (neu === 'reise') {
    const d = nach.get(was), [a, b] = grenzen();
    reiseT = a; letzteStation = -1;
    tempoReise = REISETEMPO.map(t => t[0]).reduce((x, t) => Math.abs(t - (b - a) / 60) < Math.abs(x - (b - a) / 60) ? t : x);
    szene.reise(was, d.name, d.schiff, bahnen[was], reiseT); szene.reisezeit(reiseT);
  } else { flug = fluege[was]; flugT = 0; blick = 'erde'; letzteStation = -1; szene.flug(flug); szene.flugzeit(flugT); }
  male(); szene.groesse();
  if (neu === 'flug') szene.sieh(blick, flugT), maleBlicke();
  else if (neu === 'globus') { const d = nach.get(wahl); d && ORTE(d) && AUF(d) === was ? szene.zuOrt(d) : nach.get(was).sicht !== undefined || szene.blick(szene.griff.target.clone(), was === 'saturn' ? 8 : 3.6, szene.kamera.position.clone()); }
  else if (neu === 'system') szene.blick(szene.griff.target.clone(), 70, szene.kamera.position.clone());
}
// Von der Person gewählt: die umgebende Seite erfährt es
const erzaehle = () => sage('gewaehlt', { id:P + wahl });
const waehle = (id, was) => { zeige(id, was); erzaehle(); };

const art = d => ({ himmel:'', sternbild:'Sternbild', fixstern:'Stern', nebel:'Deep-Sky-Objekt', ereignis:'Am Himmel', system:'', stern:'Stern', planet:'Planet', zwergplanet:'Zwergplanet', erdsatellit:'Satellit', mond:'Mond', asteroid:'Asteroid', komet:'Komet', guertel:'Gürtel', fahrzeug:'Raumfahrzeug', begriff:'', modell:'', flug:'Flug zum Mond', mission:'Mission', landung:'Landung', krater:'Krater', gegend:'Landschaft' }[d.art] + (['landung', 'krater', 'gegend'].includes(d.art) ? ({ mond:' auf dem Mond', mars:' auf dem Mars', jupiter:' auf dem Jupiter' }[AUF(d)]) : d.bei ? ' von ' + name(d.bei) : ''));
const zeile = d => [art(d), d.jahr].filter(Boolean).join(' · ');

// ---------- Sternschnuppen ----------
// Die großen Ströme, jedes Jahr um dieselbe Zeit: Monat, Tag des Morgens, beste Stunde
const SCHAUER = [['quadrantiden', 'Quadrantiden', 1, 4, 3], ['lyriden', 'Lyriden', 4, 23, 3], ['eta-aquariiden', 'Eta-Aquariiden', 5, 6, 4], ['perseiden', 'Perseiden', 8, 13, 2],
  ['orioniden', 'Orioniden', 10, 22, 3], ['leoniden', 'Leoniden', 11, 18, 3], ['geminiden', 'Geminiden', 12, 14, 1]];
const naechsteSchauer = (ms, n) => [0, 1, 2].flatMap(j => SCHAUER.map(([id, name, m, t, h]) => ({ id, name, ms:new Date(new Date(ms).getFullYear() + j, m - 1, t, h).getTime() })))
  .filter(s => s.ms > ms - 12 * STUNDE).slice(0, n).map(s => { const hell = R.phase(s.ms).hell; return { ...s, mond:hell < .3 ? 'dunkler Himmel' : hell < .7 ? 'Mond stört etwas' : 'heller Mond stört' }; });

// ---------- Bewegte Bilder ----------
const MODELLE = ['tag-nacht', 'jahreszeiten', 'gezeiten'];
// Zeitraum des Reglers, Schritt und Tempo beim Abspielen
const LAUF = { 'tag-nacht':{ dauer:TAG, schritt:300000, tempo:2 * STUNDE }, jahreszeiten:{ dauer:365 * TAG, schritt:TAG, tempo:20 * TAG }, gezeiten:{ dauer:30 * TAG, schritt:STUNDE, tempo:8 * STUNDE } };
const anfang = () => koerper === 'tag-nacht' ? new Date(tag).setHours(0, 0, 0, 0) : koerper === 'jahreszeiten' ? new Date(tag).setHours(12, 0, 0, 0) - (Math.floor((tag - new Date(new Date(tag).getFullYear(), 0, 1)) / TAG)) * TAG : Math.floor(tag / (30 * TAG)) * 30 * TAG;
/** Wie lange die Sonne an diesem Tag über dem Horizont steht, in Minuten */
function tageslaenge(ms, breite) {
  const d = sonnenpunkt(ms).breite * Math.PI / 180, b = breite * Math.PI / 180;
  const c = (Math.sin(-.833 * Math.PI / 180) - Math.sin(b) * Math.sin(d)) / (Math.cos(b) * Math.cos(d));
  return Math.round(Math.acos(Math.min(1, Math.max(-1, c))) / Math.PI * 24 * 60);
}
function modellWerte() {
  const dauer = m => `${Math.floor(m / 60)} Std. ${m % 60} Min.`, paar = [];
  if (koerper === 'tag-nacht') {
    const hoch = R.stelle('sonne', tag, standort).hoch;
    paar.push([standort.name, hoch > -.8 ? 'Tag' : hoch > -6 ? 'Dämmerung' : 'Nacht'], ['Hell an diesem Tag', dauer(tageslaenge(tag, standort.breite))]);
  } else if (koerper === 'jahreszeiten') {
    const s = R.sonne(tag), e = 23.43929 * Math.PI / 180, l = (Math.atan2(s[1] * Math.cos(e) + s[2] * Math.sin(e), s[0]) * 180 / Math.PI + 360) % 360, n = Math.floor(l / 90);
    const zeiten = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
    paar.push(['Im Norden', zeiten[n]], ['Im Süden', zeiten[(n + 2) % 4]], [`Hell in ${standort.name}`, dauer(tageslaenge(tag, standort.breite))]);
  } else {
    const p = R.phase(tag), w = p.winkel % 180, nah = Math.min(w, 180 - w);
    paar.push(['Mond', p.name], ['Flut', nah < 30 ? 'Springflut: besonders hoch' : nah > 60 ? 'Nippflut: besonders niedrig' : 'zwischen Spring- und Nippflut'], ['Bild', 'Wasserberge stark überzeichnet']);
  }
  return paar.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)]);
}

// ---------- Karte ----------
const stationen = () => modus === 'reise' ? (nach.get(koerper).stationen ?? []).map(([t, name]) => ({ t, name })) : flug.stationen;
const zeitpunkt = () => modus === 'reise' ? reiseT : flugT;
const stationNr = () => stationen().reduce((n, s, i) => zeitpunkt() >= s.t - (modus === 'reise' ? .5 : 1) ? i : n, 0);
/** Erster und letzter Tag einer Reise */
const grenzen = () => [bahnen[koerper][0][0], Math.max(bahnen[koerper].at(-1)[0], nach.get(koerper).stationen?.at(-1)[0] ?? 0)];
const mio = p => `${zahl(Math.hypot(...p) * AE / 1e6)} Mio. km`;
function reiseWerte() {
  const p = szene.ortIn(bahnen[koerper], reiseT), e = planet('erde', reiseT * TAG);
  return `${mio(p)} von der Sonne · ${mio(p.map((x, i) => x - e[i]))} von der Erde`;
}
function flugWerte() {
  const t = flugT, z = Object.fromEntries(flug.stationen.map(x => [x.id, x.t]));
  // Solange die Fähre unterwegs ist, zählt sie: Dort sind die Menschen, die landen
  const adler = flug.faehre && t > z.trennung && t < z.kopplung, weg = adler ? flug.faehre : flug.schiff;
  if (adler && t >= z.landung && t <= z.aufstieg) return 'Auf dem Mond';
  const m = szene.ortIn(flug.mond, t), s = szene.ortIn(weg, t), s2 = szene.ortIn(weg, t + 30);
  const zumMond = Math.hypot(...s.map((x, i) => x - m[i])), beimMond = zumMond < 20000;
  // Am Mond zählt das Tempo gegenüber dem Mond
  const m2 = szene.ortIn(flug.mond, t + 30), v = Math.hypot(...s.map((x, i) => (s2[i] - x) - (beimMond ? m2[i] - m[i] : 0))) / 30 * 3600;
  return `${beimMond ? `${zahl(Math.max(0, zumMond - 1737))} km über dem Mond` : `${zahl(Math.max(0, Math.hypot(...s) - 6378))} km von der Erde`} ${t > 720 && t < flug.ende - 600 ? ` · ${zahl(v)} km/h` : ''}`;
}
function maleKarte() {
  const d = nach.get(wahl), k = $('#inhalt'), teile = [], knoepfe = [];
  const knopf = (text, tu) => knoepfe.push(el('button', { type:'button', onclick:tu }, text));
  if (modus === 'himmel') return karteHimmel(k);
  if (modus === 'live') return karteLive(k);
  // Erzählt wird in der Library (gleiche Kennung). Hier steht nur, was man gerade sieht.
  if (d.zeigt && modus !== 'modell') {
    teile.push(el('h1', {}, d.name), el('p', { class:'leise' }, `Zu sehen: ${d.beispiel ?? name(d.zeigt)}`));
    knopf(`${name(d.zeigt)} öffnen`, () => waehle(d.zeigt));
  } else if (modus === 'modell') {
    teile.push(el('h1', {}, d.name), el('dl', { id:'modellWerte' }, ...modellWerte()));
    for (const i of MODELLE) if (i !== koerper) knopf(name(i), () => waehle(i));
    knopf('Erde', () => waehle('erde'));
  } else if ((modus === 'flug' || modus === 'reise') && wahl === koerper) {
    const s = stationen()[stationNr()];
    teile.push(el('h1', {}, s?.name ?? d.name, ' ', s ? el('span', { class:'leise' }, d.name) : ''), el('p', { class:'leise', id:'werte' }, modus === 'flug' ? flugWerte() : reiseWerte()));
    if (d.schiff) knopf('Raumfahrzeug ansehen', () => ansehen('schiff', d.id));
    if (d.auf) knopf('Landestelle ansehen', () => ansehen('globus', d.auf));
  } else {
    teile.push(el('h1', {}, d.name));
    if (d.art !== 'system') teile.push(el('p', { class:'leise' }, modus === 'schiff' && ORTE(d) ? `${zeile(d)} · Raumfahrzeug` : zeile(d)));
    if (PLANETEN.includes(d.id) || (d.bahn && d.art !== 'guertel')) {
      const p = planet(d.id, tag), e = planet('erde', tag), werte = [['Abstand zur Sonne', mio(p)]];
      if (d.id !== 'erde') werte.push(['Abstand zur Erde', mio(p.map((x, i) => x - e[i]))]);
      teile.push(el('dl', {}, ...werte.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])));
    }
    if (d.radius && !d.bahn && !(modus === 'globus' && koerper === d.id)) knopf('Aus der Nähe ansehen', () => zeige(d.id, { getippt:true, ansicht:true }));
    if (d.id === 'sonnensystem') for (const i of ['ceres', 'vesta', 'halley', 'asteroidenguertel', 'kuiperguertel']) knopf(name(i), () => waehle(i));
    if (d.bei) knopf('Zu ' + name(d.bei), () => waehle(d.bei));
    for (const m of daten.dinge.filter(x => x.bei === d.id)) knopf(m.name, () => waehle(m.id));
    if (d.id === 'erde') knopf('Mond', () => waehle('mond'));
    if (d.id === 'erde') for (const i of MODELLE) knopf(name(i), () => waehle(i));
    if (d.id === 'mond') knopf('Gezeiten', () => waehle('gezeiten'));
    if (fluege[d.id] && modus !== 'flug') knopf('Flug ansehen', () => ansehen('flug', d.id));
    if (bahnen[d.id] && !(modus === 'reise' && koerper === d.id)) knopf('Reise ansehen', () => ansehen('reise', d.id));
    if (d.schiff && modus !== 'schiff' && !d.zeigt) knopf('Raumfahrzeug ansehen', () => ansehen('schiff', d.id));
    if (modus === 'schiff' && ORTE(d)) knopf('Landestelle ansehen', () => zeige(d.id));
    if (WANDLER[d.id]) knopf('Am Himmel zeigen', () => amHimmel(d.id));
    if (ISS.SATS[d.id]) knopf(frage(d.id), () => ansehen('live', d.id));
    if (d.ziel && !ORTE(d)) knopf('Ziel ansehen', () => waehle(d.ziel));
  }
  if (knoepfe.length) teile.push(el('div', { class:'reihe' }, ...knoepfe));
  k.replaceChildren(...teile);
}
function male() {
  if (!wahl) return;
  const d = nach.get(wahl), zeitlich = modus === 'flug' || modus === 'reise', titel = d.name;
  document.title = titel + ' · Observatory';
  if (modus === 'system') szene.extra(gezeigt(d).id);
  maleKarte(); $('#karte').hidden = zu;
  for (const k of document.querySelectorAll('#arten button')) k.setAttribute('aria-pressed', k.dataset.id ? k.dataset.id === (modus === 'system' ? 'sonnensystem' : modus === 'globus' ? koerper : modus === 'himmel' ? 'sternbild' : '') : ['flug', 'reise', 'schiff', 'live'].includes(modus));
  const oben = modus === 'himmel';
  $('#zeit').hidden = ['globus', 'schiff', 'live'].includes(modus); $('#tempo').hidden = modus === 'modell'; $('#blicke').hidden = modus !== 'flug'; $('#himmelwerk').hidden = !oben;
  $('#tag').hidden = $('#heute').hidden = modus !== 'system' && modus !== 'modell' && !oben; $('#heute').textContent = oben ? 'Jetzt' : 'Heute';
  $('#regler').hidden = $('#uhr').hidden = !zeitlich && !oben && modus !== 'modell'; $('#davor').hidden = $('#danach').hidden = !zeitlich;
  if (oben) $('#regler').setAttribute('aria-label', 'Uhrzeit');
  if (zeitlich) { const r = $('#regler'), [a, b] = modus === 'flug' ? [0, flug.ende] : grenzen(); r.min = a; r.max = b; r.step = modus === 'flug' ? 60 : .5; r.setAttribute('aria-label', modus === 'flug' ? 'Zeit im Flug' : 'Zeit der Reise'); }
  $('#tempo').replaceChildren(...(modus === 'flug' ? [[600, '10 Min./s'], [3600, '1 Std./s'], [21600, '6 Std./s']] : modus === 'reise' ? REISETEMPO : oben ? [[600000, '10 Min./s'], [STUNDE, '1 Std./s'], [TAG, '1 Tag/s']] : [[1, '1 Tag/s'], [7, '1 Woche/s'], [30, '1 Monat/s'], [365, '1 Jahr/s']])
    .map(([w, t]) => el('option', { value:w }, t)));
  $('#tempo').value = modus === 'flug' ? tempoFlug : modus === 'reise' ? tempoReise : oben ? tempoHimmel : tempoSystem;
  maleZeit();
  $('#kasten').href = imBaukasten(P + wahl);
}
let letzteStation = -1;
function maleZeit() {
  hbZeige($('#los'), laeuft ? 'pause' : 'start'); $('#los').setAttribute('aria-label', laeuft ? 'Anhalten' : 'Abspielen');
  if (modus === 'himmel') {
    // Der Regler läuft von Mittag zu Mittag, damit die Nacht am Stück liegt
    const r = $('#regler'), a = mittag(himmelT); r.min = a; r.max = a + TAG - 300000; r.step = 300000; r.value = himmelT;
    $('#uhr').textContent = `${kurzTag(himmelT)} ${new Date(himmelT).getFullYear()}, ${uhrzeit(himmelT)} Uhr`;
    if (document.activeElement !== $('#tag')) $('#tag').value = [new Date(himmelT).getFullYear(), new Date(himmelT).getMonth() + 1, new Date(himmelT).getDate()].map(n => String(n).padStart(2, '0')).join('-');
  }
  if (modus === 'modell') {
    const r = $('#regler'), a = anfang(), l = LAUF[koerper]; r.min = a; r.max = a + l.dauer - l.schritt; r.step = l.schritt; r.value = tag; r.setAttribute('aria-label', 'Zeit');
    $('#uhr').textContent = `${kurzTag(tag)} ${new Date(tag).getFullYear()}` + (koerper === 'jahreszeiten' ? '' : `, ${uhrzeit(tag)} Uhr`);
    const w = $('#modellWerte'); if (w) w.replaceChildren(...modellWerte());
  }
  if (modus === 'system' || modus === 'modell') { const t = new Date(tag).toISOString().slice(0, 10); if (document.activeElement !== $('#tag')) $('#tag').value = t; }
  if (modus === 'flug' || modus === 'reise') {
    $('#regler').value = zeitpunkt();
    const z = new Date(modus === 'flug' ? (flug.start + flugT) * 1000 : reiseT * TAG);
    $('#uhr').textContent = modus === 'flug' ? `${datum(z)}, ${z.toISOString().slice(11, 16)} Weltzeit` : datum(z);
    const n = stationNr();
    if (n !== letzteStation) { letzteStation = n; if (wahl === koerper) maleKarte(); }
    const w = $('#werte'); if (w && wahl === koerper) w.textContent = modus === 'flug' ? flugWerte() : reiseWerte();
  }
}
function setzeFlug(t) { flugT = Math.min(flug.ende, Math.max(0, t)); szene.flugzeit(flugT); maleZeit(); }
function setzeReise(t) { const [a, b] = grenzen(); reiseT = Math.min(b, Math.max(a, t)); szene.reisezeit(reiseT); maleZeit(); if (nach.get(wahl).radius) maleKarte(); }
const setzeZeit = t => modus === 'reise' ? setzeReise(t) : setzeFlug(t);
const amEnde = () => modus === 'flug' ? flugT >= flug.ende : modus === 'reise' && reiseT >= grenzen()[1];
function setzeTag(ms) { tag = Math.min(Date.UTC(2050, 11, 31), Math.max(Date.UTC(1800, 0, 1), ms));
  if (modus === 'modell') { stelleModell(tag); maleZeit(); return; }
  szene.stelle(tag); maleZeit(); if (nach.get(wahl).radius) maleKarte(); }
function springe(n) {
  const alle = stationen(); if (!alle.length) return;
  const s = alle[Math.min(alle.length - 1, Math.max(0, n))];
  laeuft = false; zu = false; wahl = koerper; letzteStation = -1;
  setzeZeit(s.t); male(); szene.groesse();
  if (modus === 'flug') { blick = s.blick; szene.sieh(blick, flugT); maleBlicke(); }
}
let vorher = null, kartenUhr = 0;
function lauf(jetzt) {
  if (!laeuft) { vorher = null; return; }
  const s = vorher === null ? 0 : Math.min(.1, (jetzt - vorher) / 1000); vorher = jetzt;
  if (modus === 'himmel') { setzeHimmel(himmelT + s * tempoHimmel); if ((kartenUhr += s) > .3) { kartenUhr = 0; maleKarte(); } }
  else if (modus === 'modell') { tag += s * LAUF[koerper].tempo; stelleModell(tag); }
  else if (modus === 'system') { tag += s * tempoSystem * 86400000; szene.stelle(tag); if ((kartenUhr += s) > .3) { kartenUhr = 0; if (nach.get(wahl).radius) maleKarte(); } }
  else if (modus === 'flug' || modus === 'reise') { setzeZeit(zeitpunkt() + s * (modus === 'flug' ? tempoFlug : tempoReise)); if (amEnde()) laeuft = false; }
  maleZeit(); if (laeuft) requestAnimationFrame(lauf);
}
function maleBlicke() { for (const k of $('#blicke').children) k.setAttribute('aria-pressed', k.dataset.blick === szene.fokus); }

// ---------- Der Himmel ----------
const mittag = ms => { const d = new Date(ms); if (d.getHours() < 12) d.setDate(d.getDate() - 1); d.setHours(12, 0, 0, 0); return d.getTime(); };
/** Satelliten über dem Horizont im Sonnenlicht; die ohne eigene Seite nur, wenn es unten dunkel ist */
function stelleIss() {
  const dunkel = R.stelle('sonne', himmelT, standort).hoch < -6, liste = [...Object.keys(ISS.SATS).map(id => ({ id })), ...(dunkel ? ISS.helle : [])];
  himmel.sats = liste.flatMap(({ id, name }) => { const p = ISS.gilt(id, himmelT) && ISS.vomOrt(id, himmelT, standort); return p && p.hoch > (ISS.SATS[id] ? 0 : 10) && p.hell ? [{ id, name, ...p }] : []; });
  // Eine Starlink-Kette: jeder ein Punkt, nur der mittlere sichtbare trägt den Namen
  if (dunkel) for (const k of ISS.ketten) {
    const da = k.glieder.flatMap(g => { const p = ISS.gilt(g, himmelT) && ISS.vomOrt(g, himmelT, standort); return p && p.hoch > 10 && p.hell ? [{ id:g, name:'', kette:k.id, ...p }] : []; });
    if (da.length) da[da.length >> 1].name = k.name;
    himmel.sats.push(...da);
  }
  // Der gewählte: seine Bahn der nächsten 6 Minuten, alle 15 Sekunden ein Punkt
  const id = ziel?.art === 'sat' && ziel.id;
  himmel.bahn = id && ISS.gilt(id, himmelT) ? Array.from({ length:25 }, (_, i) => ISS.vomOrt(id, himmelT + i * 15000, standort)?.v).filter(Boolean) : null;
}
function stelleHimmel() { stelleIss(); himmel.stelle(himmelT, standort); }
function setzeHimmel(ms, bleibtJetzt = false) {
  himmelT = Math.min(Date.UTC(2050, 11, 31), Math.max(Date.UTC(1800, 0, 1), ms)); jetzt = bleibtJetzt; stelleHimmel();
  // Ein angetippter Stern zieht mit dem Himmel weiter
  if (ziel) ziel.v = himmel.ortVon(ziel.id) ?? ziel.v;
  maleZeit();
}
/** Dreht den Blick zu dem, was gewählt ist */
function richte(id) {
  const d = nach.get(id);
  if (id === 'sternschnuppe') { const s = naechsteSchauer(himmelT, 1)[0]; himmel.wahl = s.id; himmel.zeige(himmel.ortVon(s.id)); return; }
  if (id === 'satellit' || id === 'starlink') return;
  if (d?.art === 'ereignis') { const w = id === 'sonnenfinsternis' ? 'sonne' : 'mond'; himmel.wahl = w; himmel.zeige(himmel.ortVon(w)); return; }
  const v = id === 'sternbild' ? null : himmel.ortVon(id); if (v) himmel.zeige(v);
}
function amHimmel(id) { wahl = 'sternbild'; if (ISS.SATS[id]) setzeHimmel(Date.now(), true); zu = false; setze('himmel'); ziel = { id, ding:id, name:nach.get(id)?.name ?? id, art:ISS.SATS[id] ? 'sat' : 'wandler' }; himmel.wahl = id; if (nach.has(id)) wahl = id; richte(id); male(); szene.groesse(); adresse(); erzaehle(); }
function amHimmelGetippt(z) {
  zu = false; termin = null; ziel = z; himmel.wahl = z.ding ?? z.id; stelleIss(); himmel.male();
  wahl = z.ding ?? 'sternbild'; male(); adresse(); if (z.ding) erzaehle();
}
/** Springt am Himmel zu einem Zeitpunkt und sieht dorthin */
function beiTermin(ms, was, feld, merke = null) {
  termin = merke; laeuft = false; setzeHimmel(ms); ziel = null; himmel.wahl = was; if (feld) himmel.feld = feld;
  stelleIss(); const v = himmel.ortVon(was); if (v) himmel.zeige(v); maleKarte();
}
const zeilen = (...z) => el('div', { class:'zeilen' }, ...z);
const zeileKnopf = (was, text, tu) => el('button', { type:'button', onclick:tu }, el('b', {}, was), el('span', {}, text));
const liegt = v => { const { hoch, az } = R.hoehe(v); return hoch < 0 ? 'unter dem Horizont' : `im ${R.richtung(az)}, ${Math.round(hoch)}° hoch`; };
const FINSTER = { sonne:{ total:'Totale Sonnenfinsternis', 'ringförmig':'Ringförmige Sonnenfinsternis', partiell:'Teilweise Sonnenfinsternis' },
  mond:{ total:'Totale Mondfinsternis', partiell:'Teilweise Mondfinsternis', Halbschatten:'Halbschatten-Mondfinsternis' } };
const finsterHier = f => !f.hier ? 'hier nicht zu sehen' : f.art === 'sonne' ? `hier ${Math.max(1, Math.round(f.hier.anteil * 100))} % verdeckt, ${uhrzeit(f.hier.ms)} Uhr` : `hier zu sehen, ${uhrzeit(f.ms)} Uhr`;
/** Was sieht man in der kommenden (oder laufenden) Nacht? */
function nacht(ms, ort) {
  const a = mittag(ms), dunkel = [];
  for (let t = a; t < a + TAG; t += 600000) if (R.stelle('sonne', t, ort).hoch < -6) dunkel.push(t);
  const planeten = ['venus', 'jupiter', 'mars', 'saturn', 'merkur'].flatMap(id => {
    const gut = dunkel.filter(t => R.stelle(id, t, ort).hoch > 7);
    if (!gut.length) return [];
    const beste = gut.reduce((x, t) => R.stelle(id, t, ort).hoch > R.stelle(id, x, ort).hoch ? t : x);
    return [{ id, von:gut[0], bis:gut.at(-1), beste, az:R.stelle(id, beste, ort).az, ganz:gut[0] === dunkel[0], bisEnde:gut.at(-1) === dunkel.at(-1) }];
  });
  return { planeten, dunkel };
}
const wann = p => p.ganz && p.bisEnde ? 'die ganze Nacht' : p.ganz ? `am Abend bis ${uhrzeit(p.bis)}` : p.bisEnde ? `ab ${uhrzeit(p.von)} bis zum Morgen` : `${uhrzeit(p.von)}–${uhrzeit(p.bis)}`;
/** Teure Rechnungen nur, wenn sich Nacht oder Ort ändern */
function vorausschau() {
  const key = [mittag(himmelT), standort.breite, standort.laenge, ...Object.keys(ISS.SATS).map(id => ISS.gilt(id, himmelT))].join();
  if (termine?.key !== key) termine = { key, ...nacht(himmelT, standort), finster:R.finsternisse(mittag(himmelT), standort, 12),
    sats:Object.keys(ISS.SATS).flatMap(id => ISS.gilt(id, himmelT) ? ISS.ueberfluege(id, mittag(himmelT), standort, 1, 2) : []) };
  return termine;
}
const ueberflug = (u, mitName) => zeileKnopf(`${mitName === true ? ISS.name(u.id) + ', ' : ''}${kurzTag(u.von)}, ${uhrzeit(u.von)}`, `${R.richtung(u.vonAz)} → ${R.richtung(u.bisAz)}, ${Math.round(u.hoch)}° hoch, ${Math.max(1, Math.round((u.bis - u.von) / 60000))} Min.`, () => {
  if (modus !== 'himmel') amHimmel(u.id); beiTermin(u.top, u.id, 0, { titel:`${ISS.name(u.id)} zu sehen (${R.richtung(u.vonAz)} nach ${R.richtung(u.bisAz)})`, ms:u.von, dauer:u.bis - u.von, vorher:15 });
});
const finsterZeile = f => zeileKnopf(langTag(f.ms), `${FINSTER[f.art][f.typ]} · ${finsterHier(f)}`, () => beiTermin(f.hier?.ms ?? f.ms, f.art, 40, { titel:FINSTER[f.art][f.typ], ms:f.hier?.ms ?? f.ms, dauer:STUNDE, vorher:60 }));
function karteHimmel(k) {
  const d = nach.get(wahl), teile = [], knoepfe = [];
  const knopf = (text, tu) => knoepfe.push(el('button', { type:'button', onclick:tu }, text));
  if (d.id === 'satellit') satelliten(teile);
  else if (d.id === 'starlink' && !ziel) teile.push(el('h1', {}, d.name), el('p', { class:'leise' }, 'Frisch gestartete Satelliten, die noch als Lichterkette fliegen'), starlinkListe());
  else if (d.art === 'ereignis' && ziel?.art !== 'sat') {
    teile.push(el('h1', {}, d.name), el('p', { class:'leise' }, d.id === 'mondphasen' ? `Jetzt: ${himmel.phase.name}, ${Math.round(himmel.phase.hell * 100)} % beleuchtet` : `für ${standort.name}`));
    if (d.id === 'mondphasen') teile.push(zeilen(...R.naechstePhasen(himmelT, 8).map(p => zeileKnopf(R.PHASEN[p.nr], `${langTag(p.ms)}, ${uhrzeit(p.ms)} Uhr`, () => beiTermin(p.ms, 'mond', 40, { titel:R.PHASEN[p.nr], ms:p.ms, dauer:STUNDE, vorher:60 })))));
    else if (d.id === 'sternschnuppe') teile.push(zeilen(...naechsteSchauer(himmelT, 7).map(s => zeileKnopf(s.name, `Nacht auf ${kurzTag(s.ms)} ${new Date(s.ms).getFullYear()} · ${s.mond}`,
      () => beiTermin(s.ms, s.id, 100, { titel:`Sternschnuppen: ${s.name}`, ms:s.ms - 3 * STUNDE, dauer:3 * STUNDE, vorher:60 })))));
    else teile.push(zeilen(...R.finsternisse(himmelT, standort, 8, [d.id === 'sonnenfinsternis' ? 'sonne' : 'mond']).map(finsterZeile)));
  } else if (ziel) {
    const v = himmel.ortVon(ziel.id), id = ziel.id;
    const kette = ISS.ketten.find(x => x.id === ziel.id);
    teile.push(el('h1', {}, ziel.name), el('p', { class:'leise' }, kette ? `${kette.glieder.length} Satelliten dicht hintereinander. Wie hell sie sind, lässt sich nicht vorhersagen.` : d.zeigt ? `Am Himmel zu finden: ${d.beispiel}` : { stern:'Stern', nebel:id === 'andromeda' ? 'Galaxie' : 'Gasnebel', bild:'Sternbild', sat:'am Himmel' }[ziel.art] ?? (id === 'sonne' ? 'Stern' : id === 'mond' ? `${himmel.phase.name}, ${Math.round(himmel.phase.hell * 100)} % beleuchtet` : 'Planet')));
    const werte = [['Jetzt', v ? liegt(v) : 'unter dem Horizont']];
    if (ziel.art !== 'sat') {
      const was = WANDLER[id] ? id : null;
      let fest = null;
      if (!was) { const i = himmel.sterne.findIndex(s => (s.ding ?? s.name) === id); fest = i >= 0 ? himmel.sterne[i].v : himmel.bilder.find(b => b.ding === id)?.v ?? himmel.orte.find(o => o.id === id)?.v; }
      if (was || fest) {
        const { auf, unter } = R.aufUnter(was ?? fest, himmelT, standort);
        if (auf) werte.push(['Aufgang', `${uhrzeit(auf)} Uhr`]);
        if (unter) werte.push(['Untergang', `${uhrzeit(unter)} Uhr`]);
        if (!auf && !unter && v) werte.push(['Lauf', R.hoehe(v).hoch > 0 ? 'geht hier nie unter' : 'geht hier nie auf']);
      }
      if (ziel.art === 'wandler' && id !== 'sonne' && id !== 'mond') werte.push(['Abstand', `${zahl(R.wandler(id, himmelT).weit / 1e6)} Mio. km`]);
      if (id === 'mond') werte.push(['Abstand', `${zahl(Math.hypot(...R.mond(himmelT)))} km`]);
    }
    teile.push(el('dl', {}, ...werte.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])));
    if (ISS.SATS[id]) { knopf(frage(id), () => { wahl = id; ansehen('live', id); }); teile.push(...satTeile(id)); }
    else if (ziel.art === 'sat') { if (ISS.bahn(id)) teile.push(el('dl', {}, ...bahnWerte(id))); teile.push(...satTeile(id)); }
    else if (WANDLER[id]) knopf('Aus der Nähe ansehen', () => zeige(id));
    if (v && R.hoehe(v).hoch > -15) knopf('Dorthin sehen', () => himmel.zeige(v));
    knopf('Übersicht', () => { ziel = null; himmel.wahl = null; wahl = 'sternbild'; stelleIss(); male(); adresse(); himmel.male(); });
  } else {
    const t = vorausschau(), p = himmel.phase;
    teile.push(el('h1', {}, 'Sternenhimmel'), el('p', { class:'leise' }, `${standort.name} · Nacht auf ${kurzTag(mittag(himmelT) + TAG)}`));
    const liste = [];
    const mondlauf = R.aufUnter('mond', mittag(himmelT), standort);
    liste.push(zeileKnopf('Mond', `${p.name}, ${Math.round(p.hell * 100)} %${mondlauf.auf ? ` · auf ${uhrzeit(mondlauf.auf)}` : ''}${mondlauf.unter ? ` · unter ${uhrzeit(mondlauf.unter)}` : ''}`, () => { amHimmelGetippt({ id:'mond', ding:'mond', name:'Mond', art:'wandler' }); richte('mond'); }));
    for (const q of t.planeten) liste.push(zeileKnopf(WANDLER[q.id][0], `${wann(q)}, im ${R.richtung(q.az)}`, () => { beiTermin(q.beste, q.id); amHimmelGetippt({ id:q.id, ding:q.id, name:WANDLER[q.id][0], art:'wandler' }); }));
    if (!t.planeten.length) liste.push(el('p', {}, t.dunkel.length ? 'Kein heller Planet in dieser Nacht.' : 'Hier wird es in dieser Nacht nicht dunkel.'));
    for (const u of t.sats) liste.push(ueberflug(u, true));
    const f = t.finster.find(f => f.hier);
    if (f) liste.push(finsterZeile(f));
    const abend = t.dunkel.find(x => x >= mittag(himmelT));
    if (abend && R.stelle('sonne', himmelT, standort).hoch > -6) knopf('Wenn es dunkel ist', () => beiTermin(abend + STUNDE / 2, null));
    knopf('Mondphasen', () => waehle('mondphasen'));
    knopf('Finsternisse', () => waehle('sonnenfinsternis'));
    knopf('Sternschnuppen', () => waehle('sternschnuppe'));
    knopf('Satelliten', () => waehle('satellit'));
    teile.push(el('div', { class:'reihe' }, ...knoepfe.splice(0)), zeilen(...liste));
  }
  if (d.id === 'sonnenfinsternis') knopf('Mondfinsternisse', () => waehle('mondfinsternis'));
  // Oben auf der Karte, unter langen Listen fände man ihn nicht
  if (termin?.ms > Date.now()) teile.splice(2, 0, el('div', { class:'reihe' }, el('button', { type:'button', onclick:() => merken(termin) }, 'Erinnern')));
  if (knoepfe.length) teile.push(el('div', { class:'reihe' }, ...knoepfe));
  k.replaceChildren(...teile);
}

// ---------- Satelliten ----------
const frage = id => id === 'iss' || id === 'tiangong' ? 'Wo ist sie gerade?' : id === 'hubble' ? 'Wo ist es gerade?' : 'Wo ist er gerade?';
const bahnWerte = id => { const b = ISS.bahn(id); return b ? [['Einmal rum', `${zahl(b.umlauf)} Minuten`], ['Bahn', `${zahl(b.neigung)}° zum Äquator`]].flatMap(([a, w]) => [el('dt', {}, a), el('dd', {}, w)]) : []; };
/** Die Übersicht: was gerade über dir ist, und alle mit eigener Seite */
function satelliten(teile) {
  const jetztDa = himmel.sats.filter(s => s.hoch > 10 && !(s.kette && !s.name));
  teile.push(el('h1', {}, 'Satelliten'), el('p', { class:'leise' }, jetztDa.length ? `Gerade über ${standort.name} im Sonnenlicht: ${jetztDa.length}` : `Gerade ist über ${standort.name} keiner zu sehen.`));
  teile.push(zeilen(...jetztDa.sort((a, b) => b.hoch - a.hoch).slice(0, 12).map(s => zeileKnopf(s.kette ? 'Starlink-Kette' : ISS.name(s.id), liegt(s.v), () => {
    amHimmelGetippt(s.kette ? { id:s.kette, art:'sat', name:s.name, ding:'starlink', v:s.v } : { id:s.id, art:'sat', name:ISS.SATS[s.id]?.titel ?? s.name, ding:ISS.SATS[s.id] ? s.id : undefined, v:s.v }); himmel.zeige(s.v);
  }))), ...meldeTeile(), el('h3', {}, 'Starlink-Ketten'), starlinkListe(), el('h3', {}, 'Bekannte Satelliten'), zeilen(...Object.keys(ISS.SATS).map(id => zeileKnopf(ISS.SATS[id].name, [nach.get(id).jahr && `seit ${nach.get(id).jahr}`].filter(Boolean).join(''), () => waehle(id)))));
}

/** Die frischen Ketten; antippen zeigt, wann sie vorbeikommt */
function starlinkListe() {
  if (!ISS.ketten.length) return el('p', { class:'leise' }, 'Zurzeit ist keine frische Kette unterwegs, oder es fehlt das Netz.');
  return zeilen(...ISS.ketten.map(k => zeileKnopf(`${k.glieder.length} Satelliten`, `Start ${k.start.replace('-', ', Nummer ')}`, () => {
    if (modus !== 'himmel') amHimmel('starlink');
    amHimmelGetippt({ id:k.id, art:'sat', name:k.name, ding:'starlink' }); const v = himmel.ortVon(k.id); if (v) { himmel.zeige(v); ziel.v = v; }
  })));
}

// ---------- Helle Überflüge melden ----------
const MELDEN = 'sternwarte-melden';
const meldenAn = () => { try { return localStorage.getItem(MELDEN) === 'ja'; } catch { return false; } };
const merkeMelden = an => { try { an ? localStorage.setItem(MELDEN, 'ja') : localStorage.removeItem(MELDEN); } catch {} };
/** Die nächsten, die sich lohnen: hoch am Himmel und nicht mitten in der Nacht (5 bis 24 Uhr), höchstens zehn in fünf Tagen */
function helleUeberfluege() {
  const t = Date.now(), ids = ['iss', 'tiangong', 'hubble', ...ISS.ketten.map(k => k.id)];
  return ids.flatMap(id => ISS.gilt(id, t) ? ISS.ueberfluege(id, t + 11 * 60000, standort, 30, 5).filter(u => u.hoch >= (id.startsWith('kette-') ? 30 : 40) && new Date(u.von).getHours() >= 5) : [])
    .sort((a, b) => a.von - b.von).slice(0, 10)
    .map(u => ({ auto:true, ms:u.von - 10 * 60000, titel:`${ISS.name(u.id)} zu sehen`, text:`${kurzTag(u.von)}, ${uhrzeit(u.von)} Uhr, ${R.richtung(u.vonAz)} nach ${R.richtung(u.bisAz)}, ${Math.round(u.hoch)}° hoch, von ${standort.name}`.slice(0, 200) }));
}
/** Ersetzt die selbst eingetragenen Meldungen durch die aktuellen; von Hand bestellte bleiben */
async function fuelleNach() {
  const neu = helleUeberfluege(), hand = Wecker.termine().filter(x => !x.auto);
  await Wecker.setze([...hand, ...neu].sort((a, b) => a.ms - b.ms).slice(0, 30));
  return neu.length;
}
let meldeSatz = '';
function meldeTeile() {
  if (!Wecker.moeglich()) return [];
  const an = meldenAn(), sage = s => { meldeSatz = s; male(); };
  return [el('div', { class:'reihe' }, el('button', { type:'button', id:'helleMelden', 'aria-pressed':String(an), onclick:async () => {
    sage('Einen Augenblick …');
    try {
      if (an) { merkeMelden(false); await Wecker.setze(Wecker.termine().filter(x => !x.auto)); return sage('Abbestellt.'); }
      // Auch wenn gerade nichts ansteht, jetzt um Erlaubnis fragen, solange der Finger noch gilt
      if (await Notification.requestPermission() !== 'granted') throw Error('Meldungen sind für diese Seite gesperrt. Das lässt sich in den Einstellungen des Browsers ändern.');
      await ISS.lade(); const n = await fuelleNach(); merkeMelden(true);
      sage(n ? `Bestellt: ${n} helle Überflüge, je 10 Minuten vorher.` : 'In den nächsten Tagen gibt es keinen hellen Überflug. Beim nächsten Öffnen schaut die App wieder nach.');
    } catch (f) { sage(f.message); }
  } }, 'Helle Überflüge melden')),
    el('p', { class:'leise', 'aria-live':'polite' }, meldeSatz || 'ISS, Tiangong und Starlink-Ketten. Öffne die App alle paar Tage, dann kommen neue Meldungen dazu.')];
}

// ---------- Ein Satellit über der Erde ----------
function satTeile(id) {
  if (!ISS.gilt(id, Date.now())) return [el('p', { class:'leise' }, 'Ohne Netz sind keine aktuellen Bahndaten da.')];
  const u = ISS.ueberfluege(id, Date.now(), standort, 3);
  return [el('p', { class:'leise' }, u.length ? `Zu sehen über ${standort.name}:` : `In den nächsten Tagen über ${standort.name} nicht zu sehen.`), ...(u.length ? [zeilen(...u.map(x => ueberflug(x)))] : [])];
}
function karteLive(k) {
  const id = koerper, d = nach.get(id), p = ISS.gilt(id, Date.now()) && ISS.ueber(id, Date.now()), teile = [el('h1', {}, ISS.SATS[id].titel), el('p', { class:'leise' }, `Satellit · seit ${d.jahr} im All · gerade hier`)];
  if (p) teile.push(el('dl', { id:'issWerte' }, ...issWerte(p)), el('dl', {}, ...bahnWerte(id)));
  if (FOTOS[id]) teile.push(el('figure', {}, el('img', { src:`bilder/sat/${id}.jpg`, alt:d.name }), el('figcaption', { class:'leise' }, FOTOS[id])));
  teile.push(...satTeile(id), el('div', { class:'reihe' }, el('button', { type:'button', onclick:() => ansehen('schiff', id) }, 'Raumfahrzeug ansehen'), el('button', { type:'button', onclick:() => amHimmel(id) }, 'Am Himmel zeigen')));
  k.replaceChildren(...teile);
}
const grad = (w, plus, minus) => `${Math.abs(w).toFixed(1).replace('.', ',')}° ${w < 0 ? minus : plus}`;
const issWerte = p => [['Über', `${grad(p.breite, 'Nord', 'Süd')}, ${grad(p.laenge, 'Ost', 'West')}`], ['Höhe', `${zahl(p.hoehe)} km`], ['Tempo', `${zahl(p.tempo)} km/h`]]
  .flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)]);
function stelleLive(hin = false) {
  const t = Date.now(), id = koerper, p = ISS.gilt(id, t) ? ISS.ueber(id, t) : null;
  const bahn = p ? Array.from({ length:96 }, (_, i) => ISS.ueber(id, t + (i - 12) * 60000)) : [];
  const s = R.sonne(t), h = R.horizont(t, { breite:0, laenge:0 })(s), l = Math.hypot(...h);
  // Punkt, über dem die Sonne steht
  const sonne = { breite:Math.asin(h[1] / l) * 180 / Math.PI, laenge:Math.atan2(h[0], h[2]) * 180 / Math.PI };
  szene.issOrt(p, bahn, sonne, standort, hin);
  const w = $('#issWerte'); if (w && p) w.replaceChildren(...issWerte(p));
}
setInterval(() => {
  if (document.hidden || !szene) return;
  if (modus === 'live') stelleLive();
  else if (modus === 'himmel' && !laeuft) {
    if (jetzt && Date.now() - himmelT > (himmel.sats.length || himmel.video ? 900 : 15000)) setzeHimmel(Date.now(), true);
  }
}, 1000);

// ---------- Erinnern ----------
// Ohne eigenen Dienst: Der Termin geht in den Kalender des Handys, der erinnert dann
const kalenderZeit = ms => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, '');
function merken({ titel, ms, dauer, vorher }) {
  const text = `Von ${standort.name} aus. Observatory: ${ADRESSE}`, bis = ms + Math.max(dauer, 300000);
  $('#kalenderwas').textContent = `${titel}, ${langTag(ms)}, ${uhrzeit(ms)} Uhr`;
  $('#google').href = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action:'TEMPLATE', text:titel, dates:`${kalenderZeit(ms)}/${kalenderZeit(bis)}`, details:text });
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Observatory//DE', 'BEGIN:VEVENT', `UID:${ms}-${titel.length}@observatory`, `DTSTAMP:${kalenderZeit(Date.now())}`, `DTSTART:${kalenderZeit(ms)}`, `DTEND:${kalenderZeit(bis)}`,
    `SUMMARY:${titel}`, `DESCRIPTION:${text}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${titel}`, `TRIGGER:-PT${vorher}M`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = $('#ics'); URL.revokeObjectURL(a.href); a.href = URL.createObjectURL(new Blob([ics], { type:'text/calendar' }));
  gemerkt = { ms:Math.max(ms - vorher * 60000, Date.now() + 5000), titel, text:`${kurzTag(ms)}, ${uhrzeit(ms)} Uhr, von ${standort.name}`.slice(0, 200) };
  $('#meldung').hidden = !Wecker.moeglich(); meldeStand();
  oeffne($('#kalender'));
}
let gemerkt = null;
function meldeStand(satz) {
  const n = Wecker.termine().length;
  $('#meldestand').textContent = satz ?? (n ? `Bestellt: ${n} ${n === 1 ? 'Meldung' : 'Meldungen'}.` : '');
  $('#abbestellen').hidden = !n;
}
async function bestelle(liste, satz) {
  meldeStand('Einen Augenblick …');
  try { await Wecker.setze(liste); meldeStand(satz); } catch (f) { meldeStand(f.message); }
}
// Höchstens 30 auf einmal, die nächsten zuerst; derselbe Termin nur einmal
const dazu = t => [...Wecker.termine().filter(x => x.titel !== t.titel || x.ms !== t.ms), t].sort((a, b) => a.ms - b.ms).slice(0, 30);
$('#melden').onclick = () => bestelle(dazu(gemerkt), `Bestellt. Die Meldung kommt ${kurzTag(gemerkt.ms)} um ${uhrzeit(gemerkt.ms)} Uhr.`);
$('#probe').onclick = () => bestelle(dazu({ ms:Date.now() + 40000, titel:'Probe aus der Sternwarte', text:'So sieht eine Meldung aus.' }), 'Unterwegs. Sie kommt in etwa einer Minute, auch wenn du die App schließt.');
$('#abbestellen').onclick = () => { merkeMelden(false); bestelle([], 'Alles abbestellt.'); };

// ---------- Standort ----------
function setzeOrt(o) {
  standort = o; try { localStorage.setItem(ORT_SPEICHER, JSON.stringify(o)); } catch {}
  $('#ortwahl').close(); $('#ortmeldung').textContent = '';
  if (modus === 'himmel') { stelleHimmel(); male(); } else if (modus === 'live') { stelleLive(); male(); }
  else if (modus === 'modell') { stelleModell = modell(szene, koerper, standort); stelleModell(tag); male(); }
}
$('#orte').append(...STAEDTE.map(([name, breite, laenge]) => el('button', { type:'button', onclick:() => setzeOrt({ name, breite, laenge }) }, name)));
$('#hier').onclick = () => {
  $('#ortmeldung').textContent = 'Wird gesucht …';
  const nein = () => $('#ortmeldung').textContent = 'Der Standort ließ sich nicht bestimmen. Wähle eine Stadt in der Nähe.';
  if (!navigator.geolocation) return nein();
  // Auf eine Nachkommastelle (rund 10 km) genügt
  navigator.geolocation.getCurrentPosition(p => setzeOrt({ name:'Dein Standort', breite:Math.round(p.coords.latitude * 10) / 10, laenge:Math.round(p.coords.longitude * 10) / 10 }), nein, { timeout:15000 });
};
$('#wahlOrt').onclick = () => oeffne($('#ortwahl'));
// Kamera: der echte Himmel hinter der Zeichnung
const hinweis = text => { $('#hinweis').textContent = text; $('#hinweis').hidden = !text; };
async function kamera(an) {
  const k = $('#kamera');
  k.setAttribute('aria-pressed', an); $('#abgleich').hidden = !an; document.documentElement.classList.toggle('mit-kamera', an);
  if (!an) { hinweis(''); await himmel.kamera(false); return; }
  if (modus !== 'himmel') return;
  jetzt = true; laeuft = false; setzeHimmel(Date.now(), true); zu = true; male();
  if (!await himmel.kamera(true)) { await kamera(false); hinweis('Die Kamera ließ sich nicht öffnen. Erlaube sie in den Einstellungen des Browsers.'); return; }
  if (!himmel.lage && !$('#kompass').disabled) { $('#kompass').setAttribute('aria-pressed', true); if (!await himmel.kompass(true)) keinKompass(); }
  hinweis('Liegt die Zeichnung daneben: mit dem Finger verschieben, zwei Finger für die Größe. Oder „Abgleichen“, wenn Mond oder ein heller Planet im Bild ist.');
  setTimeout(() => himmel.video && hinweis(''), 9000);
}
$('#kamera').onclick = () => kamera(!himmel.video);
$('#abgleich').onclick = () => { const n = himmel.gleicheAb(); hinweis(n ? `Abgeglichen an: ${n}` : 'Kein heller Punkt gefunden. Halte Mond oder einen hellen Planeten ins Bild.'); setTimeout(() => hinweis(''), 5000); };
document.addEventListener('visibilitychange', () => { if (document.hidden && himmel?.video) kamera(false); });
const keinKompass = () => { const k = $('#kompass'); k.setAttribute('aria-pressed', false); k.textContent = 'Kein Kompass'; k.disabled = true; };
$('#linien').onclick = e => { himmel.linien = !himmel.linien; e.currentTarget.setAttribute('aria-pressed', himmel.linien); himmel.male(); };
$('#kompass').onclick = async e => {
  const k = e.currentTarget, an = !himmel.lage;
  k.setAttribute('aria-pressed', an);
  if (an) { jetzt = true; setzeHimmel(Date.now(), true); zu = true; male(); }
  if (!await himmel.kompass(an)) { keinKompass(); zu = false; male(); }
};
$('#uebersicht').onclick = () => { zu = !zu && wahl === 'sternbild' && !ziel; ziel = null; himmel.wahl = null; wahl = 'sternbild'; male(); adresse(); himmel.male(); };

// ---------- Bedienung ----------
$('#los').onclick = () => { laeuft = !laeuft; if (laeuft && amEnde()) setzeZeit(modus === 'flug' ? 0 : grenzen()[0]); maleZeit(); if (laeuft) requestAnimationFrame(lauf); };
$('#tempo').onchange = e => { if (modus === 'himmel') tempoHimmel = +e.target.value; else if (modus === 'flug') tempoFlug = +e.target.value; else if (modus === 'reise') tempoReise = +e.target.value; else tempoSystem = +e.target.value; };
$('#tag').onchange = e => {
  const t = Date.parse(e.target.value + 'T12:00:00Z'); if (!t) return;
  if (modus !== 'himmel') return setzeTag(t);
  // am Himmel bleibt die Uhrzeit, nur der Tag wechselt
  const alt = new Date(himmelT), [j, m, d] = e.target.value.split('-').map(Number); alt.setFullYear(j, m - 1, d);
  setzeHimmel(alt.getTime()); maleKarte();
};
$('#heute').onclick = () => { if (modus !== 'himmel') return setzeTag(Date.now()); laeuft = false; jetzt = true; setzeHimmel(Date.now(), true); maleKarte(); };
$('#regler').oninput = e => { laeuft = false; if (modus === 'himmel') { setzeHimmel(+e.target.value); maleKarte(); } else if (modus === 'modell') setzeTag(+e.target.value); else setzeZeit(+e.target.value); };
$('#davor').onclick = () => { const s = stationen()[stationNr()]; springe(s && zeitpunkt() > s.t + (modus === 'flug' ? 120 : 2) ? stationNr() : stationNr() - 1); };
$('#danach').onclick = () => springe(stationNr() + 1);
for (const k of $('#blicke').children) k.onclick = () => { blick = k.dataset.blick; szene.sieh(blick, flugT); maleBlicke(); };
for (const k of $('#arten').children) if (k.dataset.id) k.onclick = () => waehle(k.dataset.id);
$('#alleMissionen').onclick = () => {
  for (const k of $('#liste').querySelectorAll('button')) k.setAttribute('aria-current', k.dataset.id === wahl);
  oeffne($('#missionen'));
};
function maleListe() {
  $('#liste').replaceChildren(...daten.gruppen.flatMap(([, titel, ids]) => [el('h3', {}, titel), el('div', { class:'reihe' },
    ...ids.map(id => { const d = nach.get(id); return el('button', { type:'button', 'data-id':id, onclick:() => { $('#missionen').close(); waehle(id); } }, d.name, d.jahr ? el('span', { class:'leise' }, String(d.jahr)) : ''); }))]));
}
$('#zuKarte').onclick = () => { zu = true; male(); szene.groesse(); };

// Suche (Lupe oben: menue.js, in der Konsole fragt dessen Suchfeld dasselbe)
let finde;
window.hbSuche = text => Object.assign(finde ? finde(text).map(({ ding:d, guete, auch }) => ({ name:d.name, text:zeile(d), id:P + d.id, guete, auch, tu:() => waehle(d.id) })) : [], { laedt:!finde });
window.hbSuche.alles = true;

const kleinDrin = () => DRIN && innerHeight < 480;
function oeffne(d) { if (kleinDrin()) sage('platz', { ganz:true }); d.showModal(); }
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('close', () => sage('platz', { ganz:false }));
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-zu]')) d.close(); });
}
$('#mehr').onclick = () => oeffne($('#menue'));

// Von außen angesteuert: #himmel/mond. Löst nie „gewaehlt“ aus.
function vonAdresse() {
  let id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch {}
  id = id.startsWith(P) ? id.slice(P.length) : '';
  if (id === wahl) return;
  zeige(nach.has(id) ? id : 'sonnensystem');
}
function adresse() {
  const neu = '#' + P + wahl; if (location.hash === neu) return;
  // Allein gilt: eine andere Wahl ist ein Schritt, zurück geht es mit der Zurück-Taste (in der Konsole führt der die Schritte)
  if (!DRIN && location.hash.startsWith('#' + P)) history.pushState(null, '', neu); else history.replaceState(history.state, '', neu);
}

// ---------- Ohne Netz ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js')
  .then(async r => {
    const w = r.installing ?? r.waiting ?? r.active;
    if (w.state !== 'activated') await new Promise((ja, nein) => w.addEventListener('statechange', () => w.state === 'activated' ? ja() : w.state === 'redundant' && nein(Error('nicht gespeichert'))));
    sage('offline', { fertig:1, gesamt:1 });
  }).catch(() => sage('offline', { fehler:true }));

// ---------- Start ----------
const passeAn = () => document.documentElement.classList.toggle('klein-drin', kleinDrin());
passeAn(); addEventListener('resize', passeAn);
try {
  const hol = async f => { const a = await fetch('daten/' + f); if (!a.ok) throw Error(f); return a.json(); };
  let apollo, a1, a2, sterne, ortsnamen;
  [daten, apollo, a1, a2, bahnen, sterne, ortsnamen] = await Promise.all(['himmel', 'apollo11', 'artemis1', 'artemis2', 'bahnen', 'sterne', 'namen'].map(f => hol(f + '.json')));
  fluege = { 'apollo-11':{ ...apollo, id:'apollo-11' }, 'artemis-1':{ ...a1, id:'artemis-1' }, 'artemis-2':{ ...a2, id:'artemis-2' } };
  nach = new Map(daten.dinge.map(d => [d.id, d])); finde = hbRegister(daten.dinge, d => [d.name, ...d.auch]);
  szene = new Szene($('#buehne'), { rand:() => ({ oben:kleinDrin() ? 44 : 60, unten:innerWidth >= 900 ? 8 : $('footer').offsetHeight + 8 }), getippt:id => waehle(id, { getippt:true }), namen:name });
  szene.ortsnamen = ortsnamen;
  szene.radien = Object.fromEntries(daten.dinge.filter(d => d.radius).map(d => [d.id, d.radius]));
  himmel = new Himmel($('#buehne'), sterne, { rand:() => ({ oben:kleinDrin() ? 44 : 60, unten:innerWidth >= 900 ? 8 : $('footer').offsetHeight + 8 }), getippt:amHimmelGetippt });
  maleListe();
  vonAdresse(); szene.groesse();
  // Bestellte helle Überflüge bei jedem Öffnen auffrischen
  if (meldenAn() && Wecker.moeglich() && Notification.permission === 'granted') ISS.lade().then(fuelleNach).catch(() => {});
  addEventListener('hashchange', vonAdresse);
  new ResizeObserver(() => { szene.groesse(); himmel.male(); }).observe($('footer'));
  $('#laden').hidden = true;
  window.sternwarte = { daten, fluege, bahnen, szene, himmel, get himmelT() { return himmelT; }, get ort() { return standort; }, get wahl() { return wahl; }, get modus() { return modus; }, get koerper() { return koerper; }, get flugT() { return flugT; }, get reiseT() { return reiseT; }, get tag() { return tag; } };
  sage('bereit');
} catch (f) {
  console.error(f); $('#laden').textContent = f.message.includes('WebGL') ? 'Dieses Gerät kann keine räumlichen Bilder zeigen.' : 'Konnte nicht laden. Besteht eine Verbindung?';
}
