// Was die Kamera sieht: Helle Punkte im Bild finden und verfolgen. Reine Rechnung, kein Bildschirm.

/** Der hellste kleine Fleck in Graustufen (b × h). weg: früheres Bild, dann zählt nur, was neu hell ist.
    Ergibt {x, y, hell} oder null. Große helle Flächen (Lampe, Fenster) zählen nicht. */
export function fleck(grau, b, h, weg = null, schwelle = 110) {
  let best = 0, bx = 0, by = 0;
  for (let i = 0; i < grau.length; i++) if (grau[i] > best && (!weg || grau[i] - weg[i] > 40)) { best = grau[i]; bx = i % b; by = i / b | 0; }
  if (best < schwelle) return null;
  // Schwerpunkt der hellen Punkte ringsum
  let n = 0, x = 0, y = 0;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    const px = bx + dx, py = by + dy; if (px < 0 || py < 0 || px >= b || py >= h || grau[py * b + px] < best * .75) continue;
    n++; x += px; y += py;
  }
  return n > 90 ? null : { x:x / n, y:y / n, hell:best };
}
/** Sammelt Flecke zu einer Spur. Ein Punkt, der gleichmäßig in eine Richtung zieht, ergibt true. */
export function verfolge(spur, p, ms) {
  const letzter = spur.at(-1);
  if (letzter && (ms - letzter.ms > 1200 || (p && Math.hypot(p.x - letzter.x, p.y - letzter.y) > 25))) spur.length = 0;
  if (p) spur.push({ ...p, ms });
  if (spur.length > 12) spur.shift();
  if (spur.length < 5) return false;
  const a = spur[0], z = spur.at(-1), lang = Math.hypot(z.x - a.x, z.y - a.y);
  const weg = spur.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - spur[i].x, q.y - spur[i].y), 0);
  return lang > 4 && lang > weg * .75;
}
