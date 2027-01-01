// Gente, animali e armi: sculture (js/modelli.js) montate su perni, animate via codice.
(() => {
const { fondi, M } = Mondo, G = Grafica, V3 = THREE.Vector3, mat = o => G.corpo(o);
const [sA, sB] = { alta: [20, 15], media: [16, 12], bassa: [10, 7] }[G.qualita], S = new THREE.SphereGeometry(1, sA, sB), P0 = new THREE.IcosahedronGeometry(1, 0), I1 = new THREE.SphereGeometry(1, sA * .6 | 0, sB * .6 | 0), K = new THREE.ConeGeometry(1, 1, 10), L = new THREE.CylinderGeometry(1, 1, 1, 14), B = new THREE.BoxGeometry(1, 1, 1);
const T = (r, t, a = 6.3) => new THREE.TorusGeometry(r, t, 7, 18, a), Cn = (a, b) => new THREE.CylinderGeometry(a, b, 1, 10);
const due = f => [-1, 1].flatMap(f);

// ---------- sculture: posizioni, normali, colori, materia e pelo arrivano compressi
const RIG = MODELLI.testa, dati = (() => { const b = atob(MODELLI.dati), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); MODELLI.dati = ''; return u.buffer; })();
const lineare = new Float32Array(256).map((_, i) => { const c = i / 255; return c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), cache = {};
function maglia(nome, k, liv, tinta) {
  const ch = nome + k + liv + (tinta || ''); if (cache[ch]) return cache[ch]; const d = RIG[nome].parti[k][liv], n = d.n, p = new Uint16Array(dati, d.o[0], n * 3), N = new Int8Array(dati, d.o[1], n * 3), c = new Uint8Array(dati, d.o[2], n * 3), m = new Uint8Array(dati, d.o[3], n * 3);
  const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), C = new Float32Array(n * 3), Q = new Float32Array(n * 2), l = new Float32Array(n); for (let i = 0; i < n * 3; i++) { P[i] = d.lo[i % 3] + p[i] / 65535 * d.s[i % 3]; Nn[i] = N[i] / 127; C[i] = lineare[c[i]] * (tinta ? tinta[i % 3] : 1); } for (let i = 0; i < n; i++) { Q[i * 2] = m[i * 3] / 255; Q[i * 2 + 1] = m[i * 3 + 1] / 255; l[i] = m[i * 3 + 2] / 1000; }
  const g = new THREE.BufferGeometry(); for (const [a, v, q] of [['position', P, 3], ['normal', Nn, 3], ['color', C, 3], ['aMateria', Q, 2]]) g.setAttribute(a, new THREE.BufferAttribute(v, q)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(dati, d.o[4], d.t * 3), 1)); g.userData.pelo = l; return cache[ch] = g;
}
const specchia = g => { if (g.userData.specchio) return g.userData.specchio; const q = new THREE.BufferGeometry(); for (const n in g.attributes) { const a = g.attributes[n], v = a.array.slice(); if (n === 'position' || n === 'normal') for (let i = 0; i < v.length; i += 3) v[i] *= -1; q.setAttribute(n, new THREE.BufferAttribute(v, a.itemSize)); } const I = g.index.array.slice(); for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } q.setIndex(new THREE.BufferAttribute(I, 1)); q.userData.pelo = g.userData.pelo; return g.userData.specchio = q; };
const materia = mat(), materialiPelo = {}, lampo = () => ({ emissive: { r: 0, setScalar(v) { this.r = v; } } });
// un pezzo scolpito con la sua versione leggera e, se serve, il pelo
function parte(a, padre, nome, k, { spec = false, den = 210, tinta = null, minuto = false } = {}) {
  const f = l => { const g = maglia(nome, k, l, tinta); return spec ? specchia(g) : g; }, o = G.pezzo(f(G.qualita === 'bassa' ? 1 : 0), materia); o.geoB = f(1); o.minuto = minuto; padre.add(o);
  if (G.GUSCI) { const pl = (l, n) => { const g = f(l), ch = 'pelo' + n; if (g.userData[ch] === undefined) g.userData[ch] = G.gusci(g, g.userData.pelo, n); return g.userData[ch]; }, p = pl(0, G.GUSCI); if (p) { const q = G.pezzo(p, materialiPelo[den] ||= G.pelo(den), false); q.geoB = pl(1, Math.max(5, G.GUSCI - 4)); padre.add(q); a.peli.push(q); } } return o;
}
// occhio: bulbo con iride e pupilla nette, piu' una palpebra che scende
const occhio = (r, iride, pelle) => cache['o' + r + iride + pelle] ||= (() => { const g = new THREE.SphereGeometry(r, 22, 26).rotateX(Math.PI / 2).toNonIndexed(), p = g.attributes.position, n = p.count, C = new Float32Array(n * 3), Q = new Float32Array(n * 2), c = new THREE.Color(), b = new THREE.Color(iride), v = new V3(), m = new V3(); for (let i = 0; i < n; i += 3) { m.set(0, 0, 0); for (let j = 0; j < 3; j++) m.add(v.fromBufferAttribute(p, i + j)); m.divideScalar(3 * r); const a = Math.acos(Math.min(1, m.z / m.length())); for (let j = 0; j < 3; j++) { if (a < .21) c.set('#060404'); else if (a < .47) c.copy(b).multiplyScalar(a > .41 ? .35 : .75 + a); else c.set('#cfc6ba').multiplyScalar(a < .8 ? 1 : .7); c.toArray(C, (i + j) * 3); Q[(i + j) * 2] = .06; } } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aMateria', new THREE.BufferAttribute(Q, 2)); g.deleteAttribute('uv');
  const l = new THREE.SphereGeometry(r * 1.10, 18, 9, 0, 6.2832, 0, 1.32).toNonIndexed(), q = l.attributes.position.count, D = new Float32Array(q * 3), W = new Float32Array(q * 2), k = new THREE.Color(pelle).multiplyScalar(.82); for (let i = 0; i < q; i++) { k.toArray(D, i * 3); W[i * 2] = .5; W[i * 2 + 1] = 1; } l.setAttribute('color', new THREE.BufferAttribute(D, 3)); l.setAttribute('aMateria', new THREE.BufferAttribute(W, 2)); l.deleteAttribute('uv'); return [g, l]; })();
const gruppo = (padre, [x, y, z]) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; }, sp = ([x, y, z]) => [-x, y, z];

// ---------- persone
const ARMATE = { tor1: 'lancia', tor2: 'clava', betulla: 'bastone' };
const arma = k => { const g = new THREE.Group(); for (const p in RIG[k].parti) { if (p === 't') continue; const o = G.pezzo(maglia(k, p, G.qualita === 'bassa' ? 1 : 0), materia); o.geoB = maglia(k, p, 1); g.add(o); } return g; };
function persona(nome) {
  const o = RIG[nome], g = new THREE.Group(), dentro = new THREE.Group(), a = { tipo: nome, g, dentro, h: o.h, m: lampo(), parla: 0, passo: 0, fase: Math.random() * 6, attacco: 0, peli: [] }, sc = o.h / 1.82; g.add(dentro); dentro.scale.setScalar(sc);
  parte(a, dentro, nome, 'c', { den: 210 }); a.testa = gruppo(dentro, o.collo); if (o.bimba) a.testa.scale.setScalar(1.52); else a.testa.scale.setScalar(1.08); parte(a, a.testa, nome, 't', { den: 260 }); parte(a, a.testa, nome, 'v', { den: 260 }); a.mand = gruppo(a.testa, o.cardine); parte(a, a.mand, nome, 'm', { den: 260 });
  const [gO, gP] = occhio(o.ro, o.iride, o.pelle); a.occhi = []; a.palp = []; for (const s of [-1, 1]) { const e = gruppo(a.testa, [o.occhi[0] * s, o.occhi[1], o.occhi[2]]), b = G.pezzo(gO, materia, false), l = G.pezzo(gP, materia, false); l.minuto = true; e.add(b, l); a.occhi.push(b); a.palp.push(l); }
  const arto = (k1, k2, p1, p2, s) => { const q = s < 0 ? sp : x => x, u = gruppo(dentro, q(p1)); parte(a, u, nome, k1, { spec: s < 0 }); const d = gruppo(u, q(p2)); parte(a, d, nome, k2, { spec: s < 0 }); return [u, d]; };
  [a.bd, a.ad] = arto('b', 'a', o.spalla, o.gomito, -1); [a.bs, a.as] = arto('b', 'a', o.spalla, o.gomito, 1); [a.gd, a.sd] = arto('g', 's', o.anca, o.ginocchio, -1); [a.gs, a.ss] = arto('g', 's', o.anca, o.ginocchio, 1);
  a.pugno = gruppo(a.ad, sp(o.mano)); const ar = ARMATE[nome]; if (ar) { a.arma = arma(ar); a.arma.rotation.x = Math.PI / 2; a.pugno.add(a.arma); }
  const alt = o.bimba ? .245 : .175; a.testaMondo = v => a.testa.getWorldPosition(v || new V3()).add(new V3(0, alt * sc, 0)); const ampia = o.veste ? .38 : 1, cur = nome === 'betulla' ? .10 : 0;
  a.anima = (t, dt, vel = 0) => {
    t += a.fase; a.passo += vel * dt * 1.9 / sc; const p = a.passo, s = Math.sin(p), c = Math.cos(p), q = Math.min(1, vel / 2.6), cor = Math.min(1, Math.max(0, (vel - 3) / 3)), pr = a.parla ? 1 : 0, A = (.48 + cor * .32) * q * ampia, re = Math.sin(t * 1.5); a.attacco = Math.max(0, a.attacco - dt * 2.4);
    dentro.position.y = (Math.abs(c) * .035 - .02) * q * sc; dentro.rotation.set(q * .05 + cor * .10 + cur, 0, s * .025 * q); dentro.rotation.y = s * .06 * q;
    a.gd.rotation.set(-s * A, 0, 0); a.gs.rotation.set(s * A, 0, 0); a.sd.rotation.x = q * ampia * (.08 + (.75 + cor * .6) * Math.max(0, c)); a.ss.rotation.x = q * ampia * (.08 + (.75 + cor * .6) * Math.max(0, -c));
    const bt = (t + a.fase * 3) % 4.3, ch = bt < .15 ? Math.sin(bt / .15 * Math.PI) : 0, gx = Math.sin(t * .9) > .55 ? .14 : Math.sin(t * .47) < -.6 ? -.16 : 0; for (const l of a.palp) l.rotation.x = -.13 + ch * .78; for (const e of a.occhi) { e.rotation.y += (gx * (1 - pr) - e.rotation.y) * Math.min(1, dt * 14); }
    a.mand.rotation.x = pr * (.03 + .20 * Math.abs(Math.sin(t * 10.5) * Math.sin(t * 6.3))); a.testa.rotation.set(Math.sin(t * 1.3) * .025 + pr * Math.sin(t * 4.2) * .05 - cur * .9 - q * .04, Math.sin(t * .6) * .07, pr * Math.sin(t * 2.7) * .05);
    let u = s * .42 * q * (1 + cor * .5), w = -u, eu = -.22 - q * .35 - cor * .8, ew = eu, zu = -.07 - re * .008, zw = .07 + re * .008; // u/eu: braccio destro, w/ew: sinistro
    if (pr) { const k = .5 + .5 * Math.sin(t * 1.7), j = .5 + .5 * Math.sin(t * 2.3 + 2); w -= .25 + .25 * k; ew = -.9 - .5 * Math.sin(t * 3.1) * .5 - .3 * k; zw += .10; if (!ar) { u -= .20 * j + .1; eu = -.5 - .7 * j; } } let inc = -.25;
    if (ar === 'bastone') { u = -.42 + s * .12 * q; eu = -.95; inc = -Math.PI / 2; } if (ar === 'lancia') { if (a.carica) { u = -2.35; eu = -.95; inc = -.05; w = -1.15; ew = -.25; } else { u = -.30 - a.attacco * 1.5; eu = -.95 + a.attacco * .8; inc = -1.25 + a.attacco * 1.2; } a.arma.visible = a.attacco < .15; } if (ar === 'clava') { if (a.carica) { u = -2.7; eu = -1.1; inc = -2.3; zu = -.25; } else { const k = a.attacco; u = -.45 - s * .25 * q - k * .7; eu = -1.05 + k * .9; inc = -1.35 + k * 2.1; } }
    if (a.suona) { u = -1.0; eu = -1.55; w = -1.1; ew = -1.5; zu = .32; zw = -.32; }
    a.bd.rotation.set(u, 0, zu); a.ad.rotation.x = eu; a.bs.rotation.set(w, 0, zw); a.as.rotation.x = ew; a.pugno.rotation.x = inc - u - eu;
    if (a.seduto) { a.gd.rotation.set(-1.35, 0, -.55); a.gs.rotation.set(-1.35, 0, .55); a.sd.rotation.x = a.ss.rotation.x = 1.25; a.bd.rotation.set(-.55, 0, 0); a.bs.rotation.set(-.55, 0, 0); a.ad.rotation.x = a.as.rotation.x = -.9; dentro.position.y = -.93 * sc; }
  };
  return a;
}

// ---------- quadrupedi: zampe in due pezzi, mandibola, coda
const TINTE = { branco: ['lupo', [.50, .42, .38]] };
function bestia(tipo) {
  const [nome, tinta] = TINTE[tipo] || [tipo, null], o = RIG[nome], g = new THREE.Group(), dentro = new THREE.Group(), a = { tipo, g, dentro, h: o.h, m: lampo(), vel0: o.vel, parla: 0, passo: 0, fase: Math.random() * 6, attacco: 0, raggio: o.raggio, lungo: o.lungo, peli: [], sella: o.sella }, den = o.peso ? (o.h > 4 ? 34 : o.h > 2 ? 46 : 80) : { cervo: 260 }[nome] || 170, P = (p, k) => parte(a, p, nome, k, { den, tinta }); g.add(dentro);
  P(dentro, 'c'); a.testa = gruppo(dentro, o.collo); P(a.testa, 't'); a.mand = gruppo(a.testa, o.cardine); if (o.parti.m) P(a.mand, 'm'); const [gO, gP] = occhio(o.ro, o.iride, o.palp); a.palp = []; for (const s of [-1, 1]) { const e = gruppo(a.testa, [o.occhi[0] * s, o.occhi[1], o.occhi[2]]), l = G.pezzo(gP, materia, false); e.rotation.y = s * .55; l.minuto = true; e.add(G.pezzo(gO, materia, false), l); a.palp.push(l); }
  a.gambe = [['f', -1], ['f', 1], ['h', -1], ['h', 1]].map(([k, s]) => { const q = s < 0 ? sp : x => x, u = gruppo(dentro, q(o[k + '_anca'])), d = gruppo(u, q(o[k + '_ginocchio'])); parte(a, u, nome, k + '1', { spec: s < 0, den, tinta }); parte(a, d, nome, k + '2', { spec: s < 0, den, tinta }); return { u, d, k }; }); a.coda = gruppo(dentro, o.coda); P(a.coda, 'd');
  a.testaMondo = v => a.testa.localToWorld((v || new V3()).set(0, o.occhi[1] - o.raggio * .1, o.occhi[2] * .8)); const pes = o.peso ? 1 : 0;
  a.anima = (tt, dt, vel = 0) => {
    const t = tt + a.fase, L = o.zampa; a.passo += vel * dt / (L * .92); const q = Math.min(1, vel / (pes ? 1.2 : 1.6)), ga = vel > (pes ? 4 : 4.5), s = a.passo; a.attacco = Math.max(0, a.attacco - dt * 2.6);
    const f = ga ? [0, .55, 2.75, 3.25] : [0, Math.PI, Math.PI * .5, Math.PI * 1.5], A = (ga ? .78 : pes ? .30 : .42) * q; a.gambe.forEach((z, i) => { const p = s + f[i], c = Math.max(0, Math.cos(p)); z.u.rotation.x = -Math.sin(p) * A; z.d.rotation.x = (z.k === 'f' ? 1 : -.75) * c * (ga ? 1.25 : .75) * q + (z.k === 'f' ? 0 : .12 * q); });
    dentro.position.y = (ga ? Math.abs(Math.sin(s + .6)) * .16 : Math.abs(Math.sin(s * 2)) * .012) * q * L; dentro.rotation.x = ga ? Math.sin(s + 1.2) * .085 * q : 0; dentro.rotation.z = ga ? 0 : Math.sin(s) * .018 * q; a.coda.rotation.set(-.25 * q * (ga ? 1 : .3) + Math.sin(t * 1.3) * .05, Math.sin(t * (a.amico ? 9 : 2)) * (a.amico ? .45 : .2), 0);
    a.testa.rotation.x = Math.sin(t * 1.2) * .04 + (a.bruca ? (o.h > 4 ? .18 : nome === 'cervo' ? 1.15 : .75) + Math.sin(t * 5) * .04 : 0) - a.attacco * .35 + (a.carica ? .30 : 0) + (ga ? .10 - Math.sin(s + 1.2) * .08 : 0); a.testa.rotation.y = Math.sin(t * .5) * .22 * (1 - q); a.mand.rotation.x = a.attacco > 0 ? .55 * Math.min(1, a.attacco * 1.6) : a.ringhia ? .14 + Math.sin(t * 22) * .03 : Math.max(0, Math.sin(t * .8)) * .05; const bt = (t * 1.1) % 3.7, ch = bt < .16 ? Math.sin(bt / .16 * Math.PI) : 0; for (const l of a.palp) l.rotation.x = -.30 + ch * .95;
  };
  return a;
}

// ---------- mani e armi in prima persona: l'impugnatura e' nell'origine, l'asta lungo y
const inVolo = k => { const g = maglia(k, 'x', G.qualita === 'bassa' ? 1 : 0).clone(); g.userData = {}; return g.rotateX(-Math.PI / 2); }, gFreccia = inVolo('freccia'), gLancia = inVolo('lancia');
const mAmbra = new THREE.MeshStandardMaterial({ color: '#ff9a2a', emissive: '#ff7a12', emissiveIntensity: .9, roughness: .16, flatShading: true }), gRete = maglia('rete', 't', G.qualita === 'alta' ? 0 : 1);
function inMano() {
  const m = mat(), g = new THREE.Group(), q = {}, liv = G.qualita === 'bassa' ? 1 : 0;
  const metti = (padre, geo, mt, p = [0, 0, 0], r = [0, 0, 0], sc = 1) => { const o = new THREE.Mesh(geo, mt); o.position.set(...p); o.rotation.set(...r); o.scale.setScalar(sc); padre.add(o); return o; };
  const mano = (padre, p, r, sin, chiusa) => { const a = maglia('mani', chiusa ? 'p' : 'x', liv); return metti(padre, sin ? specchia(a) : a, m, p, r); }, pezzo = (padre, k, p, r, sc) => metti(padre, maglia(k, 'x', liv), m, p, r, sc);
  const f = n => { const u = new THREE.Group(); g.add(u); q[n] = u; u.visible = false; return u; }, asse = (u, p, r) => { const h = new THREE.Group(); h.position.set(...p); h.rotation.set(...r); u.add(h); return h; };
  { const u = f('mani'); mano(u, [0, -.05, -.05], [.15, .1, .2], false, true); mano(u, [-.47, -.05, -.07], [.15, -.1, -.2], true, true); }
  { const u = asse(f('clava'), [0, -.05, -.04], [-.42, 0, .14]); pezzo(u, 'clava'); mano(u, [0, 0, 0], [.1, 0, 0]); }
  { const u = asse(f('torcia'), [0, -.05, -.04], [-.22, 0, -.06]); pezzo(u, 'torcia'); mano(u, [0, 0, 0], [.1, 0, 0], true); q.punta = asse(u, [0, .40, 0], [0, 0, 0]); }
  { const u = f('arco'), a = asse(u, [-.17, 0, -.10], [0, 0, 0]); pezzo(a, 'arco'); mano(a, [0, 0, -.15], [.1, .12, 0], true); q.freccia = metti(u, gFreccia, m); q.tiro = mano(u, [0, 0, 0], [.1, .2, .15], false, true); q.cimaArco = RIG.arco.punta; q.corda = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: '#efe4cc' })); q.corda.frustumCulled = false; u.add(q.corda); }
  { const u = asse(f('lancia'), [0, -.02, 0], [-Math.PI / 2 + .07, 0, .05]); pezzo(u, 'lancia', [0, -.05, 0]); mano(u, [0, 0, 0], [0, 2.55, 0]); }
  { const u = asse(f('rete'), [0, -.02, -.06], [0, .3, .06]); pezzo(u, 'rete', [0, 0, 0]); mano(u, [0, 0, 0], [.1, -.3, 0]); }
  { const u = asse(f('bastone'), [0, -.06, -.06], [-.20, 0, .10]); pezzo(u, 'bastone', [0, -.24, 0]); metti(u, maglia('bastone', 'g', liv), mAmbra, [0, -.24, 0]); mano(u, [0, 0, 0], [.1, 0, 0]); q.gemma = asse(u, [0, .45, 0], [0, 0, 0]); q.ambra = mAmbra; }
  { const u = asse(f('flauto'), [-.20, .02, -.20], [1.02, 0, .12]); pezzo(u, 'flauto', [0, 0, 0], [0, 0, 0], 1.2); mano(u, [0, -.07, 0], [-.7, .35, 0]); mano(u, [0, .07, 0], [-.7, -.35, 0], true); }
  g.parti = q; return g;
}
window.Animali = { crea: n => { const a = RIG[n] && RIG[n].tipo === 'persona' ? persona(n) : bestia(n); G.registra(a.g, a.h * 1.15 + (a.lungo || 0) * 1.6, a.m.emissive); return a; }, inMano, gFreccia, gLancia, gRete, materia };
})();
