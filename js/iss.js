// Die Raumstation ISS: Bahndaten von CelesTrak (höchstens alle zwei Stunden neu), gerechnet mit satellite.js (SGP4).
import { json2satrec, propagate, gstime } from '../lib/satellite.min.js';
import * as R from './rechnen.js';

const ADRESSE = 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=json', SPEICHER = 'sternwarte-iss', RAD = Math.PI / 180;
const lies = () => { try { return JSON.parse(localStorage.getItem(SPEICHER)); } catch { return null; } };
let satz = null, stand = 0, zuletzt = -Infinity, laedt = null;

/** Holt die Bahndaten. Ergibt true, wenn brauchbare da sind (auch gespeicherte ohne Netz, bis zu 14 Tage alt). */
export function lade() {
  return laedt ??= (async () => {
    let alt = lies();
    if ((!alt || Date.now() - alt.geholt > 2 * 3600000) && Date.now() - zuletzt > 60000) {
      zuletzt = Date.now();
      try {
        const a = await fetch(ADRESSE, { signal:AbortSignal.timeout(10000) }); if (!a.ok) throw Error(a.status);
        const [bahn] = await a.json(); if (!bahn?.EPOCH) throw Error('leer');
        alt = { geholt:Date.now(), bahn }; try { localStorage.setItem(SPEICHER, JSON.stringify(alt)); } catch {}
      } catch {}
    }
    laedt = null;
    stand = alt ? Date.parse(alt.bahn.EPOCH + 'Z') : 0;
    satz = alt && Date.now() - stand < 14 * 86400000 ? json2satrec(alt.bahn) : null;
    return !!satz;
  })();
}
/** Gilt die Rechnung für diesen Zeitpunkt? Die Bahn ändert sich; mehr als ein paar Tage taugt sie nicht. */
export const gilt = ms => !!satz && Math.abs(ms - stand) < 10 * 86400000;
/** Ort über der Erde: Breite, Länge (Grad), Höhe (km), Tempo (km/h), dazu der Vektor im Raum (km) */
export function ueber(ms) {
  const d = new Date(ms), p = satz && propagate(satz, d); if (!p?.position) return null;
  const { x, y, z } = p.position, v = p.velocity, r = Math.hypot(x, y, z);
  const laenge = ((Math.atan2(y, x) - gstime(d)) / RAD % 360 + 540) % 360 - 180, breite = Math.asin(z / r) / RAD;
  return { breite:breite + .19 * Math.sin(2 * breite * RAD), laenge, hoehe:r - 6371, tempo:Math.hypot(v.x, v.y, v.z) * 3600, roh:[x, y, z] };
}
/** Vom Standort aus: Vektor (Osten, Norden, oben), ob die Sonne sie bescheint und wie dunkel es unten ist */
export function vomOrt(ms, ort) {
  const p = ueber(ms); if (!p) return null;
  const w = gstime(new Date(ms)) + ort.laenge * RAD, b = ort.breite * RAD, sb = Math.sin(b), cb = Math.cos(b), sl = Math.sin(w), cl = Math.cos(w);
  const n = 6378.14 / Math.sqrt(1 - .00669438 * sb * sb), hier = [n * cb * cl, n * cb * sl, n * (1 - .00669438) * sb];
  const [x, y, z] = p.roh.map((a, i) => a - hier[i]);
  const enu = [-sl * x + cl * y, -sb * cl * x - sb * sl * y + cb * z, cb * cl * x + cb * sl * y + sb * z], l = Math.hypot(...enu);
  // Im Erdschatten ist sie unsichtbar
  const s = R.sonne(ms), ls = Math.hypot(...s), e = s.map(a => a / ls), entlang = p.roh.reduce((a, x, i) => a + x * e[i], 0);
  const hell = entlang > 0 || Math.hypot(...p.roh.map((x, i) => x - entlang * e[i])) > 6378;
  return { v:enu.map(a => a / l), hoch:Math.asin(enu[2] / l) / RAD, weit:l, hell };
}
/** Die nächsten Überflüge, die man sehen kann: Station im Sonnenlicht, unten dunkel, höher als 10 Grad */
export function ueberfluege(ms, ort, n = 3, tage = 7) {
  const liste = []; let jetzt = null;
  for (let t = ms; t < ms + tage * 86400000 && liste.length < n; t += 30000) {
    if (!gilt(t)) break;
    const p = vomOrt(t, ort); if (!p) break;
    const sichtbar = p.hoch > 10 && p.hell && R.stelle('sonne', t, ort).hoch < -6;
    if (sichtbar) {
      const az = R.hoehe(p.v).az;
      jetzt ??= { von:t, vonAz:az, hoch:0, top:t };
      Object.assign(jetzt, { bis:t, bisAz:az }); if (p.hoch > jetzt.hoch) Object.assign(jetzt, { hoch:p.hoch, top:t });
    } else if (jetzt) { liste.push(jetzt); jetzt = null; }
    else if (p.hoch < -20) t += 300000;   // weit unter dem Horizont: größere Schritte
  }
  return liste;
}
