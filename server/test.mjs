// Prüft den Wecker ohne Netz: node server/test.mjs
import assert from 'node:assert/strict'; import { createServer } from 'node:http'; import { mkdtempSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { wecker } from './wecker.mjs';
const dir = mkdtempSync(join(tmpdir(), 'wecker-')), gesendet = [];
let zeit = Date.UTC(2027, 0, 1), fehler = null;
const w = wecker({ dir, schluessel:'PUB', jetzt:() => zeit, proMinute:8, sende:async (abo, text) => { if (fehler) throw fehler; gesendet.push(JSON.parse(text)); } });
const s = createServer((a, b) => w.dienst(a, b)).listen(0), url = `http://localhost:${s.address().port}/api/wecker`;
const abo = { endpoint:'https://fcm.googleapis.com/fcm/send/abc', keys:{ p256dh:'AAAA', auth:'BBBB' } };
const put = async (was, methode = 'PUT') => (await fetch(url, { method:methode, headers:{ Origin:'https://holgerbuick.github.io' }, body:JSON.stringify(was) })).status;
const t = (min, titel = 'ISS') => ({ ms:zeit + min * 6e4, titel, text:'heute' });

const a = await fetch(url, { headers:{ Origin:'https://holgerbuick.github.io' } });
assert.equal(a.headers.get('access-control-allow-origin'), 'https://holgerbuick.github.io'); assert.equal((await a.json()).schluessel, 'PUB');
assert.equal((await fetch(url, { headers:{ Origin:'https://example.org' } })).headers.get('access-control-allow-origin'), null);
for (const schlecht of ['https://example.org/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.example.org/x', 'https://127.0.0.1/x']) assert.equal(await put({ abo:{ ...abo, endpoint:schlecht }, termine:[t(1)] }), 400, schlecht);
assert.equal(await put({ abo, termine:[{ ...t(1), url:'https://example.org/' }] }), 400);
zeit += 6e4;
assert.equal(await put({ abo, termine:[t(1), t(10, 'Mond')] }), 200);
await w.wecke(); assert.equal(gesendet.length, 0);
zeit += 2 * 6e4; await w.wecke(); assert.deepEqual(gesendet.map(x => x.titel), ['ISS']);
assert.equal(JSON.parse(readFileSync(join(dir, 'abos.json')))[0][1].termine.length, 1);
zeit += 3 * 36e5; await w.wecke(); assert.equal(gesendet.length, 1, 'zu spät wird nicht geschickt');
assert.equal(await put({ abo, termine:[t(1)] }), 200); fehler = { statusCode:410 }; zeit += 2 * 6e4; await w.wecke(); assert.equal(JSON.parse(readFileSync(join(dir, 'abos.json'))).length, 0);
assert.equal(await put({ abo, termine:[t(5)] }), 200); assert.equal(await put({ abo }, 'DELETE'), 200); assert.equal(JSON.parse(readFileSync(join(dir, 'abos.json'))).length, 0);
for (let i = 0; i < 7; i++) await put({ abo, termine:[] }); assert.equal(await put({ abo, termine:[] }), 429);
s.close(); rmSync(dir, { recursive:true }); console.log('Wecker: alles gut');
