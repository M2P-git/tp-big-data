// Animations du notebook « Simuler YARN pas à pas » (lues par le lecteur des notebooks).
// Chaque scène est une fonction pure de t (secondes) qui renvoie le SVG : pas d'animation CSS.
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

// ---- Le cluster YARN de la simulation : 4 machines, un NodeManager de 3072 Mo et 2 vcores chacune
const MX = i => 24 + i * 234, MW = 216;                 // abscisse et largeur de la machine i
const BLOCS = [[0, 1, 2], [1, 2, 3], [2, 3, 0], [3, 0, 1]];   // B1..B4 : machines qui ont une copie
const AMC = '#7c3aed', MAPC = '#2563eb', REDC = '#db2777', APP2 = '#ea580c';
// Barre de mémoire d'un NodeManager : segments [[Mo, couleur, texte], …] sur 3072 Mo
function memoire(x, y, w, segments, o = {}) {
  let s = R(x, y, w, 30, { fill: '#ffffff', stroke: '#94a3b8', rx: 4 }), cx = x;
  for (const [mo, couleur, txt, op] of segments) {
    const lw = w * mo / 3072;
    s += R(cx + 1, y + 1, lw - 2, 28, { fill: couleur, rx: 3, op: (op ?? 1) * .9 });
    if (txt) s += T(cx + lw / 2, y + 19, txt, { size: 11, anchor: 'middle', fill: '#ffffff', weight: 700, op: op ?? 1 });
    cx += lw;
  }
  if (o.legende !== false) s += T(x + w, y + 46, o.texte ?? '3072 Mo · 2 vcores', { size: 11, anchor: 'end', fill: C.doux });
  return s;
}
function nm(i, y, h, o = {}) {
  return machine(MX(i), y, MW, h, `machine-${i + 1}`, o.sous ?? 'NodeManager + DataNode', o);
}
function rm(x, y, o = {}) {
  return R(x, y, 240, 58, { fill: '#f0fdfa', stroke: C.rm, sw: 2.5, rx: 10 })
    + T(x + 120, y + 25, 'ResourceManager', { size: 16, weight: 700, anchor: 'middle', fill: C.rm })
    + T(x + 120, y + 45, o.sous ?? 'un seul, connaît toute la place libre', { size: 11.5, anchor: 'middle', fill: C.doux });
}
// Petit point qui va de a vers b, répété toutes les `periode` secondes : un battement de cœur.
function battement(a, b, t, debut, fin, couleur, periode = 1.5) {
  if (t < debut || t > fin) return '';
  const p = ((t - debut) % periode) / periode, [x, y] = pos(a, b, p);
  return `<circle cx="${x}" cy="${y}" r="5" fill="${couleur}" opacity="${1 - p * .5}"/>`;
}

const SCENES = {};

// 1. Le cluster vu par YARN ---------------------------------------------------
SCENES['yarn_cluster'] = { duree: 18, draw(t) {
  let s = titre('Le cluster vu par YARN : de la mémoire et des cœurs');
  s += rm(360, 60, {});
  const libre = t < 12 ? 12288 : 12288 - 512;
  s += T(480, 140, `mémoire libre : ${libre} Mo`, { size: 13, weight: 700, anchor: 'middle', fill: C.rm, op: prog(t, 6, 6.5) });
  for (let i = 0; i < 4; i++) {
    const op = prog(t, .3 + i * .3, 1 + i * .3);
    s += `<g opacity="${op}">` + nm(i, 220, 190);
    const seg = (i === 1 && t > 12) ? [[512, MAPC, '512', prog(t, 12, 12.6)]] : [];
    s += memoire(MX(i) + 12, 290, MW - 24, seg);
    s += T(MX(i) + 12, 276, 'place offerte aux calculs :', { size: 11.5, fill: C.doux });
    if (i === 1) s += R(MX(i) + 13, 353, 40, 28, { fill: MAPC, rx: 4, op: prog(t, 12, 12.6) * .35 });
    for (let c = 0; c < 2; c++) s += R(MX(i) + 12 + c * 50, 352, 42, 30, { stroke: '#94a3b8', dash: '4 3' }) + T(MX(i) + 33 + c * 50, 372, 'vcore', { size: 10, anchor: 'middle', fill: C.doux });
    s += '</g>';
    s += battement([MX(i) + 108, 220], [480, 120], t, 3, 11.5, C.rm);
  }
  s += T(480, 190, '« je suis vivant, voici ma place libre »', { size: 12, anchor: 'middle', fill: C.rm, op: prog(t, 3.3, 3.8) * (1 - prog(t, 11.5, 12)) });
  s += puce(310, 168, 'conteneur = 512 Mo + 1 vcore sur machine-2', MAPC, { op: prog(t, 12.6, 13.2), w: 350, texte: MAPC });
  s += legende(t, [[0, 'Pour YARN, une machine n’est qu’une quantité de mémoire et de cœurs (vcores) à prêter.'],
    [3, 'Chaque NodeManager envoie un battement de cœur au ResourceManager, à intervalle régulier.'],
    [6, 'Le ResourceManager additionne : il sait à tout instant combien de place est libre, et où.'],
    [12, 'Un conteneur, c’est une part réservée sur UNE machine : ici 512 Mo et 1 vcore sur machine-2.'],
    [15, 'Ce n’est pas un conteneur Docker : c’est une réservation, dans laquelle tournera une tâche.']]);
  return s;
}};

// 2. Le cycle de vie d'une application ----------------------------------------
SCENES['yarn_cycle'] = { duree: 24, draw(t) {
  let s = titre('Une application, de la soumission à la fin');
  s += machine(24, 70, 150, 70, 'client', 'mapred streaming …', { stroke: C.client, sw: 2 });
  s += rm(380, 64, {});
  for (let i = 0; i < 4; i++) s += nm(i, 210, 170);
  const am = prog(t, 4, 4.6), fin = prog(t, 20, 20.6);
  // conteneurs dans les machines : AM (machine-1), maps (1..4), reduces (2, 3)
  for (let i = 0; i < 4; i++) {
    const seg = [];
    if (i === 0 && t > 4) seg.push([512, AMC, 'AM', am * (1 - fin)]);
    if (t > 13 && t < 17) seg.push([512, MAPC, `m${i}`, prog(t, 13, 13.5) * (1 - prog(t, 16.4, 17))]);
    if ((i === 1 || i === 2) && t > 17) seg.push([512, REDC, `r${i - 1}`, prog(t, 17, 17.5) * (1 - fin)]);
    s += memoire(MX(i) + 12, 290, MW - 24, seg);
    s += puce(MX(i) + 12, 250, `B${i + 1}`, C.blocs[i], { w: 40, h: 22, texte: C.blocs[i] });
  }
  // les échanges
  s += T(936, 34, 'AM = ApplicationMaster · m = map · r = reduce', { size: 12, anchor: 'end', fill: C.doux });
  s += F(174, 100, 378, 92, prog(t, .5, 1.5), { color: C.client });
  s += T(276, 84, '1. soumettre', { size: 12, anchor: 'middle', op: prog(t, 1, 1.5) });
  const ef = 1 - prog(t, 12.5, 13);                     // les échanges 2 à 4 s'effacent ensuite
  s += F(430, 122, MX(0) + 120, 286, prog(t, 2.5, 3.8), { color: C.rm, op: ef });
  s += T(250, 190, '2. lance l’AM', { size: 12, fill: C.rm, op: prog(t, 3, 3.5) * ef });
  s += F(MX(0) + 160, 286, 470, 124, prog(t, 6, 7), { color: AMC, dash: '6 4', op: ef });
  s += T(560, 160, '3. « 4 maps, près de B1…B4, puis 2 reduces »', { size: 12, fill: AMC, op: prog(t, 6.5, 7) * (1 - prog(t, 12, 12.5)) });
  s += F(560, 124, MX(0) + 190, 286, prog(t, 9, 10), { color: C.rm, op: ef });
  s += T(560, 180, '4. « accordé : machine-1, 2, 3, 4 »', { size: 12, fill: C.rm, op: prog(t, 9.5, 10) * (1 - prog(t, 12, 12.5)) });
  for (let i = 1; i < 4; i++) s += F(MX(0) + 200, 300, MX(i) + 20, 300, prog(t, 11.5 + i * .3, 12.5 + i * .3), { color: AMC, op: 1 - prog(t, 13.5, 14) });
  s += T(480, 410, '5. l’AM demande à chaque NodeManager de lancer son conteneur', { size: 12, anchor: 'middle', fill: AMC, op: prog(t, 11.5, 12) * (1 - prog(t, 14, 14.5)) });
  s += F(MX(0) + 120, 286, 520, 124, prog(t, 20, 21), { color: AMC, dash: '6 4' });
  s += T(640, 160, '6. « fini, je rends tout »', { size: 12, fill: AMC, op: prog(t, 20.5, 21) });
  s += T(99, 160, 'SUCCEEDED', { size: 14, weight: 700, anchor: 'middle', fill: '#16a34a', op: prog(t, 22, 22.5) });
  s += legende(t, [[0, 'Le client envoie l’application au ResourceManager : les scripts, l’entrée, la mémoire voulue.'],
    [2.5, 'Le ResourceManager choisit une machine et y fait lancer l’ApplicationMaster (AM) : le chef du job.'],
    [6, 'L’AM s’enregistre et demande ses conteneurs, en disant où sont les blocs à lire.'],
    [9, 'Le ResourceManager accorde des conteneurs au fil des battements : il dit OÙ, pas QUOI faire.'],
    [11.5, 'C’est l’AM, pas le ResourceManager, qui fait lancer les tâches par les NodeManagers.'],
    [13, 'Chaque map lit le bloc présent sur SA machine. Une tâche finie rend son conteneur.'],
    [17, 'Quand tous les maps sont finis, l’AM obtient et lance les reduces.'],
    [20, 'À la fin, l’AM se désinscrit et rend son propre conteneur ; le client affiche le résultat.']]);
  return s;
}};

// 3. La localité des données --------------------------------------------------
SCENES['yarn_localite'] = { duree: 18, draw(t) {
  let s = titre('La localité : faire venir le calcul vers les données');
  s += rm(360, 60, { sous: 'cherche une machine qui a le bloc' });
  for (let i = 0; i < 4; i++) {
    s += nm(i, 190, 200);
    for (let b = 0; b < 4; b++) if (BLOCS[b].includes(i)) s += puce(MX(i) + 12 + b * 48, 232, `B${b + 1}`, C.blocs[b], { w: 40, h: 22, texte: C.blocs[b] });
    // remplissage : en phase 2, machines 1, 2, 3 pleines
    const plein = t > 9 && i < 3 ? prog(t, 9, 9.6) : 0;
    const seg = [];
    if (plein > 0) seg.push([3072, '#94a3b8', 'pleine (autre job)', plein]);
    if (i === 0 && t > 4 && t < 9) seg.push([512, MAPC, 'm0', prog(t, 4.5, 5) * (1 - prog(t, 8.4, 9))]);
    if (i === 3 && t > 12.5) seg.push([512, C.rouge, 'm0', prog(t, 12.5, 13)]);
    s += memoire(MX(i) + 12, 300, MW - 24, seg);
  }
  s += puce(380, 140, 'map 0 veut B1 : machine-1, 2 ou 3', MAPC, { w: 250, texte: MAPC, op: prog(t, 1, 1.5) });
  s += F(500, 164, MX(0) + 108, 296, prog(t, 3, 4.3), { color: MAPC });
  s += T(MX(0) + 108, 360, 'locale : lecture sur le disque', { size: 12, anchor: 'middle', fill: '#16a34a', weight: 700, op: prog(t, 5, 5.5) * (1 - prog(t, 8.4, 9)) });
  s += F(560, 164, MX(3) + 108, 296, prog(t, 11, 12.3), { color: C.rouge });
  // le bloc traverse le réseau, de machine-2 à machine-4
  const pr = prog(t, 13.5, 15.5);
  if (pr > 0) { const [x, y] = pos([MX(1) + 60, 232], [MX(3) + 60, 340], pr); s += puce(x, y, 'B1', C.blocs[0], { w: 40, h: 22, texte: C.blocs[0] }); }
  s += L(MX(1) + 80, 400, MX(3) + 80, 400, { color: C.rouge, dash: '6 4', op: prog(t, 13.5, 14) });
  s += T(MX(2) + 108, 420, 'le bloc traverse le réseau', { size: 12, anchor: 'middle', fill: C.rouge, weight: 700, op: prog(t, 13.5, 14) });
  s += legende(t, [[0, 'Chaque bloc a 3 copies. L’AM demande pour map 0 « de préférence machine-1, 2 ou 3 ».'],
    [3, 'Une machine qui a le bloc a de la place : le map y tourne et lit son bloc sur place (node-local).'],
    [9, 'Mais si les trois machines qui ont B1 sont pleines…'],
    [11, '… le ResourceManager donne un conteneur ailleurs, plutôt que de laisser la tâche attendre.'],
    [13.5, 'La tâche lit alors B1 à travers le réseau : elle marche, mais plus lentement.']]);
  return s;
}};

// 4. Les vagues : plus de tâches que de place ---------------------------------
SCENES['yarn_vagues'] = { duree: 20, draw(t) {
  let s = titre('12 maps de 1536 Mo, et seulement 4 machines de 3072 Mo');
  const v1 = [[0], [1, 4], [2, 5], [3, 6]], v2 = [[8], [9], [10], [7, 11]];
  for (let i = 0; i < 4; i++) {
    s += nm(i, 70, 120, { sous: '3072 Mo' });
    const seg = [];
    if (i === 0) seg.push([512, AMC, 'AM', prog(t, 1, 1.5)]);
    const vague = t < 10 ? v1[i] : v2[i], debut = t < 10 ? 3 : 10.5, fin = t < 10 ? 9.4 : 17;
    for (const m of vague) seg.push([1536, MAPC, `map ${m}`, prog(t, debut, debut + .5) * (1 - prog(t, fin, fin + .5))]);
    if (i === 1 || i === 2) seg.push([512, REDC, `r${i - 1}`, prog(t, 17.5, 18) * (1 - prog(t, 19.5, 20))]);
    s += memoire(MX(i) + 12, 120, MW - 24, seg, { texte: '' });
  }
  // la file d'attente de l'AM
  const restants = t < 3.5 ? 12 : t < 11 ? 5 : 0;
  s += T(24, 236, 'Tâches map en attente de conteneur (côté ApplicationMaster) :', { size: 14, weight: 700 });
  for (let k = 0; k < restants; k++) s += puce(24 + k * 76, 250, `map ${12 - restants + k}`, MAPC, { w: 68, texte: MAPC });
  if (restants === 0 && t > 11) s += T(24, 268, '(aucune)', { size: 13, fill: C.doux });
  // la chronologie
  const x0 = 120, ech = 76;
  s += T(24, 318, 'chronologie', { size: 13, weight: 700 });
  for (let k = 0; k <= 20; k += 2) s += T(x0 + k * ech / 2, 318, `${k} s`, { size: 10, fill: C.doux, anchor: 'middle' });
  const bande = (y, a, b, c, txt) => { const p = clamp((t * 1.0 - a) / (b - a), 0, 1); return p > 0 ? R(x0 + a * ech / 2, y, (b - a) * ech / 2 * p, 22, { fill: c, rx: 3 }) + T(x0 + a * ech / 2 + 6, y + 15, txt, { size: 11, fill: '#ffffff', weight: 700, op: p > .3 ? 1 : 0 }) : ''; };
  s += T(24, 343, 'vague 1', { size: 12 }) + bande(328, 3, 9.5, MAPC, '7 maps');
  s += T(24, 371, 'vague 2', { size: 12 }) + bande(356, 10.5, 17, MAPC, '5 maps');
  s += T(24, 399, 'reduces', { size: 12 }) + bande(384, 17.5, 19.5, REDC, '2');
  s += legende(t, [[0, 'Un conteneur de 1536 Mo : deux par machine. Mais l’AM occupe déjà 512 Mo sur machine-1.'],
    [3, 'Première vague : 7 maps tiennent en même temps. Les 5 autres attendent qu’une place se libère.'],
    [10, 'Dès qu’un map finit, son conteneur est rendu et l’ordonnanceur le redonne à un map en attente.'],
    [17.5, 'La durée du job dépend donc du nombre de vagues, pas seulement du nombre de tâches.']]);
  return s;
}};

// 5. FIFO contre Capacity -----------------------------------------------------
SCENES['yarn_ordonnanceur'] = { duree: 22, draw(t) {
  let s = titre('Deux applications sur le même cluster : qui passe d’abord ?');
  const x0 = 200, ech = 30, temps = Math.min(t, 22);
  const panneau = (y, nom, sous, petit) => {
    let p = T(24, y, nom, { size: 17, weight: 700 }) + T(24, y + 20, sous, { size: 12, fill: C.doux });
    for (let k = 0; k <= 22; k += 2) p += T(x0 + k * ech, y + 6, `${k}`, { size: 10, fill: C.doux, anchor: 'middle' });
    const bande = (yy, a, b, c, txt, o = {}) => {
      const fin = Math.min(b, temps); if (fin <= a) return '';
      return R(x0 + a * ech, yy, (fin - a) * ech, 24, { fill: o.fill ?? c, stroke: c, rx: 3, dash: o.dash })
        + T(x0 + a * ech + 6, yy + 16, txt, { size: 11.5, fill: o.fill ? c : '#ffffff', weight: 700, op: fin - a > 1.5 ? 1 : 0 });
    };
    p += T(24, y + 52, 'rapport (file prod)', { size: 12 }) + bande(y + 36, 0, 1, AMC, '') + bande(y + 36, 1, 19, MAPC, '24 maps de 1024 Mo, en 3 vagues') + bande(y + 36, 19, 22, REDC, 'reduce');
    p += T(24, y + 84, 'petit (file études)', { size: 12 }) + bande(y + 68, 2, 3, AMC, '')
      + bande(y + 68, 3, petit[0], APP2, 'attend', { fill: '#fff7ed', dash: '4 3' }) + bande(y + 68, petit[0], petit[1], APP2, '4 maps')
      + bande(y + 68, petit[1], petit[2], REDC, 'reduce');
    if (temps >= petit[2]) p += T(x0 + petit[2] * ech + 8, y + 86, `fini à ${petit[2]} s`, { size: 13, weight: 700, fill: APP2 });
    return p;
  };
  s += panneau(76, 'FIFO', 'premier arrivé, premier servi', [13, 17, 20]);
  s += panneau(236, 'Capacity', 'prod 70 %, études 30 % garantis', [7, 11, 14]);
  s += L(x0 + temps * ech, 70, x0 + temps * ech, 340, { color: C.rouge, sw: 1.5 });
  s += bandeau('Le gros job finit à 22 s dans les deux cas ; le petit gagne 6 s avec Capacity.', prog(t, 20, 20.5), 384);
  s += legende(t, [[0, 'À t = 0, un gros rapport occupe tout le cluster. À t = 2, un petit job arrive dans une autre file.'],
    [3, 'FIFO : le petit job attend que le rapport ait lancé TOUTES ses tâches.'],
    [7, 'Capacity : dès qu’une place se libère, elle va à la file la plus loin de sa part garantie.'],
    [14, 'YARN ne coupe pas une tâche en cours : il redonne les conteneurs à mesure qu’ils se libèrent.'],
    [20, 'Le choix de l’ordonnanceur ne change pas le travail total, mais qui attend.']]);
  return s;
}};

// 6. Une machine tombe ---------------------------------------------------------
SCENES['yarn_panne'] = { duree: 20, draw(t) {
  let s = titre('Une machine tombe pendant le job');
  s += rm(360, 60, {});
  const mort = t > 3;
  for (let i = 0; i < 4; i++) {
    const grise = i === 1 && mort;
    s += `<g opacity="${grise ? .45 : 1}">` + nm(i, 210, 170, { stroke: i === 1 && t > 10 ? C.rouge : undefined, sw: i === 1 && t > 10 ? 3 : undefined }) + '</g>';
    const seg = [];
    if (i === 0) seg.push([512, AMC, 'AM']);
    if (i !== 1 || t < 10) seg.push([512, i === 1 && mort ? '#94a3b8' : MAPC, `m${i}`, 1 - (i === 1 ? prog(t, 10, 10.5) : prog(t, 16, 16.5))]);
    if (i === 2 && t > 11.5) seg.push([512, C.rouge, 'm1', prog(t, 11.5, 12)]);
    s += memoire(MX(i) + 12, 290, MW - 24, seg);
    s += battement([MX(i) + 108, 210], [480, 120], t, 0, i === 1 ? 3 : 20, C.rm);
  }
  s += T(MX(1) + 108, 260, '✗ arrêt', { size: 18, weight: 700, anchor: 'middle', fill: C.rouge, op: prog(t, 3, 3.4) });
  const manques = t < 4.5 ? 0 : t < 6 ? 1 : t < 7.5 ? 2 : 3;
  s += T(936, 34, 'AM = ApplicationMaster · m = map', { size: 12, anchor: 'end', fill: C.doux });
  s += T(MX(1) + 108, 358, manques ? `${manques} battement(s) manqué(s)` : '', { size: 12, weight: 700, anchor: 'middle', fill: C.rouge });
  s += T(MX(1) + 108, 374, 'déclarée LOST', { size: 13, weight: 700, anchor: 'middle', fill: C.rouge, op: prog(t, 9, 9.5) });
  s += F(560, 124, MX(0) + 150, 286, prog(t, 10, 11), { color: C.rm });
  s += T(640, 196, '« map 1 est perdue »', { size: 12, fill: C.rm, op: prog(t, 10.5, 11) * (1 - prog(t, 14, 14.5)) });
  s += F(MX(0) + 200, 300, MX(2) + 20, 300, prog(t, 11, 12), { color: AMC });
  s += T(MX(2) + 108, 360, 'm1 relancée ici (copie de B2)', { size: 11.5, anchor: 'middle', fill: C.rouge, op: prog(t, 12, 12.5) });
  s += legende(t, [[0, 'Quatre maps tournent. Chaque NodeManager envoie ses battements de cœur.'],
    [3, 'machine-2 s’arrête : plus de battements. Le ResourceManager ne le sait pas encore.'],
    [4.5, 'Il attend quelques battements manqués (10 minutes dans le vrai YARN) avant de conclure.'],
    [9, 'machine-2 est déclarée LOST : tous ses conteneurs sont perdus.'],
    [10, 'Le ResourceManager prévient l’AM, qui redemande un conteneur pour map 1 et la relance.'],
    [14, 'Seule la tâche perdue est refaite. Si c’est l’AM qui tombe, YARN relance l’AM (2e tentative).']]);
  return s;
}};

window.SCENES = SCENES;
window.__seek = (nom, t) => { document.getElementById('scene').innerHTML = SCENES[nom].draw(t); };
window.__duree = nom => SCENES[nom].duree;
