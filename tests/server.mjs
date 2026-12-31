// Kleiner Webserver wie GitHub Pages: die Seite liegt unter /sternwarte/. Von Hand: node tests/server.mjs 8802
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const ART = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.json':'application/json', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.jpg':'image/jpeg' }, ORT = normalize(join(import.meta.dirname, '..'));
export const starte = port => new Promise(ja => { const s = http.createServer(async (q, a) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  // /rahmen stellt den Baukasten nach: die Seite in einem Rahmen, Meldungen werden mitgeschrieben
  if (p === '/rahmen') return a.writeHead(200, { 'content-type':ART['.html'] }).end(`<meta name="viewport" content="width=device-width"><body style="margin:0"><script>window.gehoert=[];addEventListener('message',e=>gehoert.push(e.data))</script><iframe id="f" style="border:0;width:100%;height:${+new URL(q.url, 'http://x').searchParams.get('h') || 420}px" src="/sternwarte/${new URL(q.url, 'http://x').searchParams.get('s') ? '#' + new URL(q.url, 'http://x').searchParams.get('s') : ''}"></iframe>`);
  // Wie auf GitHub Pages: /baukasten/ ist das Nachbarprojekt (Menü, Farben, Abgleich)
  if (p.startsWith('/baukasten/')) { try { const d = await readFile(join(ORT, '..', 'baukasten', normalize(p.slice(11)))); return a.writeHead(200, { 'content-type':ART[extname(p)] ?? 'application/octet-stream' }).end(d); } catch { return a.writeHead(404).end(); } }
  if (!p.startsWith('/sternwarte/')) return a.writeHead(404).end();
  p = p.slice(12); if (!p || p.endsWith('/')) p += 'index.html';
  try { const d = await readFile(join(ORT, normalize(p))); a.writeHead(200, { 'content-type':ART[extname(p)] ?? 'application/octet-stream' }).end(d); } catch { a.writeHead(404).end(); }
}).listen(port, () => ja(s)); });
if (process.argv[1] === import.meta.filename) starte(+process.argv[2] || 8802);
