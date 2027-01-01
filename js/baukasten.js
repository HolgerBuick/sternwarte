// Gespräch mit einer umgebenden Seite (Konsole, VERTRAG.md dort, „Fremde Seiten“).
export const DRIN = parent !== window;
export const sage = (method, params = {}) => { if (DRIN) parent.postMessage({ jsonrpc:'2.0', method, params }, '*'); };
/** Adresse, unter der die Library dasselbe Ding erklärt */
export const inDerLibrary = id => '/colab-knowledge-graph/bibliothek/de.html#id=astronomy/' + encodeURIComponent(id);
/** Adresse, unter der die Konsole dasselbe zeigt */
export const imBaukasten = id => 'https://holgerbuick.github.io/baukasten/?apps=sternwarte' + (id ? '#' + id : '');
