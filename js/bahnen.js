// Wo stehen die Planeten? Näherungsformeln der NASA (JPL, „Approximate Positions of the Planets“), gültig 1800 bis 2050.
// Je Planet: große Halbachse (AE), Exzentrizität, Neigung, mittlere Länge, Länge des Perihels, Länge des Knotens (Grad) und ihre Änderung je Jahrhundert.
const ELEMENTE = {
  merkur:[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  venus:[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  erde:[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  mars:[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  jupiter:[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  saturn:[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  uranus:[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  neptun:[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
  pluto:[39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482],
};
export const PLANETEN = Object.keys(ELEMENTE);
// Kleinkörper: Bahnelemente von JPL Horizons zum 1. Januar 2027 (a in AE, e, Neigung, Knoten, Perihel-Argument, mittlere Anomalie, Grad je Tag)
const KLEIN = {
  ceres:[2.766684877, .079907838, 10.586079, 80.247038, 73.059502, 318.797261, .214172906],
  vesta:[2.361020556, .090274910, 7.143908, 103.698933, 151.382308, 137.238140, .271677969],
  halley:[17.859889880, .968042449, 162.201440, 59.186138, 112.087582, 195.071389, .013058278],
};
export const AE = 149597870.7;
const RAD = Math.PI / 180;
/** Julianisches Datum zu einer Zeit in Millisekunden */
export const julian = ms => ms / 86400000 + 2440587.5;
function bahn(name, ms) {
  if (KLEIN[name]) {
    const [a, ex, i, O, w, M, n] = KLEIN[name], m = M + n * (julian(ms) - 2461406.5);
    return { a, ex, i:i * RAD, w:w * RAD, O:O * RAD, M:(((m % 360) + 540) % 360 - 180) * RAD };
  }
  const e = ELEMENTE[name], T = (julian(ms) - 2451545) / 36525;
  const [a, ex, i, L, peri, knoten] = [0, 1, 2, 3, 4, 5].map(k => e[k] + e[k + 6] * T);
  return { a, ex, i:i * RAD, w:(peri - knoten) * RAD, O:knoten * RAD, M:((((L - peri) % 360) + 540) % 360 - 180) * RAD };
}
function ort({ a, ex, i, w, O }, E) {
  const x = a * (Math.cos(E) - ex), y = a * Math.sqrt(1 - ex * ex) * Math.sin(E);
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
  return [(cw * cO - sw * sO * ci) * x + (-sw * cO - cw * sO * ci) * y, (cw * sO + sw * cO * ci) * x + (-sw * sO + cw * cO * ci) * y, sw * si * x + cw * si * y];
}
/** Ort um die Sonne in AE, Ekliptik J2000 */
export function planet(name, ms) {
  // Bei langgestreckten Bahnen (Halley) beginnt die Näherung am fernsten Punkt, sonst läuft sie davon
  const b = bahn(name, ms); let E = b.ex > .8 ? Math.PI * Math.sign(b.M || 1) : b.M;
  for (let n = 0; n < (b.ex > .8 ? 30 : 8); n++) E -= (E - b.ex * Math.sin(E) - b.M) / (1 - b.ex * Math.cos(E));
  return ort(b, E);
}
export const ellipse = (name, ms, n = 256) => { const b = bahn(name, ms); return Array.from({ length:n + 1 }, (_, k) => ort(b, k / n * 2 * Math.PI)); };
/** Richtung des Mondes von der Erde aus, nur ungefähr (mittlere Länge), für die Übersicht */
export function mondRichtung(ms) { const L = (218.316 + 13.176396 * (julian(ms) - 2451545)) * RAD; return [Math.cos(L), Math.sin(L), 0]; }
