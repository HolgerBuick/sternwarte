// Die Raumfahrzeuge als einfache 3D-Modelle, aus Grundformen gebaut: keine Dateien, keine fremden Rechte.
// Jedes Modell ist ungefähr 1 groß, sitzt in der Mitte und zeigt mit der Spitze (oder der Antenne) nach oben (+y).
import * as THREE from 'three';

const stoff = (farbe, metall = .25, rau = .55, mehr = {}) => new THREE.MeshStandardMaterial({ color:farbe, metalness:metall, roughness:rau, ...mehr });
const F = {
  weiss:stoff(0xf2f1ea), schwarz:stoff(0x1d1f25), silber:stoff(0xc7ccd6, .7, .3), grau:stoff(0x7d8491, .5, .45), gold:stoff(0xd9a441, .75, .35),
  zellen:stoff(0x24407e, .6, .35), rot:stoff(0xb8452f), braun:stoff(0x8a5a3a), zelt:stoff(0xe7772e, 0, .8, { side:THREE.DoubleSide }),
};
const netz = (geo, mat) => new THREE.Mesh(geo, mat);
const setze = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
const quer = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const walze = (r1, r2, h, mat, n = 20, offen = false) => netz(new THREE.CylinderGeometry(r1, r2, h, n, 1, offen), mat);
const kasten = (b, h, t, mat) => netz(new THREE.BoxGeometry(b, h, t), mat);
const ball = (r, mat) => netz(new THREE.SphereGeometry(r, 24, 16), mat);
const gruppe = (...teile) => { const g = new THREE.Group(); g.add(...teile.flat()); return g; };
/** Stange zwischen zwei Punkten */
function stab(a, b, r = .006, mat = F.silber) {
  const von = new THREE.Vector3(...a), zu = new THREE.Vector3(...b), d = zu.clone().sub(von), s = walze(r, r, d.length(), mat, 6);
  s.position.copy(von).addScaledVector(d, .5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return s;
}
/** Parabolantenne, Öffnung nach oben */
function schuessel(r, mat = F.weiss) {
  const p = Array.from({ length:9 }, (_, i) => new THREE.Vector2(r * i / 8, r * .32 * (i / 8) ** 2));
  const m = netz(new THREE.LatheGeometry(p, 32), mat.clone()); m.material.side = THREE.DoubleSide;
  return gruppe(m, stab([r * .7, r * .16, 0], [0, r * .55, 0]), stab([-r * .35, r * .16, r * .6], [0, r * .55, 0]), stab([-r * .35, r * .16, -r * .6], [0, r * .55, 0]), setze(ball(r * .07, F.grau), 0, r * .55));
}
/** Solarflügel in der x-z-Ebene, von innen nach außen in Richtung `w` (Bogenmaß) */
function fluegel(innen, lang, breit, w = 0, mat = F.zellen) {
  const g = new THREE.Group(), felder = Math.max(2, Math.round(lang / breit * 1.2));
  g.add(stab([0, 0, 0], [innen + .02, 0, 0], .008));
  for (let i = 0; i < felder; i++) g.add(setze(kasten(lang / felder - .008, .008, breit, mat), innen + lang / felder * (i + .5)));
  g.rotation.y = w; return g;
}
const flugel2 = (innen, lang, breit) => [fluegel(innen, lang, breit), fluegel(innen, lang, breit, Math.PI)];
const duese = (r, h, mat = F.grau) => walze(r * .45, r, h, mat, 16, true);
const beine = (r, y, fuss, mat = F.gold) => [0, 1, 2, 3].flatMap(i => {
  const w = i * Math.PI / 2, c = Math.cos(w), s = Math.sin(w);
  return [stab([c * r * .6, y, s * r * .6], [c * r, fuss, s * r], .014, mat), stab([c * r * .45, fuss + .08, s * r * .45], [c * r, fuss, s * r], .008, mat), setze(walze(.045, .055, .012, mat, 12), c * r, fuss, s * r)];
});

// ---------- Apollo ----------
const kommando = () => [setze(walze(.05, .17, .17, F.silber), 0, .085), setze(walze(.02, .05, .03, F.grau), 0, .185), setze(walze(.17, .17, .015, F.braun), 0, -.008)];
const versorgung = () => [setze(walze(.17, .17, .3, F.weiss), 0, -.165), setze(walze(.172, .172, .04, F.grau), 0, -.06), setze(duese(.1, .15, F.schwarz), 0, -.39),
  ...[0, 1, 2, 3].map(i => setze(kasten(.035, .04, .035, F.schwarz), Math.cos(i * Math.PI / 2) * .18, -.08, Math.sin(i * Math.PI / 2) * .18))];
const unterstufe = () => [setze(walze(.19, .19, .14, F.gold, 8), 0, -.1), setze(duese(.07, .09), 0, -.2), ...beine(.34, -.07, -.27), setze(kasten(.09, .012, .09, F.gold), .23, -.03)];
const oberstufe = () => [quer(walze(.14, .14, .2, F.silber, 8), 0, 0, Math.PI / 2), setze(kasten(.17, .19, .18, F.grau), 0, .01, .07), setze(kasten(.05, .06, .01, F.schwarz), -.045, .04, .163), setze(kasten(.05, .06, .01, F.schwarz), .045, .04, .163),
  setze(walze(.06, .06, .06, F.silber), 0, .14), setze(schuessel(.07), .17, .16), stab([.11, .05, 0], [.17, .16, 0]), stab([-.1, .08, 0], [-.18, .2, .06]), setze(duese(.05, .06), 0, -.15)];
const faehre = () => [...unterstufe(), setze(gruppe(oberstufe()), 0, .11)];
const stufeS4B = () => [walze(.17, .17, .44, F.weiss), setze(walze(.172, .172, .05, F.schwarz), 0, .15), setze(duese(.12, .16, F.grau), 0, -.3)];
const saturnv = () => [
  setze(walze(.085, .085, .42, F.weiss), 0, -.28), setze(walze(.087, .087, .07, F.schwarz), 0, -.13), setze(walze(.087, .087, .06, F.schwarz), 0, -.46),
  setze(walze(.085, .085, .22, F.weiss), 0, .04), setze(walze(.06, .085, .05, F.schwarz), 0, .175),
  setze(walze(.06, .06, .14, F.weiss), 0, .27), setze(walze(.035, .06, .07, F.weiss), 0, .375), setze(walze(.035, .035, .06, F.grau), 0, .44), setze(walze(.012, .035, .04, F.silber), 0, .49), stab([0, .5, 0], [0, .6, 0], .005, F.rot),
  ...[0, 1, 2, 3].flatMap(i => { const w = i * Math.PI / 2, c = Math.cos(w), s = Math.sin(w); return [quer(setze(kasten(.07, .1, .008, F.weiss), c * .11, -.45, s * .11), 0, -w, 0), setze(duese(.032, .06, F.schwarz), c * .05, -.52, s * .05)]; }),
  setze(duese(.032, .06, F.schwarz), 0, -.52),
];
const apollo = () => [setze(gruppe(kommando(), versorgung()), 0, .12), setze(quer(gruppe(faehre()), Math.PI, 0, 0), 0, .56)].map(o => (o.position.y -= .22, o));

// ---------- Kapseln, Raketen, Schirme ----------
const kapsel = () => [setze(walze(.14, .42, .42, F.silber), 0, .04), setze(walze(.06, .14, .08, F.grau), 0, .29), setze(walze(.42, .36, .07, F.braun), 0, -.2)];
const schirme = () => [setze(gruppe(kapsel()), 0, -.25), ...[0, 1, 2].flatMap(i => {
  const w = i * 2 * Math.PI / 3, x = Math.cos(w) * .27, z = Math.sin(w) * .27;
  return [setze(netz(new THREE.SphereGeometry(.24, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), F.zelt), x, .18, z), ...[-1, 1].map(s => stab([x + s * .2, .3, z], [0, -.11, 0], .003, F.weiss))];
})];
const orion = () => [setze(gruppe(kommando()), 0, .1), setze(walze(.18, .18, .2, F.weiss), 0, -.02), setze(duese(.08, .11, F.schwarz), 0, -.17),
  ...[0, 1, 2, 3].map(i => setze(fluegel(.17, .36, .09, i * Math.PI / 2 + Math.PI / 4), 0, -.08))];
const sls = () => [setze(walze(.08, .08, .7, F.zelt.clone()), 0, -.13), setze(walze(.06, .08, .08, F.weiss), 0, .26), setze(walze(.06, .06, .12, F.weiss), 0, .36), setze(walze(.025, .06, .08, F.silber), 0, .46), stab([0, .5, 0], [0, .6, 0], .005),
  ...[-1, 1].flatMap(s => [setze(walze(.042, .042, .62, F.weiss), s * .125, -.19), setze(walze(.005, .042, .08, F.weiss), s * .125, .16), setze(duese(.04, .06, F.schwarz), s * .125, -.53)]),
  ...[-1, 1].map(s => setze(duese(.035, .07, F.schwarz), 0, -.52, s * .04))];

// ---------- Erdbahn ----------
const sputnik = () => [ball(.17, F.silber), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => stab([0, .05, 0], [a * .35, -.48, b * .35], .005))];
const wostok = () => [setze(ball(.17, F.silber), 0, .14), setze(walze(.15, .18, .12, F.grau), 0, -.08), setze(walze(.18, .05, .16, F.grau), 0, -.22), setze(duese(.06, .08), 0, -.34),
  ...[0, 1, 2, 3, 4, 5].map(i => setze(ball(.045, F.grau), Math.cos(i * Math.PI / 3) * .17, -.02, Math.sin(i * Math.PI / 3) * .17)), stab([.05, .28, 0], [.2, .46, 0]), stab([-.05, .28, 0], [-.2, .46, 0])];
const iss = () => [kasten(1, .025, .03, F.grau), quer(walze(.05, .05, .42, F.weiss), Math.PI / 2, 0, 0), setze(quer(walze(.045, .045, .22, F.weiss), 0, 0, Math.PI / 2), 0, -.02, .13), setze(ball(.05, F.silber), 0, -.04, -.2),
  ...[-.47, -.33, .33, .47].flatMap(x => [-1, 1].map(s => setze(kasten(.1, .006, .3, F.gold), x, 0, s * .19))), ...[-.14, .14].map(x => setze(kasten(.09, .14, .006, F.weiss), x, -.09, 0))];
// Tiangong: ein Mittelstück, zwei Labore quer dazu, lange Solarflügel an deren Enden
const tiangong = () => [setze(quer(walze(.07, .07, .34, F.weiss), Math.PI / 2, 0, 0), 0, 0, .1), setze(ball(.085, F.weiss), 0, 0, -.1),
  ...[-1, 1].flatMap(s => [setze(quer(walze(.06, .06, .26, F.weiss), 0, 0, Math.PI / 2), s * .2, 0, -.1), setze(fluegel(.34, .22, .22, s > 0 ? 0 : Math.PI), 0, 0, -.1), setze(fluegel(.07, .2, .1, s > 0 ? 0 : Math.PI), 0, 0, .18)]),
  setze(walze(.045, .045, .14, F.silber), 0, -.12, -.1)];
const hubble = () => [walze(.14, .14, .6, F.silber), setze(walze(.165, .165, .22, F.silber), 0, -.2), quer(setze(walze(.145, .145, .02, F.grau), .1, .34, 0), 0, 0, -.6), ...flugel2(.16, .32, .18), stab([0, .05, .14], [0, .25, .34]), setze(quer(schuessel(.06), Math.PI / 2, 0, 0), 0, .25, .34)];
const webb = () => {
  const spiegel = new THREE.Group(), r = .075;
  for (const [a, b] of [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1], [2, 0], [0, 2], [-2, 2], [-2, 0], [0, -2], [2, -2], [1, 1], [-1, 2], [-2, 1], [-1, -1], [1, -2], [2, -1]])
    spiegel.add(setze(quer(walze(r * .95, r * .95, .016, F.gold, 6), Math.PI / 2, 0, 0), r * 1.5 * a, r * Math.sqrt(3) * (b + a / 2)));
  const schild = [0, 1, 2].map(i => setze(quer(walze(.52 - i * .03, .52 - i * .03, .006, i ? F.silber : stoff(0xc9a3c9, .6, .4), 6), 0, Math.PI / 6, 0), 0, -.34 - i * .035, 0));
  schild.forEach(s => s.scale.set(1, 1, .6));
  return [setze(spiegel, 0, .06), stab([0, .06, 0], [0, .06, .3]), stab([.3, .06, 0], [0, .06, .3]), stab([-.3, .06, 0], [0, .06, .3]), setze(ball(.035, F.schwarz), 0, .06, .3), setze(kasten(.16, .1, .12, F.grau), 0, -.28, -.02), ...schild];
};
const kepler = () => [walze(.17, .19, .55, F.gold), setze(walze(.2, .2, .03, F.schwarz), 0, .3), setze(kasten(.34, .12, .34, F.grau), 0, -.32), setze(kasten(.04, .5, .36, F.zellen), -.22, .02), setze(schuessel(.09), 0, -.44, .12)];

// ---------- Sonden ----------
const sonde = ({ antenne = .24, koerper = F.gold, ecken = 10 } = {}) => [walze(.13, .13, .13, koerper, ecken), setze(schuessel(antenne), 0, .075)];
const voyager = () => [...sonde({ antenne:.32 }), stab([0, 0, 0], [.72, -.18, 0], .007, F.grau), stab([0, 0, 0], [-.34, -.08, 0], .012, F.grau), ...[.2, .26, .32].map(x => setze(quer(walze(.035, .035, .055, F.schwarz), 0, 0, Math.PI / 2.4), -x - .06, -x * .23 - .02)),
  setze(kasten(.07, .07, .07, F.grau), -.06, -.17, .36), stab([0, 0, 0], [-.06, -.17, .36], .01), stab([0, -.05, 0], [.25, -.52, .38], .004), stab([0, -.05, 0], [.42, -.5, -.2], .004), setze(quer(walze(.07, .07, .012, F.gold), Math.PI / 2, 0, 0), 0, 0, .14)];
const pioneer = () => [...sonde({ antenne:.34, koerper:F.grau, ecken:6 }), ...[-1, 1].flatMap(s => [stab([0, 0, 0], [s * .52, -.2, .12], .008), setze(quer(walze(.035, .035, .09, F.schwarz), 0, 0, Math.PI / 2), s * .52, -.2, .12)]), stab([0, 0, 0], [0, -.15, -.6], .005)];
const newhorizons = () => [quer(walze(.24, .24, .14, F.gold, 3), 0, .5, 0), setze(schuessel(.23), 0, .08), setze(quer(walze(.06, .06, .3, F.schwarz), 0, 0, Math.PI / 2), .36, -.02), stab([.1, 0, 0], [.22, -.02, 0], .012), setze(duese(.04, .05), 0, -.1), setze(kasten(.08, .06, .08, F.grau), -.1, -.09, .08)];
const cassini = () => [walze(.11, .11, .5, F.gold, 12), setze(schuessel(.28), 0, .27), setze(netz(new THREE.SphereGeometry(.14, 24, 12, 0, Math.PI * 2, 0, Math.PI / 3), F.braun), .1, .02, 0).rotateZ(-Math.PI / 2), setze(duese(.06, .1), -.04, -.31), setze(duese(.06, .1), .04, -.31), stab([-.1, .05, 0], [-.62, .02, .1], .007), setze(kasten(.07, .07, .07, F.grau), -.14, .14, 0), stab([0, -.22, 0], [.2, -.46, .2], .02, F.schwarz)];
const galileo = () => [walze(.11, .11, .24, F.grau, 12), setze(schuessel(.3, F.gold), 0, .14), setze(walze(.12, .05, .1, F.braun), 0, -.18), setze(walze(.15, .15, .03, F.schwarz), 0, -.04), stab([0, 0, 0], [.72, -.02, 0], .008), ...[-1, 1].map(s => stab([0, -.1, 0], [s * .22, -.3, .26], .022, F.schwarz)), setze(kasten(.08, .08, .08, F.weiss), -.17, -.1)];
const juno = () => [walze(.14, .14, .16, F.gold, 6), setze(schuessel(.17), 0, .09), setze(duese(.06, .07), 0, -.12), ...[0, 1, 2].map(i => fluegel(.14, .45, .16, i * 2 * Math.PI / 3)), stab([.57, 0, 0], [.68, 0, 0], .008)];
const juice = () => [kasten(.2, .24, .2, F.gold), setze(quer(schuessel(.19), Math.PI / 2, 0, 0), 0, 0, .12), ...[-1, 1].flatMap(s => [fluegel(.1, .42, .2, s > 0 ? 0 : Math.PI), setze(kasten(.2, .008, .2, F.zellen), s * .34, 0, .2), setze(kasten(.2, .008, .2, F.zellen), s * .34, 0, -.2)]), stab([0, -.1, 0], [0, -.6, -.15], .006)];
const clipper = () => [walze(.1, .1, .34, F.gold), setze(quer(schuessel(.18), Math.PI / 2, 0, 0), 0, .06, .11), ...flugel2(.1, .55, .17), ...[-.4, -.16, .16, .4].map(x => stab([x, 0, -.3], [x, 0, .3], .004)), setze(duese(.06, .08), 0, -.22)];
const mariner = () => [walze(.12, .12, .1, F.grau, 8), setze(schuessel(.13), 0, .14), setze(walze(.03, .07, .22, F.silber), 0, .18), ...flugel2(.12, .38, .14)];
const magellan = () => [walze(.12, .12, .2, F.weiss, 10), setze(schuessel(.28), 0, .26), setze(walze(.06, .06, .14, F.gold), 0, -.17), ...[-1, 1].map(s => setze(kasten(.28, .008, .2, F.zellen), s * .34, -.1))];
const messenger = () => [kasten(.2, .22, .2, F.gold), quer(setze(walze(.22, .22, .34, F.weiss, 20, true), 0, 0, -.02), 0, Math.PI, 0), ...flugel2(.2, .3, .16), stab([.1, .05, 0], [.5, .12, .2], .006), setze(duese(.05, .07), 0, -.15)];
const bepi = () => [setze(kasten(.24, .18, .24, F.gold), 0, -.14), setze(kasten(.2, .18, .2, F.weiss), 0, .06), setze(walze(.06, .11, .16, F.silber), 0, .23), setze(quer(schuessel(.12), Math.PI / 2, 0, 0), 0, .06, .12), ...[-1, 1].map(s => setze(fluegel(.12, .55, .16, s > 0 ? 0 : Math.PI), 0, -.14))];
const parker = () => [setze(walze(.26, .26, .06, F.weiss), 0, .26), setze(walze(.26, .26, .012, F.schwarz), 0, .22), walze(.1, .13, .3, F.gold, 6), ...[-1, 1].map(s => stab([s * .08, .12, 0], [s * .16, .22, 0], .01)), ...flugel2(.12, .22, .11), setze(schuessel(.07), 0, -.2), stab([0, -.15, 0], [0, -.55, .2], .005)];
const solar = () => [kasten(.24, .24, .22, F.gold), setze(quer(schuessel(.16), Math.PI / 2, 0, 0), 0, .02, .13), ...flugel2(.12, .44, .2), setze(duese(.06, .08), 0, -.16)];
const giotto = () => [walze(.2, .2, .34, F.zellen), setze(walze(.21, .21, .03, F.gold), 0, .18), setze(quer(schuessel(.15), .35, 0, 0), 0, .26), stab([0, .2, 0], [0, .42, .08]), setze(walze(.24, .24, .02, F.grau), 0, -.2)];
const near = () => [walze(.15, .15, .22, F.gold, 8), setze(schuessel(.17), 0, .12), ...[0, 1, 2, 3].map(i => fluegel(.15, .3, .19, i * Math.PI / 2))];
const rosetta = () => [kasten(.24, .26, .22, F.gold), setze(quer(schuessel(.17), Math.PI / 2, 0, 0), 0, .03, .14), ...flugel2(.12, .62, .15), setze(kasten(.12, .1, .12, F.grau), 0, -.03, -.17), ...beine(.11, -.05, -.17, F.grau).map(o => (o.position.z -= .17, o))];
const dawn = () => [kasten(.18, .24, .18, F.grau), setze(quer(schuessel(.15), Math.PI / 2, 0, 0), 0, .02, .1), ...flugel2(.1, .65, .15), ...[-1, 0, 1].map(i => setze(duese(.035, .05, F.silber), i * .06, -.15))];
const hayabusa = () => [kasten(.24, .22, .22, F.gold), setze(walze(.13, .13, .012, F.weiss), -.05, .13), setze(walze(.13, .13, .012, F.weiss), .09, .13, .05), ...[-1, 1].flatMap(s => [stab([0, 0, 0], [s * .2, 0, 0], .01), setze(kasten(.16, .008, .3, F.zellen), s * .25), setze(kasten(.16, .008, .3, F.zellen), s * .42)]), stab([0, -.1, 0], [0, -.36, 0], .025)];
const osiris = () => [kasten(.24, .26, .24, F.silber), setze(quer(schuessel(.14), Math.PI / 2, 0, 0), 0, .03, .13), ...[-1, 1].map(s => quer(fluegel(.12, .34, .24, s > 0 ? 0 : Math.PI), 0, s > 0 ? 0 : Math.PI, s * .35)), stab([0, -.13, 0], [.12, -.4, .12], .012), stab([.12, -.4, .12], [.28, -.55, .26], .012), setze(walze(.05, .05, .03, F.grau), .28, -.56, .26), setze(ball(.06, F.weiss), -.05, .17)];
const dart = () => [kasten(.2, .22, .2, F.gold), ...flugel2(.1, .6, .12), setze(walze(.05, .05, .14, F.schwarz), 0, .17), setze(duese(.06, .07), 0, -.14)];
const lucy = () => [walze(.09, .11, .2, F.gold, 8), setze(quer(schuessel(.15), Math.PI / 2, 0, 0), 0, .02, .11), ...[-1, 1].flatMap(s => [stab([0, 0, 0], [s * .2, 0, 0], .008), setze(walze(.24, .24, .008, F.zellen, 10), s * .42), setze(walze(.04, .04, .02, F.gold), s * .42)])];
const psyche = () => [kasten(.2, .28, .2, F.gold), setze(schuessel(.12), 0, .15), ...[-1, 1].flatMap(s => [stab([0, 0, 0], [s * .6, 0, 0], .01), setze(kasten(.4, .008, .14, F.zellen), s * .36), setze(kasten(.14, .008, .38, F.zellen), s * .36)])];

// ---------- auf dem Boden ----------
const viking = () => [walze(.24, .24, .11, F.weiss, 6), ...beine(.34, 0, -.17, F.grau).slice(0, 9), setze(schuessel(.12), .08, .2), stab([.05, .05, 0], [.08, .2, 0], .01), stab([-.12, .05, .05], [-.12, .3, .05], .012), setze(kasten(.06, .05, .05, F.grau), -.12, .31, .05), stab([.2, 0, .1], [.48, -.16, .24], .01)];
const phoenix = () => [walze(.19, .19, .09, F.gold, 8), ...beine(.3, 0, -.18, F.grau), ...[-1, 1].map(s => setze(walze(.22, .22, .008, F.zellen, 10), s * .42, .03)), stab([0, .05, 0], [0, .34, 0], .01), setze(kasten(.08, .05, .04, F.grau), 0, .35), stab([.15, .02, .1], [.34, -.2, .34], .012)];
const raeder = (breit, r, wo) => [-1, 1].flatMap(s => [...wo.map(z => setze(quer(walze(r, r, r * .8, F.schwarz, 14), 0, 0, Math.PI / 2), s * breit, -.18, z)), stab([s * breit, -.18, wo[0]], [s * breit * .7, -.05, 0], .012, F.grau), stab([s * breit, -.18, wo.at(-1)], [s * breit * .7, -.05, 0], .012, F.grau)]);
const rover = () => [setze(kasten(.34, .09, .44, F.gold), 0, -.02), setze(kasten(.56, .012, .5, F.zellen), 0, .04), ...raeder(.28, .075, [-.24, 0, .24]), stab([.08, 0, .16], [.08, .32, .16], .014), setze(kasten(.14, .06, .06, F.weiss), .08, .34, .16), setze(quer(walze(.06, .06, .012, F.grau), .6, 0, 0), -.1, .14, -.14), stab([-.1, .04, -.14], [-.1, .14, -.14])];
const curiosity = () => [kasten(.36, .14, .5, F.weiss), ...raeder(.31, .09, [-.27, 0, .27]), stab([.12, .05, .18], [.12, .4, .18], .02, F.weiss), setze(kasten(.13, .09, .09, F.weiss), .12, .43, .18), setze(ball(.022, F.schwarz), .12, .43, .235), quer(setze(walze(.07, .07, .18, F.schwarz), 0, .06, -.32), .9, 0, 0), stab([-.15, 0, .25], [-.24, -.02, .44], .018, F.grau), stab([-.24, -.02, .44], [-.18, -.15, .52], .018, F.grau), setze(quer(walze(.07, .07, .015, F.grau, 6), .5, 0, 0), -.1, .16, -.1)];
const lunochod = () => [setze(walze(.27, .22, .17, F.silber), 0, .02), setze(walze(.3, .3, .03, F.grau), 0, .12), quer(setze(walze(.28, .28, .012, F.zellen), 0, .34, -.3), 1.15, 0, 0), ...raeder(.27, .075, [-.26, -.09, .09, .26]), stab([.14, .12, .14], [.2, .36, .18], .006)];
const luna9 = () => [ball(.16, F.silber), ...[0, 1, 2, 3].map(i => { const g = gruppe(setze(netz(new THREE.SphereGeometry(.16, 12, 6, 0, Math.PI / 2, Math.PI / 2, Math.PI / 2.4), F.grau), .14, 0, .14)); g.rotation.y = i * Math.PI / 2; return g; }), ...[0, 1, 2, 3].map(i => stab([0, .14, 0], [Math.cos(i * 1.57 + .8) * .22, .42, Math.sin(i * 1.57 + .8) * .22], .004))];
const lander = () => [kasten(.34, .18, .34, F.gold), ...beine(.4, -.02, -.25), setze(schuessel(.08), .1, .18), stab([-.1, .09, 0], [-.1, .34, 0]), setze(kasten(.28, .008, .2, F.zellen), -.32, .06)];
const venera = () => [setze(ball(.2, F.silber), 0, .05), setze(walze(.34, .34, .02, F.grau), 0, .24), setze(walze(.06, .06, .09, F.grau), 0, .3), setze(netz(new THREE.TorusGeometry(.18, .05, 10, 24), F.grau), 0, -.16).rotateX(Math.PI / 2), stab([0, .2, 0], [.2, .52, 0], .006)];

// ---------- Satelliten ----------
const satellit = () => [kasten(.24, .3, .24, F.gold), ...flugel2(.12, .42, .2), setze(schuessel(.09), 0, .16), setze(walze(.05, .06, .1, F.schwarz), 0, -.2), stab([.1, .15, .1], [.22, .36, .22], .008)];
const sonnensegel = () => [kasten(.12, .06, .12, F.gold), quer(kasten(.62, .006, .62, F.silber), 0, Math.PI / 4, 0), stab([-.44, 0, 0], [.44, 0, 0], .01, F.schwarz), stab([0, 0, -.44], [0, 0, .44], .01, F.schwarz)];

// ---------- Kleinteile ----------
const fahne = () => [stab([0, -.5, 0], [0, .4, 0], .02), stab([0, .4, 0], [.5, .4, 0], .012), setze(kasten(.5, .3, .012, F.weiss), .25, .24), ...[0, 1, 2].map(i => setze(kasten(.5, .045, .014, F.rot), .25, .355 - i * .1)), setze(kasten(.22, .14, .016, F.zellen), .11, .32)];
const unten = () => unterstufe();

const BAU = { apollo, saturnv, s4b:stufeS4B, csm:() => [setze(gruppe(kommando(), versorgung()), 0, .1)], lm:faehre, lmab:unten, lmauf:() => [setze(gruppe(oberstufe()), 0, -.01)], kapsel, schirme, orion, sls,
  sputnik, wostok, iss, tiangong, hubble, webb, kepler, voyager, pioneer, newhorizons, cassini, galileo, juno, juice, clipper, mariner, magellan, messenger, bepi, parker, solar, giotto, near, rosetta, dawn, hayabusa, osiris, dart, lucy, psyche:psyche,
  satellit, sonnensegel, viking, phoenix, rover, curiosity, lunochod, luna9, lander, venera, mondfaehre:faehre, fahne };
export const MODELLE = Object.keys(BAU);
export function schiff(art) { const g = gruppe(BAU[art]()); g.name = art; return g; }

/** Triebwerksstrahl: zeigt nach unten, Anfang bei y = 0 */
export function flamme(laenge = .35, breite = .07) {
  const kegel = (l, b, farbe, deckung) => setze(quer(netz(new THREE.ConeGeometry(b, l, 16, 1, true), new THREE.MeshBasicMaterial({ color:farbe, transparent:true, opacity:deckung, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide })), Math.PI, 0, 0), 0, -l / 2);
  return gruppe(kegel(laenge, breite, 0xff7a1a, .55), kegel(laenge * .6, breite * .55, 0xffe9a8, .8));
}
