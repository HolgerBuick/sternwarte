// Bedienung: verbindet Daten, Ansicht und Adresse.
import { Szene } from './szene.js';
import { planet, AE } from './bahnen.js';
import { DRIN, sage, imBaukasten, inDerLibrary } from './baukasten.js';

const $ = s => document.querySelector(s), P = 'himmel/', ADRESSE = 'https://holgerbuick.github.io/sternwarte/';
const el = (name, was = {}, ...kinder) => { const e = document.createElement(name); for (const [k, w] of Object.entries(was)) if (k.startsWith('on')) e[k] = w; else e.setAttribute(k, w); e.append(...kinder.filter(k => k != null && k !== false)); return e; };
const zahl = n => Math.round(n).toLocaleString('de-DE');
const datum = ms => new Date(ms).toLocaleDateString('de-DE', { timeZone:'UTC', day:'numeric', month:'long', year:'numeric' });

let daten, nach, flug, szene;
// modus: system | globus | flug. wahl: das gewählte Ding
let modus = null, koerper = null, wahl = null, zu = false;
let tag = Date.now(), flugT = 0, laeuft = false, tempoSystem = 7, tempoFlug = 3600, blick = 'alles';
const ORTE = d => ['landung', 'krater', 'gegend'].includes(d.art) || d.id === 'apollo-11';
const AUF = d => d.auf ?? 'mond';   // auf welcher Kugel ein Ort liegt
const orte = k => daten.dinge.filter(d => ORTE(d) && AUF(d) === k).sort((a, b) => (b.id === 'apollo-11') - (a.id === 'apollo-11'));
const name = id => nach.get(id)?.name ?? id;

// ---------- Zeigen ----------
/** Zeigt ein Ding. getippt: in der Ansicht angetippt, dann bleibt alles, wo es ist. */
function zeige(id, { getippt = false, ansicht = false } = {}) {
  const d = nach.get(id); if (!d) return;
  wahl = id; zu = false;
  if (getippt && !ansicht) { if (modus === 'globus') szene.markiere(id); }
  else if (d.art === 'system') setze('system');
  else if (d.art === 'flug' && !(modus === 'flug' && getippt)) setze('flug');
  else if (ORTE(d)) { if (modus !== 'globus' || koerper !== AUF(d)) setze('globus', AUF(d)); else { szene.zuOrt(d); szene.markiere(id); } }
  else setze('globus', id);
  male(); adresse();
}
function setze(neu, was = null) {
  if (modus === neu && koerper === was) return;
  modus = neu; koerper = was; laeuft = false;
  if (neu === 'system') szene.system(tag);
  else if (neu === 'globus') szene.globus(nach.get(was), orte(was), wahl);
  else { szene.flug(flug); szene.flugzeit(flugT); }
  male(); szene.groesse();
  if (neu === 'flug') szene.sieh(blick);
  else if (neu === 'globus') { const d = nach.get(wahl); d && ORTE(d) && AUF(d) === was ? szene.zuOrt(d) : szene.blick(szene.griff.target.clone(), was === 'saturn' ? 8 : 3.6, szene.kamera.position.clone()); }
  else szene.blick(szene.griff.target.clone(), 70, szene.kamera.position.clone());
}
// Von der Person gewählt: die umgebende Seite erfährt es
const erzaehle = () => sage('gewaehlt', { id:P + wahl });
const waehle = (id, was) => { zeige(id, was); erzaehle(); };

const art = d => ({ system:'', stern:'Stern', planet:'Planet', mond:'Mond', flug:'Flug zum Mond', landung:'Landung', krater:'Krater', gegend:'Landschaft' }[d.art] + (['landung', 'krater', 'gegend'].includes(d.art) ? (AUF(d) === 'mars' ? ' auf dem Mars' : ' auf dem Mond') : ''));

// ---------- Karte ----------
const stationNr = () => flug.stationen.reduce((n, s, i) => flugT >= s.t - 1 ? i : n, 0);
function flugWerte() {
  const t = flugT, m = szene.ortIn(flug.mond, t), s = szene.ortIn(flug.schiff, t), s2 = szene.ortIn(flug.schiff, t + 30);
  const zumMond = Math.hypot(...s.map((x, i) => x - m[i])), beimMond = zumMond < 20000;
  // Am Mond zählt das Tempo gegenüber dem Mond
  const m2 = szene.ortIn(flug.mond, t + 30), v = Math.hypot(...s.map((x, i) => (s2[i] - x) - (beimMond ? m2[i] - m[i] : 0))) / 30 * 3600;
  return `${beimMond ? `${zahl(Math.max(0, zumMond - 1737))} km über dem Mond` : `${zahl(Math.max(0, Math.hypot(...s) - 6378))} km von der Erde`} ${t > 720 && t < flug.ende - 600 ? ` · ${zahl(v)} km/h` : ''}`;
}
function maleKarte() {
  const d = nach.get(wahl), k = $('#inhalt'), teile = [];
  if (modus === 'flug' && d.id === 'apollo-11') {
    const s = flug.stationen[stationNr()];
    teile.push(el('h1', {}, s.name, ' ', el('span', { class:'leise' }, 'Apollo 11')), el('p', {}, s.text), el('p', { class:'leise', id:'werte' }, flugWerte()));
  } else {
    // Ohne eigenen Text (Orte auf dem Mars): Erzählt wird in der Library, hier steht nur, was es ist
    teile.push(el('h1', {}, d.name), d.text ? el('p', {}, d.text) : el('p', { class:'leise' }, art(d)));
    const werte = [...d.werte];
    if (d.radius && d.id !== 'sonne' && d.id !== 'mond') {
      const p = planet(d.id, tag), e = planet('erde', tag);
      werte.push([`Abstand zur Sonne`, `${zahl(Math.hypot(...p) * AE / 1e6)} Mio. km`]);
      if (d.id !== 'erde') werte.push(['Abstand zur Erde', `${zahl(Math.hypot(...p.map((x, i) => x - e[i])) * AE / 1e6)} Mio. km`]);
    }
    if (werte.length) teile.push(el('dl', {}, ...werte.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])));
    const knoepfe = [];
    if (d.radius && !(modus === 'globus' && koerper === d.id)) knoepfe.push(el('button', { type:'button', onclick:() => zeige(d.id, { getippt:true, ansicht:true }) }, 'Aus der Nähe ansehen'));
    if (d.id === 'apollo-11') knoepfe.push(el('button', { type:'button', onclick:() => zeige(d.id) }, 'Flug ansehen'));
    // Das Astronomie-Buch im Regal hat für jedes Ding dieselbe Kennung. In der Konsole kommt die Library daneben, allein geht es dorthin.
    knoepfe.push(DRIN ? el('button', { type:'button', onclick:() => sage('voraus', { id:'astronomy/' + d.id }) }, 'In der Library lesen') : el('a', { href:inDerLibrary(d.id) }, 'In der Library lesen'));
    if (knoepfe.length) teile.push(el('div', { class:'reihe' }, ...knoepfe));
  }
  k.replaceChildren(...teile);
}
function male() {
  if (!wahl) return;
  const d = nach.get(wahl), titel = modus === 'flug' ? 'Apollo 11' : d.name;
  document.title = titel + ' · Observatory';
  maleKarte(); $('#karte').hidden = zu;
  for (const k of document.querySelectorAll('#arten button')) k.setAttribute('aria-pressed', k.dataset.id === (modus === 'system' ? 'sonnensystem' : modus === 'flug' ? 'apollo-11' : koerper));
  $('#zeit').hidden = modus === 'globus'; $('#blicke').hidden = modus !== 'flug';
  $('#tag').hidden = $('#heute').hidden = modus !== 'system';
  $('#davor').hidden = $('#danach').hidden = $('#regler').hidden = $('#uhr').hidden = modus !== 'flug';
  $('#tempo').replaceChildren(...(modus === 'flug' ? [[600, '10 Min./s'], [3600, '1 Std./s'], [21600, '6 Std./s']] : [[1, '1 Tag/s'], [7, '1 Woche/s'], [30, '1 Monat/s'], [365, '1 Jahr/s']])
    .map(([w, t]) => el('option', { value:w }, t)));
  $('#tempo').value = modus === 'flug' ? tempoFlug : tempoSystem;
  maleZeit();
  $('#kasten').href = imBaukasten(P + wahl);
}
let letzteStation = -1;
function maleZeit() {
  hbZeige($('#los'), laeuft ? 'pause' : 'start'); $('#los').setAttribute('aria-label', laeuft ? 'Anhalten' : 'Abspielen');
  if (modus === 'system') { const t = new Date(tag).toISOString().slice(0, 10); if (document.activeElement !== $('#tag')) $('#tag').value = t; }
  if (modus === 'flug') {
    $('#regler').value = flugT;
    const z = new Date((flug.start + flugT) * 1000);
    $('#uhr').textContent = `${datum(z)}, ${z.toISOString().slice(11, 16)} Weltzeit`;
    const n = stationNr();
    if (n !== letzteStation) { letzteStation = n; if (wahl === 'apollo-11') maleKarte(); }
    const w = $('#werte'); if (w) w.textContent = flugWerte();
  }
}
function setzeFlug(t) { flugT = Math.min(flug.ende, Math.max(0, t)); szene.flugzeit(flugT); maleZeit(); }
function setzeTag(ms) { tag = Math.min(Date.UTC(2050, 11, 31), Math.max(Date.UTC(1800, 0, 1), ms)); szene.stelle(tag); maleZeit(); if (nach.get(wahl).radius) maleKarte(); }
function springe(n) {
  const s = flug.stationen[Math.min(flug.stationen.length - 1, Math.max(0, n))];
  laeuft = false; blick = s.blick; zu = false; wahl = 'apollo-11'; letzteStation = -1;
  setzeFlug(s.t); male(); szene.groesse(); szene.sieh(blick); maleBlicke();
}
let vorher = null, kartenUhr = 0;
function lauf(jetzt) {
  if (!laeuft) { vorher = null; return; }
  const s = vorher === null ? 0 : Math.min(.1, (jetzt - vorher) / 1000); vorher = jetzt;
  if (modus === 'system') { tag += s * tempoSystem * 86400000; szene.stelle(tag); if ((kartenUhr += s) > .3) { kartenUhr = 0; if (nach.get(wahl).radius) maleKarte(); } }
  else if (modus === 'flug') { setzeFlug(flugT + s * tempoFlug); if (flugT >= flug.ende) laeuft = false; }
  maleZeit(); if (laeuft) requestAnimationFrame(lauf);
}
function maleBlicke() { for (const k of $('#blicke').children) k.setAttribute('aria-pressed', k.dataset.blick === szene.fokus); }

// ---------- Bedienung ----------
$('#los').onclick = () => { laeuft = !laeuft; if (laeuft && modus === 'flug' && flugT >= flug.ende) setzeFlug(0); maleZeit(); if (laeuft) requestAnimationFrame(lauf); };
$('#tempo').onchange = e => { if (modus === 'flug') tempoFlug = +e.target.value; else tempoSystem = +e.target.value; };
$('#tag').onchange = e => { const t = Date.parse(e.target.value + 'T12:00:00Z'); if (t) setzeTag(t); };
$('#heute').onclick = () => setzeTag(Date.now());
$('#regler').oninput = e => { laeuft = false; setzeFlug(+e.target.value); };
$('#davor').onclick = () => springe(flugT > flug.stationen[stationNr()].t + 120 ? stationNr() : stationNr() - 1);
$('#danach').onclick = () => springe(stationNr() + 1);
for (const k of $('#blicke').children) k.onclick = () => { blick = k.dataset.blick; szene.sieh(blick); maleBlicke(); };
for (const k of $('#arten').children) k.onclick = () => { waehle(k.dataset.id); if (modus === 'flug') maleBlicke(); };
$('#zuKarte').onclick = () => { zu = true; male(); szene.groesse(); };

// Suche (Lupe oben: menue.js, in der Konsole fragt dessen Suchfeld dasselbe)
let finde;
window.hbSuche = text => Object.assign(finde ? finde(text).map(({ ding:d, guete, auch }) => ({ name:d.name, text:art(d), id:P + d.id, guete, auch, tu:() => { waehle(d.id); if (modus === 'flug') maleBlicke(); } })) : [], { laedt:!finde });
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
  if (modus === 'flug') maleBlicke();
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
  [daten, flug] = await Promise.all([hol('himmel.json'), hol('apollo11.json')]);
  nach = new Map(daten.dinge.map(d => [d.id, d])); finde = hbRegister(daten.dinge, d => [d.name, ...d.auch]);
  szene = new Szene($('#buehne'), { rand:() => ({ oben:kleinDrin() ? 44 : 60, unten:innerWidth >= 900 ? 8 : $('footer').offsetHeight + 8 }), getippt:id => waehle(id, { getippt:true }), namen:name });
  szene.radien = Object.fromEntries(daten.dinge.filter(d => d.radius).map(d => [d.id, d.radius]));
  $('#regler').max = flug.ende;
  vonAdresse(); szene.groesse();
  addEventListener('hashchange', vonAdresse);
  new ResizeObserver(() => szene.groesse()).observe($('footer'));
  $('#laden').hidden = true;
  window.sternwarte = { daten, flug, szene, get wahl() { return wahl; }, get modus() { return modus; }, get flugT() { return flugT; }, get tag() { return tag; } };
  sage('bereit');
} catch (f) {
  console.error(f); $('#laden').textContent = f.message.includes('WebGL') ? 'Dieses Gerät kann keine räumlichen Bilder zeigen.' : 'Konnte nicht laden. Besteht eine Verbindung?';
}
