// Der Himmel, wie man ihn vom Standort aus sieht: Sterne, Sternbilder, Sonne, Mond, Planeten, ISS, Tiangong, Hubble.
// Gezeichnet auf eine eigene Fläche; Ziehen sieht sich um, zwei Finger vergrößern, „Kompass“ folgt dem Handy.
import { SATS } from './iss.js';
import { fleck, verfolge } from './sicht.js';
import { missweisung } from './nordweisung.js';
import * as R from './rechnen.js';

const RAD = Math.PI / 180;
const kugel = (az, hoch) => [Math.cos(hoch * RAD) * Math.sin(az * RAD), Math.cos(hoch * RAD) * Math.cos(az * RAD), Math.sin(hoch * RAD)];
const punktmal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mische = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * Math.min(1, Math.max(0, t))));
const FARBE = bv => bv < 0 ? '#bcd0ff' : bv < .5 ? '#eef2ff' : bv < 1 ? '#fff3da' : '#ffd6a8';
export const WANDLER = { sonne:['Sonne', '#ffd75e'], mond:['Mond', '#e8e6df'], merkur:['Merkur', '#c9bfae'], venus:['Venus', '#fff6d5'], mars:['Mars', '#ff9a6b'],
  jupiter:['Jupiter', '#f3ddba'], saturn:['Saturn', '#ecd9a0'], uranus:['Uranus', '#a8e6ea'], neptun:['Neptun', '#8fb2ff'] };

export class Himmel {
  constructor(ziel, daten, { rand, getippt }) {
    this.c = document.createElement('canvas'); this.c.id = 'himmelbild'; this.c.hidden = true; ziel.append(this.c);
    this.rand = rand; this.getippt = getippt;
    this.sterne = daten.sterne.map(s => ({ v:R.vomRektaszension(s[0], s[1]), m:s[2], farbe:FARBE(s[3]), name:s[4], ding:s[5] }));
    this.bilder = daten.bilder.map(b => ({ ...b, v:R.vomRektaszension(...b.ort), linien:b.linien.map(l => l.map(p => R.vomRektaszension(...p))) }));
    this.orte = Object.entries(daten.orte).map(([id, [ra, dek, name, still]]) => ({ id, name, still, v:R.vomRektaszension(ra, dek) }));
    this.az = 180; this.hoch = 25; this.feld = 100; this.feldKompass = 55; this.feldKamera = 66; this.schub = { az:0, hoch:0 }; this.bahn = null; this.linien = true; this.sats = []; this.wahl = null; this.ziele = [];
    const finger = new Map(); let weg = 0, abstand = 0;
    const weit = () => { const [a, b] = [...finger.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    this.c.onpointerdown = e => { this.c.setPointerCapture(e.pointerId); finger.set(e.pointerId, [e.clientX, e.clientY]); weg = finger.size > 1 ? 99 : 0; if (finger.size === 2) abstand = weit(); };
    this.c.onpointermove = e => {
      const alt = finger.get(e.pointerId); if (!alt) return;
      finger.set(e.pointerId, [e.clientX, e.clientY]);
      if (finger.size === 2) { const a = weit(); if (abstand) this.vergroessere(abstand / a); abstand = a; return; }
      const dx = e.clientX - alt[0], dy = e.clientY - alt[1]; weg += Math.abs(dx) + Math.abs(dy);
      // Mit Kamera schiebt der Finger den gezeichneten Himmel auf den echten
      if (this.video) { const s = this.brennweite(); this.schiebe(-dx / s / RAD / Math.max(.3, Math.cos(this.hoch * RAD)), dy / s / RAD); return; }
      if (this.lage) return;   // Im Kompass-Betrieb bestimmt das Handy den Blick
      const je = this.feld / Math.min(this.c.clientWidth, this.c.clientHeight);
      this.az = (this.az - dx * je / Math.max(.3, Math.cos(this.hoch * RAD)) + 360) % 360;
      this.hoch = Math.min(89, Math.max(-20, this.hoch + dy * je)); this.male();
    };
    this.c.onpointerup = e => { if (finger.delete(e.pointerId) && !finger.size && weg < 8) this.tipp(e); abstand = 0; };
    this.c.onpointercancel = e => finger.delete(e.pointerId);
    this.c.onwheel = e => { e.preventDefault(); this.vergroessere(Math.exp(e.deltaY / 800)); };
    new ResizeObserver(() => this.male()).observe(ziel);
  }
  /** Verschiebt den gezeichneten Himmel gegen das Kamerabild (Grad): gleicht den Fehler des Kompasses aus */
  schiebe(az, hoch) {
    this.schub.az += az; this.schub.hoch += hoch;
    if (!this.lage) { this.az = (this.az + az + 360) % 360; this.hoch = Math.min(89, Math.max(-20, this.hoch + hoch)); }
    this.male();
  }
  /** Bildpunkte je Einheit bei der Sicht durch die Kamera: Das Kamerabild füllt den Schirm */
  brennweite() {
    const b = this.c.clientWidth, h = this.c.clientHeight, v = this.video, vb = v?.videoWidth || b, vh = v?.videoHeight || h;
    return Math.max(vb, vh) * Math.max(b / vb, h / vh) / (2 * Math.tan(this.feldKamera * RAD / 2));
  }
  /** Blick: vorn, rechts, oben */
  blick() {
    let f, r, o;
    if (!this.lage) { f = kugel(this.az, this.hoch); r = [Math.cos(this.az * RAD), -Math.sin(this.az * RAD), 0]; o = kreuz(r, f); return { f, r, o }; }
    return this.video ? versetzt(this.lage, this.schub) : this.lage;
  }
  vergroessere(um) {
    if (this.video) this.feldKamera = Math.min(95, Math.max(30, this.feldKamera * um));
    else if (this.lage) this.feldKompass = Math.min(80, Math.max(25, this.feldKompass * um));
    else this.feld = Math.min(140, Math.max(25, this.feld * um));
    this.male();
  }
  /** Neue Zeit oder neuer Ort */
  stelle(ms, ort) {
    this.ms = ms; this.ort = ort;
    // Der Kompass zeigt zum magnetischen Norden; die Karte braucht den wahren
    this.nord = missweisung(ort, ms);
    const h = R.horizont(ms, ort), dreh = v => { const p = h(v), l = Math.hypot(...p); return [p[0] / l, p[1] / l, p[2] / l]; };
    this.h = { sterne:this.sterne.map(s => dreh(s.v)), bilder:this.bilder.map(b => ({ mitte:dreh(b.v), linien:b.linien.map(l => l.map(dreh)) })), orte:this.orte.map(o => dreh(o.v)) };
    this.wandler = Object.entries(WANDLER).map(([id, [name, farbe]]) => {
      const w = id === 'sonne' || id === 'mond' ? { ort:R[id](ms), hell:id === 'sonne' ? -26 : -10 } : R.wandler(id, ms);
      const p = R.vorOrt(w.ort, h), l = Math.hypot(...p);
      return { id, name, farbe, hell:w.hell, v:p.map(x => x / l) };
    });
    this.phase = R.phase(ms); this.male();
  }
  /** Dreht den Blick dorthin */
  zeige(v) { const { az, hoch } = R.hoehe(v); this.az = az; this.hoch = Math.min(80, Math.max(-10, hoch)); this.male(); }
  ortVon(id) {
    const w = this.wandler.find(w => w.id === id); if (w) return w.v;
    if (SATS[id] || /^(nr|kette)-/.test(id)) return this.sats.find(s => s.id === id || s.kette === id)?.v ?? null;
    let i = this.sterne.findIndex(s => s.ding === id); if (i >= 0) return this.h.sterne[i];
    i = this.bilder.findIndex(b => b.ding === id); if (i >= 0) return this.h.bilder[i].mitte;
    i = this.orte.findIndex(o => o.id === id); return i >= 0 ? this.h.orte[i] : null;
  }
  male() { if (!this.wartet && !this.c.hidden) this.wartet = requestAnimationFrame(() => { this.wartet = 0; this.zeichne(); }); }
  zeichne() {
    const c = this.c, b = c.clientWidth, h = c.clientHeight, dpr = Math.min(devicePixelRatio, 2); if (!b || !h || !this.h) return;
    if (c.width !== Math.round(b * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(b * dpr); c.height = Math.round(h * dpr); }
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Blickrichtung: vorn, rechts, oben. Beim Ziehen Projektion „stereografisch“, die verzerrt Sternbilder am wenigsten.
    // Mit Kompass wie durch eine Kamera: Horizont und alle Linien am Himmel bleiben gerade
    const video = !!this.video, kamera = video || !!this.lage, feld = video ? this.feldKamera : kamera ? this.feldKompass : this.feld;
    const { f, r, o } = this.blick();
    const rand = this.rand(), mx = b / 2, my = video ? h / 2 : (h + rand.oben - rand.unten) / 2, s = video ? this.brennweite() : Math.min(b, h) / (kamera ? 2 * Math.tan(feld * RAD / 2) : 4 * Math.tan(feld * RAD / 4));
    const wo = v => { const z = punktmal(v, f); if (z < (kamera ? .15 : -.35)) return null; const k = (kamera ? 1 / z : 2 / (1 + z)) * s; return [mx + punktmal(v, r) * k, my - punktmal(v, o) * k]; };
    const drin = (p, um = 20) => p && p[0] > -um && p[0] < b + um && p[1] > -um && p[1] < h + um;
    const sonne = this.wandler[0].v, sonnenhoehe = Math.asin(sonne[2]) / RAD;
    // Himmelsfarbe nach dem Stand der Sonne: Nacht, Dämmerung, Tag
    const tag = (sonnenhoehe + 12) / 18, grund = mische([5, 7, 13], [78, 128, 196], tag);
    if (video) g.clearRect(0, 0, b, h); else { g.fillStyle = `rgb(${grund})`; g.fillRect(0, 0, b, h); }
    const schwach = Math.max(0, Math.min(1, -(sonnenhoehe + 2) / 8)), grenze = 3.2 + 2.3 * schwach + (feld < 60 ? 1 : 0);
    this.ziele = []; const belegt = [];
    const schrift = (text, x, y, farbe, groesse = 12, immer = false) => {
      g.font = `${groesse}px system-ui, sans-serif`; const w = g.measureText(text).width;
      if (!immer && belegt.some(a => Math.abs(a[0] - x) < (a[2] + w) / 2 + 4 && Math.abs(a[1] - y) < 14)) return;
      belegt.push([x, y, w]); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = '#000'; g.shadowBlur = 3; g.fillStyle = farbe; g.fillText(text, x, y); g.shadowBlur = 0;
    };
    // Sternbilder
    if (this.linien) {
      g.strokeStyle = `rgba(130,165,235,${.18 + .3 * schwach})`; g.lineWidth = 1; g.beginPath();
      for (const bild of this.h.bilder) for (const l of bild.linien) { let vor = null; for (const v of l) { const p = wo(v); if (p && vor) { g.moveTo(...vor); g.lineTo(...p); } vor = p; } }
      g.stroke();
    }
    this.sterne.forEach((st, i) => {
      if (st.m > grenze && !st.name) return;
      if (video && st.m > 3.5 && this.wahl !== st.ding) return;
      const p = wo(this.h.sterne[i]); if (!drin(p)) return;
      const gross = Math.max(.6, 3.3 - .62 * st.m);
      g.globalAlpha = st.m > grenze ? .25 : Math.min(1, .35 + .65 * schwach + (st.m < 0 ? .3 : 0));
      g.beginPath();
      // Über dem Kamerabild nur Ringe, damit man den echten Stern darin sieht
      if (video) { g.strokeStyle = st.farbe; g.lineWidth = 1; g.arc(p[0], p[1], gross + 2.5, 0, 7); g.stroke(); } else { g.fillStyle = st.farbe; g.arc(p[0], p[1], gross, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      if (st.name) this.ziele.push({ id:st.ding ?? st.name, art:'stern', name:st.name, ding:st.ding, v:this.h.sterne[i], hell:st.m, x:p[0], y:p[1] });
    });
    // Boden: Der Horizont ist stereografisch ein Kreis, durch die Kamera eine Gerade
    const nx = r[2], ny = o[2], nz = f[2], l = Math.hypot(nx, ny);
    g.beginPath();
    if (kamera || Math.abs(nz) < 1e-3) {
      if (l < 1e-6) { if (nz < 0) g.rect(0, 0, b, h); }   // senkrecht nach unten oder oben
      else {
        const ux = nx / l, uy = ny / l, ab = kamera ? nz / l * s : 0, x0 = mx - ux * ab, y0 = my + uy * ab, weit = 4 * (b + h) + 2 * Math.abs(ab);
        g.moveTo(x0 - uy * weit, y0 - ux * weit); g.lineTo(x0 + uy * weit, y0 + ux * weit); g.lineTo(x0 + uy * weit - ux * weit, y0 + ux * weit + uy * weit); g.lineTo(x0 - uy * weit - ux * weit, y0 - ux * weit + uy * weit); g.closePath();
      }
    } else { const x = mx + 2 * nx / nz * s, y = my - 2 * ny / nz * s; g.arc(x, y, 2 / Math.abs(nz) * s, 0, 7); if (nz > 0) g.rect(-1e5, -1e5, 2e5, 2e5); }
    g.fillStyle = `rgba(${mische([14, 19, 16], [46, 60, 44], tag)},.88)`; if (!video) g.fill('evenodd');
    g.strokeStyle = '#7d9270'; g.lineWidth = 1.5; g.beginPath(); let vor = null;
    for (let az = 0; az <= 360; az += 3) { const p = wo(kugel(az, 0)); if (p && vor && Math.hypot(p[0] - vor[0], p[1] - vor[1]) < b) { g.moveTo(...vor); g.lineTo(...p); } vor = p; }
    g.stroke();
    ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'].forEach((t, i) => { const p = wo(kugel(i * 45, -3)); if (drin(p)) schrift(t, p[0], p[1], '#d8e6c8', i % 2 ? 12 : 16, true); });
    // Sonne, Mond, Planeten
    for (const w of [...this.wandler].reverse()) {
      const p = wo(w.v); if (!drin(p)) continue;
      const gross = w.id === 'sonne' ? 11 : w.id === 'mond' ? 11 : Math.max(2.5, 4.5 - .5 * w.hell);
      g.globalAlpha = w.v[2] < 0 ? .45 : 1;
      if (video) { g.strokeStyle = w.farbe; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], gross + 5, 0, 7); g.stroke(); g.globalAlpha *= .45; }
      const abstand = w.id === 'mond' ? Math.acos(Math.min(1, punktmal(w.v, sonne))) / RAD : 99;
      if (abstand < 1.4) {
        // Sonnenfinsternis: maßstäblich zur Sonnenscheibe, die dunkle Mondscheibe davor
        const sp = wo(sonne), zu = Math.atan2(p[1] - sp[1], p[0] - sp[0]), weit = abstand / .266 * gross;
        p[0] = sp[0] + Math.cos(zu) * weit; p[1] = sp[1] + Math.sin(zu) * weit;
        g.fillStyle = '#151a28'; g.beginPath(); g.arc(p[0], p[1], gross * 1.01, 0, 7); g.fill();
      } else if (w.id === 'mond') {
        this.maleMond(g, p, gross, wo);
        // Mondfinsternis: rot im Erdschatten
        const schatten = 180 - abstand;
        if (schatten < 1.2) { g.fillStyle = `rgba(140,45,25,${Math.min(.9, (1.2 - schatten) * 1.3)})`; g.beginPath(); g.arc(p[0], p[1], gross, 0, 7); g.fill(); }
      }
      else { if (w.id === 'sonne') { g.shadowColor = w.farbe; g.shadowBlur = 24; } g.fillStyle = w.farbe; g.beginPath(); g.arc(p[0], p[1], gross, 0, 7); g.fill(); g.shadowBlur = 0; }
      // Uranus und Neptun sieht man mit bloßem Auge nicht: Namen erst beim Heranfahren
      if (!['uranus', 'neptun'].includes(w.id) || feld < 70 || this.wahl === w.id) schrift(w.name, p[0], p[1] - gross - 9, this.wahl === w.id ? '#1ad9ff' : '#fff', 13, true); g.globalAlpha = 1;
      this.ziele.push({ id:w.id, art:'wandler', name:w.name, ding:w.id, v:w.v, hell:w.hell, x:p[0], y:p[1], vorn:true });
    }
    // Flugbahn des gewählten Satelliten: wo er in den nächsten Minuten entlangzieht
    if (this.bahn) {
      g.strokeStyle = '#7fe9df'; g.lineWidth = 1.5; g.setLineDash([5, 5]); g.beginPath(); let davor = null;
      for (const v of this.bahn) { const p = v[2] > 0 ? wo(v) : null; if (p && davor) { g.moveTo(...davor); g.lineTo(...p); } davor = p; }
      g.stroke(); g.setLineDash([]);
      this.bahn.forEach((v, i) => { const p = i && i % 4 === 0 && v[2] > 0 && wo(v); if (drin(p)) { g.fillStyle = '#7fe9df'; g.beginPath(); g.arc(p[0], p[1], 2.5, 0, 7); g.fill(); schrift(`+${i / 4} Min.`, p[0], p[1] + 10, '#7fe9df', 10); } });
    }
    for (const s of this.sats) {
      const p = wo(s.v); if (!drin(p)) continue;
      // Satelliten mit eigener Seite groß und mit Namen, die anderen als kleine Punkte
      const eigen = SATS[s.id], gewaehlt = this.wahl === s.id, halb = eigen || gewaehlt ? 4 : 2;
      g.fillStyle = '#7fe9df'; g.fillRect(p[0] - halb, p[1] - halb, 2 * halb, 2 * halb);
      if (s.name && (eigen || gewaehlt || s.kette)) schrift(eigen?.name ?? s.name, p[0], p[1] - 14, '#7fe9df', 13, true);
      this.ziele.push({ id:s.kette ?? s.id, art:'sat', name:s.kette ? 'Starlink-Kette' : eigen?.titel ?? s.name, ding:eigen ? s.id : s.kette ? 'starlink' : undefined, v:s.v, x:p[0], y:p[1], vorn:!!eigen });
    }
    // Was sich im Kamerabild bewegt
    if (video && this.bewegt) {
      g.strokeStyle = '#ffd75e'; g.lineWidth = 2; g.beginPath(); g.arc(this.bewegt.x, this.bewegt.y, 20, 0, 7); g.stroke();
      schrift(this.bewegt.text, this.bewegt.x, this.bewegt.y + 32, '#ffd75e', 13, true);
    }
    this.orte.forEach((ziel, i) => {
      const p = wo(this.h.orte[i]); if (!drin(p) || (ziel.still && this.wahl !== ziel.id)) return;
      // Nur gewählt sichtbar: ein Kreis mit Namen, nicht anzutippen
      if (ziel.still) { g.strokeStyle = '#1ad9ff'; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], 14, 0, 7); g.stroke(); schrift(ziel.name, p[0], p[1] - 24, '#1ad9ff', 13, true); return; }
      g.strokeStyle = '#b9a6ff'; g.globalAlpha = .4 + .6 * schwach; g.beginPath(); g.ellipse(p[0], p[1], 7, 4, -.6, 0, 7); g.stroke(); g.globalAlpha = 1;
      this.ziele.push({ id:ziel.id, art:'nebel', name:ziel.name, ding:ziel.id, v:this.h.orte[i], x:p[0], y:p[1] });
    });
    // Namen: erst die gewählten, dann Sterne, dann Sternbilder
    for (const z of this.ziele) if (!z.vorn) schrift(z.name, z.x, z.y - 11, this.wahl === z.id ? '#1ad9ff' : '#c9d4ee', 11);
    if (this.linien) this.bilder.map((bild, i) => [bild, i]).sort((a, c) => a[0].rang - c[0].rang).forEach(([bild, i]) => {
      if (bild.rang > 2 && feld > 70 && !(bild.ding && bild.ding === this.wahl)) return;
      const v = this.h.bilder[i].mitte, p = wo(v); if (!drin(p, 0) || v[2] < 0) return;
      schrift(bild.name, p[0], p[1], this.wahl === bild.ding && bild.ding ? '#1ad9ff' : '#8ea6d8', 12);
      if (bild.ding) this.ziele.push({ id:bild.ding, art:'bild', name:bild.name, ding:bild.ding, v, x:p[0], y:p[1] });
    });
    const gew = this.ziele.find(z => z.id === this.wahl && z.art !== 'bild');
    if (gew) { g.strokeStyle = '#1ad9ff'; g.lineWidth = 1.5; g.beginPath(); g.arc(gew.x, gew.y, 16, 0, 7); g.stroke(); }
  }
  /** Der Mond mit seiner Sichel, die helle Seite zur Sonne gedreht */
  maleMond(g, p, r, wo) {
    const m = this.wandler.find(w => w.id === 'mond').v, s = this.wandler[0].v, d = punktmal(m, s);
    // ein kleiner Schritt vom Mond in Richtung Sonne gibt den Winkel auf dem Bild
    const q = wo(m.map((x, i) => x + .01 * (s[i] - d * x))) ?? [p[0] + 1, p[1]];
    g.save(); g.translate(...p); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
    g.fillStyle = '#3a4054'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.fillStyle = WANDLER.mond[1]; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    const k = 1 - 2 * this.phase.hell; g.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k > 0); g.fill(); g.restore();
  }
  tipp(e) {
    const k = this.c.getBoundingClientRect(), x = e.clientX - k.left, y = e.clientY - k.top; let best = null, nah = 26;
    for (const z of this.ziele) { const d = Math.hypot(z.x - x, z.y - y) - (z.vorn ? 8 : 0); if (d < nah) { best = z; nah = d; } }
    if (best) this.getippt(best);
  }
  /** Für die Prüfung: Wo im Fenster liegt dieses Ding? */
  punkt(id) { this.zeichne(); const z = this.ziele.find(z => z.id === id); return z ? { x:z.x, y:z.y } : null; }

  // ---------- Kamera: der echte Himmel dahinter ----------
  /** an: Bild der Rückkamera hinter die Zeichnung legen. Ergibt false, wenn es keine gibt. Nichts davon verlässt das Gerät. */
  async kamera(an) {
    if (this.video) { clearInterval(this.schauUhr); this.video.srcObject.getTracks().forEach(t => t.stop()); this.video.remove(); this.video = null; this.bewegt = null; this.schub = { az:0, hoch:0 }; this.male(); }
    if (!an) return true;
    try {
      const bild = await navigator.mediaDevices.getUserMedia({ audio:false, video:{ facingMode:'environment', width:{ ideal:1920 }, height:{ ideal:1080 } } });
      const v = document.createElement('video'); v.id = 'kamerabild'; v.muted = v.playsInline = true; v.srcObject = bild; this.c.before(v); await v.play();
      this.video = v;
    } catch { return false; }
    this.flaeche = document.createElement('canvas'); this.vorbild = null; this.spur = [];
    this.schauUhr = setInterval(() => this.schau(), 200); this.male(); return true;
  }
  /** Das Kamerabild klein in Graustufen; je Punkt `mass` Schirmpunkte, ab (x0, y0) */
  graubild() {
    const v = this.video, b = this.c.clientWidth, h = this.c.clientHeight; if (!v?.videoWidth || !b) return null;
    const um = Math.max(b / v.videoWidth, h / v.videoHeight), gb = 240, gh = Math.round(gb * v.videoHeight / v.videoWidth);
    this.flaeche.width = gb; this.flaeche.height = gh;
    const g = this.flaeche.getContext('2d', { willReadFrequently:true }); g.drawImage(v, 0, 0, gb, gh);
    const d = g.getImageData(0, 0, gb, gh).data, grau = new Uint8Array(gb * gh);
    for (let i = 0; i < grau.length; i++) grau[i] = .3 * d[4 * i] + .59 * d[4 * i + 1] + .11 * d[4 * i + 2];
    const mass = v.videoWidth * um / gb;
    return { grau, b:gb, h:gh, mass, x0:(b - v.videoWidth * um) / 2, y0:(h - v.videoHeight * um) / 2 };
  }
  /** Richtung am Himmel, die an diesem Schirmpunkt liegt */
  richtungBei(x, y) {
    const { f, r, o } = this.blick(), s = this.brennweite(), X = (x - this.c.clientWidth / 2) / s, Y = (this.c.clientHeight / 2 - y) / s;
    const v = f.map((a, i) => a + r[i] * X + o[i] * Y), l = Math.hypot(...v); return v.map(a => a / l);
  }
  /** Zieht die Zeichnung auf das Kamerabild: der hellste Punkt ist der nächste helle Himmelskörper. Ergibt dessen Namen oder null. */
  gleicheAb() {
    const bild = this.graubild(), p = bild && fleck(bild.grau, bild.b, bild.h); if (!p) return null;
    const gesehen = this.richtungBei(bild.x0 + p.x * bild.mass, bild.y0 + p.y * bild.mass);
    const kandidaten = [...this.wandler.filter(w => !['sonne', 'uranus', 'neptun'].includes(w.id)), ...this.sterne.map((s, i) => ({ name:s.name, hell:s.m, v:this.h.sterne[i] })).filter(s => s.name && s.hell < 1)];
    // Nah dran und hell gewinnt
    const wert = k => Math.acos(Math.min(1, punktmal(k.v, gesehen))) / RAD + 2 * k.hell;
    const ziel = kandidaten.filter(k => k.v[2] > 0 && Math.acos(Math.min(1, punktmal(k.v, gesehen))) < 25 * RAD).sort((a, b) => wert(a) - wert(b))[0];
    if (!ziel) return null;
    const a = R.hoehe(ziel.v), g = R.hoehe(gesehen);
    this.schiebe(((a.az - g.az + 540) % 360) - 180, a.hoch - g.hoch); return ziel.name;
  }
  /** Sucht Lichtpunkte, die wandern, solange das Handy ruhig gehalten wird */
  schau(ms = performance.now()) {
    const bild = this.graubild(); if (!bild) return;
    const { f, o } = this.blick(), vorher = this.vorlage; this.vorlage = [...f, ...o];
    const ruhig = !vorher || Math.hypot(...this.vorlage.map((x, i) => x - vorher[i])) < .006;
    const p = ruhig && this.vorbild?.length === bild.grau.length ? fleck(bild.grau, bild.b, bild.h, this.vorbild, 90) : null;
    this.vorbild = bild.grau;
    if (!ruhig) this.spur.length = 0;
    if (verfolge(this.spur, p, ms)) {
      const q = this.spur.at(-1), x = bild.x0 + q.x * bild.mass, y = bild.y0 + q.y * bild.mass, v = this.richtungBei(x, y);
      const nah = this.sats.map(s => ({ s, w:Math.acos(Math.min(1, punktmal(s.v, v))) / RAD })).sort((a, b) => a.w - b.w)[0];
      this.bewegt = { x, y, ms, text:nah && nah.w < 10 ? `Das ist wohl ${nah.s.kette ? 'Starlink' : SATS[nah.s.id]?.name ?? nah.s.name}` : 'Unbekannt: Flugzeug oder Satellit?' };
      this.male();
    } else if (this.bewegt && ms - this.bewegt.ms > 2500) { this.bewegt = null; this.male(); }
  }

  // ---------- Kompass: das Handy an den Himmel halten ----------
  /** an: Blick folgt der Lage des Geräts. Ergibt false, wenn das Gerät sie nicht meldet. */
  async kompass(an) {
    if (this.horcher) { removeEventListener(this.horcher[0], this.horcher[1]); this.horcher = null; this.lage = null; this.male(); }
    if (!an) return true;
    if (typeof DeviceOrientationEvent === 'undefined') return false;
    if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission().catch(() => '') !== 'granted') return false;
    const art = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    return new Promise(ja => {
      const hoere = e => {
        const alpha = e.webkitCompassHeading != null ? 360 - e.webkitCompassHeading : e.alpha;
        if (alpha == null || e.beta == null) return;
        this.lage = ruhig(this.lage, blickAus(alpha - (this.nord ?? 0), e.beta, e.gamma, screen.orientation?.angle ?? 0));
        const { az, hoch } = R.hoehe(this.lage.f); this.az = az; this.hoch = Math.min(89, Math.max(-20, hoch)); this.male(); ja(true);
      };
      this.horcher = [art, hoere]; addEventListener(art, hoere);
      setTimeout(() => { if (!this.lage) { this.kompass(false); ja(false); } }, 1500);
    });
  }
}
/** Lage des Geräts (Winkel wie im Browser) -> wohin die Rückseite zeigt, was rechts und oben ist */
export function blickAus(alpha, beta, gamma, dreh = 0) {
  const [cz, sz, cx, sx, cy, sy] = [alpha, beta, gamma].flatMap(w => [Math.cos(w * RAD), Math.sin(w * RAD)]);
  const x = [cz * cy - sz * sx * sy, sz * cy + cz * sx * sy, -cx * sy], y = [-sz * cx, cz * cx, sx], z = [cz * sy + sz * sx * cy, sz * sy - cz * sx * cy, cx * cy];
  const c = Math.cos(dreh * RAD), s = Math.sin(dreh * RAD);
  return { f:z.map(v => -v), r:x.map((v, i) => v * c - y[i] * s), o:y.map((v, i) => v * c + x[i] * s) };
}
/** Der Blick, um az Grad nach rechts und hoch Grad nach oben gedreht */
export function versetzt({ f, r, o }, { az, hoch }) {
  const ca = Math.cos(az * RAD), sa = Math.sin(az * RAD), dreh = v => [v[0] * ca + v[1] * sa, v[1] * ca - v[0] * sa, v[2]];
  const a = dreh(r), c = Math.cos(hoch * RAD), s = Math.sin(hoch * RAD);
  const kipp = v => { const k = kreuz(a, v), d = punktmal(a, v) * (1 - c); return v.map((x, i) => x * c + k[i] * s + a[i] * d); };
  return { f:kipp(dreh(f)), r:a, o:kipp(dreh(o)) };
}
/** Dämpft das Zittern der Sensoren: kleine Ausschläge langsam, echte Schwenks sofort */
export function ruhig(alt, neu) {
  if (!alt) return neu;
  const weg = Math.hypot(...neu.f.map((x, i) => x - alt.f[i]), ...neu.o.map((x, i) => x - alt.o[i]));
  const k = Math.min(1, .08 + weg * 4), mix = n => alt[n].map((x, i) => x + (neu[n][i] - x) * k), lang = v => v.map(x => x / (Math.hypot(...v) || 1));
  // wieder senkrecht zueinander machen
  const f = lang(mix('f')), o0 = mix('o'), d = punktmal(o0, f), o = lang(o0.map((x, i) => x - d * f[i]));
  return { f, o, r:kreuz(f, o) };
}
