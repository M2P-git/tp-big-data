// Animations du notebook « Simuler Spark pas à pas » (lues par le lecteur des notebooks).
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

// Les 20 lignes, rangées par partition (une partition = un bloc HDFS) : [type, prix]
const P = [
  [['view', 289], ['view', 649], ['view', 899], ['view', 549], ['view', 479]],
  [['cart', 289], ['view', 1299], ['cart', 649], ['purchase', 289], ['view', 12.5]],
  [['view', 159.9], ['purchase', 649], ['cart', 12.5], ['cart', 159.9], ['view', 899]],
  [['purchase', 12.5], ['purchase', 159.9], ['view', 1299], ['view', 159.9], ['cart', 1299]],
];
const TYPES = ['view', 'cart', 'purchase'];
const partDe = cle => cle === 'view' ? 0 : 1;          // hash(clé) mod 2, comme dans la simulation
const execDe = p => p % 2;                              // tâche p → executor-(p%2 + 1)
const EX = ['#0f766e', '#7c3aed'];                      // executor-1, executor-2
const prix = v => String(v);
function comptes(p, kmax) {                             // comptes partiels de la partition p après kmax lignes
  const c = {};
  P[p].slice(0, kmax).forEach(([ty, pr]) => { if (pr > 100) c[ty] = (c[ty] || 0) + 1; });
  return c;
}
function boite(x, y, w, h, haut, bas, couleur, o = {}) {
  return R(x, y, w, h, { fill: o.fill ?? '#ffffff', stroke: couleur, sw: o.sw ?? 2, rx: 8, op: o.op })
    + T(x + w / 2, y + (bas ? h / 2 - 2 : h / 2 + 5), haut, { size: o.size ?? 14, weight: 700, anchor: 'middle', fill: o.texte ?? C.encre, op: o.op, mono: o.mono })
    + (bas ? T(x + w / 2, y + h / 2 + 16, bas, { size: 11.5, anchor: 'middle', fill: C.doux, op: o.op }) : '');
}

const SCENES = {};

// 1. Architecture : driver, master, executors ---------------------------------
SCENES['spark_architecture'] = { duree: 18, draw(t) {
  let s = titre('Qui fait quoi quand vous lancez Spark');
  s += machine(24, 70, 230, 170, 'driver', 'votre programme Python', { stroke: C.hdfs, sw: 2.5 });
  s += T(36, 130, 'spark = SparkSession…', { size: 12, mono: true });
  s += T(36, 150, 'df.groupBy(…).count()', { size: 12, mono: true });
  s += T(36, 170, '   .show()', { size: 12, mono: true, fill: t > 9.5 ? C.rouge : C.encre, weight: t > 9.5 ? 700 : 400 });
  s += T(36, 198, 'découpe le job en stages', { size: 11.5, fill: C.doux, op: prog(t, 9.5, 10) });
  s += T(36, 214, 'et en tâches, les distribue', { size: 11.5, fill: C.doux, op: prog(t, 9.5, 10) });
  const gris = t > 9.5 ? .45 : 1;
  s += `<g opacity="${gris}">` + machine(430, 52, 250, 64, 'master', 'gestionnaire du cluster (ou YARN)', { stroke: C.rm, sw: 2 }) + '</g>';
  s += T(555, 134, 'ne voit passer aucune donnée', { size: 12, weight: 700, fill: C.rouge, anchor: 'middle', op: prog(t, 10, 10.6) });
  const wx = [300, 640];
  for (let w = 0; w < 2; w++) {
    s += machine(wx[w], 160, 300, 220, `worker-${w + 1}`, `DataNode : blocs ${w + 1} et ${w + 3}`);
    const op = prog(t, 5, 5.8);
    s += R(wx[w] + 14, 212, 272, 110, { fill: '#ffffff', stroke: EX[w], sw: 2.2, rx: 8, op });
    s += T(wx[w] + 26, 232, `executor-${w + 1} (processus Java)`, { size: 13, weight: 700, fill: EX[w], op });
    for (let c = 0; c < 2; c++) s += R(wx[w] + 26 + c * 130, 244, 118, 34, { stroke: '#94a3b8', dash: '4 3', op }) + T(wx[w] + 85 + c * 130, 265, `cœur ${c + 1}`, { size: 11, fill: C.doux, anchor: 'middle', op });
    s += T(wx[w] + 26, 306, 'mémoire : cache', { size: 11.5, fill: C.doux, op });
    for (let b = 0; b < 2; b++) s += puce(wx[w] + 26 + b * 64, 340, `B${w + 1 + b * 2}`, C.blocs[w + b * 2], { w: 52, h: 26, texte: C.blocs[w + b * 2] });
  }
  s += F(254, 100, 428, 86, prog(t, 2, 3), { color: C.hdfs, op: 1 - prog(t, 9.5, 10) });
  s += T(340, 80, '« 2 executors svp »', { size: 12, anchor: 'middle', fill: C.hdfs, op: prog(t, 2.5, 3) * (1 - prog(t, 9.5, 10)) });
  for (let w = 0; w < 2; w++) s += F(555, 118, wx[w] + 150, 208, prog(t, 4 + w * .3, 5 + w * .3), { color: C.rm, op: 1 - prog(t, 9.5, 10) });
  for (let w = 0; w < 2; w++) s += F(wx[w] + 20, 222, 256, 200 + w * 14, prog(t, 7 + w * .3, 8 + w * .3), { color: EX[w], dash: '5 4', op: 1 - prog(t, 9.5, 10) });
  // tâches envoyées directement aux executors
  for (let p = 0; p < 4; p++) {
    const w = execDe(p), c = Math.floor(p / 2), d = 10.2 + p * .4, pp = prog(t, d, d + 1.2);
    if (pp <= 0) continue;
    const [x, y] = pos([150, 220], [wx[w] + 32 + c * 130, 249], pp);
    s += puce(x, y, `tâche ${p}`, EX[w], { w: 106, h: 24, texte: EX[w], fond: '#f0fdfa' });
    const pb = prog(t, 12.8 + p * .2, 13.8 + p * .2);   // lecture du bloc local
    if (pb > 0 && pb < 1) { const [bx, by] = pos([wx[w] + 26 + c * 64, 340], [wx[w] + 60 + c * 130, 282], pb); s += puce(bx, by, `B${p + 1}`, C.blocs[p], { w: 44, h: 20, texte: C.blocs[p] }); }
  }
  for (let w = 0; w < 2; w++) {                      // résultats vers le driver
    const pr = prog(t, 15 + w * .4, 16.2 + w * .4);
    if (pr > 0) { const [x, y] = pos([wx[w] + 120, 290], [110, 216], pr); s += puce(x, y, 'résultat', C.hdfs, { w: 80, h: 22, op: 1 - prog(t, 16.6 + w * .4, 17) }); }
  }
  s += legende(t, [[0, 'Votre programme est le driver : il crée la SparkSession et garde le plan des calculs.'],
    [2, 'Au démarrage, le driver demande des executors au gestionnaire du cluster.'],
    [4, 'Le master fait lancer un executor sur chaque worker : un processus qui vit tout le programme.'],
    [7, 'Les executors s’annoncent au driver : ils attendent des tâches.'],
    [9.5, 'À chaque action, le driver envoie les tâches DIRECTEMENT aux executors, une par partition.'],
    [12.8, 'Chaque tâche lit son bloc HDFS, de préférence sur sa propre machine (localité des données).'],
    [15, 'Les résultats remontent au driver, qui affiche le tableau.']]);
  return s;
}};

// 2. Lignes de texte (MapReduce) contre lignes avec schéma (DataFrame) -------
SCENES['spark_lignes'] = { duree: 16, draw(t) {
  let s = titre('MapReduce lit du texte, un DataFrame lit des colonnes');
  const brut = '2026-08-01 08:02:11 UTC,view,1002003,2053013555631882655,electronics.smartphone,samsung,289.00,1001,a3f1c2';
  s += R(24, 50, W - 48, 34, { fill: '#f8fafc', stroke: C.trait });
  s += T(36, 72, brut, { size: 11.4, mono: true, op: prog(t, 0, .6) });
  // gauche : MapReduce
  s += R(24, 96, 440, 282, { stroke: '#94a3b8', rx: 10, op: prog(t, 1, 1.5) });
  s += T(40, 120, 'MapReduce : votre map reçoit une CHAÎNE', { size: 15, weight: 700, op: prog(t, 1, 1.5) });
  const codeMR = ['def map(ligne):', '    champs = ligne.split(",")', '    type_ = champs[1]       # à vous de', '    prix = float(champs[6]) # savoir où', '    if prix > 100:          # est quoi', '        yield (type_, 1)'];
  codeMR.forEach((l, i) => { s += T(44, 150 + i * 22, l, { size: 13, mono: true, op: prog(t, 1.5 + i * .4, 2 + i * .4) }); });
  s += T(44, 296, 'Le texte est découpé à chaque ligne,', { size: 13, fill: C.doux, op: prog(t, 4.5, 5) });
  s += T(44, 316, 'dans VOTRE code, à la main.', { size: 13, fill: C.doux, op: prog(t, 4.5, 5) });
  s += T(44, 350, 'Hadoop ne sait rien de « type » ni de « prix ».', { size: 13, weight: 700, fill: C.rouge, op: prog(t, 5, 5.5) });
  // droite : DataFrame
  const o = prog(t, 6, 6.5);
  s += R(496, 96, 440, 282, { stroke: C.hdfs, sw: 2, rx: 10, op: o });
  s += T(512, 120, 'Spark : une ligne avec un SCHÉMA (Row)', { size: 15, weight: 700, fill: C.hdfs, op: o });
  s += boite(560, 132, 310, 36, 'lecteur CSV + schéma (une fois)', '', C.hdfs, { size: 13, op: o });
  s += F(715, 170, 715, 192, prog(t, 7, 7.5), { color: C.hdfs });
  const cols = [['event_type', 'string', 'view'], ['brand', 'string', 'samsung'], ['price', 'double', '289.0'], ['user_id', 'string', '1001']];
  cols.forEach(([n, ty, v], i) => {
    const x = 512 + i * 104, op = prog(t, 7.5 + i * .3, 8 + i * .3);
    s += R(x, 196, 100, 54, { fill: '#eff6ff', stroke: C.hdfs, rx: 4, op });
    s += T(x + 50, 214, n, { size: 12, weight: 700, anchor: 'middle', op });
    s += T(x + 50, 228, ty, { size: 10.5, fill: C.doux, anchor: 'middle', op });
    s += T(x + 50, 244, v, { size: 12.5, mono: true, anchor: 'middle', op });
  });
  s += T(512, 270, '… et 5 autres colonnes', { size: 11.5, fill: C.doux, op: prog(t, 8.7, 9) });
  const codeDF = ['df.filter(col("price") > 100)', '  .groupBy("event_type").count()'];
  codeDF.forEach((l, i) => { s += T(516, 298 + i * 22, l, { size: 13, mono: true, op: prog(t, 9.5 + i * .4, 10 + i * .4) }); });
  s += T(516, 346, 'Vous nommez des colonnes ; Spark parcourt', { size: 13, fill: C.doux, op: prog(t, 10.5, 11) });
  s += T(516, 364, 'les lignes pour vous, partition par partition.', { size: 13, fill: C.doux, op: prog(t, 10.5, 11) });
  s += bandeau('Dessous, Spark lit toujours les lignes du fichier : le DataFrame change ce que VOUS écrivez', prog(t, 12.5, 13), 390);
  s += legende(t, [[0, 'La même ligne du fichier qissaria_20.csv, telle qu’elle est sur le disque.'],
    [1, 'MapReduce : map(ligne) reçoit la ligne en texte et la découpe elle-même.'],
    [6, 'Spark (DataFrame) : la ligne est analysée une fois et devient une Row, avec des colonnes typées.'],
    [9.5, 'Vous écrivez des opérations sur des colonnes, pas une boucle sur des lignes.'],
    [12.5, 'Une partition = un morceau du fichier (un bloc) = des Rows ; une tâche traite une partition.']]);
  return s;
}};

// 3. Paresse : transformations enregistrées, action qui lance ---------------
SCENES['spark_paresse'] = { duree: 16, draw(t) {
  let s = titre('Les transformations s’enregistrent, l’action calcule');
  const code = [['df = spark.read.csv("qissaria_20.csv")', 'Relation csv', .5],
    ['vues = df.filter(col("price") > 100)', 'Filter (price > 100)', 3],
    ['res = vues.groupBy("event_type").count()', 'Aggregate [event_type], [count]', 5.5],
    ['res.show()', '', 8.5]];
  code.forEach(([l, n, d], i) => {
    const op = prog(t, d, d + .5), action = i === 3;
    s += T(30, 90 + i * 50, `In [${i + 1}]:`, { size: 12, fill: C.doux, op });
    s += T(90, 90 + i * 50, l, { size: 14, mono: true, op, fill: action ? C.rouge : C.encre, weight: action ? 700 : 400 });
    if (!action) s += T(90, 110 + i * 50, 'transformation : rien n’est lu, 0 tâche', { size: 11.5, fill: C.doux, op });
    if (n) {   // le plan grandit, du bas vers le haut
      const y = 300 - i * 90;
      s += boite(630, y, 300, 52, n, i === 0 ? 'rien n’est lu' : 'enregistrée', C.hdfs, { size: 13, op, fill: t > 9 ? '#eff6ff' : '#ffffff' });
      if (i > 0) s += F(780, y + 90, 780, y + 54, op, { color: C.hdfs });
    }
  });
  s += T(780, 100, 'le plan (gardé par le driver)', { size: 13, weight: 700, anchor: 'middle', fill: C.hdfs, op: prog(t, .5, 1) });
  const lance = t >= 9.5;
  s += R(30, 300, 300, 50, { fill: lance ? C.rougeFond : '#f8fafc', stroke: lance ? C.rouge : C.trait, sw: 2 });
  s += T(180, 331, `tâches lancées : ${lance ? 6 : 0}`, { size: 17, weight: 700, anchor: 'middle', fill: lance ? C.rouge : C.encre });
  s += bandeau('show() est une ACTION : Spark optimise le plan entier, puis lance le job (2 stages, 6 tâches)', prog(t, 9.5, 10), 376);
  s += legende(t, [[0, 'Lire un fichier : Spark note seulement où il est et quelles colonnes il a.'],
    [3, 'filter est une transformation : elle s’ajoute au plan, aucune donnée ne bouge.'],
    [5.5, 'groupBy().count() aussi : le plan grandit, toujours 0 tâche.'],
    [8.5, 'show(), count(), collect(), write : des actions. Elles seules lancent un calcul.'],
    [11.5, 'Avantage : voyant tout le plan, Spark peut l’optimiser avant de toucher aux données.']]);
  return s;
}};

// 4. Catalyst : logique → optimisé → physique ---------------------------------
SCENES['spark_catalyst'] = { duree: 18, draw(t) {
  let s = titre('Le parcours de la requête dans le driver (Catalyst)');
  const col3 = [24, 336, 648], w = 290;
  const tetes = ['1. plan logique (votre code)', '2. plan optimisé', '3. plan physique (exécutable)'];
  tetes.forEach((h, i) => { s += T(col3[i] + w / 2, 64, h, { size: 14, weight: 700, anchor: 'middle', op: prog(t, i * 4.5, i * 4.5 + .5) }); });
  const y = k => 336 - k * 112;
  s += T(col3[0] + w / 2, 84, 'se lit de bas en haut', { size: 11.5, anchor: 'middle', fill: C.doux, op: prog(t, 0, .5) });
  // 1. logique
  s += boite(col3[0], y(0), w, 52, 'Relation csv', '9 colonnes', C.hdfs, { op: prog(t, .3, .9), size: 13 });
  s += boite(col3[0], y(1), w, 52, 'Filter (price > 100)', '', C.hdfs, { op: prog(t, .8, 1.3), size: 13 });
  s += boite(col3[0], y(2), w, 52, 'Aggregate [event_type]', 'count', C.hdfs, { op: prog(t, 1.3, 1.8), size: 13 });
  for (let k = 0; k < 2; k++) s += F(col3[0] + w / 2, y(k) - 2, col3[0] + w / 2, y(k + 1) + 56, prog(t, 1 + k * .5, 1.5 + k * .5), { color: C.hdfs });
  // 2. optimisé
  s += boite(col3[1], y(0), w, 52, 'Relation csv [event_type, price]', '2 colonnes lues sur 9', C.rouge, { op: prog(t, 4.5, 5), size: 12.5 });
  s += boite(col3[1], y(1), w, 52, 'Filter isnotnull(price) AND price > 100', 'appliqué dès la lecture', C.hdfs, { op: prog(t, 5.5, 6), size: 11.5 });
  s += boite(col3[1], y(2), w, 52, 'Aggregate [event_type]', 'count', C.hdfs, { op: prog(t, 6, 6.5), size: 13 });
  for (let k = 0; k < 2; k++) s += F(col3[1] + w / 2, y(k) - 2, col3[1] + w / 2, y(k + 1) + 56, prog(t, 6 + k * .3, 6.5 + k * .3), { color: C.hdfs });
  // 3. physique : 2 stages
  const st0 = prog(t, 9, 9.6), st1 = prog(t, 10.5, 11), ex = prog(t, 10, 10.5);
  s += R(col3[2] - 8, y(1) - 12, w + 16, 202, { fill: '#eff6ff', stroke: C.hdfs, dash: '6 4', op: st0 });
  s += T(col3[2] + w + 2, y(0) + 74, 'stage 0 · 4 tâches', { size: 12, weight: 700, anchor: 'end', fill: C.hdfs, op: st0 });
  s += boite(col3[2], y(0), w, 52, 'FileScan csv + Filter', '[event_type, price], dans la même tâche', C.hdfs, { op: st0, size: 12.5 });
  s += boite(col3[2], y(1), w, 52, 'HashAggregate partial_count', 'compte partiel (≈ map + combiner)', C.hdfs, { op: st0, size: 12.5 });
  s += F(col3[2] + w / 2, y(0) - 2, col3[2] + w / 2, y(1) + 56, st0, { color: C.hdfs });
  s += L(col3[2] - 10, y(1) - 28, col3[2] + w + 10, y(1) - 28, { color: C.rouge, sw: 3, dash: '8 5', op: ex });
  s += T(col3[2] + w / 2, y(1) - 34, 'Exchange = SHUFFLE', { size: 13, weight: 700, anchor: 'middle', fill: C.rouge, op: ex });
  s += R(col3[2] - 8, y(2) - 26, w + 16, 86, { fill: '#f0fdf4', stroke: C.blocs[1], dash: '6 4', op: st1 });
  s += T(col3[2] + w + 2, y(2) - 10, 'stage 1 · 2 tâches', { size: 12, weight: 700, anchor: 'end', fill: C.blocs[1], op: st1 });
  s += boite(col3[2], y(2), w, 52, 'HashAggregate count', 'compte final (≈ reduce)', C.blocs[1], { op: st1, size: 12.5 });
  for (let i = 0; i < 2; i++) s += F(col3[i] + w + 2, 250, col3[i + 1] - 4, 250, prog(t, 4 + i * 4.5, 4.4 + i * 4.5), { color: C.doux });
  s += legende(t, [[0, 'Le plan logique dit QUOI calculer, dans l’ordre où vous l’avez écrit.'],
    [4.5, 'Catalyst le réécrit : seules 2 colonnes sont lues, le filtre est appliqué dès la lecture.'],
    [9, 'Le plan physique dit COMMENT : les opérations sans échange forment un stage, découpé en tâches.'],
    [10, 'Un groupBy a besoin de toutes les lignes d’une clé : Exchange (shuffle) coupe le job en deux stages.'],
    [13, 'df.explain() affiche ces plans ; l’interface Spark (port 4040) montre stages et tâches.']]);
  return s;
}};

// 5. Stage 0 : pipeline par ligne, agrégation partielle, écriture du shuffle --
SCENES['spark_stage0'] = { duree: 19, draw(t) {
  let s = titre('Stage 0 : 4 tâches en parallèle, ligne après ligne');
  const ly = p => 54 + p * 94, a = k => 1.4 + k * 2;
  s += T(300, 52, 'filter price > 100', { size: 12, weight: 700, anchor: 'middle', fill: C.doux });
  s += T(500, 52, 'comptes partiels', { size: 12, weight: 700, anchor: 'middle', fill: C.doux });
  s += T(772, 52, 'disque local de l’executor', { size: 12, weight: 700, anchor: 'middle', fill: C.doux });
  for (let p = 0; p < 4; p++) {
    const y = ly(p), cy = y + 46, e = execDe(p);
    s += R(18, y + 2, W - 36, 88, { stroke: EX[e], sw: 1.2, rx: 8, dash: '3 3' });
    s += T(28, y + 18, `tâche ${p} · executor-${e + 1}`, { size: 12, weight: 700, fill: EX[e] });
    s += R(240, cy - 18, 120, 36, { stroke: '#94a3b8', fill: '#ffffff' }) + T(300, cy + 5, 'filter', { size: 12, anchor: 'middle', mono: true, fill: C.doux });
    P[p].forEach(([ty, pr], k) => {
      const fait = t >= a(k) + .2, rejet = pr < 100;
      s += T(30, y + 34 + k * 12.5, `${ty.padEnd(8)} ${prix(pr)}`, { size: 10.5, mono: true, op: fait ? .3 : 1, fill: rejet ? C.rouge : C.encre });
    });
    // comptes partiels
    let k = 0; while (k < 5 && t >= a(k) + 1.5) k++;
    const c = comptes(p, k);
    s += R(430, y + 10, 140, 74, { fill: '#ffffff', stroke: C.blocs[p], sw: 1.8 });
    TYPES.forEach((ty, i) => { if (c[ty]) s += T(444, y + 30 + i * 20, `${ty.padEnd(8)} ${c[ty]}`, { size: 12, mono: true, fill: C.part[partDe(ty)] }); });
    // la ligne en cours, par-dessus
    P[p].forEach(([ty, pr], k) => {
      const rejet = pr < 100, p1 = prog(t, a(k), a(k) + .6), p2 = prog(t, a(k) + .9, a(k) + 1.5);
      if (p1 <= 0 || p2 >= 1) return;
      let x, yy;
      if (p1 < 1) [x, yy] = pos([140, y + 24 + k * 12.5], [246, cy - 11], p1);
      else [x, yy] = pos([246, cy - 11], [436, cy - 11], rejet ? 0 : p2);
      const op = rejet ? 1 - prog(t, a(k) + 1, a(k) + 1.4) : 1;
      s += puce(x, yy, `${ty} ${prix(pr)}`, rejet && p1 >= 1 ? C.rouge : C.blocs[p], { w: 108, h: 22, size: 11, op });
      if (rejet && p1 >= 1) s += T(x + 116, yy + 17, '✗', { size: 18, weight: 700, fill: C.rouge, op });
    });
    // écriture du shuffle
    for (let r = 0; r < 2; r++) {
      const op = prog(t, 12.2 + r * .5, 12.8 + r * .5), bx = 600 + r * 172;
      s += R(bx, y + 14, 162, 66, { fill: '#ffffff', stroke: C.part[r], sw: 2, op });
      s += T(bx + 8, y + 30, `bloc de shuffle ${r}`, { size: 11.5, weight: 700, fill: C.part[r], op });
      const lignes = TYPES.filter(ty => partDe(ty) === r && c[ty]);
      lignes.forEach((ty, i) => { s += T(bx + 8, y + 50 + i * 18, `${ty} ${c[ty]}`, { size: 12, mono: true, op: prog(t, 13.4 + r * .4, 14 + r * .4) }); });
      if (!lignes.length) s += T(bx + 8, y + 52, '(vide)', { size: 12, fill: C.doux, op });
    }
  }
  s += legende(t, [[0, 'Une tâche par partition, deux par executor (2 cœurs chacun) : les 4 tournent en même temps.'],
    [1.4, 'Chaque ligne traverse les opérations l’une après l’autre, en mémoire : c’est le pipeline.'],
    [5.4, 'Les lignes à 12,5 sont écartées par le filtre ; les autres mettent à jour un compte partiel.'],
    [12.2, 'Fin du stage : les comptes sont rangés en 2 blocs de shuffle (hash(clé) mod 2) sur le disque local.'],
    [15, 'C’est le travail d’un map suivi d’un combiner, sans que vous écriviez le map à la main.']]);
  return s;
}};

// 6. Shuffle et stage 1 -------------------------------------------------------
SCENES['spark_stage1'] = { duree: 19, draw(t) {
  let s = titre('Shuffle, stage 1 et retour au driver');
  const ly = p => 58 + p * 92;
  const fin = [0, 1, 2, 3].map(p => comptes(p, 5));
  const contenu = (p, r) => TYPES.filter(ty => partDe(ty) === r && fin[p][ty]).map(ty => `${ty} ${fin[p][ty]}`).join(' ') || 'vide';
  for (let p = 0; p < 4; p++) {
    const y = ly(p), e = execDe(p);
    s += R(24, y, 320, 78, { fill: C.boite, stroke: EX[e], sw: 1.5, rx: 8 });
    s += T(34, y + 18, `tâche ${p} du stage 0 · executor-${e + 1}`, { size: 12, weight: 700, fill: EX[e] });
    for (let r = 0; r < 2; r++) s += puce(34 + r * 112, y + 34, contenu(p, r), C.part[r], { w: r ? 180 : 100, h: 30, size: 11, op: t > 2 + r * 5 ? .35 : 1 });
  }
  const tx = 400, tys = [58, 240];
  for (let r = 0; r < 2; r++) {
    const y = tys[r];
    s += R(tx, y, 300, 170, { fill: '#ffffff', stroke: C.part[r], sw: 2.5, rx: 10 });
    s += T(tx + 12, y + 22, `tâche ${r} du stage 1 · executor-${r + 1}`, { size: 13, weight: 700, fill: C.part[r] });
    for (let p = 0; p < 4; p++) {
      const d = 2 + r * 5 + p * .6, pp = prog(t, d, d + 1);
      if (pp > 0 && pp < 1) { const [x, yy] = pos([34 + r * 112, ly(p) + 34], [tx + 12, y + 32 + p * 20], pp); s += puce(x, yy, contenu(p, r), C.part[r], { w: r ? 180 : 100, h: 22, size: 10.5 }); }
      if (pp >= 1) {
        const ici = execDe(p) === r;
        s += T(tx + 14, y + 46 + p * 20, `de la tâche ${p} : ${contenu(p, r)}`, { size: 11.5, mono: true });
        s += T(tx + 290, y + 46 + p * 20, ici ? 'sur place' : 'réseau', { size: 11, anchor: 'end', fill: ici ? C.doux : C.rouge, weight: ici ? 400 : 700 });
      }
    }
    const of = prog(t, 4.8 + r * 5, 5.4 + r * 5);
    const total = r === 0 ? ['view : 5+1+2+2 = 10'] : ['cart : 2+1+1 = 4', 'purchase : 1+1+1 = 3'];
    s += L(tx + 10, y + 128, tx + 290, y + 128, { color: C.part[r], op: of });
    total.forEach((l, i) => { s += T(tx + 14, y + 146 + i * 18, l, { size: 12.5, mono: true, weight: 700, fill: C.part[r], op: of }); });
  }
  // driver
  s += machine(744, 150, 192, 200, 'driver', 'reçoit 3 lignes', { stroke: C.hdfs, sw: 2.5 });
  for (let r = 0; r < 2; r++) s += F(702, tys[r] + 85, 742, 230 + r * 30, prog(t, 13, 14), { color: C.part[r] });
  const tab = [['event_type', 'count'], ['view', '10'], ['cart', '4'], ['purchase', '3']];
  tab.forEach(([a1, b1], i) => {
    const op = prog(t, 14 + i * .2, 14.4 + i * .2);
    s += T(760, 222 + i * 22, a1, { size: 12, mono: true, weight: i ? 400 : 700, op }) + T(920, 222 + i * 22, b1, { size: 12, mono: true, anchor: 'end', weight: i ? 400 : 700, op });
  });
  s += legende(t, [[0, 'Le stage 0 a laissé, sur chaque executor, un bloc de shuffle par tâche du stage 1.'],
    [2, 'La tâche 0 du stage 1 va chercher le bloc 0 de CHAQUE tâche du stage 0 : toutes les lignes view.'],
    [4.8, 'Elle additionne les comptes partiels d’une même clé : c’est le reduce.'],
    [7, 'La tâche 1 (en même temps, sur l’autre executor) fait de même avec le bloc 1 : cart et purchase.'],
    [13, 'Les tâches renvoient leurs lignes au driver, qui affiche le résultat de show().']]);
  return s;
}};

// 7. MapReduce et Spark, terme à terme ---------------------------------------
SCENES['spark_vs_mapreduce'] = { duree: 18, draw(t) {
  let s = titre('Où sont le map et le reduce dans Spark ?');
  const lignes = [
    ['votre map(ligne), sur chaque ligne d’un bloc', 'stage 0 : filter, select, withColumn… sur chaque Row'],
    ['combiner (à écrire et activer vous-même)', 'agrégation partielle (partial_count), automatique'],
    ['shuffle : partitions sur disque local, HTTP', 'Exchange : shuffle write puis shuffle read'],
    ['reduce(clé, valeurs)', 'stage 1 : agrégation finale (HashAggregate)'],
    ['1 job = 1 map + 1 reduce ; résultat dans HDFS', '1 job = autant de stages que de shuffles, sans HDFS'],
    ['un conteneur YARN par tâche, relancé à chaque job', 'executors lancés une fois, cache en mémoire'],
  ];
  s += R(24, 50, 440, 34, { fill: '#f1f5f9', rx: 4 }) + T(244, 73, 'Hadoop MapReduce', { size: 15, weight: 700, anchor: 'middle' });
  s += R(496, 50, 440, 34, { fill: '#eff6ff', rx: 4 }) + T(716, 73, 'Spark', { size: 15, weight: 700, anchor: 'middle', fill: C.hdfs });
  lignes.forEach(([g, d], i) => {
    const y = 92 + i * 46, op = prog(t, .5 + i * 1.6, 1.1 + i * 1.6);
    s += R(24, y, 440, 38, { fill: '#ffffff', stroke: C.trait, rx: 4, op }) + T(36, y + 24, g, { size: 13, op });
    s += R(496, y, 440, 38, { fill: '#ffffff', stroke: C.hdfs, rx: 4, op }) + T(508, y + 24, d, { size: 13, op });
    s += F(466, y + 19, 494, y + 19, op, { color: C.doux, sw: 1.5 });
  });
  s += bandeau('Spark n’appelle pas Hadoop MapReduce : son propre moteur reprend l’idée map → shuffle → reduce', prog(t, 11, 11.6), 380);
  s += legende(t, [[0, 'Chaque morceau d’un job MapReduce a son équivalent dans un job Spark.'],
    [.5, 'Le « map » de Spark : les opérations étroites du premier stage, enchaînées sur chaque ligne.'],
    [2.1, 'Le combiner devient l’agrégation partielle, que Spark ajoute seul pour count, sum, avg…'],
    [3.7, 'Le shuffle existe toujours : c’est lui qui sépare deux stages.'],
    [5.3, 'Le « reduce » : l’opération après le shuffle, qui fusionne les résultats partiels d’une clé.'],
    [6.9, 'Différence de fond : Spark enchaîne plusieurs étapes dans un seul job, sans repasser par HDFS.'],
    [8.5, 'Les executors restent en vie tout le programme : pas de conteneur à relancer, un cache en mémoire.'],
    [11, 'Spark peut lire et écrire HDFS et tourner sur YARN, mais n’utilise pas le moteur MapReduce.']]);
  return s;
}};

// 8. RDD : partitions et lignage ---------------------------------------------
SCENES['spark_rdd'] = { duree: 19, draw(t) {
  let s = titre('Un RDD : des partitions + la recette pour les refaire');
  const cx = [30, 352, 690], cw = [260, 260, 246];
  const noms = ['RDD[1] textFile', 'RDD[2] map(→ (type, 1))', 'RDD[3] reduceByKey(+)'];
  noms.forEach((n, i) => { s += T(cx[i] + cw[i] / 2, 62, n, { size: 14, weight: 700, anchor: 'middle', mono: true, op: prog(t, i * 1.5, i * 1.5 + .5) }); });
  const panne = t >= 10, refait = prog(t, 12.5, 15);
  for (let p = 0; p < 4; p++) {
    const y = 76 + p * 80, perdue = p === 1 && panne, o1 = prog(t, 0, .5), o2 = prog(t, 1.5, 2);
    const relu = perdue && refait > 0 && refait < 1;
    s += R(cx[0], y, cw[0], 66, { fill: '#ffffff', stroke: C.blocs[p], sw: relu ? 3.5 : 2, op: o1 });
    s += T(cx[0] + 10, y + 20, `partition ${p} (bloc ${p + 1})`, { size: 12, weight: 700, fill: C.blocs[p], op: o1 });
    s += T(cx[0] + 10, y + 40, `"2026-08-01 …,${P[p][0][0]},…"`, { size: 11, mono: true, op: o1 });
    s += T(cx[0] + 10, y + 56, '… 5 lignes de texte', { size: 11, fill: C.doux, op: o1 });
    const coupe = perdue && refait < 1;
    s += R(cx[1], y, cw[1], 66, { fill: coupe ? C.rougeFond : '#ffffff', stroke: coupe ? C.rouge : C.blocs[p], sw: 2, op: o2, dash: coupe ? '6 4' : undefined });
    s += T(cx[1] + 10, y + 20, `partition ${p}` + (p === 1 ? ' (gardée en cache)' : ''), { size: 12, weight: 700, fill: coupe ? C.rouge : C.blocs[p], op: o2 });
    if (!coupe) s += T(cx[1] + 10, y + 44, `('${P[p][0][0]}', 1) ('${P[p][1][0]}', 1) …`, { size: 11, mono: true, op: o2 });
    else if (refait > 0) s += T(cx[1] + 10, y + 44, `recalcul : map(ligne) × 5…`, { size: 11, mono: true, fill: C.rouge, op: refait });
    else s += T(cx[1] + cw[1] / 2, y + 46, '✗ perdue', { size: 16, weight: 700, anchor: 'middle', fill: C.rouge });
    s += F(cx[0] + cw[0] + 2, y + 33, cx[1] - 4, y + 33, prog(t, 1.5, 2.2), { color: relu ? C.rouge : C.doux, sw: relu ? 3 : 1.5 });
  }
  s += T(cx[0] + cw[0] + 31, 408, 'étroite : 1 → 1', { size: 12, fill: C.doux, anchor: 'middle', op: prog(t, 2, 2.5) });
  for (let r = 0; r < 2; r++) {
    const y = 116 + r * 160, o3 = prog(t, 3, 3.5);
    s += R(cx[2], y, cw[2], 80, { fill: '#ffffff', stroke: C.part[r], sw: 2, op: o3 });
    s += T(cx[2] + 10, y + 22, `partition ${r}`, { size: 12, weight: 700, fill: C.part[r], op: o3 });
    s += T(cx[2] + 10, y + 50, r ? "('cart', 5) ('purchase', 4)" : "('view', 11)", { size: 12, mono: true, op: o3 });
    for (let p = 0; p < 4; p++) s += L(cx[1] + cw[1] + 2, 109 + p * 80, cx[2] - 2, y + 40, { color: C.part[r], op: o3 * .55 });
  }
  s += T(cx[1] + cw[1] + 50, 408, 'large : shuffle', { size: 12, weight: 700, fill: C.rouge, anchor: 'middle', op: prog(t, 3.5, 4) });
  s += puce(cx[1] + 40, 398, 'executor-2 tombe', C.rouge, { w: 150, h: 24, op: prog(t, 10, 10.4) * (1 - prog(t, 15.5, 16)), texte: C.rouge, fond: C.rougeFond });
  s += legende(t, [[0, 'textFile : un RDD de 4 partitions, une par bloc. Rien n’est encore lu.'],
    [1.5, 'map crée un nouveau RDD ; chaque partition dépend d’UNE partition du parent (dépendance étroite).'],
    [3, 'reduceByKey a besoin de toutes les partitions : dépendance large, donc shuffle et nouveau stage.'],
    [6, 'Un RDD ne contient pas de données « en dur » : il connaît son parent et la fonction à appliquer.'],
    [10, 'Si un executor tombe, la partition 1 qu’il gardait en cache est perdue…'],
    [12.5, '… Spark relit le bloc 2 et refait map, pour cette partition seulement : c’est le lignage.'],
    [16, 'Un DataFrame est compilé en un plan qui s’exécute sur ce même modèle de partitions.']]);
  return s;
}};

window.SCENES = SCENES;
window.__seek = (nom, t) => { document.getElementById('scene').innerHTML = SCENES[nom].draw(t); };
window.__duree = nom => SCENES[nom].duree;
