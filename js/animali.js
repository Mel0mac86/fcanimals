// Gente e animali: forme semplici, perni alle giunture, animazione via codice.
(() => {
const { fondi, M } = Mondo, G = Grafica, V3 = THREE.Vector3;
const [sA, sB] = { alta: [20, 15], media: [16, 12], bassa: [10, 7] }[G.qualita], S = new THREE.SphereGeometry(1, sA, sB), P0 = new THREE.IcosahedronGeometry(1, 0), I1 = new THREE.SphereGeometry(1, sA * .6 | 0, sB * .6 | 0), K = new THREE.ConeGeometry(1, 1, 10), L = new THREE.CylinderGeometry(1, 1, 1, 14), B = new THREE.BoxGeometry(1, 1, 1);
const T = (r, t, a = 6.3) => new THREE.TorusGeometry(r, t, 7, 18, a), Cn = (a, b) => new THREE.CylinderGeometry(a, b, 1, 10), mat = o => G.corpo(o);
const due = f => [-1, 1].flatMap(f);

// ---------- persone
const PERSONE = {
  sasso: { h: 1.78, pelle: '#b67a55', capelli: '#3b241c', taglio: 'coda', barba: '#3b241c', veste: '#8a5a3a', pelo: '#c9a77c', segno: '#b5482e', tipo: 'spalla' },
  betulla: { h: 1.6, pelle: '#c58f6d', capelli: '#eeeae2', taglio: 'trecce', veste: '#7d4a35', pelo: '#efe4cc', segno: '#e0a02e', vecchia: 1, donna: 1, bastone: 1, curva: .16 },
  corno: { h: 1.84, pelle: '#a96d4a', capelli: '#7a3a1c', taglio: 'corto', barba: '#8c4522', barbona: 1, veste: '#5f5146', pelo: '#8a6a4c', grosso: 1.22, tipo: 'grembiule' },
  felce: { h: 1.66, pelle: '#8f5a3d', capelli: '#1f1715', taglio: 'riccio', veste: '#62734a', pelo: '#a8895f', donna: 1, segno: '#8fd3e8', tipo: 'foglie' },
  lontra: { h: 1.7, pelle: '#bd8460', capelli: '#5a3a26', taglio: 'caschetto', veste: '#3f6272', pelo: '#7c6049', donna: 1, tipo: 'rete' },
  ghianda: { h: 1.14, pelle: '#b67a55', capelli: '#54301d', taglio: 'ciuffi', veste: '#b9762f', pelo: '#e3cba4', donna: 1, bimba: 1 },
  brina: { h: 1.8, pelle: '#d2a78d', capelli: '#cfd9e2', taglio: 'lungo', veste: '#33566f', pelo: '#f1f6fa', donna: 1, segno: '#2f78a8', corona: 1 },
  tor1: { h: 1.78, pelle: '#c0967e', capelli: '#8b9097', taglio: 'cappuccio', veste: '#5c7385', pelo: '#dfe7ee', segno: '#2f78a8', armi: 'lancia' },
  tor2: { h: 1.92, pelle: '#b98c74', capelli: '#5b5f68', taglio: 'cappuccio', veste: '#41525f', pelo: '#aebccb', segno: '#2f78a8', armi: 'clava', grosso: 1.24, barba: '#5b5f68' }
};
for (const k in PERSONE) G.MATERIE[PERSONE[k].pelle] = [.5, 1]; G.MATERIE['#a5714f'] = [.5, 1];
function ricetta(o) {
  const g = o.grosso || 1, W = o.donna ? .92 : 1, v = o.veste, pe = o.pelo, sk = o.pelle, hr = o.capelli;
  const corpo = [[Cn(.2 * g * W, .25 * g * W), v, M(0, 1.14, 0, 1, .56, .72)], [Cn(.25 * g * W, .34 * g), v, M(0, .78, 0, 1, .42, .8)], [L, sk, M(0, 1.47, 0, .075, .16, .075)], [L, '#4b2f22', M(0, .92, 0, .265 * g * W, .07, .2 * g)]];
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; corpo.push([I1, i % 2 ? pe : '#fff8', M(Math.sin(a) * .21 * g, 1.38 + Math.cos(a) * -.02, Math.cos(a) * .15 * g, .1 * g, .085, .09 * g)]); } corpo.forEach(c => { if (c[1] === '#fff8') c[1] = pe; });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; corpo.push([K, i % 2 ? v : pe, M(Math.sin(a) * .29 * g, .56, Math.cos(a) * .24 * g, .085, .24, .05, Math.PI, 0, 0)]); }
  if (o.tipo === 'spalla') corpo.push([L, '#4b2f22', M(.0, 1.18, .0, .255, .05, .2, 0, 0, .7)], [K, '#efe4cc', M(-.07, 1.28, .2, .025, .11, .02, 2.7)], [K, '#efe4cc', M(.02, 1.26, .21, .025, .12, .02, 2.8)], [L, '#6d4c38', M(-.12, 1.22, -.24, .07, .52, .07, 0, 0, -.35)]);
  if (o.tipo === 'grembiule') corpo.push([B, '#a87a52', M(0, .88, .24 * g, .36, .66, .03, -.08)], [I1, '#3f4450', M(.1, .84, .31, .05, .08, .03)], [I1, '#5d6675', M(-.07, .88, .31, .045, .07, .03)]);
  if (o.tipo === 'foglie') for (let i = 0; i < 9; i++) corpo.push([S, i % 2 ? '#7f9a55' : '#4f6b3c', M(Math.sin(i * .7) * .25, 1.0 + (i % 3) * .1, Math.cos(i * .7) * .19, .045, .1, .02, 0, i * .7)]);
  if (o.tipo === 'rete') corpo.push([T(.24, .018), '#d8c39a', M(0, 1.2, 0, 1, .8, 1, 1.1, .5)], [T(.25, .018), '#d8c39a', M(0, 1.12, 0, 1, .8, 1, 2, .5)], [S, '#efe4cc', M(.14, 1.05, .19, .05, .03, .03)]);
  const occ = o.bimba ? .034 : .028, testa = [[S, sk, M(0, .14, 0, .135, .165, .145)], [S, sk, M(0, .045, .03, .105, .085, .11)], [S, sk, M(0, .125, .145, o.grosso ? .034 : .025, .034, .032)], [B, sk, M(0, .16, .135, .024, .07, .03, -.25)]];
  due(s => { testa.push([S, '#fdfaf2', M(s * .052, .165, .121, occ, occ * .72, .018)], [S, o.segno === '#2f78a8' ? '#2b5f86' : '#2a1a12', M(s * .051, .163, .134, occ * .56, occ * .62, .012)], [S, '#fff', M(s * .051 + .008, .172, .146, .005)], [B, o.vecchia ? hr : hr, M(s * .054, .208, .13, .056, .014, .02, 0, s * .2, s * (o.segno === '#2f78a8' ? .22 : -.08))], [S, sk, M(s * .136, .13, 0, .022, .04, .028)], [S, '#00000000'.slice(0, 7) === '#000000' ? sk : sk, M(s * .066, .1, .096, .04, .03, .024)]); return []; });
  if (o.segno) due(s => { testa.push([B, o.segno, M(s * .078, .112, .123, .046, .01, .012, 0, s * .6, s * .25)], [B, o.segno, M(s * .08, .09, .118, .038, .01, .012, 0, s * .6, s * .25)]); return []; });
  if (o.vecchia) due(s => { testa.push([B, '#a5714f', M(s * .05, .135, .139, .04, .006, .01, 0, 0, s * .2)]); return []; });
  const ca = (n, f) => { for (let i = 0; i < n; i++) testa.push(f(i)); }, calotta = [S, hr, M(0, .175, -.022, .15, .155, .15)];
  testa.push([S, hr, M(0, .252, .055, .125, .06, .1)]);
  if (o.taglio !== 'cappuccio') testa.push(calotta);
  if (o.taglio === 'coda') testa.push([S, hr, M(0, .28, -.14, .06, .06, .07)], [K, hr, M(0, .16, -.2, .055, .28, .05, Math.PI + .25)], [L, '#b5482e', M(0, .26, -.16, .035, .04, .035, .6)]);
  if (o.taglio === 'corto') ca(12, i => [I1, hr, M(Math.sin(i * .52) * .12, .25 + (i % 3) * .035, Math.cos(i * .52) * .1 - .03, .055)]);
  if (o.taglio === 'riccio') ca(26, i => [I1, hr, M(Math.sin(i * 2.4) * (.1 + i % 3 * .03), .14 + (i / 26) * .22, -.05 + Math.cos(i * 2.4) * (i < 12 ? -.08 - Math.abs(Math.cos(i)) * .06 : .09), .068)]);
  if (o.taglio === 'caschetto') testa.push([S, hr, M(0, .12, -.06, .155, .16, .11)], ...due(s => [[S, hr, M(s * .125, .1, .0, .04, .13, .08)]]));
  if (o.taglio === 'ciuffi') due(s => { testa.push([I1, hr, M(s * .15, .24, -.03, .065)], [L, '#b5482e', M(s * .125, .235, -.03, .03)]); return []; });
  if (o.taglio === 'trecce') due(s => { for (let i = 0; i < 6; i++) testa.push([S, i === 5 ? '#b5482e' : hr, M(s * (.13 + i * .004), .06 - i * .062, .055 + i * .012, .036 - i * .002)]); return []; });
  if (o.taglio === 'lungo') testa.push([S, hr, M(0, .0, -.1, .16, .3, .08)], ...due(s => [[S, hr, M(s * .13, .03, .0, .04, .22, .06)]]));
  if (o.taglio === 'cappuccio') { testa.push([S, pe, M(0, .17, -.045, .185, .2, .165)]); ca(13, i => [I1, pe, M(Math.sin(i / 12 * 5 - 2.5) * .165, .14 + Math.cos(i / 12 * 5 - 2.5) * .175, .065, .045)]); }
  if (o.corona) { ca(7, i => [K, i % 2 ? '#a9dcec' : '#eaf8fd', M((i - 3) * .045, .34 + (3 - Math.abs(i - 3)) * .03, .09 - Math.abs(i - 3) * .022, .022, .15 + (3 - Math.abs(i - 3)) * .035, .022, -.1, 0, -(i - 3) * .12)]); testa.push([T(.143, .016), '#efe4cc', M(0, .255, .0, 1, 1, 1, Math.PI / 2 + .12)]); }
  const mand = [[S, sk, M(0, -.005, .045, .07, .04, .07)], [B, o.barba ? '#8a4a3c' : '#a4523f', M(0, .022, .116, .05, .011, .012)]];
  if (o.barba) { const n = o.barbona ? 14 : 9; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2.5; mand.push([I1, o.barba, M(Math.sin(a) * .095, -.02 - (o.barbona ? .07 : .02) * Math.cos(a) - (i % 2) * .02, .02 + Math.cos(a) * .08, o.barbona ? .056 : .036, o.barbona ? .09 : .045, .04)]); } testa.push(...due(s => [[S, o.barba, M(s * .032, .075, .142, .034, .013, .014, 0, 0, -s * .25)]])); }
  const braccio = [[L, v, M(0, -.11, 0, .068 * g, .26, .068 * g)], [I1, pe, M(0, -.0, 0, .1 * g, .085, .1 * g)], [L, sk, M(0, -.34, .01, .046 * g, .28, .046 * g)], [L, '#6d4c38', M(0, -.42, .01, .053 * g, .05, .053 * g)], [S, sk, M(0, -.52, .015, .048 * g, .062, .05 * g)]];
  const gamba = [[L, '#6d4c38', M(0, -.18, 0, .083 * g, .4, .083 * g)], [Cn(.085 * g, .07 * g), pe, M(0, -.48, 0, 1, .28, 1)], [S, '#4b3226', M(0, -.63, .05, .072 * g, .05, .14)]];
  const palpebre = due(s => [[S, sk, M(s * .052, -occ * .74, .121, occ * 1.16, occ * .84, .0215)]]);
  return { palpebre, occhiY: .165 + occ * .76, corpo, testa: [0, 1.5, .02, testa, [0, .03, .0, mand]], braccio: [.26 * g, 1.34, 0, braccio], gamba: [.11 * g, .68, 0, gamba] };
}
const PERSONE_K = new Set(Object.keys(PERSONE)), cache = {}, materia = mat(), lampo = () => ({ emissive: { r: 0, setScalar(v) { this.r = v; } } });
const specchia = g => { const q = g.clone(), p = q.attributes; for (const n of ['position', 'normal']) for (let i = 0; i < p[n].count; i++) p[n].setX(i, -p[n].getX(i)); for (const n in p) { const a = p[n].array, k = p[n].itemSize; for (let i = 0; i < p[n].count; i += 3) for (let c = 0; c < k; c++) { const x = (i + 1) * k + c, y = (i + 2) * k + c, t = a[x]; a[x] = a[y]; a[y] = t; } } return q; };
const parte = (k, pezzi, _, specchio) => { const g = cache[k] || (cache[k] = fondi(typeof pezzi === 'function' ? pezzi() : pezzi)); const o = G.pezzo(specchio ? cache[k + '~'] || (cache[k + '~'] = specchia(g)) : g, materia); o.minuto = PERSONE_K.has(k.slice(0, -1)) && /[mp]$/.test(k); return o; };
const pelosa = (k, pezzi, colori, lung, den, rif, occhi = []) => { // mesh di pelo per una parte, o null
  if (!G.GUSCI) return null; if (!cache[k]) { const q = (typeof pezzi === 'function' ? pezzi() : pezzi).filter(p => colori.includes(p[1]) && p[0].type !== 'ConeGeometry' && p[0].type !== 'BoxGeometry'); if (!q.length) return null; const g = fondi(q), len = [], v = new V3(), s = new V3(); for (const [geo, , m] of q) { s.setFromMatrixScale(m); const a = Math.min(1, Math.min(s.x, s.y, s.z) / rif), n = geo.index ? geo.index.count : geo.attributes.position.count; for (let i = 0; i < n; i++) len.push(lung * (.35 + .65 * a)); } for (let i = 0; i < len.length; i++) { v.fromBufferAttribute(g.attributes.position, i); for (const [x, y, z, r] of occhi) { const d = Math.hypot(v.x - x, v.y - y, v.z - z); len[i] *= Math.min(1, Math.max(0, d / r - 1)); } } cache[k] = G.gusci(g, len); }
  return G.pezzo(cache[k], materialiPelo[den] ||= G.pelo(den), false); }, materialiPelo = {};
const ARMI = {
  lancia: () => [[L, '#7d5a42', M(0, 0, 0, .018, 1.9, .018)], [K, '#4a515e', M(0, 1.06, 0, .05, .26, .022)], [L, '#d8c39a', M(0, .92, 0, .027, .09, .027)], [K, '#cfe4ef', M(.05, .84, 0, .02, .16, .01, 0, 0, 2.6)]],
  clava: () => [[Cn(.04, .026), '#6d4c38', M(0, .2, 0, 1, .7, 1)], [I1, '#8b8a8f', M(0, .56, 0, .13, .15, .11)], [T(.07, .018), '#d8c39a', M(0, .48, 0, 1, 1, 1, 1.4)], [K, '#4a515e', M(.13, .57, 0, .035, .12, .035, 0, 0, -1.57)], [K, '#4a515e', M(-.13, .57, 0, .035, .12, .035, 0, 0, 1.57)]],
  bastone: () => [[L, '#6d4c38', M(0, 0, 0, .022, 1.5, .022)], [T(.09, .02, 4.6), '#6d4c38', M(0, .82, 0)], [P0, '#e0a02e', M(0, .82, 0, .04)], [K, '#fff8e8', M(.05, .66, 0, .02, .16, .01, 0, 0, 2.9)]]
};
function persona(nome) {
  const o = PERSONE[nome], r = cache['r' + nome] || (cache['r' + nome] = ricetta(o)), g = new THREE.Group(), dentro = new THREE.Group(), m = lampo(); g.add(dentro); dentro.scale.setScalar(o.h / 1.82); if (o.bimba) dentro.scale.setScalar(.66);
  const a = { tipo: nome, g, dentro, h: o.h, m, parla: 0, passo: 0, fase: Math.random() * 6, attacco: 0 }; dentro.add(parte(nome + 'c', r.corpo, m)); a.peli = []; const pelo = (k, pz, padre, c, l, den, rif) => { const q = pelosa(nome + k, pz, c, l, den, rif); if (q) { padre.add(q); a.peli.push(q); } }; pelo('pc', r.corpo, dentro, [o.pelo], .05, 120, .08);
  const perno = (n, [x, y, z, pz], s = 1) => { const p = new THREE.Group(); p.position.set(x * s, y, z); p.add(parte(nome + n, pz, m, s < 0)); dentro.add(p); return p; };
  a.testa = perno('t', r.testa); if (o.bimba) a.testa.scale.setScalar(1.45); const j = r.testa[4]; a.mand = new THREE.Group(); a.mand.position.set(j[0], j[1], j[2]); a.mand.add(parte(nome + 'm', j[3], m)); a.testa.add(a.mand); a.palp = new THREE.Group(); a.palp.position.y = r.occhiY; a.palp.add(parte(nome + 'p', r.palpebre, m)); a.testa.add(a.palp); pelo('pt', r.testa[3], a.testa, o.taglio === 'cappuccio' ? [o.pelo] : [o.capelli], o.taglio === 'cappuccio' ? .04 : .013, o.taglio === 'cappuccio' ? 130 : 210, .06); if (o.barba) pelo('pm', j[3], a.mand, [o.barba], .014, 210, .04);
  a.bd = perno('b', r.braccio); a.bs = perno('b', r.braccio, -1); a.gd = perno('g', r.gamba); a.gs = perno('g', r.gamba, -1);
  const k = o.armi || (o.bastone && 'bastone'); if (k) { a.arma = parte('a' + k, ARMI[k], m); a.arma.position.set(0, -.52, .05); a.arma.rotation.x = k === 'clava' ? 1.5 : k === 'lancia' ? 1.35 : .2; if (k === 'bastone') a.arma.position.y = -.32; a.bd.add(a.arma); }
  a.testaMondo = v => a.testa.getWorldPosition(v || new V3()).add(new V3(0, o.bimba ? .13 : .12, 0));
  a.anima = (t, dt, vel = 0) => {
    t += a.fase; a.passo += vel * dt * 2.1; const s = Math.sin(a.passo), q = Math.min(1, vel / 3), pr = a.parla ? 1 : 0; a.attacco = Math.max(0, a.attacco - dt * 2.4);
    dentro.position.y = Math.abs(Math.cos(a.passo)) * .05 * q; dentro.rotation.x = q * .1 + (o.curva || 0) * .5; a.gd.rotation.x = s * .8 * q; a.gs.rotation.x = -s * .8 * q;
    const bt = (t + a.fase * 3) % 4.3; a.palp.scale.y = bt < .16 ? 1 : a.parla ? .24 : .3; a.mand.rotation.x = pr * (.06 + .34 * Math.abs(Math.sin(t * 10.5) * Math.sin(t * 6.3))); a.testa.rotation.x = Math.sin(t * 1.3) * .03 + pr * Math.sin(t * 4.2) * .06 - (o.curva || 0) * .4; a.testa.rotation.z = pr * Math.sin(t * 2.7) * .07; a.testa.rotation.y = Math.sin(t * .6) * .08;
    a.bd.rotation.set(-s * .7 * q - pr * (.5 + Math.sin(t * 3.1) * .35), 0, .1); a.bs.rotation.set(s * .7 * q - pr * Math.max(0, Math.sin(t * 2.2 + 1)) * .8, 0, -.1); if (o.bastone) a.bd.rotation.x = -.35;
    if (o.armi === 'lancia') { a.bd.rotation.x = a.carica ? -2.7 : -.5 - a.attacco * 1.6; a.arma.rotation.x = a.carica ? 2.95 : 1.9; } if (o.armi === 'clava') a.bd.rotation.x = a.carica ? -2.9 : -.5 - s * .4 * q + a.attacco * .9; if (a.seduto) { a.bd.rotation.x = -.6; a.bs.rotation.x = -.6; a.gd.rotation.x = a.gs.rotation.x = -1.5; dentro.position.y = -.5; }
  };
  return a;
}

// ---------- quadrupedi
const BESTIE = {
  lupo: { h: 1.0, l: .52, r: .24, z: .58, c: '#6d6a6b', c2: '#cfc8bd', muso: .2, tr: .17, orec: 'punta', coda: 'folta', occ: '#e9b53a', vel: 7.2 },
  branco: { h: 1.0, l: .52, r: .24, z: .58, c: '#4b4240', c2: '#8d7c6c', muso: .2, tr: .17, orec: 'punta', coda: 'folta', occ: '#e9b53a', vel: 7.2 },
  lince: { h: .95, l: .52, r: .22, z: .5, c: '#c08f58', c2: '#f3e7d2', muso: .09, tr: .17, orec: 'ciuffo', coda: 'mozza', occ: '#9fd05a', macchie: '#6a4528', vel: 8 },
  orso: { h: 1.65, l: .72, r: .56, z: 1.02, c: '#5b3c2a', c2: '#8a6344', muso: .25, tr: .33, orec: 'tonda', coda: 'mozza', occ: '#1c1410', gobba: 1, vel: 6.4 },
  cervo: { h: 1.75, l: .98, r: .3, z: .68, c: '#96623c', c2: '#ead9bd', muso: .2, tr: .15, orec: 'lunga', coda: 'mozza', occ: '#1c1410', collo: .6, corna: 1, vel: 8.6 },
  cinghiale: { h: .95, l: .42, r: .34, z: .62, c: '#4d3b33', c2: '#7c6352', muso: .3, tr: .22, orec: 'punta', coda: 'filo', occ: '#1c1410', zanne: 1, gobba: 1, vel: 6.5 },
  mammut: { h: 4.4, l: 1.75, r: 1.35, z: 1.75, c: '#6b4530', c2: '#8a5c40', muso: .2, tr: .85, orec: 'tonda', coda: 'filo', occ: '#1c1410', mammut: 1, gobba: 1, vel: 1.4 },
  valanga: { h: 3, l: 1.0, r: 1.05, z: 1.75, c: '#aeb6bf', c2: '#e4ebf1', muso: .62, tr: .55, orec: 'punta', coda: 'filo', occ: '#2f78a8', rino: 1, gobba: 1, vel: 10 }
};
function bestia(nome) {
  const o = BESTIE[nome], g = new THREE.Group(), dentro = new THREE.Group(), m = lampo(); g.add(dentro); const y = o.l + o.r * .8, t = o.tr;
  const corpo = () => { const p = [[S, o.c, M(0, y, -.02, o.r, o.r * 1.05, o.z)], [S, o.c, M(0, y + o.r * .12, o.z * .5, o.r * 1.06, o.r * 1.12, o.z * .5)], [S, o.c2, M(0, y - o.r * .28, .05, o.r * .8, o.r * .8, o.z * .86)], [S, o.c, M(0, y + .02, -o.z * .62, o.r * .9, o.r * .95, o.z * .4)]];
    if (o.gobba) p.push([S, o.c, M(0, y + o.r * .62, o.z * .42, o.r * .7, o.r * .7, o.z * .45)]); const n = o.mammut || o.rino ? 34 : 14; for (let i = 0; i < n; i++) { const a = i * 2.4, u = (i / n - .5) * 1.7; p.push([K, i % 2 ? o.c : o.c2, M(Math.cos(a) * o.r * .85 * Math.sqrt(1 - u * u * .9), y - o.r * (o.mammut || o.rino ? .55 : -.5) + (i % 3) * .03, u * o.z, o.r * .18, o.r * (o.mammut || o.rino ? .9 : .5), o.r * .12, o.mammut || o.rino ? Math.PI : -.9)]); }
    if (o.macchie) for (let i = 0; i < 22; i++) { const a = -1.1 + (i % 5) * .55, u = (Math.floor(i / 5) / 4 - .5) * 1.5; p.push([S, o.macchie, M(Math.sin(a) * o.r * .98 * Math.sqrt(1 - u * u * .7), y + Math.cos(a) * o.r * Math.sqrt(1 - u * u * .7), u * o.z, .035, .03, .045)]); } return p; };
  const collo = o.collo || 0, tz = o.z * (o.rino ? .98 : .9) + t * .5, ty = y + o.r * (o.rino ? .15 : .55) + collo;
  const testa = () => { const p = [[S, o.c, M(0, 0, 0, t, t * .95, t * 1.1)], [S, o.c2, M(0, -t * .25, t * .7 + o.muso * .5, t * .55, t * .45, o.muso * .9 + t * .35)], [S, o.c, M(0, t * .02, t * .6 + o.muso * .4, t * .42, t * .4, o.muso * .8 + t * .4)], [S, '#1c1615', M(0, -t * .02, t * .95 + o.muso * 1.2, t * .2, t * .15, t * .14)], [S, o.c, M(0, -t * .6 - collo * .45, -t * .7 - collo * .2, t * .8, t * .8 + collo * .6, t * .85, .5)]];
    due(s => { const ex = s * t * .6, ey = t * .28, ez = t * .78; p.push([S, '#1c1410', M(ex, ey, ez, t * .17, t * .15, t * .12)], [S, o.occ, M(ex * 1.03, ey, ez + t * .06, t * .11, t * .11, t * .08)], [S, '#111', M(ex * 1.04, ey, ez + t * .13, t * .05)], [B, o.c, M(ex, ey + t * .18, ez + t * .05, t * .36, t * .08, t * .18, 0, 0, s * .28)]);
      const e = { punta: [K, M(s * t * .6, t * 1.1, -t * .15, t * .28, t * .8, t * .16, 0, 0, -s * .2)], ciuffo: [K, M(s * t * .62, t * 1.15, -t * .1, t * .3, t * .85, t * .16, 0, 0, -s * .25)], tonda: [S, M(s * t * .78, t * .85, -t * .2, t * .28, t * .3, t * .14)], lunga: [S, M(s * t * 1.1, t * .6, -t * .3, t * .5, t * .18, t * .1, 0, 0, s * .45)] }[o.orec]; if (!o.mammut) p.push([e[0], o.c, e[1]]); if (o.orec === 'ciuffo') p.push([K, '#2a1a14', M(s * t * .76, t * 1.72, -t * .1, t * .07, t * .55, t * .05, 0, 0, -s * .25)], [K, o.c2, M(s * t * .75, -t * .45, t * .2, t * .3, t * .8, t * .2, Math.PI, 0, -s * .3)]);
      if (o.corna) { const q = (x0, y0, x1, y1, w, z = 0) => { const d = Math.hypot(x1 - x0, y1 - y0); p.push([Cn(w * .6, w), '#d8c39a', M(s * (x0 + x1) / 2, (y0 + y1) / 2, z, 1, d, 1, 0, 0, -s * Math.atan2(x1 - x0, y1 - y0))]); }; q(.05, .1, .2, .42, .026); q(.2, .42, .38, .72, .022); q(.38, .72, .36, 1, .017); q(.2, .42, .1, .68, .016); q(.34, .64, .52, .84, .015); q(.12, .25, .1, .42, .016, .06); }
      if (o.zanne) p.push([K, '#efe4cc', M(s * t * .45, -t * .25, t * .7 + o.muso * 1.1, .025, .17, .025, .2, 0, -s * .5)]);
      if (o.mammut) p.push([new THREE.TorusGeometry(1.15, .11, 7, 14, 2.5), '#efe4cc', M(s * .5, -.25, .55, 1, 1, 1, 0, s > 0 ? -1.25 : -1.9, -2.7)], [S, o.c, M(s * .8, .05, -.15, .12, .42, .32)]); return []; });
    if (o.mammut) { for (let i = 0; i < 9; i++) p.push([S, o.c, M(0, -.2 - i * .24, .78 + Math.sin(i * .35) * .22, .27 - i * .02, .2, .26 - i * .02)]); p.push([S, o.c, M(0, .65, -.05, .6, .5, .55)], ...Array.from({ length: 8 }, (_, i) => [K, '#4f3223', M(Math.sin(i) * .3, 1, Math.cos(i) * .3, .13, .5, .1)])); }
    if (o.rino) p.push([K, '#d5e9f2', M(0, .5, 1.18, .17, 1.35, .15, .55)], [K, '#d5e9f2', M(0, .58, .62, .12, .6, .11, .25)], ...due(s => [[B, '#2f78a8', M(s * .5, .05, .45, .03, .09, .5, 0, 0, 0)], [B, '#2f78a8', M(s * .5, -.12, .42, .03, .09, .42)]])); return p; };
  const mand = () => [[S, o.c2, M(0, 0, .3 * t + o.muso * .5, t * .4, t * .16, o.muso * .75 + t * .3)], ...due(s => [[K, '#fdfaf2', M(s * t * .24, t * .18, t * .4 + o.muso * .9, t * .07, t * .22, t * .07)]])];
  const gamba = () => { const w = o.r * (o.mammut || o.rino ? .34 : .3), c = o.mammut || o.rino || nome === 'orso'; return [[S, o.c, M(0, 0, 0, w * 1.25, o.l * .42, w * 1.5)], [Cn(w * .85, w * (c ? .85 : .42)), o.c, M(0, -o.l * .5, 0, 1, o.l * .8, 1)], [S, c ? '#3a2a22' : o.corna ? '#2a1d17' : o.c2, M(0, -o.l * .93, w * .35, w * (c ? 1 : .62), o.l * .09, w * (c ? 1.2 : 1))]]; };
  const a = { tipo: nome, g, dentro, h: o.h, m, vel0: o.vel, parla: 0, passo: 0, fase: Math.random() * 6, attacco: 0, raggio: o.r, lungo: o.z }; dentro.add(parte(nome + 'c', corpo, m)); a.peli = []; const gr = o.mammut || o.rino, lp = gr ? .2 : { orso: .1, lupo: .065, branco: .065, lince: .045, cinghiale: .06, cervo: .022 }[nome], dn = gr ? 30 : { orso: 62, cervo: 120, cinghiale: 75 }[nome] || 100, pelo = (k, pz, padre, l, occ) => { const q = pelosa(nome + k, pz, [o.c, o.c2, o.macchie], l, dn, o.r * .5, occ); if (q) { padre.add(q); a.peli.push(q); } }; pelo('pc', corpo, dentro, lp); a.testa = new THREE.Group(); a.testa.position.set(0, ty, tz); a.testa.add(parte(nome + 't', testa, m)); a.mand = new THREE.Group(); a.mand.position.set(0, -t * .52, t * .45); a.mand.add(parte(nome + 'm', mand, m)); a.testa.add(a.mand); dentro.add(a.testa); pelo('pt', testa, a.testa, lp * .5, [...[-1, 1].map(s => [s * t * .62, t * .28, t * .84, t * .24]), [0, -t * .05, t * .95 + o.muso * 1.15, t * .45]]);
  a.gambe = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const p = new THREE.Group(); p.position.set(sx * o.r * .58, o.l, sz * o.z * .62); p.add(parte(nome + 'g', gamba, m)); pelo('pg', gamba, p, lp * .7); dentro.add(p); return p; });
  a.coda = new THREE.Group(); a.coda.position.set(0, y + o.r * .3, -o.z * .95); if (o.coda === 'folta') pelo('pd', [[S, o.c, M(0, -.08, -.2, .08, .09, .26, -.5)], [S, o.c2, M(0, -.22, -.42, .06, .07, .13, -.6)]], a.coda, .08); a.coda.add(parte(nome + 'd', () => o.coda === 'folta' ? [[S, o.c, M(0, -.08, -.2, .08, .09, .26, -.5)], [S, o.c2, M(0, -.22, -.42, .06, .07, .13, -.6)]] : o.coda === 'mozza' ? [[S, o.macchie || o.c, M(0, 0, -.06, .07, .08, .1)]] : [[L, o.c, M(0, -o.r * .45, -.06, .03 * o.r * 2, o.r, .03 * o.r * 2)], [S, o.c, M(0, -o.r, -.06, .07 * o.r * 1.6, .12 * o.r * 2, .07 * o.r * 1.6)]], m)); dentro.add(a.coda);
  a.testaMondo = v => a.testa.getWorldPosition(v || new V3());
  a.anima = (tt, dt, vel = 0) => { const t = tt + a.fase; a.passo += vel * dt * (o.mammut ? 1 : 1.9) / Math.max(.6, o.l * 1.2); const q = Math.min(1, vel / 2.5), c = vel > 4.5, s = a.passo; a.attacco = Math.max(0, a.attacco - dt * 2.6); a.gambe.forEach((p, i) => { p.rotation.x = Math.sin(s + (c ? (i < 2 ? 0 : 2.4) + (i % 2) * .5 : [0, Math.PI, Math.PI, 0][i])) * (c ? .95 : .5) * q; });
    dentro.position.y = Math.abs(Math.sin(s)) * (c ? .1 : .03) * q * o.l * 1.6; dentro.rotation.x = c ? Math.sin(s + 1) * .07 * q : 0; a.coda.rotation.y = Math.sin(t * (a.amico ? 9 : 2)) * (a.amico ? .55 : .25); a.testa.rotation.x = Math.sin(t * 1.2) * .05 + (a.bruca ? .95 + Math.sin(t * 5) * .06 : 0) - a.attacco * .4 + (o.rino && a.carica ? .35 : 0); a.testa.rotation.y = Math.sin(t * .5) * .2 * (1 - q); a.mand.rotation.x = a.attacco > 0 ? .6 * a.attacco : a.ringhia ? .18 + Math.sin(t * 22) * .05 : 0; };
  return a;
}

// ---------- mani e armi in prima persona
const PELLE = '#b67a55', avambraccio = (x, y, z, ry, rx = 1.25) => [[L, PELLE, M(x, y, z, .048, .36, .048, rx, 0, ry)], [L, '#c9a77c', M(x + ry * .2, y - .09, z + .2, .066, .18, .066, rx, 0, ry)], [L, '#b5482e', M(x - ry * .05, y + .02, z - .06, .052, .025, .052, rx, 0, ry)]], pugno = (x, y, z) => [[S, PELLE, M(x, y, z, .052, .058, .06)], ...[0, 1, 2, 3].map(i => [S, PELLE, M(x - .03, y + .036 - i * .024, z - .035, .03, .014, .022)])];
const penna = '#e9eff2', gFreccia = fondi([[L, '#8d6a50', M(0, 0, 0, .009, .8, .009, Math.PI / 2)], [K, '#4a515e', M(0, 0, -.45, .026, .11, .012, -Math.PI / 2)], [B, penna, M(0, .028, .34, .004, .05, .13)], [B, penna, M(.024, -.014, .34, .05, .004, .13)], [B, '#b5482e', M(-.024, -.014, .34, .05, .004, .13)]]), gLancia = fondi(ARMI.lancia().map(([g, c, m]) => [g, c, M(0, 0, 0, 1, 1, 1, -Math.PI / 2).multiply(m)]));
function inMano() {
  const m = mat(), g = new THREE.Group(), q = {}, f = (n, p) => { const u = new THREE.Group(); u.add(new THREE.Mesh(fondi(p), m)); g.add(u); q[n] = u; u.visible = false; return u; };
  f('mani', [...avambraccio(.06, -.1, .1, .25), ...pugno(.02, -.05, -.07), ...avambraccio(-.5, -.1, .1, -.25), ...pugno(-.46, -.05, -.07)]);
  f('clava', [...ARMI.clava().map(([a, c, k]) => [a, c, M(0, -.05, -.04, .95, .95, .95, -.55, 0, .12).multiply(k)]), ...avambraccio(.07, -.14, .14, .25), ...pugno(.01, -.05, -.02)]);
  f('torcia', [[L, '#6d4c38', M(0, .08, -.06, .02, .56, .02, -.25)], [I1, '#2b2528', M(0, .36, -.13, .055, .08, .055)], [L, '#d8c39a', M(0, .29, -.11, .032, .04, .032, -.25)], ...avambraccio(.07, -.14, .14, .25), ...pugno(.01, -.05, -.02)]);
  const ar = f('arco', [[new THREE.TorusGeometry(.5, .017, 6, 18, 1.9), '#7d5a42', M(.33, 0, -.25, 1, 1, 1, 0, Math.PI, -.95).multiply(M())], [L, '#b5482e', M(-.17, 0, -.25, .024, .1, .024)], [I1, '#c9a77c', M(-.15, .09, -.25, .03)], [I1, '#c9a77c', M(-.15, -.09, -.25, .03)], ...pugno(-.155, -.03, -.24), [L, PELLE, M(-.115, -.2, -.1, .04, .36, .04, -.68, 0, .2)], [L, '#b5482e', M(-.137, -.1, -.18, .045, .025, .045, -.68, 0, .2)], [L, '#c9a77c', M(-.05, -.44, .09, .058, .5, .058, -.68, 0, .2)]]); q.freccia = new THREE.Mesh(gFreccia, m); ar.add(q.freccia);
  q.corda = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: '#efe4cc' })); q.corda.frustumCulled = false; ar.add(q.corda);
  const la = f('lancia', [...avambraccio(.08, -.12, .16, .2), ...pugno(.01, -.02, .02)]); const l = new THREE.Mesh(gLancia, m); l.position.set(0, .01, -.2); la.add(l); q.fl = l;
  f('flauto', [[L, '#efe4cc', M(-.22, .0, -.2, .02, .42, .02, 1.1, 0, .1)], ...[0, 1, 2, 3].map(i => [S, '#3a2a22', M(-.21 - i * .006, .03 + i * .024, -.16 - i * .05, .007)]), ...pugno(-.19, -.05, -.16), ...pugno(-.25, .0, -.28), ...avambraccio(-.1, -.14, .03, .35), ...avambraccio(-.34, -.12, -.08, -.35)]);
  g.parti = q; return g;
}
window.Animali = { crea: n => { const a = PERSONE[n] ? persona(n) : bestia(n); G.registra(a.g, a.h * 1.15 + (a.lungo || 0) * 1.6, a.m.emissive); return a; }, inMano, gFreccia, gLancia };
})();
