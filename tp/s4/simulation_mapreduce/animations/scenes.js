// Animations du notebook « Simuler MapReduce pas à pas » (lues par le lecteur des notebooks).
// Chaque scène est une fonction pure de t (secondes) qui renvoie le SVG : pas d'animation CSS.
// rendre.py appelle window.__seek(nom, t) image par image.
const W = 960, H = 480;
const C = {
  encre: '#1f2937', doux: '#6b7280', trait: '#cbd5e1', boite: '#f8fafc', fond: '#ffffff',
  rouge: '#dc2626', rougeFond: '#fef2f2', rm: '#0f766e', am: '#7c3aed', client: '#334155', hdfs: '#1d4ed8',
  blocs: ['#2563eb', '#16a34a', '#ea580c', '#9333ea'],
  part: ['#0891b2', '#db2777'],
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const prog = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
const lerp = (a, b, p) => a + (b - a) * p;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function R(x, y, w, h, o = {}) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 6}" fill="${o.fill ?? 'none'}"`
    + ` stroke="${o.stroke ?? 'none'}" stroke-width="${o.sw ?? 1.5}" opacity="${o.op ?? 1}"`
    + (o.dash ? ` stroke-dasharray="${o.dash}"` : '') + '/>';
}
function T(x, y, s, o = {}) {
  const famille = o.mono ? 'Consolas, monospace' : 'Segoe UI, Arial, sans-serif';
  return `<text style="white-space:pre" x="${x}" y="${y}" font-size="${o.size ?? 14}" fill="${o.fill ?? C.encre}" font-weight="${o.weight ?? 400}"`
    + ` text-anchor="${o.anchor ?? 'start'}" opacity="${o.op ?? 1}" font-family="${famille}">${esc(s)}</text>`;
}
function L(x1, y1, x2, y2, o = {}) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.color ?? C.trait}" stroke-width="${o.sw ?? 1.5}"`
    + ` opacity="${o.op ?? 1}"` + (o.dash ? ` stroke-dasharray="${o.dash}"` : '') + '/>';
}
// Flèche qui se dessine de (x1,y1) vers (x2,y2) selon p (0 → 1).
function F(x1, y1, x2, y2, p, o = {}) {
  if (p <= 0) return '';
  const x = lerp(x1, x2, p), y = lerp(y1, y2, p), a = Math.atan2(y2 - y1, x2 - x1), c = o.color ?? C.encre, k = 9;
  return L(x1, y1, x, y, { color: c, sw: o.sw ?? 2, op: o.op, dash: o.dash })
    + `<path d="M${x},${y} L${x - k * Math.cos(a - .45)},${y - k * Math.sin(a - .45)} L${x - k * Math.cos(a + .45)},${y - k * Math.sin(a + .45)} Z" fill="${c}" opacity="${o.op ?? 1}"/>`;
}
function titre(s) { return T(24, 34, s, { size: 21, weight: 700 }); }
// Légende du bas : la dernière étape commencée, en fondu.
function legende(t, etapes) {
  window.__etapes = etapes;
  let choix = null;
  for (const e of etapes) if (t >= e[0]) choix = e;
  let s = R(0, H - 48, W, 48, { rx: 0, fill: '#f1f5f9' });
  if (choix) s += T(24, H - 18, choix[1], { size: 16, op: prog(t, choix[0], choix[0] + .4) });
  return s;
}
function bandeau(s, op = 1, y = 48) {
  return R(24, y, W - 48, 32, { fill: C.rougeFond, stroke: C.rouge, sw: 2, op })
    + T(W / 2, y + 22, s, { size: 15, weight: 700, fill: C.rouge, anchor: 'middle', op });
}
function puce(x, y, s, couleur, o = {}) {
  const w = o.w ?? (s.length * 7.6 + 16), h = o.h ?? 22;
  return R(x, y, w, h, { fill: o.fond ?? '#ffffff', stroke: couleur, sw: 1.6, rx: 5, op: o.op })
    + T(x + w / 2, y + h / 2 + 5, s, { size: o.size ?? 13, mono: true, anchor: 'middle', fill: o.texte ?? C.encre, op: o.op });
}
function machine(x, y, w, h, nom, sous, o = {}) {
  return R(x, y, w, h, { fill: C.boite, stroke: o.stroke ?? '#94a3b8', sw: o.sw ?? 1.5, rx: 10 })
    + T(x + 12, y + 22, nom, { size: 15, weight: 700 })
    + (sous ? T(x + 12, y + 40, sous, { size: 12, fill: C.doux }) : '');
}
const pos = (a, b, p) => [lerp(a[0], b[0], ease(p)), lerp(a[1], b[1], ease(p))];

// Données de l'exemple guidé (événements par type)
const BLOCS = [
  ['view', 'view', 'view', 'view', 'view'],
  ['cart', 'view', 'cart', 'purchase', 'view'],
  ['view', 'purchase', 'cart', 'cart', 'view'],
  ['purchase', 'purchase', 'view', 'view', 'cart'],
];
const LIGNES = [
  'l. 1  view      samsung', 'l. 2  view      lg', 'l. 3  view      apple', 'l. 4  view      lenovo', 'l. 5  view      bosch',
  'l. 6  cart      samsung', 'l. 7  view      apple', 'l. 8  cart      lg', 'l. 9  purchase  samsung', 'l.10  view      (sans marque)',
  'l.11  view      xiaomi', 'l.12  purchase  lg', 'l.13  cart      (sans marque)', 'l.14  cart      xiaomi', 'l.15  view      apple',
  'l.16  purchase  (sans marque)', 'l.17  purchase  xiaomi', 'l.18  view      apple', 'l.19  view      xiaomi', 'l.20  cart      apple',
];
const partDe = cle => cle === 'view' ? 0 : 1;   // hash(clé) mod 2, comme dans la simulation

const SCENES = {};

// 1. Découpe en blocs ---------------------------------------------------------
SCENES['01_blocs'] = { duree: 10, draw(t) {
  let s = titre('HDFS découpe le fichier en blocs');
  const x0 = 40, y0 = 64, hl = 16.5, wl = 250;
  s += T(x0, y0 - 6, 'qissaria_20.csv', { size: 13, weight: 700, op: prog(t, 0, .5) });
  for (let i = 0; i < 20; i++) {
    const b = Math.floor(i / 5), k = i % 5;
    const pa = prog(t, .1 + i * .05, .5 + i * .05);
    const pm = ease(prog(t, 4 + b * .5, 5.6 + b * .5));
    const xa = x0, ya = y0 + i * hl + b * 2;
    const xb = 330 + (b % 2) * 300, yb = 92 + Math.floor(b / 2) * 160 + 24 + k * hl;
    const x = lerp(xa, xb, pm), y = lerp(ya, yb, pm);
    const couleur = pm > 0 || t > 3 ? C.blocs[b] : '#94a3b8';
    s += R(x, y, wl, hl - 2, { fill: '#ffffff', stroke: couleur, sw: 1, rx: 2, op: pa });
    s += T(x + 6, y + 11.5, LIGNES[i], { size: 10.5, mono: true, op: pa });
  }
  for (let c = 1; c < 4; c++) {           // coups de ciseaux
    const p = prog(t, 1.8 + c * .4, 2.3 + c * .4), y = y0 + c * 5 * hl + (c - 1) * 2 - 1.5;
    s += L(x0 - 14, y, lerp(x0 - 14, x0 + wl + 14, p), y, { color: C.rouge, sw: 2.5, dash: '6 4', op: 1 - prog(t, 4, 4.6) });
  }
  for (let b = 0; b < 4; b++) {
    const op = prog(t, 5.6 + b * .5, 6.2 + b * .5), x = 330 + (b % 2) * 300, y = 92 + Math.floor(b / 2) * 160;
    s += R(x - 10, y - 4, wl + 20, 5 * hl + 36, { stroke: C.blocs[b], sw: 2.5, rx: 8, op });
    s += T(x, y + 14, `bloc ${b + 1} · lignes ${b * 5 + 1} à ${b * 5 + 5}`, { size: 14, weight: 700, fill: C.blocs[b], op });
  }
  s += legende(t, [[0, 'Un fichier de 20 lignes, une ligne par événement.'],
    [1.8, 'HDFS le coupe en blocs de taille fixe : ici 5 lignes (dans le vrai HDFS, 128 Mo).'],
    [5.5, '4 blocs : chacun sera traité par sa propre tâche map.']]);
  return s;
}};

// 2. Placement des copies ----------------------------------------------------
SCENES['02_placement'] = { duree: 12, draw(t) {
  let s = titre('HDFS copie chaque bloc sur 3 machines');
  const mx = i => 24 + i * 232, my = 240, mw = 212, mh = 160;
  for (let b = 0; b < 4; b++) s += puce(150 + b * 180, 66, `bloc ${b + 1}`, C.blocs[b], { w: 90, h: 30, size: 14, texte: C.blocs[b] });
  for (let m = 0; m < 4; m++) {
    const actif = t > 8.2;
    s += machine(mx(m), my, mw, mh, `machine-${m + 1}`, 'DataNode + NodeManager',
      { stroke: actif ? C.blocs[m] : '#94a3b8', sw: actif ? 2.5 : 1.5 });
  }
  // copies : bloc b → machines b, b+1, b+2 ; emplacement = ordre d'arrivée sur la machine
  const places = [0, 0, 0, 0];
  const envois = [];
  for (let b = 0; b < 4; b++) for (let k = 0; k < 3; k++) {
    const m = (b + k) % 4; envois.push({ b, m, k, slot: places[m]++ });
  }
  envois.forEach((e, i) => {
    const d = 1 + e.b * 1.6 + e.k * .35, p = prog(t, d, d + 1.1);
    if (p <= 0) return;
    const depart = [150 + e.b * 180 + 22, 70], arrivee = [mx(e.m) + 14 + e.slot * 66, my + 96];
    const [x, y] = pos(depart, arrivee, p);
    const ici = t > 8.2 && e.b === e.m;
    s += puce(x, y, `B${e.b + 1}`, C.blocs[e.b], { w: 56, h: 30, size: 14, fond: ici ? '#fee2e2' : '#ffffff', texte: C.blocs[e.b] });
    if (ici) s += R(x - 3, y - 3, 62, 36, { stroke: C.rouge, sw: 2.5, rx: 7, op: prog(t, 8.2, 8.7) });
  });
  for (let m = 0; m < 4; m++) {
    const op = prog(t, 8.6, 9.2);
    s += T(mx(m) + mw / 2, my + 150, `map du bloc ${m + 1} ici`, { size: 13, weight: 700, fill: C.rouge, anchor: 'middle', op });
  }
  s += legende(t, [[0, 'Les 4 blocs vont être copiés sur les 4 machines du cluster.'],
    [1, 'Réplication 3 : chaque bloc est écrit sur 3 machines différentes.'],
    [8.2, 'Le calcul va vers les données : la tâche map d’un bloc tourne sur une machine qui l’a.']]);
  return s;
}};

// 3. YARN : qui demande quoi à qui -----------------------------------------
SCENES['03_yarn'] = { duree: 20, draw(t) {
  let s = titre('YARN lance le job : client, ResourceManager, ApplicationMaster, NodeManagers');
  const cl = [24, 70, 150, 64], rm = [400, 64, 220, 70];
  const nm = i => [24 + i * 232, 262, 212, 152];
  s += R(...cl, { fill: '#f1f5f9', stroke: C.client, sw: 2, rx: 10 }) + T(cl[0] + 75, cl[1] + 28, 'Client', { size: 16, weight: 700, anchor: 'middle' })
    + T(cl[0] + 75, cl[1] + 48, 'mapred streaming …', { size: 11, mono: true, anchor: 'middle', fill: C.doux });
  s += R(...rm, { fill: '#f0fdfa', stroke: C.rm, sw: 2, rx: 10 }) + T(rm[0] + 110, rm[1] + 30, 'ResourceManager', { size: 16, weight: 700, anchor: 'middle', fill: C.rm })
    + T(rm[0] + 110, rm[1] + 50, 'un par cluster · accorde les conteneurs', { size: 11, anchor: 'middle', fill: C.doux });
  for (let i = 0; i < 4; i++) {
    const [x, y, w, h] = nm(i);
    s += machine(x, y, w, h, `machine-${i + 1}`, 'NodeManager');
  }
  const bulle = (x, y, txt, op, couleur) => {
    const w = txt.length * 6.9 + 20;
    return R(x, y, w, 24, { fill: '#ffffff', stroke: couleur, sw: 1.5, rx: 12, op }) + T(x + w / 2, y + 16.5, txt, { size: 12, anchor: 'middle', fill: couleur, op });
  };
  // 1. client → RM
  s += F(174, 102, 398, 99, prog(t, .5, 1.6), { color: C.client, op: 1 - prog(t, 4, 4.4) });
  s += bulle(184, 128, 'job : mapper.py, reducer.py, entrée = 4 blocs', prog(t, 1, 1.5) * (1 - prog(t, 4, 4.4)), C.client);
  // 2. RM → NM machine-4 : conteneur AM
  const am = [nm(3)[0] + 12, nm(3)[1] + 50, 188, 30];
  s += F(560, 136, am[0] + 120, am[1] - 2, prog(t, 3, 4), { color: C.rm, op: 1 - prog(t, 6, 6.4) });
  s += bulle(570, 172, 'démarre un conteneur pour l’ApplicationMaster', prog(t, 3.3, 3.8) * (1 - prog(t, 6, 6.4)), C.rm);
  const opAm = prog(t, 4, 4.6);
  s += R(...am, { fill: '#f5f3ff', stroke: C.am, sw: 2, rx: 6, op: opAm }) + T(am[0] + 94, am[1] + 20, 'ApplicationMaster', { size: 13, weight: 700, anchor: 'middle', fill: C.am, op: opAm });
  // 3. AM → RM : demande ; 4. RM → AM : accord
  s += F(am[0] + 40, am[1] - 2, 600, 136, prog(t, 6, 7), { color: C.am, op: 1 - prog(t, 9, 9.4) });
  s += bulle(440, 196, '4 conteneurs map près des blocs 1, 2, 3, 4 + 2 reduce', prog(t, 6.3, 6.8) * (1 - prog(t, 9, 9.4)), C.am);
  s += F(620, 120, am[0] + 150, am[1] - 2, prog(t, 9, 10), { color: C.rm, dash: '7 4', op: 1 - prog(t, 12, 12.4) });
  s += bulle(560, 196, 'accordé : map i sur machine-i, reduce sur 2 et 3', prog(t, 9.3, 9.8) * (1 - prog(t, 12, 12.4)), C.rm);
  // 5. AM → NodeManagers : conteneurs map
  for (let i = 0; i < 4; i++) {
    const [x, y] = nm(i), d = 12 + i * .45;
    if (i < 3) s += F(am[0], am[1] + 15, x + 150, y + 96, prog(t, d, d + .8) * (1 - prog(t, 14.8, 15.2)), { color: C.am });
    const op = prog(t, d + .6, d + 1.1), c = [x + 12, y + 92, 120, 28];
    s += R(...c, { fill: '#ffffff', stroke: C.blocs[i], sw: 2, rx: 6, op }) + T(c[0] + 60, c[1] + 19, `map bloc ${i + 1}`, { size: 13, weight: 700, anchor: 'middle', fill: C.blocs[i], op });
  }
  // 6. conteneurs reduce
  for (let r = 0; r < 2; r++) {
    const [x, y] = nm(r + 1), op = prog(t, 15.5 + r * .5, 16.1 + r * .5), c = [x + 12, y + 122, 120, 24];
    s += R(...c, { fill: '#ffffff', stroke: C.part[r], sw: 2, rx: 6, op, dash: '5 3' }) + T(c[0] + 60, c[1] + 17, `reduce ${r}`, { size: 13, weight: 700, anchor: 'middle', fill: C.part[r], op });
  }
  s += legende(t, [[0, '1. Le client soumet le job au ResourceManager.'],
    [3, '2. Le RM réserve un conteneur ; le NodeManager de machine-4 y démarre l’ApplicationMaster.'],
    [6, '3. L’ApplicationMaster demande des conteneurs, de préférence là où sont les blocs.'],
    [9, '4. Le ResourceManager accorde des conteneurs sur des machines précises.'],
    [12, '5. L’AM demande à chaque NodeManager de lancer un conteneur : une tâche map par bloc.'],
    [15.5, '6. Les conteneurs reduce viendront ensuite chercher les sorties des maps.']]);
  return s;
}};

// 4. Map est appelée une fois par ligne -----------------------------------
SCENES['04_map_ligne'] = { duree: 15, draw(t) {
  let s = titre('Dans le conteneur map de machine-2 : un appel de map par ligne');
  s += bandeau('map est appelée UNE FOIS PAR LIGNE : 5 lignes dans le bloc → 5 appels', prog(t, .5, 1));
  s += R(24, 92, W - 48, 330, { stroke: C.blocs[1], sw: 2, rx: 12, fill: '#fbfdfb' });
  s += T(40, 116, 'conteneur · tâche map du bloc 2 · machine-2', { size: 14, weight: 700, fill: C.blocs[1] });
  s += T(48, 146, 'bloc 2 (lignes du disque local)', { size: 13, fill: C.doux });
  s += T(700, 146, 'paires émises (en mémoire)', { size: 13, fill: C.doux });
  const fx = 400, fy = 210, fw = 200, fh = 90;
  let compteur = 0;
  const debut = k => 1.4 + k * 2.4;
  for (let k = 0; k < 5; k++) {
    const d = debut(k), pIn = prog(t, d, d + .8), pOut = prog(t, d + 1.2, d + 2);
    if (t >= d + .8) compteur = k + 1;
    const depart = [48, 160 + k * 34], milieu = [fx + 20, fy + 34];
    if (pIn < 1) {
      const [x, y] = pos(depart, milieu, pIn);
      s += puce(x, y, LIGNES[5 + k], C.blocs[1], { w: 250, op: 1 - prog(t, d + .7, d + .85) });
    }
    if (pOut > 0) {
      const cle = BLOCS[1][k], [x, y] = pos([fx + 60, fy + 34], [700, 160 + k * 34], pOut);
      s += puce(x, y, `('${cle}', 1)`, C.part[partDe(cle)], { w: 150 });
    }
  }
  const actif = [0, 1, 2, 3, 4].some(k => t >= debut(k) + .6 && t < debut(k) + 1.4);
  s += R(fx, fy, fw, fh, { fill: actif ? '#fee2e2' : '#ffffff', stroke: actif ? C.rouge : C.encre, sw: actif ? 3 : 2, rx: 10 });
  s += T(fx + fw / 2, fy + 40, 'map(ligne)', { size: 20, mono: true, weight: 700, anchor: 'middle' });
  s += T(fx + fw / 2, fy + 66, 'votre fonction', { size: 12, anchor: 'middle', fill: C.doux });
  if (compteur > 0) s += T(fx + fw / 2, fy + fh + 30, `appel n° ${compteur} : UNE ligne`, { size: 16, weight: 700, anchor: 'middle', fill: C.rouge });
  s += legende(t, [[0, 'Le framework lit le bloc sur le disque de la machine.'],
    [1.4, 'Il passe les lignes à map une par une ; map ne voit jamais le bloc entier.'],
    [12.4, '5 lignes → 5 appels → 5 paires en mémoire, prêtes à être partitionnées.']]);
  return s;
}};

// 5. Partitionnement côté map ------------------------------------------------
SCENES['05_partitions'] = { duree: 14, draw(t) {
  let s = titre('Fin de la tâche map : partitionner, trier, écrire sur le disque local');
  s += R(24, 52, W - 48, 370, { stroke: C.blocs[1], sw: 2, rx: 12, fill: '#fbfdfb' });
  s += T(40, 76, 'machine-2 · tâche map du bloc 2', { size: 14, weight: 700, fill: C.blocs[1] });
  s += T(48, 104, 'paires en mémoire', { size: 13, fill: C.doux });
  const gx = 300, gy = 170;
  s += R(gx, gy, 190, 70, { fill: '#ffffff', stroke: C.encre, sw: 2, rx: 10 });
  s += T(gx + 95, gy + 30, 'partition =', { size: 14, anchor: 'middle' });
  s += T(gx + 95, gy + 52, 'hash(clé) mod 2', { size: 15, mono: true, weight: 700, anchor: 'middle' });
  const px = 580;
  for (let r = 0; r < 2; r++) {
    const y = 104 + r * 150;
    s += R(px, y, 300, 120, { stroke: C.part[r], sw: 2, rx: 8, fill: '#ffffff' });
    s += T(px + 12, y + 20, `partition ${r} → pour le reducer ${r}`, { size: 14, weight: 700, fill: C.part[r] });
  }
  // ordre final dans chaque partition (trié par clé)
  const cles = BLOCS[1];                                   // cart, view, cart, purchase, view
  const triees = [[1, 4], [0, 2, 3]];                     // indices : p0 = view, view ; p1 = cart, cart, purchase
  const arrivee = [[], []];
  for (let k = 0; k < 5; k++) arrivee[partDe(cles[k])].push(k);
  for (let k = 0; k < 5; k++) {
    const cle = cles[k], r = partDe(cle), d = 1 + k * 1.1;
    const p1 = prog(t, d, d + .5), p2 = prog(t, d + .5, d + 1);
    const rangArrivee = arrivee[r].indexOf(k), rangTri = triees[r].indexOf(k);
    const pTri = prog(t, 7.2, 8.6);
    const yPart = y => 104 + r * 150 + 34 + y * 27;
    const xPart = px + 14;
    let x, y;
    if (p1 < 1) { [x, y] = pos([48, 114 + k * 34], [gx + 20, gy + 24], p1); }
    else { [x, y] = pos([gx + 20, gy + 24], [xPart, yPart(rangArrivee)], p2); y = lerp(y, yPart(rangTri), ease(pTri)); }
    const fondu = 1 - prog(t, 10.2, 10.7);
    s += puce(x, y, `('${cle}', 1)`, C.part[r], { w: 150, op: fondu });
    if (p1 >= 1 && p2 < 1) s += T(gx + 95, gy + 98, `hash('${cle}') mod 2 = ${r}`, { size: 14, mono: true, anchor: 'middle', fill: C.part[r], weight: 700 });
  }
  // fichier sur le disque local
  const op = prog(t, 10.3, 11);
  const fx = 250, fy = 290;
  s += R(fx, fy, 320, 116, { fill: '#ffffff', stroke: C.encre, sw: 2, rx: 8, op });
  s += T(fx + 12, fy + 20, 'disque LOCAL de machine-2 (pas HDFS)', { size: 13, weight: 700, op });
  s += R(fx + 12, fy + 32, 296, 22, { fill: '#ecfeff', stroke: C.part[0], op, rx: 3 }) + T(fx + 20, fy + 48, 'partition 0 : view 1, view 1', { size: 12, mono: true, op });
  s += R(fx + 12, fy + 58, 296, 22, { fill: '#fdf2f8', stroke: C.part[1], op, rx: 3 }) + T(fx + 20, fy + 74, 'partition 1 : cart 1, cart 1, purchase 1', { size: 12, mono: true, op });
  s += T(fx + 12, fy + 102, 'index : où commence chaque partition', { size: 12, fill: C.doux, op });
  s += legende(t, [[0, 'Toutes les lignes du bloc ont été traitées : 5 paires attendent en mémoire.'],
    [1, 'Chaque paire reçoit un numéro de partition : hash(clé) mod nombre de reducers.'],
    [7.2, 'Dans chaque partition, les paires sont triées par clé.'],
    [10.3, 'Un seul fichier sur le disque local : les partitions à la suite, plus un index.']]);
  return s;
}};

// 6. Shuffle : chaque reducer télécharge sa partition -------------------
SCENES['06_shuffle'] = { duree: 15, draw(t) {
  let s = titre('Shuffle : chaque reducer télécharge SA partition sur chaque machine');
  const comptes = [[5, 0], [2, 3], [2, 3], [2, 3]];   // paires par partition, machines 1 à 4
  const ordre = [1, 3, 0, 2];                           // fin des maps : bloc 2, 4, 1, 3
  const mx = i => 24 + i * 232, my = 56, mw = 212;
  for (let m = 0; m < 4; m++) {
    s += machine(mx(m), my, mw, 112, `machine-${m + 1}`, 'NodeManager · sortie du map');
    for (let r = 0; r < 2; r++) {
      const x = mx(m) + 12 + r * 98, y = my + 54;
      s += R(x, y, 90, 44, { fill: r ? '#fdf2f8' : '#ecfeff', stroke: C.part[r], rx: 5 });
      s += T(x + 45, y + 18, `partition ${r}`, { size: 12, weight: 700, anchor: 'middle', fill: C.part[r] });
      s += T(x + 45, y + 35, `${comptes[m][r]} paire(s)`, { size: 12, anchor: 'middle' });
    }
  }
  const rx = r => 120 + r * 420, ry = 300, rw = 300;
  for (let r = 0; r < 2; r++) {
    s += R(rx(r), ry, rw, 116, { fill: '#ffffff', stroke: C.part[r], sw: 2.5, rx: 10 });
    s += T(rx(r) + 12, ry + 22, `reducer ${r} · conteneur sur machine-${r + 2}`, { size: 14, weight: 700, fill: C.part[r] });
  }
  const rangs = [0, 0];
  ordre.forEach((m, i) => {
    const d = 1.2 + i * 2.3;
    s += T(mx(m) + mw - 12, my + 22, `fini n° ${i + 1}`, { size: 12, weight: 700, anchor: 'end', fill: C.rouge, op: prog(t, d - .4, d) });
    for (let r = 0; r < 2; r++) {
      if (!comptes[m][r]) continue;
      const p = prog(t, d, d + 1.4), place = rangs[r]++;
      const depart = [mx(m) + 12 + r * 98 + 20, my + 100], arrivee = [rx(r) + 14 + place * 70, ry + 44];
      if (p > 0 && p < 1) {
        s += L(depart[0] + 25, depart[1], arrivee[0] + 30, arrivee[1], { color: C.part[r], dash: '4 4', op: .7 });
        const [x, y] = pos(depart, arrivee, p);
        s += puce(x, y, `${comptes[m][r]} × p${r}`, C.part[r], { w: 62, size: 12, fond: r ? '#fdf2f8' : '#ecfeff' });
        s += T(x + 31, y - 6, m === r + 1 ? 'sur place' : 'HTTP', { size: 10, anchor: 'middle', fill: C.doux });
      }
      if (p >= 1) s += puce(arrivee[0], arrivee[1], `m${m + 1}: ${comptes[m][r]}`, C.part[r], { w: 62, size: 12, fond: r ? '#fdf2f8' : '#ecfeff' });
    }
  });
  const op = prog(t, 11.2, 11.8);
  s += T(rx(0) + 12, ry + 96, 'morceaux reçus, chacun déjà trié', { size: 13, fill: C.doux, op });
  s += T(rx(1) + 12, ry + 96, 'morceaux reçus, chacun déjà trié', { size: 13, fill: C.doux, op });
  s += legende(t, [[0, 'Chaque machine garde sa sortie de map, coupée en partition 0 et partition 1.'],
    [1.2, 'Le reducer r demande la partition r au NodeManager de chaque machine (HTTP).'],
    [5.8, 'Les morceaux arrivent dans l’ordre où les maps finissent, pas dans l’ordre du fichier.'],
    [11.2, 'Toutes les paires d’une même clé sont maintenant chez le même reducer.']]);
  return s;
}};

// 7. Fusion, regroupement, un appel de reduce par clé ----------------------
SCENES['07_reduce'] = { duree: 17, draw(t) {
  let s = titre('Reducer 1 : fusionner, regrouper, appeler reduce une fois par clé');
  s += bandeau('reduce est appelée UNE FOIS PAR CLÉ, après la réunion des partitions de TOUS les maps', prog(t, 8, 8.5));
  const morceaux = [['cart', 'cart', 'purchase'], ['cart', 'purchase', 'purchase'], ['cart', 'cart', 'purchase']];
  const sources = ['de machine-2', 'de machine-4', 'de machine-3'];
  // position finale dans le flot trié : 5 cart puis 4 purchase
  const items = []; let nc = 0, np = 0;
  morceaux.forEach((mo, i) => mo.forEach((cle, k) => items.push({ i, k, cle, rang: cle === 'cart' ? nc++ : 5 + np++ })));
  const fx = 300, fy = 96, ph = 28;
  morceaux.forEach((mo, i) => s += T(40, 106 + i * 110, sources[i], { size: 13, fill: C.doux, op: 1 - prog(t, 4.6, 5) }));
  items.forEach(it => {
    const pm = prog(t, 1 + it.rang * .3, 1.8 + it.rang * .3);
    const depart = [40, 114 + it.i * 110 + it.k * 26], arrivee = [fx, fy + it.rang * ph];
    const [x, y] = pos(depart, arrivee, pm);
    const consomme = it.cle === 'cart' ? prog(t, 9.2, 9.6) : prog(t, 11.6, 12);
    s += puce(x, y, `${it.cle}  1`, C.part[1], { w: 120, op: 1 - .65 * consomme, fond: '#fdf2f8' });
  });
  // regroupement
  const opg = prog(t, 5.4, 6.2);
  s += L(fx + 132, fy + 4, fx + 132, fy + 5 * ph - 8, { color: C.encre, sw: 2.5, op: opg });
  s += L(fx + 132, fy + 5 * ph + 4, fx + 132, fy + 9 * ph - 8, { color: C.encre, sw: 2.5, op: opg });
  s += T(fx + 142, fy + 2.5 * ph + 4, "'cart' → [1, 1, 1, 1, 1]", { size: 13, mono: true, op: opg });
  s += T(fx + 142, fy + 7 * ph + 4, "'purchase' → [1, 1, 1, 1]", { size: 13, mono: true, op: opg });
  // fonction reduce
  const rx = 650, ry = 150;
  const actif = (t > 9.2 && t < 10.6) || (t > 11.6 && t < 13);
  s += R(rx, ry, 230, 80, { fill: actif ? '#fee2e2' : '#ffffff', stroke: actif ? C.rouge : C.encre, sw: actif ? 3 : 2, rx: 10, op: prog(t, 8, 8.5) });
  s += T(rx + 115, ry + 36, 'reduce(clé, valeurs)', { size: 16, mono: true, weight: 700, anchor: 'middle', op: prog(t, 8, 8.5) });
  s += T(rx + 115, ry + 60, 'votre fonction', { size: 12, anchor: 'middle', fill: C.doux, op: prog(t, 8, 8.5) });
  const n = t > 11.6 ? 2 : t > 9.2 ? 1 : 0;
  if (n) s += T(rx + 115, ry + 106, `appel n° ${n} : la clé ${n === 1 ? "'cart'" : "'purchase'"}`, { size: 15, weight: 700, anchor: 'middle', fill: C.rouge });
  // sortie HDFS
  const opf = prog(t, 13.4, 14);
  s += R(rx, 300, 230, 96, { fill: '#eff6ff', stroke: C.hdfs, sw: 2, rx: 8, op: opf });
  s += T(rx + 12, 322, 'HDFS · part-r-00001', { size: 14, weight: 700, fill: C.hdfs, op: opf });
  s += T(rx + 14, 348, 'cart       5', { size: 14, mono: true, op: prog(t, 10.4, 10.8) * opf + (t > 14 ? 0 : 0) });
  s += T(rx + 14, 372, 'purchase   4', { size: 14, mono: true, op: prog(t, 12.8, 13.2) * opf });
  s += puce(rx + 60, 252, "('cart', 5)", C.part[1], { w: 120, op: prog(t, 10, 10.4) * (1 - prog(t, 13.4, 13.8)) });
  s += puce(rx + 60, 252, "('purchase', 4)", C.part[1], { w: 150, op: prog(t, 12.4, 12.8) * (1 - prog(t, 13.4, 13.8)) });
  s += legende(t, [[0, 'Le reducer 1 a reçu 3 morceaux de la partition 1, chacun trié.'],
    [1, 'Fusion : les morceaux triés deviennent un seul flot trié par clé.'],
    [5.4, 'Regroupement : toutes les valeurs d’une clé, venues de toutes les machines.'],
    [8.6, '2 clés dans la partition → 2 appels de reduce.'],
    [13.4, 'Le reducer 1 écrit part-r-00001 dans HDFS ; le reducer 0 écrit part-r-00000 (view 11).']]);
  return s;
}};

// 8. Combiner ---------------------------------------------------------------
SCENES['08_combiner'] = { duree: 12, draw(t) {
  let s = titre('Le combiner : un mini-reduce sur chaque machine, avant le réseau');
  s += machine(24, 56, 912, 170, 'machine-1 · tâche map du bloc 1', '');
  for (let k = 0; k < 5; k++) {
    const p = prog(t, 1.5 + k * .3, 2.6 + k * .3);
    const [x, y] = pos([48, 92 + k * 25], [420, 128], p);
    s += puce(x, y, "('view', 1)", C.part[0], { w: 120, op: 1 - prog(t, 2.5 + k * .3, 2.8 + k * .3) });
  }
  s += R(400, 110, 160, 60, { fill: '#ffffff', stroke: C.encre, sw: 2, rx: 10, op: prog(t, .6, 1) });
  s += T(480, 136, 'combiner', { size: 15, mono: true, weight: 700, anchor: 'middle', op: prog(t, .6, 1) });
  s += T(480, 156, '= reducer_somme', { size: 12, anchor: 'middle', fill: C.doux, op: prog(t, .6, 1) });
  s += puce(640, 128, "('view', 5)", C.part[0], { w: 120, op: prog(t, 4, 4.5) });
  s += T(640, 180, '1 paire à envoyer au lieu de 5', { size: 14, weight: 700, fill: C.rouge, op: prog(t, 4.4, 4.9) });
  const lignes = [['machine-1', '5 paires → 1'], ['machine-2', '5 paires → 3'], ['machine-3', '5 paires → 3'], ['machine-4', '5 paires → 3']];
  lignes.forEach((l, i) => {
    const op = prog(t, 5.6 + i * .5, 6.1 + i * .5);
    s += T(80, 268 + i * 28, l[0], { size: 15, weight: 700, op }) + T(220, 268 + i * 28, l[1], { size: 15, mono: true, op });
  });
  const op = prog(t, 8.4, 9);
  s += R(520, 250, 380, 100, { fill: C.rougeFond, stroke: C.rouge, sw: 2, rx: 10, op });
  s += T(710, 288, 'sur le réseau : 20 paires sans combiner', { size: 16, anchor: 'middle', op });
  s += T(710, 320, '10 paires avec', { size: 18, weight: 700, anchor: 'middle', fill: C.rouge, op });
  s += legende(t, [[0, 'Sans combiner, machine-1 enverrait cinq fois (’view’, 1).'],
    [1.5, 'Le combiner additionne sur place les paires d’une même clé.'],
    [5.6, 'Possible ici car une somme de sommes partielles donne la somme totale.']]);
  return s;
}};

// 9. Hadoop Streaming : stdin et stdout ---------------------------------------
SCENES['09_streaming'] = { duree: 19, draw(t) {
  let s = titre('Hadoop Streaming : vos scripts parlent à Hadoop par stdin et stdout');
  // Haut : mapper
  const yh = 60;
  s += R(24, yh, 250, 120, { fill: '#f1f5f9', stroke: C.encre, sw: 1.5, rx: 10 }) + T(40, yh + 24, 'Tâche map (Hadoop, Java)', { size: 14, weight: 700 })
    + T(40, yh + 46, 'lit le bloc dans HDFS', { size: 12, fill: C.doux }) + T(40, yh + 102, 'récupère « clé<TAB>valeur »', { size: 12, fill: C.doux });
  s += R(686, yh, 250, 120, { fill: '#ffffff', stroke: C.blocs[1], sw: 2, rx: 10 }) + T(702, yh + 24, 'python3 mapper.py', { size: 14, weight: 700, mono: true, fill: C.blocs[1] })
    + T(702, yh + 50, 'for ligne in sys.stdin:', { size: 12, mono: true }) + T(718, yh + 70, '...', { size: 12, mono: true }) + T(718, yh + 90, 'print(cle + "\\t" + val)', { size: 12, mono: true });
  s += L(274, yh + 40, 686, yh + 40, { color: C.encre, sw: 2 }) + T(480, yh + 20, 'stdin', { size: 13, weight: 700, anchor: 'middle' });
  s += L(274, yh + 96, 686, yh + 96, { color: C.encre, sw: 2 }) + T(480, yh + 126, 'stdout', { size: 13, weight: 700, anchor: 'middle' });
  const lignesM = ['08:09:12,cart,…', '08:10:48,view,…', '08:12:05,cart,…'];
  const sortiesM = ['cart\t1', 'view\t1', 'cart\t1'];
  for (let k = 0; k < 3; k++) {
    const d = 1 + k * 2, p = prog(t, d, d + 1), q = prog(t, d + 1.1, d + 2);
    if (p > 0 && p < 1) { const [x, y] = pos([280, yh + 28], [600, yh + 28], p); s += puce(x, y, lignesM[k], C.blocs[1], { w: 140, size: 11 }); }
    if (q > 0 && q < 1) { const [x, y] = pos([600, yh + 84], [280, yh + 84], q); s += puce(x, y, sortiesM[k].replace('\t', ' ⇥ '), C.part[sortiesM[k].startsWith('view') ? 0 : 1], { w: 100, size: 11 }); }
  }
  s += T(480, yh + 152, 'une ligne du bloc à la fois ; stdin se ferme à la fin du bloc', { size: 13, weight: 700, fill: C.rouge, anchor: 'middle', op: prog(t, 1, 1.5) });
  // Bas : reducer
  const yb = 250;
  s += R(24, yb, 250, 170, { fill: '#f1f5f9', stroke: C.encre, sw: 1.5, rx: 10 }) + T(40, yb + 24, 'Tâche reduce (Hadoop)', { size: 14, weight: 700 })
    + T(40, yb + 46, 'partitions fusionnées et triées', { size: 12, fill: C.doux });
  s += R(686, yb, 250, 170, { fill: '#ffffff', stroke: C.part[1], sw: 2, rx: 10 }) + T(702, yb + 24, 'python3 reducer.py', { size: 14, weight: 700, mono: true, fill: C.part[1] });
  s += L(274, yb + 40, 686, yb + 40, { color: C.encre, sw: 2 }) + T(480, yb + 20, 'stdin : une ligne par paire, triée, NON regroupée', { size: 12, weight: 700, anchor: 'middle' });
  const flot = ['cart', 'cart', 'cart', 'cart', 'cart', 'purchase', 'purchase', 'purchase', 'purchase'];
  let cle = '—', total = 0, change = -1;
  flot.forEach((c, k) => {
    const d = 8 + k * .9, p = prog(t, d, d + .7);
    if (p > 0 && p < 1) { const [x, y] = pos([280, yb + 28], [600, yb + 28], p); s += puce(x, y, `${c} ⇥ 1`, C.part[1], { w: 110, size: 11 }); }
    if (t >= d + .7) { if (c !== cle && cle !== '—') change = k; if (c !== cle) { cle = c; total = 0; } total += 1; }
  });
  s += T(702, yb + 56, `cle_courante = ${cle}`, { size: 12, mono: true, op: prog(t, 8, 8.4) });
  s += T(702, yb + 76, `total = ${total}`, { size: 12, mono: true, op: prog(t, 8, 8.4) });
  const flash = change >= 0 ? prog(t, 8 + change * .9 + .7, 8 + change * .9 + 1) : 0;
  s += T(702, yb + 108, 'la clé change !', { size: 13, weight: 700, fill: C.rouge, op: flash });
  s += T(702, yb + 128, 'print("cart\\t5")', { size: 12, mono: true, fill: C.rouge, op: flash });
  const fin = prog(t, 16.3, 16.7);
  s += T(702, yb + 152, 'fin de stdin : print("purchase\\t4")', { size: 11, mono: true, fill: C.rouge, op: fin });
  s += legende(t, [[0, 'Hadoop lance mapper.py comme un programme et lui écrit les lignes de son bloc sur stdin.'],
    [4, 'Chaque print de mapper.py est une paire : Hadoop coupe la ligne au TAB, clé puis valeur.'],
    [8, 'reducer.py lit les paires une par une, triées : c’est lui qui détecte le changement de clé.']]);
  return s;
}};

window.SCENES = SCENES;
window.__seek = (nom, t) => { document.getElementById('scene').innerHTML = SCENES[nom].draw(t); };
window.__duree = nom => SCENES[nom].duree;
