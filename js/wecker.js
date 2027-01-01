// Meldungen aufs Handy: Der Dienst auf dem eigenen Server (server/wecker.mjs) schickt sie zur gewünschten Zeit.
// Hier liegt die Liste der gewünschten Termine; der Server bekommt immer die ganze Liste.
const ADRESSE = 'https://insel.tsoo.de/api/wecker', SPEICHER = 'sternwarte-wecker';
export const moeglich = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export function termine() {
  try { return JSON.parse(localStorage.getItem(SPEICHER)).filter(t => t.ms > Date.now()); } catch { return []; }
}
const bytes = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), z => z.charCodeAt(0));

/** Neue Liste speichern und zum Server schicken. Wirft mit verständlichem Text. Nur nach einem Tippen aufrufen. */
export async function setze(liste) {
  if (liste.length && await Notification.requestPermission() !== 'granted') throw Error('Meldungen sind für diese Seite gesperrt. Das lässt sich in den Einstellungen des Browsers ändern.');
  const weg = () => Error('Der Server antwortet gerade nicht. Bitte später noch einmal.');
  const reg = await navigator.serviceWorker.ready;
  let abo = await reg.pushManager.getSubscription();
  if (!abo && !liste.length) return localStorage.removeItem(SPEICHER);
  if (liste.length) {
    const a = await fetch(ADRESSE, { signal:AbortSignal.timeout(10000) }).catch(() => null);
    if (!a?.ok) throw weg();
    const schluessel = bytes((await a.json()).schluessel), alt = abo && new Uint8Array(abo.options.applicationServerKey ?? []);
    // Hat der Server neue Schlüssel, gilt die alte Anmeldung nicht mehr
    if (alt && alt.join() !== schluessel.join()) { await abo.unsubscribe(); abo = null; }
    abo ??= await reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey:schluessel }).catch(() => { throw Error('Dieser Browser nimmt keine Meldungen an.'); });
  }
  const b = await fetch(ADRESSE, { method:liste.length ? 'PUT' : 'DELETE', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ abo:abo.toJSON(), termine:liste }), signal:AbortSignal.timeout(10000) }).catch(() => null);
  if (!b?.ok) throw weg();
  try { liste.length ? localStorage.setItem(SPEICHER, JSON.stringify(liste)) : localStorage.removeItem(SPEICHER); } catch {}
}
