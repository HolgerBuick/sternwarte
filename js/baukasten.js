// Gespräch mit einer umgebenden Seite (Baukasten, VERTRAG.md dort, „Fremde Seiten“).
export const DRIN = parent !== window;
export const sage = (method, params = {}) => { if (DRIN) parent.postMessage({ jsonrpc:'2.0', method, params }, '*'); };
/** Adresse, unter der der Baukasten dasselbe zeigt */
export const imBaukasten = id => 'https://holgerbuick.github.io/baukasten/?apps=sternwarte' + (id ? '#' + id : '');
