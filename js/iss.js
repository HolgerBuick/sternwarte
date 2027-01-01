// Satelliten: Bahndaten von CelesTrak (höchstens alle zwei Stunden neu), gerechnet mit satellite.js (SGP4).
import { json2satrec, propagate, gstime } from '../lib/satellite.min.js';
import * as R from './rechnen.js';

const sat = (nr, name, titel = name) => ({ nr, name, titel });
/** Die Satelliten mit eigener Seite; Kennung wie in daten/himmel.json und im Buch */
export const SATS = {
  iss:sat(25544, 'ISS', 'Raumstation ISS'), tiangong:sat(48274, 'Tiangong', 'Raumstation Tiangong'), hubble:sat(20580, 'Hubble', 'Teleskop Hubble'),
  envisat:sat(27386, 'Envisat'), terra:sat(25994, 'Terra'), aqua:sat(27424, 'Aqua'), landsat:sat(39084, 'Landsat 8'),
  'sentinel-1':sat(39634, 'Sentinel-1A'), 'sentinel-2':sat(40697, 'Sentinel-2A'), fermi:sat(33053, 'Fermi', 'Teleskop Fermi'),
  xrism:sat(57800, 'XRISM', 'Teleskop XRISM'), sonnensegel:sat(59588, 'Sonnensegel ACS3'),
};
const ADRESSE = 'https://celestrak.org/NORAD/elements/gp.php?FORMAT=json&', SPEICHER = 'sternwarte-iss', RAD = Math.PI / 180;
const lies = () => { try { return JSON.parse(localStorage.getItem(SPEICHER)) ?? {}; } catch { return {}; } };
const bahnen = {}, zuletzt = {};
/** Die hellsten Satelliten (rund 150), auch die ohne eigene Seite: Kennung `nr-…` */
export let helle = [];
/** Frisch gestartete Starlink-Satelliten, die noch als Kette fliegen: Kennung `kette-<Startnummer>` */
export let ketten = [];
let laedt = null;

/** Aus dem Speicher oder, wenn älter als zwei Stunden, neu von CelesTrak */
async function hole(schluessel, frage, nur) {
  let alt = lies()[schluessel];
  if ((!alt || Date.now() - alt.geholt > 2 * 3600000) && Date.now() - (zuletzt[schluessel] ?? -Infinity) > 60000) {
    zuletzt[schluessel] = Date.now();
    try {
      const a = await fetch(ADRESSE + frage, { signal:AbortSignal.timeout(10000) }); if (!a.ok) throw Error(a.status);
      const liste = await a.json(); if (!liste[0]?.EPOCH) throw Error('leer');
      const viele = frage.startsWith('GROUP=');
      alt = { geholt:Date.now(), ...(viele ? { liste:nur ? liste.filter(nur) : liste } : { bahn:liste[0] }) };
      try { localStorage.setItem(SPEICHER, JSON.stringify({ ...lies(), [schluessel]:alt })); } catch {}
    } catch {}
  }
  return alt;
}
function merke(id, bahn) {
  const stand = bahn ? Date.parse(bahn.EPOCH + 'Z') : 0;
  bahnen[id] = bahn && Date.now() - stand < 14 * 86400000 ? { stand, satz:json2satrec(bahn), neigung:bahn.INCLINATION, umlauf:1440 / bahn.MEAN_MOTION } : null;
}
// „R/B“ (rocket body) ist eine ausgebrannte Raketenstufe
const lesbar = n => n.endsWith(' R/B') || n.includes(' R/B(') ? `Raketenstufe ${n.split(' R/B')[0]}` : n;
async function alles() {
  const liste = (await hole('helle', 'GROUP=visual'))?.liste ?? [], nachNr = new Map(liste.map(b => [b.NORAD_CAT_ID, b]));
  const eigene = new Set(Object.values(SATS).map(s => s.nr));
  helle = liste.filter(b => !eigene.has(b.NORAD_CAT_ID)).map(b => ({ id:'nr-' + b.NORAD_CAT_ID, name:lesbar(b.OBJECT_NAME), kennung:b.OBJECT_ID }));
  for (const b of liste) merke('nr-' + b.NORAD_CAT_ID, b);
  // Was nicht in der Liste steht, einzeln
  await Promise.all(Object.entries(SATS).map(async ([id, s]) => merke(id, nachNr.get(s.nr) ?? (await hole(id, 'CATNR=' + s.nr))?.bahn)));
}
/* Nach dem Start fliegen die Satelliten eines Starts tief und dicht hintereinander; nach einigen Wochen sind sie oben
   und verteilt. Darum nur die Starts der letzten 30 Tage, und nur, was noch unter rund 400 km fliegt. */
async function frische() {
  const liste = (await hole('starlink', 'GROUP=last-30-days', b => b.OBJECT_NAME.startsWith('STARLINK')))?.liste ?? [], starts = new Map();
  for (const b of liste) if (b.MEAN_MOTION > 15.5) { const s = b.OBJECT_ID.slice(0, 8); starts.set(s, [...starts.get(s) ?? [], b]); }
  ketten = [...starts].filter(([, l]) => l.length >= 10).map(([start, l]) => {
    const id = 'kette-' + start, glieder = l.map(b => 'sl-' + b.NORAD_CAT_ID);
    l.forEach((b, i) => merke(glieder[i], b));
    // Für Überflug und Bahn zählt der Satellit mitten in der Kette
    const orte = glieder.map(g => ueber(g, Date.now())?.roh), da = orte.filter(Boolean);
    const mitte = [0, 1, 2].map(k => da.reduce((a, o) => a + o[k], 0) / da.length), weit = o => o ? Math.hypot(...o.map((x, k) => x - mitte[k])) : Infinity;
    const m = orte.reduce((best, o, i) => weit(o) < weit(orte[best]) ? i : best, 0);
    bahnen[id] = bahnen[glieder[m]];
    return { id, name:'Starlink-Kette', start, glieder, mitte:glieder[m] };
  });
}
/** Holt die Bahndaten. Brauchbar sind auch gespeicherte ohne Netz, bis zu 14 Tage alt. */
export function lade() {
  return laedt ??= Promise.all([alles(), frische()]).then(() => { laedt = null; });
}
export const name = id => SATS[id]?.name ?? (id.startsWith('kette-') ? 'Starlink-Kette' : helle.find(h => h.id === id)?.name);
/** Neigung der Bahn zum Äquator (Grad) und Dauer einer Erdumrundung (Minuten) */
export const bahn = id => bahnen[id] && { neigung:bahnen[id].neigung, umlauf:bahnen[id].umlauf };
/** Gilt die Rechnung für diesen Zeitpunkt? Die Bahn ändert sich; mehr als ein paar Tage taugt sie nicht. */
export const gilt = (id, ms) => !!bahnen[id] && Math.abs(ms - bahnen[id].stand) < 10 * 86400000;
/** Ort über der Erde: Breite, Länge (Grad), Höhe (km), Tempo (km/h), dazu der Vektor im Raum (km) */
export function ueber(id, ms) {
  const d = new Date(ms), p = bahnen[id] && propagate(bahnen[id].satz, d); if (!p?.position) return null;
  const { x, y, z } = p.position, v = p.velocity, r = Math.hypot(x, y, z);
  const laenge = ((Math.atan2(y, x) - gstime(d)) / RAD % 360 + 540) % 360 - 180, breite = Math.asin(z / r) / RAD;
  return { breite:breite + .19 * Math.sin(2 * breite * RAD), laenge, hoehe:r - 6371, tempo:Math.hypot(v.x, v.y, v.z) * 3600, roh:[x, y, z] };
}
/** Vom Standort aus: Vektor (Osten, Norden, oben), ob die Sonne sie bescheint und wie dunkel es unten ist */
export function vomOrt(id, ms, ort) {
  const p = ueber(id, ms); if (!p) return null;
  const w = gstime(new Date(ms)) + ort.laenge * RAD, b = ort.breite * RAD, sb = Math.sin(b), cb = Math.cos(b), sl = Math.sin(w), cl = Math.cos(w);
  const n = 6378.14 / Math.sqrt(1 - .00669438 * sb * sb), hier = [n * cb * cl, n * cb * sl, n * (1 - .00669438) * sb];
  const [x, y, z] = p.roh.map((a, i) => a - hier[i]);
  const enu = [-sl * x + cl * y, -sb * cl * x - sb * sl * y + cb * z, cb * cl * x + cb * sl * y + sb * z], l = Math.hypot(...enu);
  // Im Erdschatten ist er unsichtbar
  const s = R.sonne(ms), ls = Math.hypot(...s), e = s.map(a => a / ls), entlang = p.roh.reduce((a, x, i) => a + x * e[i], 0);
  const hell = entlang > 0 || Math.hypot(...p.roh.map((x, i) => x - entlang * e[i])) > 6378;
  return { v:enu.map(a => a / l), hoch:Math.asin(enu[2] / l) / RAD, weit:l, hell };
}
/** Die nächsten Überflüge, die man sehen kann: Station im Sonnenlicht, unten dunkel, höher als 10 Grad */
export function ueberfluege(id, ms, ort, n = 3, tage = 7) {
  const liste = []; let jetzt = null;
  for (let t = ms; t < ms + tage * 86400000 && liste.length < n; t += 30000) {
    if (!gilt(id, t)) break;
    const p = vomOrt(id, t, ort); if (!p) break;
    const sichtbar = p.hoch > 10 && p.hell && R.stelle('sonne', t, ort).hoch < -6;
    if (sichtbar) {
      const az = R.hoehe(p.v).az;
      jetzt ??= { von:t, vonAz:az, hoch:0, top:t };
      Object.assign(jetzt, { id, bis:t, bisAz:az }); if (p.hoch > jetzt.hoch) Object.assign(jetzt, { hoch:p.hoch, top:t });
    } else if (jetzt) { liste.push(jetzt); jetzt = null; }
    else if (p.hoch < -20) t += 300000;   // weit unter dem Horizont: größere Schritte
  }
  return liste;
}
