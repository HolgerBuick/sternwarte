// Bedienung: verbindet Daten, Ansicht und Adresse.
import { Szene } from './szene.js';
import { planet, AE } from './bahnen.js';
import { DRIN, sage, imBaukasten } from './baukasten.js';

const $ = s => document.querySelector(s), P = 'himmel/', ADRESSE = 'https://holgerbuick.github.io/sternwarte/';
const el = (name, was = {}, ...kinder) => { const e = document.createElement(name); for (const [k, w] of Object.entries(was)) if (k.startsWith('on')) e[k] = w; else e.setAttribute(k, w); e.append(...kinder.filter(k => k != null && k !== false)); return e; };
const zahl = n => Math.round(n).toLocaleString('de-DE');
const datum = ms => new Date(ms).toLocaleDateString('de-DE', { timeZone:'UTC', day:'numeric', month:'long', year:'numeric' });

let daten, nach, fluege, bahnen, flug, szene;
// modus: system | globus | flug | reise | schiff. koerper: wessen Kugel, Flug, Reise oder Fahrzeug. wahl: das gewählte Ding
let modus = null, koerper = null, wahl = null, zu = false;
let tag = Date.now(), flugT = 0, reiseT = 0, laeuft = false, tempoSystem = 7, tempoFlug = 3600, tempoReise = 30, blick = 'alles';
const REISETEMPO = [[7, '1 Woche/s'], [30, '1 Monat/s'], [91, '3 Monate/s'], [365, '1 Jahr/s']];
const TAG = 86400000;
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
  else if (fluege[id]) { if (!(modus === 'flug' && koerper === id && getippt)) setze('flug', id); }
  else if (ORTE(d)) { if (modus !== 'globus' || koerper !== AUF(d)) setze('globus', AUF(d)); else { szene.zuOrt(d); szene.markiere(id); } }
  else if (d.art === 'mission') setze(bahnen[id] ? 'reise' : 'schiff', id);
  else setze('globus', id);
  male(); adresse();
}
/** Wechselt die Ansicht zu dem Ding, das schon gewählt ist */
function ansehen(art, id) { wahl = id; zu = false; setze(art, id); male(); adresse(); }
function setze(neu, was = null) {
  if (modus === neu && koerper === was) return;
  modus = neu; koerper = was; laeuft = false;
  if (neu === 'system') szene.system(tag);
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
  else if (neu === 'globus') { const d = nach.get(wahl); d && ORTE(d) && AUF(d) === was ? szene.zuOrt(d) : szene.blick(szene.griff.target.clone(), was === 'saturn' ? 8 : 3.6, szene.kamera.position.clone()); }
  else if (neu === 'system') szene.blick(szene.griff.target.clone(), 70, szene.kamera.position.clone());
}
// Von der Person gewählt: die umgebende Seite erfährt es
const erzaehle = () => sage('gewaehlt', { id:P + wahl });
const waehle = (id, was) => { zeige(id, was); erzaehle(); };

const art = d => ({ system:'', stern:'Stern', planet:'Planet', mond:'Mond', flug:'Flug zum Mond', mission:'Mission', landung:'Landung', krater:'Krater', gegend:'Landschaft' }[d.art] + (['landung', 'krater', 'gegend'].includes(d.art) ? (AUF(d) === 'mars' ? ' auf dem Mars' : ' auf dem Mond') : ''));
const zeile = d => [art(d), d.jahr].filter(Boolean).join(' · ');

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
  // Erzählt wird in der Library (gleiche Kennung). Hier steht nur, was man gerade sieht.
  if ((modus === 'flug' || modus === 'reise') && wahl === koerper) {
    const s = stationen()[stationNr()];
    teile.push(el('h1', {}, s?.name ?? d.name, ' ', s ? el('span', { class:'leise' }, d.name) : ''), el('p', { class:'leise', id:'werte' }, modus === 'flug' ? flugWerte() : reiseWerte()));
    if (d.schiff) knopf('Raumfahrzeug ansehen', () => ansehen('schiff', d.id));
    if (d.auf) knopf('Landestelle ansehen', () => ansehen('globus', d.auf));
  } else {
    teile.push(el('h1', {}, d.name));
    if (d.art !== 'system') teile.push(el('p', { class:'leise' }, modus === 'schiff' && ORTE(d) ? `${zeile(d)} · Raumfahrzeug` : zeile(d)));
    if (d.radius && d.id !== 'sonne' && d.id !== 'mond') {
      const p = planet(d.id, tag), e = planet('erde', tag), werte = [['Abstand zur Sonne', mio(p)]];
      if (d.id !== 'erde') werte.push(['Abstand zur Erde', mio(p.map((x, i) => x - e[i]))]);
      teile.push(el('dl', {}, ...werte.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])));
    }
    if (d.radius && !(modus === 'globus' && koerper === d.id)) knopf('Aus der Nähe ansehen', () => zeige(d.id, { getippt:true, ansicht:true }));
    if (fluege[d.id] && modus !== 'flug') knopf('Flug ansehen', () => ansehen('flug', d.id));
    if (bahnen[d.id] && !(modus === 'reise' && koerper === d.id)) knopf('Reise ansehen', () => ansehen('reise', d.id));
    if (d.schiff && modus !== 'schiff') knopf('Raumfahrzeug ansehen', () => ansehen('schiff', d.id));
    if (modus === 'schiff' && ORTE(d)) knopf('Landestelle ansehen', () => zeige(d.id));
    if (d.ziel && !ORTE(d)) knopf('Ziel ansehen', () => waehle(d.ziel));
  }
  if (knoepfe.length) teile.push(el('div', { class:'reihe' }, ...knoepfe));
  k.replaceChildren(...teile);
}
function male() {
  if (!wahl) return;
  const d = nach.get(wahl), zeitlich = modus === 'flug' || modus === 'reise', titel = d.name;
  document.title = titel + ' · Observatory';
  maleKarte(); $('#karte').hidden = zu;
  for (const k of document.querySelectorAll('#arten button')) k.setAttribute('aria-pressed', k.dataset.id ? k.dataset.id === (modus === 'system' ? 'sonnensystem' : modus === 'globus' ? koerper : '') : ['flug', 'reise', 'schiff'].includes(modus));
  $('#zeit').hidden = modus === 'globus' || modus === 'schiff'; $('#blicke').hidden = modus !== 'flug';
  $('#tag').hidden = $('#heute').hidden = modus !== 'system';
  $('#davor').hidden = $('#danach').hidden = $('#regler').hidden = $('#uhr').hidden = !zeitlich;
  if (zeitlich) { const r = $('#regler'), [a, b] = modus === 'flug' ? [0, flug.ende] : grenzen(); r.min = a; r.max = b; r.step = modus === 'flug' ? 60 : .5; r.setAttribute('aria-label', modus === 'flug' ? 'Zeit im Flug' : 'Zeit der Reise'); }
  $('#tempo').replaceChildren(...(modus === 'flug' ? [[600, '10 Min./s'], [3600, '1 Std./s'], [21600, '6 Std./s']] : modus === 'reise' ? REISETEMPO : [[1, '1 Tag/s'], [7, '1 Woche/s'], [30, '1 Monat/s'], [365, '1 Jahr/s']])
    .map(([w, t]) => el('option', { value:w }, t)));
  $('#tempo').value = modus === 'flug' ? tempoFlug : modus === 'reise' ? tempoReise : tempoSystem;
  maleZeit();
  $('#kasten').href = imBaukasten(P + wahl);
}
let letzteStation = -1;
function maleZeit() {
  hbZeige($('#los'), laeuft ? 'pause' : 'start'); $('#los').setAttribute('aria-label', laeuft ? 'Anhalten' : 'Abspielen');
  if (modus === 'system') { const t = new Date(tag).toISOString().slice(0, 10); if (document.activeElement !== $('#tag')) $('#tag').value = t; }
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
function setzeTag(ms) { tag = Math.min(Date.UTC(2050, 11, 31), Math.max(Date.UTC(1800, 0, 1), ms)); szene.stelle(tag); maleZeit(); if (nach.get(wahl).radius) maleKarte(); }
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
  if (modus === 'system') { tag += s * tempoSystem * 86400000; szene.stelle(tag); if ((kartenUhr += s) > .3) { kartenUhr = 0; if (nach.get(wahl).radius) maleKarte(); } }
  else if (modus === 'flug' || modus === 'reise') { setzeZeit(zeitpunkt() + s * (modus === 'flug' ? tempoFlug : tempoReise)); if (amEnde()) laeuft = false; }
  maleZeit(); if (laeuft) requestAnimationFrame(lauf);
}
function maleBlicke() { for (const k of $('#blicke').children) k.setAttribute('aria-pressed', k.dataset.blick === szene.fokus); }

// ---------- Bedienung ----------
$('#los').onclick = () => { laeuft = !laeuft; if (laeuft && amEnde()) setzeZeit(modus === 'flug' ? 0 : grenzen()[0]); maleZeit(); if (laeuft) requestAnimationFrame(lauf); };
$('#tempo').onchange = e => { if (modus === 'flug') tempoFlug = +e.target.value; else if (modus === 'reise') tempoReise = +e.target.value; else tempoSystem = +e.target.value; };
$('#tag').onchange = e => { const t = Date.parse(e.target.value + 'T12:00:00Z'); if (t) setzeTag(t); };
$('#heute').onclick = () => setzeTag(Date.now());
$('#regler').oninput = e => { laeuft = false; setzeZeit(+e.target.value); };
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
  let apollo, a1, a2;
  [daten, apollo, a1, a2, bahnen] = await Promise.all(['himmel', 'apollo11', 'artemis1', 'artemis2', 'bahnen'].map(f => hol(f + '.json')));
  fluege = { 'apollo-11':{ ...apollo, id:'apollo-11' }, 'artemis-1':{ ...a1, id:'artemis-1' }, 'artemis-2':{ ...a2, id:'artemis-2' } };
  nach = new Map(daten.dinge.map(d => [d.id, d])); finde = hbRegister(daten.dinge, d => [d.name, ...d.auch]);
  szene = new Szene($('#buehne'), { rand:() => ({ oben:kleinDrin() ? 44 : 60, unten:innerWidth >= 900 ? 8 : $('footer').offsetHeight + 8 }), getippt:id => waehle(id, { getippt:true }), namen:name });
  szene.radien = Object.fromEntries(daten.dinge.filter(d => d.radius).map(d => [d.id, d.radius]));
  maleListe();
  vonAdresse(); szene.groesse();
  addEventListener('hashchange', vonAdresse);
  new ResizeObserver(() => szene.groesse()).observe($('footer'));
  $('#laden').hidden = true;
  window.sternwarte = { daten, fluege, bahnen, szene, get wahl() { return wahl; }, get modus() { return modus; }, get koerper() { return koerper; }, get flugT() { return flugT; }, get reiseT() { return reiseT; }, get tag() { return tag; } };
  sage('bereit');
} catch (f) {
  console.error(f); $('#laden').textContent = f.message.includes('WebGL') ? 'Dieses Gerät kann keine räumlichen Bilder zeigen.' : 'Konnte nicht laden. Besteht eine Verbindung?';
}
