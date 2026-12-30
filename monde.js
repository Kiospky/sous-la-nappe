// Le monde de « The Fall Dawn : Mystery of Soil » : île en 3D, personnages en sprites 2D pixelisés.
// Une île ouverte : le Cercle des Lunes au centre, une région par gardien autour, sans ordre imposé.
(() => {
'use strict';
const $ = i => document.getElementById(i), C = window.Combat;
if (!window.THREE) { C.world(-1); return; }
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/* ---------- textes et données : à modifier pour écrire l'histoire ---------- */
const INTRO = [
  ['Les lunes sont tombées', 'Quatre lunes veillaient sur l’île d’Orée, suspendue dans la nuit. Ce soir, elles se sont décrochées du ciel, l’une après l’autre.'],
  ['Les gardiens ont changé', 'Chaque lune est tombée sur un gardien de l’île. Sa lumière l’a rendu fou. Il ne reconnaît plus personne, et il ne la rendra pas sans combattre.'],
  ['Un pouce, un héros', 'Tu guides deux esprits. Pouce gauche : Lueur. Pouce droit : Ombre. Au combat, touche au bon moment pour frapper plus fort, esquiver et renvoyer les coups.'],
  ['L’île est à toi', 'Va où tu veux. Les quatre régions sont ouvertes dès maintenant, dans l’ordre que tu choisis. Libère les lunes, puis reviens au bassin du centre. On raconte que son eau en reflète une de trop.']
];
const ZONES = {
  c: { n: 'Le Cercle des Lunes', d: 'Ici, l’eau se souvient', sky: 0x1b2150, sun: 0xd4dcff, si: 1.35, amb: 0xa9b8ff, gnd: 0x4a4f8a, ai: .95, dust: 0xfff0b0, ray: .16 },
  o: { n: 'La Forêt des Murmures', d: 'Les arbres parlent, mais jamais tous ensemble', sky: 0x0e343c, sun: 0xc8ffe6, si: 1.25, amb: 0x8fe8d8, gnd: 0x2a6a58, ai: .9, dust: 0x9dffc8, ray: .18 },
  e: { n: 'Les Terres de Braise', d: 'La lune y brûle encore', sky: 0x3a1220, sun: 0xffc09a, si: 1.35, amb: 0xffa88a, gnd: 0x6a2a38, ai: .85, dust: 0xff8a3d, ray: .08 },
  n: { n: 'Le Lac des Brumes', d: 'On marche sur l’eau sans savoir pourquoi', sky: 0x5a6fb8, sun: 0xeaf0ff, si: 1.15, amb: 0xc8d4ff, gnd: 0x6a7ac0, ai: .9, dust: 0xffffff, ray: .16 },
  s: { n: 'Le Jardin du Gouffre', d: 'Le bord du monde, et ce qui y pousse', sky: 0x140b34, sun: 0xe0c4ff, si: 1.3, amb: 0xb8a0ff, gnd: 0x4a2f90, ai: .95, dust: 0xffb0f0, ray: .08 }
};
const GARDIENS = [
  { k: 'bois', x: -27, z: -3, nom: 'Gardien des racines', avant: ['Je l’ai entendue tomber. Mes racines l’ont prise. Elle chante, et je ne dors plus. N’approchez pas.'], apres: ['Le silence, enfin. Elle ne chantait pas pour moi. Elle appelait quelqu’un.'] },
  { k: 'feu', x: 27, z: -2, nom: 'Golem de braise', avant: ['Froide. Elle est froide, et pourtant elle brûle. Elle est à moi maintenant.'], apres: ['Je me souviens. J’étais une montagne. Merci de m’avoir laissé refroidir.'] },
  { k: 'brume', x: 2, z: -27, nom: 'Méduse de brume', avant: ['Chut. Vous dormez déjà, vous ne le savez pas. Je veille sur votre rêve.'], apres: ['Dans le rêve, vous étiez cinq. Je vous assure. J’ai compté.'] },
  { k: 'gouffre', x: -3, z: 27, nom: 'Scarabée du gouffre', avant: ['Je porte des lunes depuis toujours. Celle-ci, je ne la jette pas. En bas, quelque chose la réclame.'], apres: ['Prenez-la. Mais si vous la rallumez, il saura où regarder.'] }
];
const GENS = [
  { k: 'oriel', x: 4.6, z: 6.4, nom: 'Oriel', dit: w => w === 0 ? ['Vous voilà réveillés, tous les deux. Les lunes sont tombées aux quatre coins de l’île.', 'La forêt est à l’ouest, les braises à l’est, le lac au nord, le gouffre au sud. Allez où bon vous semble.', 'La carte, en haut à droite, garde la trace des lieux que vous avez vus.'] : w < 4 ? [`${w} lune${w > 1 ? 's' : ''} sur quatre. Les pierres du Cercle se rallument. Vous les entendez ?`] : ['Les quatre brillent. Alors dites-moi pourquoi le bassin en montre cinq.'] },
  { k: 'mousse', x: -15.5, z: 4.4, nom: 'Mousse', dit: () => ['Le Gardien des racines lance des croissants à hauteur de tête. Restez au sol quand ils passent.', 'Et si une étoile dorée roule vers vous, ne sautez pas : attrapez-la.'] },
  { k: 'cendre', x: 15.5, z: 4.6, nom: 'Cendre', dit: () => ['Le Golem fait rougir le sol avant de frapper. Comptez : tic, tic, sautez.', 'Et surveillez les ombres par terre. Ici, tout finit par retomber.'] },
  { k: 'nacre', x: 4.5, z: -15.5, nom: 'Nacre', dit: () => ['Dans la brume, vous échangerez vos places sans le vouloir.', 'Rappelez-vous : chaque pouce garde son héros, où qu’il soit.'] },
  { k: 'astre', x: 4.6, z: 16, nom: 'Petit Astre', dit: () => ['Le Scarabée attrape les gens ! Pour se libérer, il faut taper des deux pouces, l’un puis l’autre, très vite.', 'Moi je suis tombé aussi. Mais personne ne m’a cherché.'] }
];
const FIN = ['Les quatre pierres s’allument. Dans l’eau, les quatre lunes remontent vers le ciel.', 'La cinquième, elle, reste au fond. Ce n’est pas un reflet. Elle est dessous, enfouie dans le sol de l’île.', 'Elle ouvre un œil.', 'À suivre.'];
const ANIS = [[-7, -8], [8, -7.5], [-19, 9], [-33, 5], [-20, -13], [-30, -12], [19, 9.5], [33, 5], [21, -13], [-9, -24], [11, -30], [-2, -33], [10, 25], [-13, 24], [3, 33]];

/* ---------- sauvegarde ---------- */
const K = 'lune-aventure-1';
const neuf = () => ({ win: [0, 0, 0, 0], anis: [], x: 0, z: 6.5, fin: 0, go: 0, vu: ['c'] });
let sv = neuf();
try { sv = { ...sv, ...JSON.parse(localStorage.getItem(K) || '{}') }; } catch { }
const save = () => { try { localStorage.setItem(K, JSON.stringify(sv)); } catch { } };
const wins = () => sv.win.reduce((a, b) => a + b, 0);

/* ---------- terrain ---------- */
// dist < 0 : sur l'île ; tout l'intérieur est praticable
const rad = a => 36 + 2.2 * Math.sin(3 * a + .6) + 1.5 * Math.sin(5 * a + 2);
const dist = (x, z) => Math.hypot(x, z) - rad(Math.atan2(z, x));
const zoneAt = (x, z) => Math.hypot(x, z) < 12 ? 'c' : Math.abs(x) > Math.abs(z) ? (x < 0 ? 'o' : 'e') : (z < 0 ? 'n' : 's');
const LAC = [0, -25, 10.5];
const alt = (x, z) => { const h = Math.hypot(x, z), k = ss(9, 17, h) * ss(LAC[2], LAC[2] + 5, Math.hypot(x - LAC[0], z - LAC[1])); return k * (1.1 * Math.sin(x * .19 + 1) * Math.cos(z * .17) + .25 * Math.sin(x * .6 + z * .3) + .9 * ss(12, 24, x)) - 20 * ss(.6, 6, dist(x, z)); };

let R3, scene, cam, sun, hemi, lamps = [], lampPos = [], mini, water, steam = [], rays = [], dust, dustP, post, pins = [], eyes, waterTex, mapC;
const solid = [], actors = [], stars = [];
const T3 = THREE, V = (x, y, z) => new T3.Vector3(x, y, z);

/* ---------- textures pixel ---------- */
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, rep) => { const t = new T3.CanvasTexture(c); t.magFilter = T3.NearestFilter; t.minFilter = T3.LinearMipmapLinearFilter; if (rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
const NB = 64, nt = new Float32Array(NB * NB).map(rnd);
const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, g = (i, j) => nt[((Y + j) & 63) * NB + ((X + i) & 63)], u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return lerp(lerp(g(0, 0), g(1, 0), u), lerp(g(0, 1), g(1, 1), u), v); };
const TW = 96; // largeur du sol en unités
function groundTex() {
  const N = 1536, M = N / 2, c = canvas(N, N, () => { }), x2 = c.getContext('2d'), im = x2.createImageData(N, N), D = im.data, e = canvas(M, M, () => { }), e2 = e.getContext('2d'), im2 = e2.createImageData(M, M), E = im2.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / N - .5) * TW, z = (j / N - .5) * TW, h = nt[((j * 7 + (i >> 3)) & 63) * 64 + ((i * 5 + (j >> 4)) & 63)], n = noise(x * .45 + 9, z * .45), dz = (noise(x * 1.1, z * 1.1) - .5) * 5 + (h - .5) * 2.4, H = Math.hypot(x, z);
    const Z = H + dz < 12.5 ? 'c' : Math.abs(x) + dz > Math.abs(z) ? (x < 0 ? 'o' : 'e') : (z < 0 ? 'n' : 's'); let r, g, b, k = .88 + h * .2, gl = null;
    if (Z === 'c') {
      const q = Math.floor(H / 1.45), a = (Math.atan2(z, x) / 6.2832 + .5 + q * .137) * Math.max(6, q * 6), fa = a % 1, fr = H / 1.45 % 1, L = Math.max(6, q * 6);
      if (H < 8.6 + (n - .5) * 5) { const t = nt[(Math.floor(a) * 13 + q * 7) & 4095]; [r, g, b] = [104 + t * 44, 112 + t * 44, 172 + t * 40]; if (fr < .07 || Math.min(fa, 1 - fa) * 9 / L * q < .05) k = .55; if (q === 3 && Math.abs(fr - .5) < .07) { gl = [90, 130, 220]; } }
      else [r, g, b] = n > .55 ? [66, 122, 128] : [52, 102, 116];
    } else if (Z === 'o') { [r, g, b] = n > .6 ? [54, 134, 102] : n > .45 ? [42, 112, 92] : [32, 90, 82]; if (h > .988) gl = [90, 230, 160]; }
    else if (Z === 'e') { const v = Math.abs(noise(x * .62 + 3, z * .62 + 8) - .5); [r, g, b] = n > .55 ? [104, 66, 74] : [80, 52, 66]; if (v < .022) { [r, g, b] = [255, 140, 60]; gl = [255, 110, 30]; } else if (v < .045) { [r, g, b] = [52, 30, 42]; gl = [70, 18, 6]; } }
    else if (Z === 'n') { const l = Math.hypot(x - LAC[0], z - LAC[1]); [r, g, b] = n > .55 ? [166, 182, 232] : [142, 160, 218]; if (l < LAC[2] + 1) { [r, g, b] = [92, 116, 196]; if (l % 2.2 < .12) k *= 1.14; } }
    else { [r, g, b] = n > .58 ? [128, 88, 196] : n > .44 ? [106, 74, 174] : [86, 60, 150]; if (h > .985) gl = [255, 190, 250]; }
    // sentiers discrets vers chaque région
    const p = Math.min(Math.abs(z + Math.sin(x * .4) * .9), Math.abs(x + Math.sin(z * .4) * .9)); if (H > 8 && H < 23 && p < .95 + (h - .5) * .5) { r = r * .55 + 96; g = g * .55 + 88; b = b * .55 + 92; gl = null; }
    const d = dist(x, z); if (d > -1) k *= 1 - .5 * cl((d + 1) / 3); const o = j * N + i << 2; D[o] = r * k; D[o + 1] = g * k; D[o + 2] = b * k; D[o + 3] = 255;
    if (!(i & 1) && !(j & 1)) { const o2 = (j >> 1) * M + (i >> 1) << 2; E[o2 + 3] = 255; if (gl) { E[o2] = gl[0]; E[o2 + 1] = gl[1]; E[o2 + 2] = gl[2]; } }
  }
  x2.putImageData(im, 0, 0); e2.putImageData(im2, 0, 0);
  mapC = canvas(92, 92, m => { m.beginPath(); for (let a = 0; a < 6.3; a += .05) { const r = rad(a) * 46 / 40; m.lineTo(46 + Math.cos(a) * r, 46 + Math.sin(a) * r); } m.clip(); const k = TW / 80 * 92; m.drawImage(c, 46 - k / 2, 46 - k / 2, k, k); m.fillStyle = '#fff4'; m.fillRect(0, 0, 92, 92); });
  return [tex(c), tex(e)];
}

/* ---------- petites pièces fusionnées, colorées par sommet ---------- */
const G = {
  box: new T3.BoxGeometry(1, 1, 1), cyl: new T3.CylinderGeometry(1, 1, 1, 14), cone: new T3.ConeGeometry(1, 1, 10), ico: new T3.IcosahedronGeometry(1, 1), sph: new T3.SphereGeometry(1, 12, 8), dod: new T3.DodecahedronGeometry(1, 0),
  oct: new T3.OctahedronGeometry(1), dome: new T3.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), tor: new T3.TorusGeometry(1, .16, 6, 16)
};
// p : [forme, couleur, x,y,z, sx,sy,sz, rx,ry,rz]
function build(ps) {
  const P = [], N = [], U = [], Co = [], m = new T3.Matrix4(), e = new T3.Euler(), q = new T3.Quaternion(), nm = new T3.Matrix3(), c = new T3.Color(), v = V(0, 0, 0);
  for (const [k, col, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0] of ps) {
    const g = G[k].index ? G[k].toNonIndexed() : G[k], a = g.attributes; m.compose(V(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), V(sx, sy, sz)); nm.getNormalMatrix(m); c.set(col);
    for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(a.uv.getX(i), a.uv.getY(i)); Co.push(c.r, c.g, c.b); }
  }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(Co, 3)); return g;
}
let MAT, GLOW;
const place = (geo, list, o = {}) => { // plusieurs exemplaires d'une même pièce
  if (!list.length) return; const M = new T3.InstancedMesh(geo, o.mat || MAT, list.length), d = new T3.Object3D();
  list.forEach((p, i) => { d.position.set(p.x, p.abs ? p.y : alt(p.x, p.z) + (p.y || 0), p.z); d.rotation.set(p.rx || 0, p.ry ?? rnd() * 6.28, p.rz || 0); d.scale.setScalar(p.s || 1); if (p.sy) d.scale.y = p.sy; d.updateMatrix(); M.setMatrixAt(i, d.matrix); if (p.r) solid.push([p.x, p.z, p.r]); });
  M.castShadow = o.cast !== false; M.receiveShadow = true; M.frustumCulled = false; scene.add(M); return M;
};

function props() {
  // chaque pièce : [volume, parties lumineuses éventuelles, rayon de collision]
  const five = f => [0, 1, 2, 3, 4].map(i => f(i, Math.cos(i * 1.26), Math.sin(i * 1.26)));
  const g = {
    arbre: [[['cyl', '#5a4668', 0, .8, 0, .2, 1.7, .2, .06], ['cyl', '#5a4668', .25, 1.5, 0, .09, .8, .09, 0, 0, -.8], ['cone', '#5a4668', 0, .15, 0, .42, .5, .42], ['ico', '#2f9088', 0, 2.3, 0, .85, .7, .85], ['ico', '#3fb09a', .62, 1.95, .1, .5, .42, .5], ['ico', '#267a7c', -.6, 1.95, .15, .56, .46, .56], ['ico', '#56c8a8', -.05, 2.8, 0, .5, .42, .5]], five((i, c, z) => ['sph', '#c8ffe4', c * .78, 1.95 + (i % 3) * .35, z * .78, .055]), .5],
    champi: [[['cyl', '#d6e4f2', 0, .6, 0, .2, 1.2, .2], ['dome', '#7a5ae0', 0, 1.1, 0, .85, .62, .85], ['cyl', '#c8b8ff', 0, 1.1, 0, .84, .03, .84], ['cyl', '#d6e4f2', .5, .25, .2, .09, .5, .09], ['dome', '#4a90d8', .5, .46, .2, .34, .26, .34]], [['cyl', '#8ff0ff', 0, 1.07, 0, .62, .03, .62], ...five((i, c, z) => ['sph', '#d8f8ff', c * .5, 1.5, z * .5, .07, .05, .07])], .45],
    fougere: [five((i, c, z) => ['cone', i % 2 ? '#3fae8a' : '#5fd0a0', c * .25, .32, z * .25, .13, .75, .05, z * .7, 0, -c * .7]), null, 0],
    roche: [[['dod', '#666a9c', 0, .35, 0, .7, .55, .6], ['dod', '#565a8a', .55, .2, .3, .36]], null, .7],
    obsid: [[['cone', '#3a2a42', 0, .95, 0, .42, 2, .36, .06, .4, .08], ['cone', '#4a3450', .5, .6, .15, .3, 1.3, .26, .1, 0, -.28], ['cone', '#2d2036', -.45, .5, .2, .28, 1.1, .24, 0, 0, .3]], [['box', '#ff9a4a', .06, .55, .3, .05, .7, .05, -.2, 0, .1], ['box', '#ff7a2d', .5, .4, .36, .04, .4, .04, -.2, 0, -.3]], .65],
    lave: [[['dod', '#4a2f3c', 0, .3, 0, .75, .5, .65], ['dod', '#5d3b48', .5, .25, .4, .4]], [['box', '#ff8a3d', 0, .5, .52, .5, .05, .1, .3, 0, .5], ['box', '#ffc24a', -.25, .4, .5, .3, .05, .1, .3, 0, -.6]], .75],
    volcan: [[['cyl', '#4a2f3c', 0, .1, 0, 1.3, .2, 1.3], ['cone', '#5d3b48', 0, .75, 0, 1.15, 1.5, 1.15]], [['cone', '#ff9a4a', 0, 1.36, 0, .24, .34, .24], ['box', '#ff7a2d', .3, .85, .5, .07, .8, .05, -.6, .5, .1]], 1.1],
    portique: [[['cyl', '#e8edff', -1.1, 1.3, 0, .16, 2.6, .16], ['cyl', '#e8edff', 1.1, 1.3, 0, .16, 2.6, .16], ['box', '#7f93e8', 0, 2.65, 0, 3.2, .22, .34], ['box', '#e8edff', 0, 2.15, 0, 2.5, .15, .2], ['box', '#5d74d8', 0, 2.82, 0, 3.5, .1, .44]], [['oct', '#fff0b0', 0, 1.75, 0, .14, .22, .14]], 0],
    lotus: [five((i, c, z) => ['cone', i % 2 ? '#ffb0dc' : '#ff8fc8', c * .24, .2, z * .24, .15, .5, .07, z * .8, 0, -c * .8]).concat([['cyl', '#4f9a90', .3, .06, .3, .55, .03, .55]]), [['sph', '#fff0b0', 0, .2, 0, .12]], 0],
    colonne: [[['cyl', '#cdd6f8', 0, .1, 0, .5, .2, .5], ['cyl', '#dfe6ff', 0, 1, 0, .34, 1.7, .34], ['cyl', '#b8c4f0', .1, 1.92, 0, .38, .18, .38, 0, 0, .12], ['dod', '#cdd6f8', .8, .15, .4, .28]], null, .5],
    cristal: [[['oct', '#8a5ae8', 0, .85, 0, .38, 1.15, .38, .05, .3, .1], ['oct', '#b088ff', .45, .5, .15, .26, .75, .26, .1, .6, -.35], ['oct', '#7048d0', -.4, .42, .2, .25, .65, .25, 0, .2, .4]], [['oct', '#f0d8ff', 0, 1.1, .1, .12, .6, .12, .05, .3, .1]], .55],
    fleur: [[['cyl', '#5a3f9a', 0, .55, 0, .05, 1.1, .05], ...five((i, c, z) => ['cone', '#c890ff', c * .2, 1.15, z * .2, .12, .5, .06, z * .9, 0, -c * .9])], [['sph', '#ffe9a0', 0, 1.15, 0, .13]], 0],
    menhir: [[['box', '#7378b4', 0, 1.1, 0, .85, 2.2, .5, 0, 0, .03], ['box', '#8a90c8', .02, 2.2, 0, .62, .35, .44, 0, 0, .1], ['dod', '#5a5f98', .5, .1, .3, .3]], null, .7],
    lanterne: [[['cyl', '#4a4878', 0, .8, 0, .06, 1.6, .06], ['box', '#4a4878', .18, 1.6, 0, .45, .06, .06], ['cone', '#5d5a94', .36, 1.56, 0, .2, .16, .2]], [['oct', '#fff0b0', .36, 1.32, 0, .13, .2, .13]], .2],
    ilot: [[['cone', '#4a4478', 0, -1.1, 0, 1.3, 2.4, 1.3, Math.PI], ['cyl', '#4a9a90', 0, .12, 0, 1.32, .22, 1.32], ['ico', '#3fb09a', .2, .9, 0, .6], ['cyl', '#5a4668', .2, .4, 0, .1, .6, .1]], null, 0]
  };
  const L = {}, taken = []; const put = (k, x, z, s = 1, o = {}) => { (L[k] ??= []).push({ x, z, s, ry: rnd() * 6.28, r: g[k][2] * s, ...o }); taken.push([x, z, g[k][2] * s + .5]); };
  const free = (x, z, r) => taken.every(t => Math.hypot(t[0] - x, t[1] - z) > t[2] + r);
  // espaces à garder dégagés
  taken.push([0, 0, 9.5]); GARDIENS.forEach(q => taken.push([q.x, q.z, 5], [q.x, q.z + 5, 3.5])); GENS.forEach(q => taken.push([q.x, q.z, 1.8])); ANIS.forEach(q => taken.push([q[0], q[1], 1.6]));
  for (let i = 8; i < 24; i += 1.5) for (const [x, z] of [[i, -Math.sin(i * .4) * .9], [-i, Math.sin(i * .4) * .9], [-Math.sin(i * .4) * .9, i], [Math.sin(i * .4) * .9, -i]]) taken.push([x, z, 1.5]);

  // maisons-champignons autour du Cercle
  const gl = [];
  const maison = (x, z, s, cap) => {
    const y = alt(x, z), m = new T3.Mesh(build([['cyl', '#f2e4d0', 0, .8, 0, .95, 1.6, .95], ['cyl', '#d8c4b0', 0, .08, 0, 1.08, .16, 1.08], ['dome', cap, 0, 1.45, 0, 1.85, 1.5, 1.85], ['cyl', '#e8d8f0', 0, 1.45, 0, 1.8, .05, 1.8], ['box', '#4a3358', 0, .5, .9, .5, .95, .16], ['cyl', '#4a3358', 0, .95, .9, .25, .16, .25, 1.57], ...[[.7, 2.3, 1.1], [-.8, 2.2, 1], [0, 2.75, .7], [1.35, 1.85, .7], [-1.4, 1.85, .6]].map(q => ['sph', '#fff', q[0], q[1], q[2], .2, .13, .2])]), MAT);
    m.position.set(x, y, z); m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; scene.add(m); solid.push([x, z, 1.15 * s]); taken.push([x, z, 2.3 * s]);
    for (const w of [-.55, .55]) gl.push(['cyl', '#ffdf8a', x + w * s, y + .9 * s, z + .8 * s, .17 * s, .1, .17 * s, 1.57, 0, -w * .7]); gl.push(['box', '#ffefb0', x + .15 * s, y + .5 * s, z + .99 * s, .06 * s]);
  };
  maison(-8.6, -5.4, 1.15, '#c84a7a'); maison(8.8, -5.2, 1.25, '#4a6ae0'); maison(-9.6, 4.4, .95, '#7a4ad0'); maison(10.4, 3.4, .9, '#2f9aa0');
  // repères de chaque région
  put('portique', 0, -14.2, 1.15, { ry: 0 }); put('portique', -5, -32.5, 1, { ry: .3 }); solid.push([-1.27, -14.2, .3], [1.27, -14.2, .3]);
  put('volcan', 32, -10.5, 2.2); put('volcan', 22, -20, 1.6); put('champi', -31, -9.5, 2.6); put('champi', -23.5, 12.5, 2.1); put('arbre', -21, -7.5, 1.9); put('cristal', -9.5, 30, 2.1); put('cristal', 7.5, 29, 1.7); put('cristal', 14, 18.5, 1.5);
  // semis libre sur toute l'île, moins dense près des bords
  const kinds = { c: ['fougere', 'champi', 'roche', 'fougere'], o: ['arbre', 'arbre', 'champi', 'fougere', 'arbre', 'roche'], e: ['obsid', 'lave', 'obsid', 'lave', 'volcan'], n: ['colonne', 'roche', 'colonne', 'lotus'], s: ['cristal', 'fleur', 'cristal', 'fleur', 'roche'] };
  for (let i = 0, n = 0; i < 9000 && n < 430; i++) { const x = (rnd() - .5) * 76, z = (rnd() - .5) * 76, d = dist(x, z); if (d > -1.3) continue; const Z = zoneAt(x, z), lake = Math.hypot(x - LAC[0], z - LAC[1]) < LAC[2], k = lake ? 'lotus' : kinds[Z][rnd() * kinds[Z].length | 0], s = .75 + rnd() * .55; if (k === 'lotus' && !lake || !free(x, z, g[k][2] * s + (k === 'arbre' ? 1.35 : .95))) continue; put(k, x, z, s); n++; }
  for (const [x, z] of [[-3.7, -3.7], [3.7, -3.7], [-3.7, 3.7], [3.7, 3.7]]) put('menhir', x * 1.25, z * 1.1, 1, { ry: 0 });
  lampPos = [[-6, 7.4], [6.6, 8.2], [-6.4, -7.6], [6, -8.4], [-13, -2.4], [13, -2.4], [-2.6, -12.4], [-18, 2.6], [18, 2.6], [2.8, -17.6], [-23, -6], [23, -5], [7, -23], [-3, 14], [3.2, 21], [-8, 26]];
  lampPos.forEach(([x, z]) => put('lanterne', x, z, 1, { ry: 0 }));
  for (let i = 0; i < 26; i++) { const a = i * .77 + rnd(), r = 45 + rnd() * 16; put('ilot', Math.cos(a) * r, Math.sin(a) * r, .8 + rnd() * 1.8, { abs: 1, y: -6 - rnd() * 8, r: 0 }); }
  for (const k in L) { place(build(g[k][0]), L[k], { cast: k !== 'ilot' }); if (g[k][1]) place(build(g[k][1]), L[k].map(o => ({ ...o, r: 0 })), { mat: GLOW, cast: false }); }
  const halos = (x, y, z, c, s, o) => { const h = new T3.Sprite(new T3.SpriteMaterial({ map: halo(c), blending: T3.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); h.position.set(x, y, z); h.scale.setScalar(s); scene.add(h); };
  lampPos.forEach(([x, z]) => halos(x + .36, alt(x, z) + 1.32, z, '255,200,110', 2.6, .75));
  (L.champi || []).slice(0, 26).forEach(p => halos(p.x, alt(p.x, p.z) + .9 * p.s, p.z + .3, '110,220,255', 3 * p.s, .4)); (L.cristal || []).slice(0, 22).forEach(p => halos(p.x, alt(p.x, p.z) + p.s, p.z + .2, '200,130,255', 3.2 * p.s, .4)); (L.volcan || []).forEach(p => halos(p.x, alt(p.x, p.z) + 1.5 * p.s, p.z, '255,120,50', 3.4 * p.s, .6));
  scene.add(new T3.Mesh(build(gl), GLOW));

  // herbes et petits cailloux
  const tuft = (cols) => tex(canvas(16, 16, x => { for (let i = 0; i < 7; i++) { x.fillStyle = cols[i % cols.length]; const a = 2 + i * 2, t = 3 + (i * 5 % 7); for (let y = 15; y > t; y--) x.fillRect(a + ((15 - y) * (i - 3) / 9 | 0), y, 1 + (y > 10), 1); } }));
  const cross = build([['box', '#fff', 0, .3, 0, .7, .6, .001], ['box', '#fff', 0, .3, 0, .001, .6, .7]]), grass = c => ({ cast: false, mat: new T3.MeshLambertMaterial({ map: tuft(c), alphaTest: .5, side: 2 }) });
  const scat = (z, n) => { const o = []; let t = 0; while (o.length < n && t++ < 12000) { const x = (rnd() - .5) * 76, y = (rnd() - .5) * 76; if (zoneAt(x, y) === z && dist(x, y) < -.6 && Math.hypot(x, y) > 9.5) o.push({ x, z: y, s: .7 + rnd() * .7 }); } return o; };
  place(cross, scat('o', 520), grass(['#2f8a72', '#4fc094', '#9df0c0'])); place(cross, scat('s', 420), grass(['#6a48c0', '#9a70e8', '#e0b0ff'])); place(cross, scat('c', 90), grass(['#3a7a88', '#5aa8a8', '#90d8c8']));
  const peb = c => build([['dod', c, 0, .06, 0, .15, .11, .13]]); place(peb('#4a2f3c'), scat('e', 200), { cast: false }); place(peb('#8a5a58'), scat('e', 90), { cast: false }); place(peb('#dfe6ff'), scat('n', 120).filter(p => Math.hypot(p.x - LAC[0], p.z - LAC[1]) > LAC[2]), { cast: false });
}
const halo = (() => { const m = {}; return c => m[c] ??= new T3.CanvasTexture(canvas(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${c},.9)`); g.addColorStop(.25, `rgba(${c},.35)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); })); })();

/* ---------- le bassin aux cinq reflets ---------- */
function bassin() {
  const refl = eye => canvas(96, 96, x => {
    x.fillStyle = '#0b1238'; x.fillRect(0, 0, 96, 96); x.fillStyle = '#5a78d0'; for (let i = 0; i < 40; i++) x.fillRect(nt[i] * 96 | 0, nt[i + 50] * 96 | 0, 1, 1);
    const m = (X, Y, r, c, d) => { el(x, c, X, Y, r); el(x, d, X + r * .3, Y + r * .2, r * .22); el(x, d, X - r * .35, Y - r * .3, r * .16); };
    m(22, 30, 7, '#bff5d8', '#8fd0b0'); m(74, 28, 7, '#ffc49a', '#e09060'); m(20, 64, 7, '#dfe8ff', '#a9bbf5'); m(76, 66, 7, '#e0c0ff', '#a98ae0');
    if (eye) { el(x, '#ff7ec2', 48, 50, 19); el(x, '#fff3d0', 48, 50, 16, 10); el(x, '#6a2a8a', 48, 50, 8); el(x, '#0b0618', 48, 50, 3, 7); } else { el(x, '#8a5fd0', 48, 50, 18); el(x, '#6a45b0', 54, 54, 5); el(x, '#6a45b0', 40, 44, 3); }
  });
  eyes = { a: tex(refl(0)), b: tex(refl(1)) };
  const w = new T3.Mesh(new T3.CircleGeometry(2.7, 28), new T3.MeshBasicMaterial({ map: eyes.a })); w.rotation.x = -Math.PI / 2; w.position.y = .2; scene.add(w); eyes.m = w;
  const st = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; st.push(['box', i % 2 ? '#8a90c8' : '#7378b4', Math.cos(a) * 2.95, .2, Math.sin(a) * 2.95, .6, .45 + (i % 3) * .06, 1.1, 0, -a, 0]); } const m = new T3.Mesh(build(st), MAT); m.castShadow = m.receiveShadow = true; scene.add(m);
  const h = new T3.Mesh(new T3.PlaneGeometry(9, 9), new T3.MeshBasicMaterial({ map: halo('130,150,255'), blending: T3.AdditiveBlending, transparent: true, depthWrite: false, opacity: .4 })); h.rotation.x = -Math.PI / 2; h.position.y = .3; scene.add(h);
  // une petite lune au-dessus de chaque pierre rallumée
  [['#bff5d8', '150,255,200'], ['#ffc49a', '255,170,100'], ['#e6edff', '200,215,255'], ['#e0c0ff', '210,150,255']].forEach(([c, k], i) => {
    const q = new T3.Group(), X = (i % 2 ? 1 : -1) * 4.62, Z = (i < 2 ? -1 : 1) * 4.07; const b = new T3.Mesh(build([['ico', c, 0, 3.2, 0, .36], ['box', c, -.12, 1.5, .27, .1, .7, .04], ['box', c, .1, 1.2, .27, .1, .5, .04], ['box', c, 0, .8, .27, .4, .08, .04]]), GLOW); const s = new T3.Sprite(new T3.SpriteMaterial({ map: halo(k), blending: T3.AdditiveBlending, transparent: true, depthWrite: false, opacity: .8 })); s.position.y = 3.2; s.scale.setScalar(3.4); q.add(b, s); q.position.set(X, 0, Z); scene.add(q); pins.push(q);
  });
  solid.push([0, 0, 3.1]);
}

/* ---------- sprites pixelisés ---------- */
const INK = [43, 20, 48];
function pixel(c) { // réduit les couleurs, tranche les bords et ajoute un contour
  const x = c.getContext('2d'), w = c.width, h = c.height, im = x.getImageData(0, 0, w, h), d = im.data, s = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { const o = i * 4; s[i] = d[o + 3] > 120 ? 1 : 0; for (let k = 0; k < 3; k++) d[o + k] = Math.min(255, Math.round(d[o + k] / 20) * 20); d[o + 3] = s[i] * 255; }
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const i = y * w + q; if (!s[i] && ((q && s[i - 1]) || (q < w - 1 && s[i + 1]) || (y && s[i - w]) || (y < h - 1 && s[i + w]))) { const o = i * 4; d[o] = INK[0]; d[o + 1] = INK[1]; d[o + 2] = INK[2]; d[o + 3] = 255; } }
  x.putImageData(im, 0, 0); return c;
}
function sheet(frames) { const w = frames[0].width, h = frames[0].height; return canvas(w * frames.length, h, x => frames.forEach((f, i) => x.drawImage(f, i * w, 0))); }
function actor(frames, size, x, z, o = {}) {
  const c = sheet(frames.map(pixel)), t = tex(c); t.minFilter = T3.NearestFilter; t.generateMipmaps = false; t.repeat.set(1 / frames.length, 1);
  const asp = frames[0].width / frames[0].height, geo = new T3.PlaneGeometry(size * asp, size); geo.translate(0, size / 2, 0);
  const m = new T3.Mesh(geo, new T3.MeshLambertMaterial({ map: t, alphaTest: .5, side: 2, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .32 }));
  m.customDepthMaterial = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking, map: t, alphaTest: .5, side: 2 }); m.castShadow = true; m.scale.y = 1.14; m.rotation.x = -.12; scene.add(m);
  if (o.ghost) { const g2 = new T3.Mesh(geo, new T3.MeshBasicMaterial({ map: t, color: 0x9fb4ff, alphaTest: .5, transparent: true, opacity: .4, depthFunc: T3.GreaterDepth, depthWrite: false, side: 2 })); g2.renderOrder = 5; m.add(g2); } // silhouette derrière le décor
  const a = { m, t, n: frames.length, x, z, f: 0, ...o, set(f) { t.offset.x = f / this.n; }, at() { m.position.set(this.x, alt(this.x, this.z) + (this.y || 0), this.z); } }; a.at(); actors.push(a); return a;
}
const el = (x, c, X, Y, a, b = a) => { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, a, b, 0, 0, 7); x.fill(); };
const face = (x, X, Y) => { for (const s of [-1, 1]) { el(x, '#fff', X + s * 4, Y, 2.8, 3.4); x.fillStyle = '#2b1430'; x.fillRect(X + s * 4 - 1, Y - 1, 2, 3); } x.fillRect(X - 1, Y + 5, 3, 1); };
const pieds = (x, c, a = 12, b = 21) => { el(x, c, a, 41, 4, 2); el(x, c, b, 41, 4, 2); };
const NPC = {
  oriel: x => { el(x, '#7a6ab8', 16, 27, 11, 14); el(x, '#e8dcff', 16, 31, 7, 9); x.fillStyle = '#7a6ab8'; x.beginPath(); x.moveTo(5, 8); x.lineTo(12, 15); x.lineTo(20, 15); x.lineTo(27, 8); x.lineTo(26, 24); x.lineTo(6, 24); x.fill(); el(x, '#ffe9a0', 11, 19, 5); el(x, '#ffe9a0', 21, 19, 5); el(x, '#2b1430', 11, 19, 2); el(x, '#2b1430', 21, 19, 2); el(x, '#ff9f2e', 16, 24, 2, 3); pieds(x, '#ff9f2e'); },
  mousse: x => { el(x, '#3f9a6a', 16, 29, 12, 12); el(x, '#6fd08a', 12, 23, 7, 5); x.fillStyle = '#8a6242'; x.fillRect(9, 8, 2, 12); x.fillRect(21, 8, 2, 12); el(x, '#c8ffd8', 10, 7, 3); el(x, '#c8ffd8', 22, 7, 3); face(x, 16, 27); pieds(x, '#654530'); },
  cendre: x => { x.fillStyle = '#e8622d'; x.beginPath(); x.moveTo(4, 12); x.lineTo(10, 18); x.lineTo(22, 18); x.lineTo(28, 12); x.lineTo(26, 32); x.lineTo(6, 32); x.fill(); el(x, '#e8622d', 16, 33, 9, 8); el(x, '#ffd9a0', 16, 35, 5, 6); el(x, '#ffc24a', 27, 32, 4, 7); face(x, 16, 23); pieds(x, '#5a2430'); },
  nacre: x => { x.fillStyle = '#7fb8f0'; x.beginPath(); x.moveTo(16, 3); x.quadraticCurveTo(31, 24, 27, 33); x.quadraticCurveTo(16, 46, 5, 33); x.quadraticCurveTo(1, 24, 16, 3); x.fill(); el(x, '#e0f0ff', 10, 26, 3, 6); face(x, 17, 26); pieds(x, '#4a78c8', 11, 22); },
  astre: x => { x.fillStyle = '#ffd65a'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.57, r = i % 2 ? 8 : 15; x.lineTo(16 + Math.cos(a) * r, 23 + Math.sin(a) * r); } x.fill(); face(x, 16, 22); pieds(x, '#e09a2a', 11, 21); }
};
let party = [], foes = [], folk = [];
function people() {
  for (const i of [0, 1]) { const fr = []; for (const dir of ['down', 'side', 'up']) for (const st of [0, 1, 0, -1]) fr.push(C.sprite(i, { w: 48, h: 60, u: 30, dir, step: st, up: st ? 2 : 0 })); party.push(actor(fr, 2.05, sv.x, sv.z, { i, d: 0, flip: 1, w: 0, ghost: 1 })); }
  foes = GARDIENS.map((g, i) => actor([0, .5, 1, 1.5].map(t => C.sprite(g.k, { w: 104, h: 84, u: 38, t })), 3.7, g.x, g.z, { g, i }));
  folk = GENS.map(g => { const mk = d => canvas(32, 46, x => { x.translate(0, 2 + d); NPC[g.k](x); }); solid.push([g.x, g.z, .55]); return actor([mk(0), mk(1)], 1.65, g.x, g.z, { g }); });
  GARDIENS.forEach(g => solid.push([g.x, g.z, 1.3]));
  ANIS.forEach(([x, z], i) => { const a = actor([canvas(20, 20, c => { c.fillStyle = '#ffe9a0'; c.beginPath(); c.moveTo(10, 1); c.quadraticCurveTo(18, 12, 15, 15); c.quadraticCurveTo(10, 20, 5, 15); c.quadraticCurveTo(2, 12, 10, 1); c.fill(); el(c, '#fff', 8, 12, 2, 3); el(c, '#ffc24a', 13, 15, 1.5); })], .85, x, z, { y: .4 }); a.m.material.emissiveIntensity = .8; a.id = i; a.m.visible = !sv.anis.includes(i); stars.push(a); });
}

/* ---------- atmosphère ---------- */
function air() {
  const st = tex(canvas(32, 32, x => { for (let i = 0; i < 9; i++) { const a = 9 + rnd() * 14, b = 11 + rnd() * 12, g = x.createRadialGradient(a, b, 0, a, b, 9); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); } })); st.magFilter = T3.LinearFilter;
  for (let i = 0; i < 26; i++) { const n = i < 17, s = new T3.Sprite(new T3.SpriteMaterial({ map: st, transparent: true, depthWrite: false, opacity: n ? .5 : .32, color: n ? 0xf2f4ff : 0xb090ff })); const x = n ? (rnd() - .5) * 26 : (rnd() - .5) * 50, z = n ? -16 - rnd() * 19 : 26 + rnd() * 9; s.position.set(x, Math.max(alt(x, z), -1) + .6 + rnd(), z); const w = 5 + rnd() * 5; s.scale.set(w, w * .45, 1); scene.add(s); steam.push({ s, x, v: .15 + rnd() * .3, p: rnd() * 6 }); }
  const rt = new T3.CanvasTexture(canvas(32, 64, x => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(215,228,255,.9)'); g.addColorStop(1, 'rgba(215,228,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 64); const h = x.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, '#000'); h.addColorStop(.5, 'rgba(0,0,0,0)'); h.addColorStop(1, '#000'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = h; x.fillRect(0, 0, 32, 64); }));
  for (let i = 0; i < 5; i++) { const m = new T3.Mesh(new T3.PlaneGeometry(2 + i % 3, 17), new T3.MeshBasicMaterial({ map: rt, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, opacity: .2, side: 2, fog: false })); m.rotation.z = -.5; scene.add(m); rays.push({ m, x: -9 + i * 4.6, z: -5 + (i * 3) % 7 }); }
  dustP = new Float32Array(150 * 3).map((_, i) => rnd() * (i % 3 === 1 ? 9 : 26)); const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(dustP.slice(), 3)); dust = new T3.Points(g, new T3.PointsMaterial({ size: .1, transparent: true, opacity: .8, depthWrite: false, blending: T3.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust);
  for (let i = 0; i < 34; i++) { const a = i * .53 + rnd(), r = 41 + rnd() * 22, s = new T3.Sprite(new T3.SpriteMaterial({ map: st, transparent: true, depthWrite: false, opacity: .3, color: 0x8f9cf0, fog: false })); s.position.set(Math.cos(a) * r, -9 - rnd() * 6, Math.sin(a) * r); const w = 14 + rnd() * 14; s.scale.set(w, w * .4, 1); scene.add(s); }
  const sp = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { sp[i * 3] = (rnd() - .5) * 220; sp[i * 3 + 1] = -34 - rnd() * 20; sp[i * 3 + 2] = (rnd() - .62) * 200; } const sg = new T3.BufferGeometry(); sg.setAttribute('position', new T3.BufferAttribute(sp, 3)); const sm = new T3.Points(sg, new T3.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: .85, depthWrite: false })); sm.frustumCulled = false; scene.add(sm);
  waterTex = tex(canvas(64, 64, x => { x.fillStyle = '#6f8fe0'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 40; i++) { x.fillStyle = ['#8fb0f5', '#5a78d0', '#c8dcff'][i % 3]; x.fillRect(rnd() * 64 | 0, rnd() * 64 | 0, 3 + rnd() * 9 | 0, 1); } }), 4);
  water = new T3.Mesh(new T3.CircleGeometry(LAC[2] + .8, 40), new T3.MeshLambertMaterial({ map: waterTex, transparent: true, opacity: .62, emissive: 0x2a3f90, emissiveIntensity: .5 })); water.rotation.x = -Math.PI / 2; water.position.set(LAC[0], .1, LAC[1]); water.receiveShadow = true; scene.add(water);
}

/* ---------- rendu : miniature floue en haut et en bas, halos, vignette ---------- */
function mkPost() {
  const o = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new T3.Mesh(new T3.PlaneGeometry(2, 2)), sc = new T3.Scene(); q.frustumCulled = false; sc.add(q);
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', rt = () => new T3.WebGLRenderTarget(4, 4, { minFilter: T3.LinearFilter, magFilter: T3.LinearFilter });
  const full = rt(), a = rt(), b = rt(), mat = (fs, un) => new T3.ShaderMaterial({ vertexShader: vs, fragmentShader: 'precision highp float;varying vec2 u;' + fs, uniforms: un, depthTest: false, depthWrite: false });
  const blur = mat('uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,u)*.2;c+=(texture2D(t,u+d)+texture2D(t,u-d))*.175;c+=(texture2D(t,u+d*2.)+texture2D(t,u-d*2.))*.125;c+=(texture2D(t,u+d*3.2)+texture2D(t,u-d*3.2))*.07;c+=(texture2D(t,u+d*4.6)+texture2D(t,u-d*4.6))*.03;gl_FragColor=c;}', { t: { value: null }, d: { value: new T3.Vector2() } });
  const fin = mat('uniform sampler2D t,b;uniform float f;void main(){vec3 c=texture2D(t,u).rgb*1.14,s=texture2D(b,u).rgb*1.14;float k=u.y>f?smoothstep(.13,.42,u.y-f):smoothstep(.2,.46,f-u.y);c=mix(c,s,k);vec3 g=max(s-.66,0.);c+=g*.6;c=c/(1.+max(c-.72,0.)*.55);c=min(c,1.);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.16);c=mix(c,c*c*(3.-2.*c),.18);vec2 v=u-.5;c*=1.-dot(v,v)*.62;gl_FragColor=vec4(c,1.);}', { t: { value: full.texture }, b: { value: b.texture }, f: { value: .5 } });
  const pass = (m, to) => { q.material = m; R3.setRenderTarget(to); R3.render(sc, o); };
  return { fin, size(w, h) { full.setSize(w, h); a.setSize(w >> 2, h >> 2); b.setSize(w >> 2, h >> 2); this.w = w >> 2; this.h = h >> 2; }, draw() { R3.setRenderTarget(full); R3.render(scene, cam); blur.uniforms.t.value = full.texture; blur.uniforms.d.value.set(1.3 / this.w, 0); pass(blur, a); blur.uniforms.t.value = a.texture; blur.uniforms.d.value.set(0, 1.3 / this.h); pass(blur, b); pass(fin, null); } };
}

/* ---------- état du jeu ---------- */
let state = 'title', t = 0, still = 0, last = 0, trail = [], near = null, zone = '', talk = null, D = 26, znT = 0, built = false;
const inp = { x: 0, z: 0 }, keys = {}, me = () => party[0], camP = V(0, 0, 0), mood = {};
const Z0 = (z, f) => ZONES[z][f];
let qual = 1, slow = 0, seen = 0; // baisse la résolution si l'appareil peine
function resize() {
  const w = innerWidth || 1, h = innerHeight || 1, d = Math.min(devicePixelRatio || 1, 1.5, 1500 / Math.max(w, h)) * qual; R3.setPixelRatio(d); R3.setSize(w, h, false); post.size(Math.round(w * d), Math.round(h * d));
  cam.aspect = w / h; D = cl(8.8 / (.5 * cam.aspect), 22, 35); view();
}
function view() { const w = innerWidth, h = innerHeight; if (state === 'title') { const lat = document.documentElement.classList.contains('cote'), c = lat ? 0 : Math.min($('card').offsetHeight || 0, h * .8); cam.setViewOffset(w, h, lat ? $('card').offsetWidth * .5 : 0, c * .5, w, h); post.fin.uniforms.f.value = .5 + c * .5 / h; } else { cam.clearViewOffset(); post.fin.uniforms.f.value = .5; } cam.updateProjectionMatrix(); }

function move(a, vx, vz, dt) {
  let x = a.x + vx * dt, z = a.z + vz * dt;
  for (const [sx, sz, r] of solid) { const dx = x - sx, dz = z - sz, d = Math.hypot(dx, dz), m = r + .38; if (d < m && d > .001) { x = sx + dx / d * m; z = sz + dz / d * m; } }
  for (let i = 0; i < 3; i++) { const d = dist(x, z) + 1.1; if (d <= 0) break; const e = .05, gx = (dist(x + e, z) - dist(x - e, z)) / (2 * e), gz = (dist(x, z + e) - dist(x, z - e)) / (2 * e); x -= gx * d; z -= gz * d; }
  a.x = x; a.z = z;
}
function pose(a, vx, vz, dt) {
  const s = Math.hypot(vx, vz); if (s > .3) { a.w += dt * 9 * Math.min(1, s / 4); a.d = Math.abs(vx) > Math.abs(vz) * 1.1 ? 1 : vz > 0 ? 0 : 2; if (Math.abs(vx) > .2) a.flip = vx < 0 ? -1 : 1; } else a.w = 0;
  a.set(a.d * 4 + (Math.floor(a.w) % 4)); a.m.scale.x = a.d === 1 ? a.flip : 1; a.at();
}
const hudUp = () => {
  $('pins').innerHTML = sv.win.map((w, i) => `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="${w ? ['#bff5d8', '#ffb98a', '#e6edff', '#d8b0ff'][i] : 'none'}" stroke="${w ? '#fff' : '#8a80c8'}" stroke-width="2"/></svg>`).join(''); $('pins').setAttribute('aria-label', `${wins()} lunes sur 4`);
  $('anis').innerHTML = `<svg viewBox="0 0 20 20" fill="#ffe9a0"><path d="M10 1q8 11 5 14.500a6 6 0 0 1-10 0Q2 12 10 1z"/></svg>${sv.anis.length}/${ANIS.length}`;
  pins.forEach((p, i) => p.visible = !!sv.win[i]); eyes.m.material.map = sv.fin ? eyes.b : eyes.a;
};
const banner = (a, b) => { $('zn').innerHTML = ''; $('zn').append(a); const s = document.createElement('small'); s.textContent = b; $('zn').append(s); $('zn').hidden = false; znT = 2.6; };
function say(nom, lignes, fin) { talk = { l: [...lignes], fin }; state = 'talk'; inp.x = inp.z = 0; joyEnd(); $('act').hidden = true; $('dn').textContent = nom; $('dlg').hidden = false; next(); }
function next() { if (!talk) return; if (!talk.l.length) { const f = talk.fin; talk = null; $('dlg').hidden = true; state = 'walk'; f?.(); return; } $('dt').textContent = talk.l.shift(); $('dk').textContent = talk.l.length ? 'Suite' : talk.fin?.txt || 'Fermer'; C.S.tap(); }
const fade = f => { $('fade').classList.add('on'); setTimeout(() => { f(); requestAnimationFrame(() => $('fade').classList.remove('on')); }, 380); };
const maxHp = () => 60 + 5 * Math.floor(sv.anis.length / 3);
function fight(i) {
  state = 'fight'; $('hud').hidden = $('mm').hidden = $('zn').hidden = $('act').hidden = true; znT = 0; save();
  fade(() => { $('w').hidden = true; C.start(i, maxHp(), [180, 250, 320, 400][wins()], ok => fade(() => {
    $('w').hidden = false; $('c').hidden = true; $('hud').hidden = $('mm').hidden = false; state = 'walk'; if (ok) sv.win[i] = 1; hudUp(); save(); last = performance.now();
    if (ok) say(GARDIENS[i].nom, [...GARDIENS[i].apres, wins() === 4 ? 'Les quatre lunes sont libres. Au centre de l’île, le bassin frémit.' : `Une pierre du Cercle se rallume. Encore ${4 - wins()} lune${wins() < 3 ? 's' : ''} à libérer.`]);
  })); });
}
function use() {
  if (state !== 'walk' || !near) return; const n = near;
  if (n.g?.dit) say(n.g.nom, n.g.dit(wins()));
  else if (n.g) { if (sv.win[n.i]) say(n.g.nom, n.g.apres); else { const f = () => fight(n.i); f.txt = 'Combattre'; say(n.g.nom, n.g.avant, f); } }
  else if (n.k === 'eau') { if (wins() === 4) say('Le bassin', FIN, () => { sv.fin = 1; hudUp(); save(); }); else say('Le bassin', ['L’eau est noire et parfaitement calme. Vous y voyez cinq lunes.', wins() ? `Au-dessus de vous, ${wins()} pierre${wins() > 1 ? 's' : ''} sur quatre ${wins() > 1 ? 'brillent' : 'brille'}.` : 'Vous levez la tête. Le ciel est vide.']); }
}
const spots = () => { const l = [...folk.map(a => ({ x: a.x, z: a.z, r: 1.9, g: a.g, v: 'Parler' })), ...foes.map(a => ({ x: a.x, z: a.z, r: 4.4, g: a.g, i: a.i, v: sv.win[a.i] ? 'Parler' : 'Affronter' })), { x: 0, z: 0, r: 4.3, k: 'eau', v: 'Regarder' }]; return l; };

function step(dt) {
  t += dt; const p = me();
  if (state === 'walk') {
    let x = inp.x, z = inp.z; const k = c => c.some(q => keys[q]) ? 1 : 0; x += k(['KeyD', 'ArrowRight']) - k(['KeyA', 'ArrowLeft']); z += k(['KeyS', 'ArrowDown']) - k(['KeyW', 'ArrowUp']);
    const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } const ox = p.x, oz = p.z; move(p, x * 5.4, z * 5.4, dt); const vx = (p.x - ox) / dt, vz = (p.z - oz) / dt; pose(p, l > .1 ? x * 5 : 0, l > .1 ? z * 5 : 0, dt);
    if (Math.hypot(vx, vz) > .4) { trail.push([p.x, p.z]); if (trail.length > 200) trail.shift(); }
    // Ombre suit la trace de Lueur
    const f = party[1]; let d = 0, i = trail.length - 1; for (; i > 0 && d < 1.25; i--) d += Math.hypot(trail[i][0] - trail[i - 1][0], trail[i][1] - trail[i - 1][1]); const g = trail[Math.max(0, i)] || [p.x - 1, p.z], dx = g[0] - f.x, dz = g[1] - f.z, q = Math.hypot(dx, dz), mv = d >= 1.2 && q > .06 ? Math.min(q / dt, 6.5) : 0; still = l > .1 ? 0 : still + dt; const ex = p.x + (f.x > p.x ? 1.2 : -1.2) - f.x, ez = p.z - .12 - f.z, eq = Math.hypot(ex, ez);
    if (still > .25 && Math.hypot(f.x - p.x, f.z - p.z) < 3 && eq > .08) { const v = Math.min(3.5, eq * 6), fx = f.x, fz = f.z; move(f, ex / eq * v, ez / eq * v, dt); const go = Math.hypot(f.x - fx, f.z - fz) / dt > .5; pose(f, go ? ex / eq * v : 0, go ? ez / eq * v : 0, dt); trail = [[f.x, f.z], [p.x, p.z]]; }
    else { if (mv) { f.x += dx / q * mv * dt; f.z += dz / q * mv * dt; } pose(f, mv ? dx / q * mv : 0, mv ? dz / q * mv : 0, dt); }
    sv.x = p.x; sv.z = p.z;
    for (const s of stars) if (s.m.visible && Math.hypot(s.x - p.x, s.z - p.z) < .95) { s.m.visible = false; sv.anis.push(s.id); C.S.heal(); hudUp(); save(); const n = sv.anis.length; banner('Larme de lune', n % 3 ? `Encore ${3 - n % 3} pour gagner 5 PV` : `Lueur et Ombre passent à ${maxHp()} PV`); }
    near = null; let b = 9; for (const s of spots()) { const e = Math.hypot(s.x - p.x, s.z - p.z); if (e < s.r && e < b) { b = e; near = s; } } $('act').hidden = !near; if (near) $('act').textContent = near.v;
    const nz = zoneAt(p.x, p.z); if (nz !== zone) { zone = nz; banner(ZONES[zone].n, ZONES[zone].d); if (!sv.vu.includes(zone)) sv.vu.push(zone); save(); }
    carte();
  } else if (state !== 'fight') party.forEach(a => { a.w = 0; pose(a, 0, 0, dt); });
  if (znT > 0) { znT -= dt; if (znT <= 0) $('zn').hidden = true; }
  ambiance(dt);
}
function ambiance(dt) {
  const p = me(), z = Z0.bind(null, zoneAt(p.x, p.z)), k = mood.ok ? 1 - Math.exp(-dt * 1.6) : 1, c = new T3.Color(); mood.ok = 1;
  scene.background.lerp(c.set(z('sky')), k); scene.fog.color.copy(scene.background); sun.color.lerp(c.set(z('sun')), k); sun.intensity = lerp(sun.intensity, z('si') * .62, k); hemi.color.lerp(c.set(z('amb')), k); hemi.groundColor.lerp(c.set(z('gnd')), k); hemi.intensity = lerp(hemi.intensity, z('ai') * .74, k); dust.material.color.lerp(c.set(z('dust')), k); mood.ray = lerp(mood.ray || 0, z('ray'), k);
  const tx = state === 'title' ? Math.sin(t * .15) * 2.5 : p.x, tz = state === 'title' ? .5 : p.z, ty = alt(tx, tz) + .8, s = mood.cam ? 1 - Math.exp(-dt * 5) : 1; mood.cam = 1; camP.lerp(V(tx, ty, tz), s);
  const pi = .62; cam.position.set(camP.x, camP.y + Math.sin(pi) * D, camP.z + Math.cos(pi) * D); cam.lookAt(camP); scene.fog.near = D + 8; scene.fog.far = D + 60;
  const S = 2 * 15 / 1024 * 8, sx = Math.round(camP.x / S) * S, sz = Math.round(camP.z / S) * S; sun.position.set(sx - 9, 16, sz + 12); sun.target.position.set(sx, 0, sz - 1);
  [...lampPos].sort((a, b) => Math.hypot(a[0] - camP.x, a[1] - camP.z) - Math.hypot(b[0] - camP.x, b[1] - camP.z)).slice(0, 3).forEach(([x, y], i) => { lamps[i].position.set(x, alt(x, y) + 2, y + .3); lamps[i].intensity = .5 + Math.sin(t * 7 + i * 2) * .07; });
  const a = dust.geometry.attributes.position, up = zone === 'e' || zone === 's' ? 1.2 : .12; for (let i = 0; i < 150; i++) { const o = i * 3, w = (v, m) => ((v % m) + m) % m; a.array[o] = camP.x - 13 + w(dustP[o] + t * .25 - camP.x, 26); a.array[o + 1] = camP.y - 1 + w(dustP[o + 1] + t * up, 9); a.array[o + 2] = camP.z - 13 + w(dustP[o + 2] + Math.sin(t * .4 + i) * .4 - camP.z, 26); } a.needsUpdate = true;
  rays.forEach((r, i) => { r.m.position.set(Math.round(camP.x / 22) * 22 + r.x, camP.y + 5, camP.z + r.z - 3); r.m.material.opacity = mood.ray * (.7 + .3 * Math.sin(t * .5 + i * 1.7)); });
  steam.forEach(s => s.s.position.x = s.x + Math.sin(t * s.v + s.p) * 2.2);
  foes.forEach((f, i) => { f.set(Math.floor(t * 4 + i) % 4); const w = sv.win[i]; f.m.scale.set(w ? .62 : 1, w ? .7 : 1.14, 1); }); folk.forEach((f, i) => { f.set(Math.floor(t * 2.2 + i * .5) % 2); }); stars.forEach((s, i) => { s.y = .4 + Math.sin(t * 2.5 + i) * .13; s.at(); });
  waterTex.offset.set(Math.floor(t * 5) / 64, Math.floor(t * 3) / 64); pins.forEach((p, i) => p.children.forEach(c => c.isSprite && c.scale.setScalar(3.4 + Math.sin(t * 2 + i) * .3)));
}
function frame(n) { const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; if (!$('w').hidden && !document.hidden && innerWidth) { step(dt); post.draw(); if (++seen > 60) { slow = lerp(slow, dt, .03); if (slow > .03) { slow = .016; seen = 0; if (qual > .5) { qual -= .17; resize(); } else if (sun.castShadow) { sun.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } } } } requestAnimationFrame(frame); }

/* ---------- commandes ---------- */
let jid = null, jo = null;
const joyEnd = () => { jid = null; inp.x = inp.z = 0; $('joy').hidden = true; };
addEventListener('pointerdown', e => { if (state === 'talk' && !e.target.closest('button')) return next(); if (state !== 'walk' || jid !== null || e.target.closest('button')) return; jid = e.pointerId; jo = [e.clientX, e.clientY]; const j = $('joy'); j.style.left = jo[0] + 'px'; j.style.top = jo[1] + 'px'; j.firstElementChild.style.transform = ''; j.hidden = false; });
addEventListener('pointermove', e => { if (e.pointerId !== jid) return; let x = e.clientX - jo[0], y = e.clientY - jo[1]; const l = Math.hypot(x, y), m = Math.min(l, 48); if (l) { x = x / l * m; y = y / l * m; } $('joy').firstElementChild.style.transform = `translate(${x}px,${y}px)`; inp.x = m > 8 ? x / 48 : 0; inp.z = m > 8 ? y / 48 : 0; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === jid) joyEnd(); });
addEventListener('keydown', e => { if (state === 'title' || state === 'fight' || state === 'intro') return; keys[e.code] = 1; if (/^(Enter|Space|KeyE)$/.test(e.code) && !e.repeat && e.target.tagName !== 'BUTTON') { e.preventDefault(); state === 'talk' ? next() : use(); } if (/^Arrow/.test(e.code)) e.preventDefault(); if (e.code === 'Escape' && state === 'walk') menu(); });
addEventListener('keyup', e => keys[e.code] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; joyEnd(); });
$('act').addEventListener('pointerdown', e => { e.preventDefault(); use(); }); $('act').onclick = e => { if (!e.detail) use(); }; $('dk').onclick = next; $('mn').onclick = () => state === 'walk' && menu();
const menu = () => { save(); C.title(); };
let sure = 0; $('ng').onclick = () => { if (!sure) { sure = 1; $('ng').textContent = 'Toucher encore pour tout effacer'; return; } sure = 0; $('ng').textContent = 'Recommencer l’aventure'; sv = neuf(); save(); M.started = false; stars.forEach(s => s.m.visible = true); party.forEach((a, i) => { a.x = i * -1.2; a.z = 6.5; }); trail = []; hudUp(); C.title(); };

function carte() {
  const x = $('mm').getContext('2d'), P = (a, b) => [46 + a * 46 / 40, 46 + b * 46 / 40]; x.fillStyle = '#151033'; x.fillRect(0, 0, 92, 92); x.drawImage(mapC, 0, 0);
  x.fillStyle = '#151033cc'; for (const [z, a] of [['e', -.7854], ['s', .7854], ['o', 2.3562], ['n', 3.927]]) if (!sv.vu.includes(z)) { x.beginPath(); x.arc(46, 46, 46, a, a + 1.5708); x.arc(46, 46, 14, a + 1.5708, a, true); x.fill(); }
  GARDIENS.forEach((g, i) => { const [a, b] = P(g.x, g.z); el(x, '#2b1430', a, b, 5.5); el(x, sv.win[i] ? '#8a80c8' : '#ffd23f', a, b, 4); }); const [a, b] = P(me().x, me().z); el(x, '#2b1430', a, b, 5); el(x, '#fff', a, b, 3.5);
}
let page = 0;
function vignette(p) { // petites scènes pixel de l'introduction
  const c = $('ic'), x = c.getContext('2d'), W = 192, H = 120; x.imageSmoothingEnabled = false; const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d0b2c'); g.addColorStop(1, ['#4a3a9a', '#1f6a66', '#4a3a9a', '#2b2a6e'][p]); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = '#ffffffcc'; for (let i = 0; i < 60; i++) x.fillRect(nt[i + 200] * W | 0, nt[i + 300] * H * .8 | 0, 1, 1);
  const spr = (k, o, X, Y) => x.drawImage(pixel(C.sprite(k, o)), X - o.w / 2, Y - o.h);
  if (p === 0) {
    x.fillStyle = '#2b2360'; x.beginPath(); x.moveTo(40, 96); x.lineTo(152, 96); x.lineTo(120, 112); x.lineTo(98, 120); x.lineTo(74, 112); x.fill(); el(x, '#3fa08e', 96, 96, 57, 6); for (const [a, h] of [[60, 12], [72, 18], [128, 15], [138, 10]]) { x.fillStyle = '#4a3868'; x.fillRect(a - 1, 96 - h, 3, h); el(x, '#56c8a8', a, 94 - h, 7, 6); }
    [['#bff5d8', 34, 34], ['#ffb98a', 78, 18], ['#e6edff', 124, 42], ['#d8b0ff', 166, 22]].forEach(([k, a, b]) => { for (let i = 14; i > 0; i--) { x.globalAlpha = .3 * (1 - i / 14); el(x, k, a + i * 2.2, b - i * 3, 9 - i * .5); } x.globalAlpha = 1; el(x, k, a, b, 9); el(x, '#0003', a + 3, b + 2, 2.5); el(x, '#0003', a - 3, b - 3, 1.7); });
  } else if (p === 1) { el(x, '#143c40', 96, 116, 120, 18); el(x, '#bff5d844', 96, 40, 40); spr('bois', { w: 130, h: 104, u: 44, t: 1 }, 96, 112); el(x, '#bff5d8', 96, 24, 10); el(x, '#8fd0b0', 99, 26, 3); }
  else if (p === 2) { el(x, '#2f8f8a', 96, 108, 110, 14); spr(0, { w: 56, h: 68, u: 40, dir: 'down' }, 58, 104); spr(1, { w: 56, h: 72, u: 40, dir: 'down' }, 134, 104); for (const [a, k] of [[58, '#ffe9a0'], [134, '#7be0ff']]) { x.strokeStyle = k; x.lineWidth = 2; for (const r of [12, 17]) { x.beginPath(); x.ellipse(a, 106, r * 1.5, r * .5, 0, 0, 7); x.stroke(); } } }
  else { x.save(); x.translate(96, 60); x.scale(1, .82); x.drawImage(mapC, -62, -62, 124, 124); x.restore(); [['#bff5d8', 54, 56], ['#ffb98a', 138, 57], ['#e6edff', 99, 25], ['#d8b0ff', 92, 95]].forEach(([k, a, b]) => { el(x, '#2b1430', a, b, 7); el(x, k, a, b, 5.5); }); spr(0, { w: 30, h: 34, u: 18, dir: 'down' }, 92, 70); spr(1, { w: 30, h: 38, u: 18, dir: 'down' }, 104, 70); }
}
function intro(p) { state = 'intro'; page = p; $('intro').hidden = false; vignette(p); $('ih').textContent = INTRO[p][0]; $('it').textContent = INTRO[p][1]; $('ik').textContent = p === INTRO.length - 1 ? 'Partir explorer' : 'Suite'; $('is').style.visibility = p === INTRO.length - 1 ? 'hidden' : ''; }
const partir = () => { $('intro').hidden = true; sv.go = 1; M.started = true; save(); C.S.perf(); M.enter(); };
$('ik').onclick = () => { if (page < INTRO.length - 1) { C.S.tap(); intro(page + 1); } else partir(); }; $('is').onclick = partir;
const M = window.Monde = {
  started: !!sv.go,
  idle() { state = 'title'; $('w').hidden = false; $('hud').hidden = $('mm').hidden = $('intro').hidden = $('act').hidden = $('zn').hidden = $('dlg').hidden = true; talk = null; joyEnd(); zone = ''; view(); },
  enter() { if (!sv.go) return intro(0); state = 'walk'; $('mm').hidden = false; $('w').hidden = false; $('hud').hidden = false; $('ng').textContent = 'Recommencer l’aventure'; sure = 0; hudUp(); view(); },
  // accès de test
  get s() { return { state, x: me().x, z: me().z, zone, near: near && near.v, wins: wins(), anis: sv.anis.length, calls: R3.info.render.calls, tris: R3.info.render.triangles }; },
  go(x, z) { party.forEach((a, i) => { a.x = x - i; a.z = z; }); trail = []; mood.cam = 0; mood.ok = 0; }, step, draw: () => post.draw(), use, next, inp, dist, sv: () => sv
};

function init() {
  R3 = new T3.WebGLRenderer({ canvas: $('w'), antialias: false, powerPreference: 'high-performance' }); R3.shadowMap.enabled = true; R3.shadowMap.type = T3.PCFShadowMap; R3.info.autoReset = true;
  scene = new T3.Scene(); scene.background = new T3.Color(0x7a4a6e); scene.fog = new T3.Fog(0x7a4a6e, 30, 80); cam = new T3.PerspectiveCamera(28, 1, 1, 140);
  hemi = new T3.HemisphereLight(0xffffff, 0x888888, .6); scene.add(hemi); sun = new T3.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 50 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
  for (let i = 0; i < 3; i++) { const l = new T3.PointLight(0xffa850, 1, 7.5, 1.6); scene.add(l); lamps.push(l); } const v = new T3.PointLight(0x80a0ff, .8, 9, 1.4); v.position.set(0, 1.3, .8); scene.add(v);
  const grain = tex(canvas(32, 32, x => { for (let i = 0; i < 1024; i++) { const c = 214 + (nt[i] * 41 | 0); x.fillStyle = `rgb(${c},${c},${c})`; x.fillRect(i % 32, i >> 5, 1, 1); } }), 1);
  MAT = new T3.MeshLambertMaterial({ vertexColors: true, map: grain }); GLOW = new T3.MeshBasicMaterial({ vertexColors: true });
  const g = new T3.PlaneGeometry(TW, TW, 150, 150); g.rotateX(-Math.PI / 2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, alt(a.getX(i), a.getZ(i))); g.computeVertexNormals(); const f = new T3.Mesh(g, (([m, e]) => new T3.MeshLambertMaterial({ map: m, emissive: 0xffffff, emissiveMap: e, emissiveIntensity: .85 }))(groundTex())); f.receiveShadow = true; scene.add(f);
  props(); bassin(); people(); air(); post = mkPost(); party[1].x = party[0].x - 1.2; hudUp(); resize(); let rz = 0; const later = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => requestAnimationFrame(resize)); }; addEventListener('resize', later); addEventListener('orientationchange', () => { later(); setTimeout(later, 380); }); requestAnimationFrame(frame);
}
$('w').addEventListener('webglcontextlost', e => { e.preventDefault(); });
$('w').addEventListener('webglcontextrestored', () => resize());
setTimeout(() => { try { init(); C.world(1); } catch (e) { console.error(e); delete window.Monde; C.world(-1); } }, 30);
})();
