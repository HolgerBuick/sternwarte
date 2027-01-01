/* Wecker: schickt zu einer gewünschten Zeit eine Meldung aufs Handy (Web Push).
   Gespeichert wird je Gerät nur, was dafür nötig ist: die Push-Adresse des Geräts mit ihren Schlüsseln und bis zu
   30 Termine (Zeit, Überschrift, Zeile). Keine Namen, keine Konten, kein Ort ausser dem, was in der Zeile steht.
     GET    /api/wecker  -> { schluessel }                 öffentlicher Schlüssel zum Anmelden
     PUT    /api/wecker  { abo, termine:[{ms,titel,text,url}] }   ersetzt die Liste; leer = abmelden
     DELETE /api/wecker  { abo }
   Abgeschickt wird nur an die Push-Dienste der Browser (ZIELE), damit niemand den Server woandershin schicken kann. */
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const PFAD = '/api/wecker';
const HERKUNFT = ['https://holgerbuick.github.io', 'https://tsoo.de'];
const ZIELE = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const B64 = /^[A-Za-z0-9_-]+={0,2}$/;

const pruefeAbo = a => {
  try {
    const u = new URL(a.endpoint);
    return u.protocol === 'https:' && !u.port && ZIELE.test(u.hostname) && a.endpoint.length <= 1000 && B64.test(a.keys.p256dh) && a.keys.p256dh.length <= 200 && B64.test(a.keys.auth) && a.keys.auth.length <= 100;
  } catch { return false; }
};
const kurz = (t, n) => typeof t === 'string' && t.length > 0 && t.length <= n;

export function wecker({ dir, schluessel, sende, jetzt = Date.now, maxGeraete = 500, proMinute = 30 }) {
  mkdirSync(dir, { recursive: true });
  const datei = join(dir, 'abos.json'), abos = new Map(existsSync(datei) ? JSON.parse(readFileSync(datei)) : []);
  const sichern = () => { writeFileSync(datei + '.neu', JSON.stringify([...abos]), { mode: 0o600 }); renameSync(datei + '.neu', datei); };
  const kennung = a => createHash('sha256').update(a.endpoint).digest('hex');
  const gesehen = new Map();

  /** Alles Fällige abschicken. Was eine Stunde zu spät ist, verfällt; abgemeldete Geräte (404, 410) werden gelöscht. */
  let laeuft = false;
  async function wecke() {
    if (laeuft) return; laeuft = true;
    try {
      let neu = false;
      for (const [id, e] of abos) {
        const faellig = e.termine.filter(t => t.ms <= jetzt());
        if (!faellig.length) continue;
        e.termine = e.termine.filter(t => t.ms > jetzt()); neu = true;
        for (const t of faellig) {
          if (jetzt() - t.ms > 36e5) continue;
          try { await sende(e.abo, JSON.stringify({ titel: t.titel, text: t.text, url: t.url })); }
          catch (f) { if (f.statusCode === 404 || f.statusCode === 410) { e.termine = []; break; } console.error('wecker', f.statusCode ?? f.message); }
        }
        if (!e.termine.length && abos.get(id) === e) abos.delete(id);
      }
      if (neu) sichern();
    } finally { laeuft = false; }
  }

  async function dienst(req, res) {
    const url = new URL(req.url, 'http://x'); if (url.pathname !== PFAD) return false;
    const her = req.headers.origin;
    const antwort = (status, was) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin', ...(HERKUNFT.includes(her) ? { 'Access-Control-Allow-Origin': her, 'Access-Control-Allow-Methods': 'GET, PUT, DELETE', 'Access-Control-Allow-Headers': 'Content-Type' } : {}) });
      res.end(was === undefined ? '' : JSON.stringify(was)); return true;
    };
    if (req.method === 'OPTIONS') return antwort(204);
    if (req.method === 'GET') return antwort(200, { schluessel });
    if (req.method !== 'PUT' && req.method !== 'DELETE') return antwort(405);
    const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress).split(',').at(-1).trim(), minute = Math.floor(jetzt() / 6e4);
    if (gesehen.size > 5000) gesehen.clear();
    const z = gesehen.get(ip)?.[0] === minute ? gesehen.get(ip) : [minute, 0];
    z[1]++; gesehen.set(ip, z);
    if (z[1] > proMinute) return antwort(429);
    let roh = '';
    for await (const stueck of req) { roh += stueck; if (roh.length > 20000) return antwort(413); }
    let was; try { was = JSON.parse(roh); } catch { return antwort(400); }
    if (!was || !pruefeAbo(was.abo)) return antwort(400);
    const id = kennung(was.abo), termine = req.method === 'DELETE' ? [] : was.termine;
    if (!Array.isArray(termine) || termine.length > 30 || !termine.every(t => t && Number.isFinite(t.ms) && t.ms > jetzt() - 36e5 && t.ms < jetzt() + 400 * 864e5
      && kurz(t.titel, 100) && kurz(t.text, 200) && (t.url === undefined || kurz(t.url, 200) && HERKUNFT.some(h => t.url.startsWith(h + '/'))))) return antwort(400);
    if (!termine.length) abos.delete(id);
    else {
      if (!abos.has(id) && abos.size >= maxGeraete) return antwort(503);
      abos.set(id, { abo: { endpoint: was.abo.endpoint, keys: { p256dh: was.abo.keys.p256dh, auth: was.abo.keys.auth } }, termine: termine.map(({ ms, titel, text, url }) => ({ ms, titel, text, url })) });
    }
    sichern();
    return antwort(200, { anzahl: termine.length });
  }
  return { dienst, wecke };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: webpush } = await import('web-push');
  const dir = process.env.DIR || './data'; mkdirSync(dir, { recursive: true });
  const datei = join(dir, 'schluessel.json');
  // Das Schlüsselpaar entsteht beim ersten Start auf dem Server und verlässt ihn nicht
  if (!existsSync(datei)) writeFileSync(datei, JSON.stringify(webpush.generateVAPIDKeys()), { mode: 0o600 });
  const paar = JSON.parse(readFileSync(datei));
  webpush.setVapidDetails('https://insel.tsoo.de', paar.publicKey, paar.privateKey);
  const w = wecker({ dir, schluessel: paar.publicKey, sende: (abo, text) => webpush.sendNotification(abo, text, { TTL: 3600, urgency: 'high', timeout: 10000 }) });
  createServer((req, res) => w.dienst(req, res).then(ja => { if (!ja) { res.writeHead(404); res.end(); } }).catch(f => { console.error('wecker', f.message); res.destroy(); }))
    .listen(Number(process.env.PORT || 3300), process.env.HOST || '127.0.0.1', () => console.log('Wecker läuft'));
  setInterval(() => w.wecke().catch(f => console.error('wecker', f.message)), 20000);
}
