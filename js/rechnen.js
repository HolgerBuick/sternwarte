// Was steht wann wo am Himmel? Sonne und Planeten aus bahnen.js, der Mond nach J. Meeus, „Astronomical Algorithms“ (gekürzt).
// Orte sind Vektoren: „J2000“ = Äquator des Jahres 2000, „enu“ = vom Standort aus (Osten, Norden, oben).
import { planet, julian, AE } from './bahnen.js';

const RAD = Math.PI / 180, SCHIEFE = 23.43929 * RAD, TAG = 86400000, STUNDE = 3600000;
const ERDE = 6378.14, MOND = 1737.4, SONNE = 696000;
const T = ms => (julian(ms) - 2451545) / 36525;
export const vektor = (laenge, breite, r = 1) => [r * Math.cos(breite) * Math.cos(laenge), r * Math.cos(breite) * Math.sin(laenge), r * Math.sin(breite)];
export const vomRektaszension = (ra, dek) => vektor(ra * RAD, dek * RAD);
const laengeVon = ([x, y, z]) => Math.hypot(x, y, z);
export const winkel = (a, b) => Math.acos(Math.min(1, Math.max(-1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (laengeVon(a) * laengeVon(b)))));
const ausEkliptik = ([x, y, z]) => [x, y * Math.cos(SCHIEFE) - z * Math.sin(SCHIEFE), y * Math.sin(SCHIEFE) + z * Math.cos(SCHIEFE)];

// ---------- Mond ----------
// Vielfache von D, M, M', F; dann Länge (Millionstel Grad) und Entfernung (Meter) bzw. Breite (Millionstel Grad)
const LR = `0 0 1 0 6288774 -20905355,2 0 -1 0 1274027 -3699111,2 0 0 0 658314 -2955968,0 0 2 0 213618 -569925,0 1 0 0 -185116 48888,0 0 0 2 -114332 -3149,2 0 -2 0 58793 246158,2 -1 -1 0 57066 -152138,2 0 1 0 53322 -170733,2 -1 0 0 45758 -204586,0 1 -1 0 -40923 -129620,1 0 0 0 -34720 108743,0 1 1 0 -30383 104755,2 0 0 -2 15327 10321,0 0 1 2 -12528 0,0 0 1 -2 10980 79661,4 0 -1 0 10675 -34782,0 0 3 0 10034 -23210,4 0 -2 0 8548 -21636,2 1 -1 0 -7888 24208,2 1 0 0 -6766 30824,1 0 -1 0 -5163 -8379,1 1 0 0 4987 -16675,2 -1 1 0 4036 -12831,2 0 2 0 3994 -10445,4 0 0 0 3861 -11650,2 0 -3 0 3665 14403,0 1 -2 0 -2689 -7003,2 -1 -2 0 2390 10056,1 0 1 0 -2348 6322,2 -2 0 0 2236 -9884,0 1 2 0 -2120 5751,0 2 0 0 -2069 0,2 -2 -1 0 2048 -4950,2 0 1 -2 -1773 4130,2 0 0 2 -1595 0,4 -1 -1 0 1215 -3958,0 0 2 2 -1110 0`;
const B = `0 0 0 1 5128122,0 0 1 1 280602,0 0 1 -1 277693,2 0 0 -1 173237,2 0 -1 1 55413,2 0 -1 -1 46271,2 0 0 1 32573,0 0 2 1 17198,2 0 1 -1 9266,0 0 2 -1 8822,2 -1 0 -1 8216,2 0 -2 -1 4324,2 0 1 1 4200,2 1 0 -1 -3359,2 -1 -1 1 2463,2 -1 0 1 2211,2 -1 -1 -1 2065,0 1 -1 -1 -1870,4 0 -1 -1 1828,0 1 0 1 -1794,0 0 0 3 -1749,0 1 -1 1 -1565,1 0 0 1 -1491,0 1 1 1 -1475,0 1 1 -1 -1410,0 1 0 -1 -1344,1 0 0 -1 -1335,0 0 3 1 1107,4 0 0 -1 1021,4 0 -1 1 833`;
const zahlen = t => t.split(',').map(z => z.split(' ').map(Number));
const LR_T = zahlen(LR), B_T = zahlen(B);
/** Der Mond vom Erdmittelpunkt aus: Ekliptik J2000, in km */
function mondEkl(ms) {
  const t = T(ms + 69000);   // Erdzeit läuft der Weltzeit gut eine Minute voraus
  const L = 218.3164477 + 481267.88123421 * t - .0015786 * t * t, D = 297.8501921 + 445267.1114034 * t - .0018819 * t * t, M = 357.5291092 + 35999.0502909 * t,
    m = 134.9633964 + 477198.8675055 * t + .0087414 * t * t, F = 93.272095 + 483202.0175233 * t - .0036539 * t * t, E = 1 - .002516 * t;
  let l = 0, r = 0, b = 0;
  const arg = (z) => (z[0] * D + z[1] * M + z[2] * m + z[3] * F) * RAD, e = z => E ** Math.abs(z[1]);
  for (const z of LR_T) { l += z[4] * e(z) * Math.sin(arg(z)); r += z[5] * e(z) * Math.cos(arg(z)); }
  for (const z of B_T) b += z[4] * e(z) * Math.sin(arg(z));
  const a1 = (119.75 + 131.849 * t) * RAD, a2 = (53.09 + 479264.29 * t) * RAD, a3 = (313.45 + 481266.484 * t) * RAD;
  l += 3958 * Math.sin(a1) + 1962 * Math.sin((L - F) * RAD) + 318 * Math.sin(a2);
  b += -2235 * Math.sin(L * RAD) + 382 * Math.sin(a3) + 175 * Math.sin(a1 - F * RAD) + 175 * Math.sin(a1 + F * RAD) + 127 * Math.sin((L - m) * RAD) - 115 * Math.sin((L + m) * RAD);
  // Meeus rechnet zum Frühlingspunkt des Tages; zurück auf 2000
  return vektor((L + l / 1e6 - 1.396971 * t) * RAD, b / 1e6 * RAD, 385000.56 + r / 1000);
}
/** Die Sonne vom Erdmittelpunkt aus: Ekliptik J2000, in km */
const sonneEkl = ms => planet('erde', ms).map(x => -x * AE);
export const mond = ms => ausEkliptik(mondEkl(ms));
export const sonne = ms => ausEkliptik(sonneEkl(ms));
/** Planet von der Erde aus (J2000, km), mit Helligkeit in Größenklassen */
export function wandler(name, ms) {
  const p = planet(name, ms), e = planet('erde', ms), d = p.map((x, i) => x - e[i]);
  const r = laengeVon(p), weit = laengeVon(d), i = winkel(p, d) / RAD;
  const m = { merkur:-.42 + .038 * i - .000273 * i * i + .000002 * i ** 3, venus:-4.4 + .0009 * i + .000239 * i * i - .00000065 * i ** 3,
    mars:-1.52 + .016 * i, jupiter:-9.4 + .005 * i, saturn:-8.9, uranus:-7.19, neptun:-6.87 }[name] + 5 * Math.log10(r * weit);
  return { ort:ausEkliptik(d.map(x => x * AE)), hell:m, weit:weit * AE };
}

// ---------- Vom Standort aus ----------
const sternzeit = ms => (280.46061837 + 360.98564736629 * (julian(ms) - 2451545)) * RAD;
/** Dreht J2000 in „Osten, Norden, oben“ am Ort {breite, laenge} zur Zeit ms. Ergibt eine Funktion. */
export function horizont(ms, ort) {
  // Die Erdachse wandert (Präzession, IAU 1976): erst auf den Äquator des Tages
  const t = T(ms), s = Math.PI / 648000;
  const za = (2306.2181 * t + .30188 * t * t) * s, z = (2306.2181 * t + 1.09468 * t * t) * s, th = (2004.3109 * t - .42665 * t * t) * s;
  const dreh = (v, w) => [v[0] * Math.cos(w) - v[1] * Math.sin(w), v[0] * Math.sin(w) + v[1] * Math.cos(w), v[2]];
  const st = sternzeit(ms) + ort.laenge * RAD, b = ort.breite * RAD, sl = Math.sin(st), cl = Math.cos(st), sb = Math.sin(b), cb = Math.cos(b);
  return v => {
    let p = dreh(v, za); p = [p[0] * Math.cos(th) - p[2] * Math.sin(th), p[1], p[0] * Math.sin(th) + p[2] * Math.cos(th)];
    const [x, y, w] = dreh(p, z);
    return [-sl * x + cl * y, -sb * cl * x - sb * sl * y + cb * w, cb * cl * x + cb * sl * y + sb * w];
  };
}
/** Höhe über dem Horizont und Richtung (0 = Norden, 90 = Osten), in Grad */
export const hoehe = ([x, y, z]) => ({ hoch:Math.asin(z / Math.hypot(x, y, z)) / RAD, az:(Math.atan2(x, y) / RAD + 360) % 360 });
export const richtung = az => ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'][Math.round(az / 45) % 8];
/** Vom Standort aus gesehen (beim nahen Mond macht das bis zu 1 Grad aus): Vektor enu in km */
export const vorOrt = (v, h) => { const p = h(v); return [p[0], p[1], p[2] - 6371]; };
const namen = { sonne, mond };
/** Ort eines Himmelskörpers (Name) oder eines festen Punkts (J2000-Vektor) am Standort */
export function stelle(was, ms, ort) {
  const h = horizont(ms, ort);
  if (Array.isArray(was)) return hoehe(h(was));
  const v = namen[was] ? namen[was](ms) : wandler(was, ms).ort;
  return hoehe(vorOrt(v, h));
}
const KANTE = { sonne:-.833, mond:-.833 };
/** Nächster Auf- und Untergang in den nächsten 25 Stunden (ms), sonst null */
export function aufUnter(was, ms, ort) {
  const h0 = KANTE[was] ?? -.567, h = t => stelle(was, t, ort).hoch - h0;
  let auf = null, unter = null, a = h(ms);
  for (let t = ms, schritt = 600000; t < ms + 25 * STUNDE && (auf === null || unter === null); t += schritt) {
    const b = h(t + schritt);
    if (a < 0 && b >= 0 && auf === null) auf = t + schritt * a / (a - b);
    if (a >= 0 && b < 0 && unter === null) unter = t + schritt * a / (a - b);
    a = b;
  }
  return { auf, unter };
}

// ---------- Mondphasen ----------
const laengenAbstand = ms => { const m = mondEkl(ms), s = sonneEkl(ms); return ((Math.atan2(m[1], m[0]) - Math.atan2(s[1], s[0])) / RAD + 360) % 360; };
export const PHASEN = ['Neumond', 'Erstes Viertel', 'Vollmond', 'Letztes Viertel'];
/** Wie der Mond gerade aussieht */
export function phase(ms) {
  const w = laengenAbstand(ms), hell = (1 - Math.cos(winkel(mondEkl(ms), sonneEkl(ms)))) / 2;
  const nah = [0, 90, 180, 270, 360].findIndex(g => Math.abs(w - g) < 6);
  return { winkel:w, hell, zunehmend:w < 180, name:nah >= 0 ? PHASEN[nah % 4] : ['Zunehmende Sichel', 'Zunehmender Mond', 'Abnehmender Mond', 'Abnehmende Sichel'][Math.floor(w / 90)] };
}
/** Die nächsten n Hauptphasen nach ms: [{ms, nr}] */
export function naechstePhasen(ms, n = 4) {
  const liste = []; let a = ms, wa = laengenAbstand(a);
  while (liste.length < n) {
    const b = a + TAG, wb = laengenAbstand(b), nr = Math.floor(wb / 90);
    if (nr !== Math.floor(wa / 90)) {
      let x = a, y = b;
      while (y - x > 30000) { const m = (x + y) / 2; if (Math.floor(laengenAbstand(m) / 90) === nr) y = m; else x = m; }
      liste.push({ ms:y, nr });
    }
    a = b; wa = wb;
  }
  return liste;
}

// ---------- Finsternisse ----------
const kleinstes = (f, a, b) => { while (b - a > 20000) { const x = a + (b - a) / 3, y = b - (b - a) / 3; if (f(x) < f(y)) b = y; else a = x; } return (a + b) / 2; };
/** Abstand Mondmitte–Sonnenmitte (bei nachtseite: –Schattenmitte) vom Erdmittelpunkt aus, als Winkel */
function lage(ms, nachtseite) {
  const m = mondEkl(ms), s = sonneEkl(ms), dm = laengeVon(m), ds = laengeVon(s);
  return { g:winkel(m, nachtseite ? s.map(x => -x) : s), pm:Math.asin(ERDE / dm), ps:Math.asin(ERDE / ds), rm:Math.asin(MOND / dm), rs:Math.asin(SONNE / ds) };
}
/** Wie viel der Sonnenscheibe verdeckt ist (0…1), vom Standort aus */
function bedeckt(ms, ort) {
  const h = horizont(ms, ort), m = vorOrt(mond(ms), h), s = vorOrt(sonne(ms), h);
  const d = winkel(m, s), a = Math.asin(SONNE / laengeVon(s)), b = Math.asin(MOND / laengeVon(m));
  if (d >= a + b) return { anteil:0, hoch:hoehe(s).hoch };
  let anteil = d <= Math.abs(a - b) ? Math.min(1, (b / a) ** 2) : (() => {
    const x = (d * d + a * a - b * b) / (2 * d), y = Math.sqrt(a * a - x * x);
    return (a * a * Math.acos(x / a) + b * b * Math.acos((d - x) / b) - d * y) / (Math.PI * a * a);
  })();
  return { anteil, hoch:hoehe(s).hoch };
}
/** Was man bei einer Sonnenfinsternis vom Standort aus sieht */
function hierSonne(mitte, ort) {
  let best = null;
  for (let t = mitte - 5 * STUNDE; t <= mitte + 5 * STUNDE; t += 120000) {
    const b = bedeckt(t, ort);
    if (b.anteil > 0 && b.hoch > -.8 && (!best || b.anteil > best.anteil)) best = { ms:t, anteil:b.anteil };
  }
  return best;
}
/** Die nächsten n Finsternisse nach ms. art: sonne|mond, typ: total|ringförmig|partiell|Halbschatten.
    hier: was man am Standort sieht (null = nichts) */
export function finsternisse(ms, ort, n = 4, welche = ['sonne', 'mond']) {
  const liste = [];
  let ab = ms - TAG;
  while (liste.length < n) {
    const p = naechstePhasen(ab, 4).filter(x => x.nr === 0 || x.nr === 2);
    for (const { ms:voll, nr } of p) {
      const art = nr === 0 ? 'sonne' : 'mond';
      if (!welche.includes(art) || liste.length >= n) continue;
      const mitte = kleinstes(t => lage(t, nr === 2).g, voll - 6 * STUNDE, voll + 6 * STUNDE), l = lage(mitte, nr === 2);
      if (mitte < ms - 3 * STUNDE) continue;
      if (art === 'sonne') {
        if (l.g >= l.pm - l.ps + l.rm + l.rs) continue;
        const gamma = l.g / (l.pm - l.ps);
        // Trifft die Mitte des Schattens die Erde, steht der Mond dort etwas näher und wirkt größer
        const typ = gamma >= .9972 ? 'partiell' : l.rm * (1 + Math.sin(l.pm) * Math.sqrt(1 - gamma * gamma)) > l.rs ? 'total' : 'ringförmig';
        liste.push({ art, typ, ms:mitte, hier:ort ? hierSonne(mitte, ort) : null });
      } else {
        const kern = 1.02 * (l.pm + l.ps - l.rs), halb = 1.02 * (l.pm + l.ps + l.rs);
        const typ = l.g + l.rm < kern ? 'total' : l.g - l.rm < kern ? 'partiell' : l.g - l.rm < halb ? 'Halbschatten' : null;
        if (!typ) continue;
        const sicht = ort && stelle('mond', mitte, ort).hoch > 0;
        liste.push({ art, typ, ms:mitte, hier:sicht ? { ms:mitte, anteil:Math.min(1, Math.max(0, (kern + l.rm - l.g) / (2 * l.rm))) } : null });
      }
    }
    ab = p.at(-1).ms + TAG;
  }
  return liste;
}
