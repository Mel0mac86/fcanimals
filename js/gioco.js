// Tramontana: partita, comandi, nemici, missioni, dialoghi.
(() => {
const $ = id => document.getElementById(id), V3 = THREE.Vector3, { quota, LUOGHI, mix, liscia, fondi, M } = Mondo, { opz, voce, fx } = Suono;
const TOUCH = matchMedia('(pointer:coarse)').matches, CHIAVE = 'tramontana-partita';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), scegli = a => a[Math.random() * a.length | 0];

// ---------- scena
const rend = new THREE.WebGLRenderer({ canvas: $('tela'), antialias: !TOUCH, powerPreference: 'high-performance' });
let dpr = Math.min(devicePixelRatio, TOUCH ? 1.25 : 1.5); rend.setPixelRatio(dpr);
rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap;
const scena = new THREE.Scene(); scena.fog = new THREE.Fog('#f3c795', 90, 430);
const cam = new THREE.PerspectiveCamera(74, 1, .05, 1200); cam.rotation.order = 'YXZ'; scena.add(cam);
scena.add(new THREE.HemisphereLight('#cfe6ee', '#d99c66', 2));
const sole = new THREE.DirectionalLight('#ffd9a0', 2.9), DIRSOLE = new V3(-.62, .62, -.55).normalize(); sole.castShadow = true;
sole.shadow.mapSize.setScalar(TOUCH ? 1024 : 2048); Object.assign(sole.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 220 }); sole.shadow.bias = -.0006; sole.shadow.normalBias = .06; scena.add(sole, sole.target);
const mondo = Mondo.crea(scena, TOUCH), { U, S } = mondo;
function misura() { rend.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } addEventListener('resize', misura); misura();

// ---------- particelle
const MAXP = 420, part = [], pMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), MAXP); pMesh.frustumCulled = false; pMesh.setColorAt(0, new THREE.Color()); scena.add(pMesh);
const o3 = new THREE.Object3D(), cT = new THREE.Color();
function schizzo(p, n, colori, { v = 4, su = 2, g = 9, dim = .07, vita = .7 } = {}) { for (let i = 0; i < n; i++) { if (part.length >= MAXP) part.shift(); part.push({ p: p.clone(), v: new V3((Math.random() - .5) * 2 * v, Math.random() * v + su - v * .3, (Math.random() - .5) * 2 * v), g, d: dim * (.5 + Math.random()), t: 0, f: vita * (.6 + Math.random() * .8), c: scegli(colori) }); } }
function aggParticelle(dt) { let n = 0; for (let i = part.length - 1; i >= 0; i--) { const q = part[i]; q.t += dt; if (q.t > q.f) { part.splice(i, 1); continue; } q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); o3.position.copy(q.p); o3.scale.setScalar(q.d * (1 - q.t / q.f)); o3.updateMatrix(); pMesh.setMatrixAt(n, o3.matrix); pMesh.setColorAt(n++, cT.set(q.c)); } pMesh.count = n; pMesh.instanceMatrix.needsUpdate = true; pMesh.instanceColor.needsUpdate = true; }

// ---------- stato
const gioc = { p: new V3(0, 3, 168), v: new V3(), yaw: 0, pitch: 0, terra: true, vita: 100, aculei: 24, mele: 3, ricarica: 0, ricresci: 0, mira: 0, acc: 0, passo: 0, colpito: 0, rinculo: 0, plana: false };
let modo = 'titolo', T = 0, st, nemici = [], boss = null, tInizio = 0;
const nuovoStato = () => ({ tegola: false, ghiro: false, libeccio: false, gazza: 0, chiave: false, fatte: [], diga: false, finale: null, mattonelle: [], ko: 0, sec: 0, posto: null });
const maxAculei = () => 24 + st.mattonelle.length * 3;
const salva = () => { st.sec += (performance.now() - tInizio) / 1000; tInizio = performance.now(); try { localStorage.setItem(CHIAVE, JSON.stringify(st)); } catch {} };
const leggi = () => { try { const s = JSON.parse(localStorage.getItem(CHIAVE)); return s && Array.isArray(s.fatte) ? { ...nuovoStato(), ...s } : null; } catch { return null; } };
st = nuovoStato();

// ---------- personaggi
const attore = (tipo, x, z, ry, y = quota(x, z)) => { const a = Animali.crea(tipo); a.g.position.set(x, y, z); a.g.rotation.y = a.ry = ry; a.x = x; a.z = z; scena.add(a.g); return a; };
const cast = {
  tegola: attore('tegola', 1.2, 137.2, .1), ghirigoro: attore('ghirigoro', LUOGHI.campane.x - 5, LUOGHI.campane.z + 9, .5),
  libeccio: attore('libeccio', LUOGHI.faro.x - 4, LUOGHI.faro.z + 9, .2), berenice: attore('berenice', 0, 0, 0, 30), lampria: attore('lampria', 0, 0, 0, -50), zolfo: attore('zolfo', 0, 0, 0, -50)
};
for (const k of ['tegola', 'ghirigoro', 'libeccio']) { const a = cast[k]; mondo.ostacoli.push({ x: a.x, z: a.z, r: .5, y0: -9, y1: a.g.position.y + 1.7 }); }
cast.zolfo.g.visible = false; cast.berenice.vola = true;
// fumetti sopra la testa
const segnale = (t, c) => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'); x.font = '54px Caprasimo,Georgia,serif'; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = '#0f2a55'; x.fillStyle = c; x.strokeText(t, 32, 51); x.fillText(t, 32, 51); return new THREE.CanvasTexture(k); };
const TX = { '!': segnale('!', '#ff6a4d'), '?': segnale('?', '#ffc928') };
const freccia = new THREE.Mesh(new THREE.ConeGeometry(.28, .6, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffc928' })); scena.add(freccia);

// ---------- armi
const arma = Animali.balestra(); arma.position.set(.24, -.22, -.5); arma.visible = false; cam.add(arma); arma.traverse(o => { o.castShadow = false; o.receiveShadow = true; });
const aculei = [], pianta = []; const mAc = new THREE.MeshLambertMaterial({ vertexColors: true });
const mSale = new THREE.MeshLambertMaterial({ color: '#fffaf0', emissive: '#8a7a66' }), gSale = new THREE.IcosahedronGeometry(.17, 1), sali = [], mele = [];
const gMela = fondi([[new THREE.IcosahedronGeometry(.16, 1), '#d9412f'], [new THREE.ConeGeometry(.07, .12, 5), '#d9412f', M(0, .18, 0, 1, 1, 1, Math.PI)]]);
const dirCam = () => new V3(0, 0, -1).applyEuler(cam.rotation);

function tira() {
  if (gioc.ricarica > 0) return; if (gioc.aculei < 1) { fx.vuoto(); gioc.ricarica = .25; return; }
  gioc.aculei--; gioc.ricarica = .34; gioc.ricresci = 1.1; gioc.rinculo = 1; fx.tiro();
  const d = dirCam(), sp = mix(.014, .002, gioc.mira) + Math.min(.02, Math.hypot(gioc.v.x, gioc.v.z) * .0012); d.x += (Math.random() - .5) * sp; d.y += (Math.random() - .5) * sp; d.z += (Math.random() - .5) * sp; d.normalize();
  const m = new THREE.Mesh(Animali.aculeoGeo, mAc); m.scale.setScalar(1.5); m.position.copy(cam.position).addScaledVector(d, .5); scena.add(m); aculei.push({ m, v: d.multiplyScalar(78), t: 0 });
  nemici.forEach(n => { if (n.stato === 'ronda' && n.a.g.position.distanceTo(gioc.p) < 16) n.sospetto = Math.max(n.sospetto, .55); });
}
function lancia() { if (gioc.mele < 1) { fx.vuoto(); return; } gioc.mele--; fx.salto(); const d = dirCam(), m = new THREE.Mesh(gMela, mAc); m.castShadow = true; m.position.copy(cam.position).addScaledVector(d, .6); scena.add(m); mele.push({ m, v: d.multiplyScalar(17).add(new V3(0, 4, 0)), t: 0 }); }
function esplodi(p) { fx.scoppio(); schizzo(p, 70, ['#d9412f', '#ff7a5c', '#8f1d2c', '#ffc928'], { v: 9, su: 4, dim: .14, vita: .9 }); for (const n of nemici) { const d = n.a.g.position.distanceTo(p); if (n.vivo && d < 7) ferisci(n, 95 * (1 - d / 10), false, p); } if (boss && boss.attivo) for (const g of boss.m.manometri) if (g.vita > 0 && boss.scoperto === g && g.pos.distanceTo(p) < 4.5) colpisciManometro(g); }
const segSfera = (a, d, l, c, r) => { const k = clamp(c.clone().sub(a).dot(d), 0, l); return a.clone().addScaledVector(d, k).distanceToSquared(c) < r * r ? k : -1; };
const tv = new V3();
function segno(testa) { const s = $('segno'); s.className = testa ? 'testa' : ''; s.animate([{ opacity: 1, transform: 'scale(.8)' }, { opacity: 0, transform: 'scale(1.25)' }], 260); }

function aggProiettili(dt) {
  for (let i = aculei.length - 1; i >= 0; i--) {
    const q = aculei[i]; q.t += dt; q.v.y -= 5 * dt; const l = q.v.length() * dt, d = q.v.clone().normalize(), a = q.m.position; let preso = null, k0 = l;
    const prova = (k, f) => { if (k >= 0 && k <= k0) { k0 = k; preso = f; } };
    for (const n of nemici) if (n.vivo) { const b = n.a.g.position, grosso = n.tipo === 'tasso'; prova(segSfera(a, d, l, tv.copy(b).setY(b.y + n.a.h * .82), grosso ? .4 : .3), () => ferisci(n, 100, true, a)); prova(segSfera(a, d, l, tv.copy(b).setY(b.y + n.a.h * .42), grosso ? .72 : .5), () => ferisci(n, 36, false, a)); }
    for (const c of S.campaneLista) prova(segSfera(a, d, l, c.pos, 1.15), () => suona(c));
    if (st.libeccio && st.gazza < 3 && cast.berenice.g.visible) prova(segSfera(a, d, l, cast.berenice.g.position.clone().add(tv.set(0, .6, 0)), 1.05), colpisciGazza);
    if (boss && boss.attivo) { for (const g of boss.m.manometri) prova(segSfera(a, d, l, g.pos, .85), () => { if (g.vita > 0 && boss.scoperto === g) colpisciManometro(g); else fx.scudo(); }); prova(segSfera(a, d, l, tv.copy(boss.m.g.position).add(new V3(0, 3, 0)), 2.1), () => { fx.scudo(); schizzo(a, 5, ['#ffc928', '#fff'], { dim: .04 }); }); }
    let muro = false; for (let s = .5; s < k0 + .5; s += .5) { tv.copy(a).addScaledVector(d, Math.min(s, k0)); if (mondo.colpisce(tv.x, tv.y, tv.z)) { k0 = Math.min(s, k0); muro = true; break; } }
    a.addScaledVector(d, k0); q.m.lookAt(tv.copy(a).sub(d)); 
    if (muro) { fx.terra(); schizzo(a, 4, ['#e3bd86', '#fff3d6'], { v: 1.5, dim: .04 }); pianta.push(q.m); if (pianta.length > 30) scena.remove(pianta.shift()); aculei.splice(i, 1); }
    else if (preso) { scena.remove(q.m); aculei.splice(i, 1); preso(); }
    else if (q.t > 3) { scena.remove(q.m); aculei.splice(i, 1); }
  }
  for (let i = sali.length - 1; i >= 0; i--) {
    const q = sali[i]; q.t += dt; q.v.y -= q.g * dt; q.m.position.addScaledVector(q.v, dt); const a = q.m.position; let via = q.t > 5;
    if (q.acqua && Math.random() < .5) schizzo(a, 1, ['#9fe3ea'], { v: .4, su: .1, dim: .07, vita: .3 });
    if (tv.copy(gioc.p).setY(gioc.p.y + (gioc.acc > .5 ? .5 : .85)).distanceTo(a) < q.r) { danno(q.d); via = true; } else if (mondo.colpisce(a.x, a.y, a.z)) via = true;
    if (via) { schizzo(a, q.acqua ? 14 : 7, q.acqua ? ['#9fe3ea', '#fff'] : ['#fff', '#f2e4c8'], { v: 3, dim: .06 }); scena.remove(q.m); sali.splice(i, 1); }
  }
  for (let i = mele.length - 1; i >= 0; i--) {
    const q = mele[i], a = q.m.position; q.t += dt; q.v.y -= 20 * dt; a.addScaledVector(q.v, dt); q.m.rotation.x += dt * 9;
    const tocca = nemici.some(n => n.vivo && n.a.g.position.distanceTo(a) < 1.5) || (boss && boss.attivo && boss.m.g.position.distanceTo(a) < 4); if (tocca || q.t > 4 || (q.t > .1 && mondo.colpisce(a.x, a.y, a.z))) { esplodi(a.clone()); scena.remove(q.m); mele.splice(i, 1); }
  }
}
function danno(d) {
  if (modo !== 'gioco' || gioc.vita <= 0) return; gioc.vita -= d; gioc.colpito = 1; fx.danno(); if (gioc.vita < 30 && gioc.vita > 0) voce.grida('s2');
  if (gioc.vita <= 0) { gioc.vita = 0; modo = 'svenuto'; voce.zitto(); $('nero').classList.add('si'); setTimeout(() => { rinasci(); $('nero').classList.remove('si'); modo = 'gioco'; voce.grida('s5'); }, 1500); }
}
function rinasci() {
  gioc.vita = 100; gioc.aculei = maxAculei(); gioc.mele = Math.max(3, gioc.mele); gioc.v.set(0, 0, 0); sali.forEach(q => scena.remove(q.m)); sali.length = 0;
  const p = st.posto || [0, 146, 0]; gioc.p.set(p[0], quota(p[0], p[1]), p[1]); gioc.yaw = p[2]; gioc.pitch = 0;
  nemici.forEach(n => { if (n.vivo && !n.diBoss) { n.stato = 'ronda'; n.sospetto = 0; n.vita = n.max; n.a.g.position.set(n.cx, quota(n.cx, n.cz), n.cz); } });
  if (boss) { nemici.filter(n => n.diBoss).forEach(togli); nemici = nemici.filter(n => !n.diBoss); boss.attesa = 3; boss.fase = 'pausa'; boss.scoperto = null; boss.m.manometri.forEach(g => { if (g.vita > 0) g.vita = 3; }); }
}

// ---------- nemici
const togli = n => { scena.remove(n.a.g); scena.remove(n.seg); };
function nemico(tipo, x, z, zona, diBoss) {
  const a = attore(tipo, x, z, Math.random() * 6.3), seg = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX['?'], depthTest: false })); seg.scale.setScalar(.7); seg.visible = false; scena.add(seg);
  const max = tipo === 'tasso' ? 210 : 72, n = { tipo, a, seg, zona, diBoss, cx: x, cz: z, vivo: true, vita: max, max, stato: 'ronda', sospetto: 0, meta: null, attesa: Math.random() * 3, tiro: 1 + Math.random() * 2, lato: Math.random() < .5 ? -1 : 1, vel: 0, t: 0, perso: 0, voce: Math.random() < .5 ? 0 : 1 };
  nemici.push(n); return n;
}
const ZONE = { mulino: [['donnola', 6, 12], ['donnola', 12, 2], ['donnola', -4, 16], ['donnola', 0, -12], ['tasso', 3, 2]], campane: [['donnola', -14, 2], ['donnola', 13, 2], ['donnola', -4, -12], ['donnola', 8, -8], ['tasso', 1, -4]], faro: [['donnola', 12, 6], ['donnola', -10, 1], ['donnola', -3, -8], ['donnola', 4, 12], ['tasso', 1, -3]] };
const STRADE = [[-54, 89], [-50, 86], [55, 87], [60, 84], [117, -36], [112, -40], [-101, -28], [-97, -33], [24, -106], [20, -100]];
function popola() {
  nemici.forEach(togli); nemici = [];
  for (const z in ZONE) if (!st.fatte.includes(z)) for (const [t, dx, dz] of ZONE[z]) nemico(t, LUOGHI[z].x + dx, LUOGHI[z].z + dz, z);
  STRADE.forEach(([x, z]) => { const v = x < -40 ? 'mulino' : x < 100 && z > 0 ? 'campane' : 'faro'; if (!st.fatte.includes(v)) nemico('donnola', x, z, 'strada'); });
}
const dist2 = (n, v = 1) => clamp(1.15 - n.a.g.position.distanceTo(gioc.p) / 42, 0, 1) * v;
function ferisci(n, d, testa, da) {
  if (!n.vivo) return; const ig = n.stato === 'ronda'; if (n.tipo === 'tasso' && testa) d = 62; if (ig) d *= 2.2;
  if (n.tipo === 'tasso' && !ig && !testa && n.stordito <= 0) { const v = tv.copy(da).sub(n.a.g.position).setY(0).normalize(), f = new V3(Math.sin(n.a.g.rotation.y), 0, Math.cos(n.a.g.rotation.y)); if (v.dot(f) > .55) { fx.scudo(); segno(false); d *= .15; } }
  n.vita -= d; segno(testa); testa ? fx.testa() : fx.colpo(); schizzo(n.a.testaMondo(), testa ? 12 : 6, ['#ffc928', '#fff3d6'], { v: 3, dim: .06 }); n.scossa = 1;
  if (n.vita <= 0) { n.vivo = false; n.t = 0; n.seg.visible = false; st.ko++; fx.ko(); if (Math.random() < .6) voce.grida(n.voce ? 'p3' : 'p4', dist2(n)); allerta(n.a.g.position, 15); zonaLibera(n.zona); if (Math.random() < .22) gioc.mele = Math.min(5, gioc.mele + 1); }
  else { n.stato = 'caccia'; n.sospetto = 1; allerta(n.a.g.position, 20); }
}
const allerta = (p, r) => nemici.forEach(n => { if (n.vivo && n.stato === 'ronda' && n.a.g.position.distanceTo(p) < r) { n.stato = 'caccia'; n.sospetto = 1; n.perso = 0; } });
function zonaLibera(z) { if (z === 'mulino' && !st.fatte.includes(z) && !nemici.some(n => n.vivo && n.zona === z)) setTimeout(() => modo === 'gioco' && voce.grida('mu2'), 1300); }
function muovi(n, x, z, v, dt) { const p = n.a.g.position; tv.set(x - p.x, 0, z - p.z); const d = tv.length(); if (d > .05) { tv.multiplyScalar(Math.min(v * dt, d) / d); p.x += tv.x; p.z += tv.z; } n.vel = mix(n.vel, d > .1 ? v : 0, .2); mondo.risolvi(p, .45, p.y); const q = quota(p.x, p.z); if (q < .3) { p.x -= tv.x * 1.5; p.z -= tv.z * 1.5; } p.y = q; return d; }
const gira = (n, x, z, k) => { const p = n.a.g.position, a = Math.atan2(x - p.x, z - p.z); let d = a - n.a.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); n.a.g.rotation.y += d * Math.min(1, k); };
function aggNemici(dt) {
  let caccia = 0;
  for (let i = nemici.length - 1; i >= 0; i--) {
    const n = nemici[i], p = n.a.g.position; n.scossa = Math.max(0, (n.scossa || 0) - dt * 5); n.stordito = Math.max(0, (n.stordito || 0) - dt);
    if (!n.vivo) { n.t += dt; n.a.dentro.rotation.x = -Math.min(1, n.t * 3) * 1.5; n.a.dentro.position.y = .15; if (Math.random() < .2 && n.t < 3) schizzo(n.a.testaMondo(), 1, ['#ffc928'], { v: .6, su: 1.5, g: 0, dim: .07 }); if (n.t > 4) { schizzo(p, 24, ['#f2e4c8', '#e3bd86'], { v: 2, dim: .14 }); togli(n); nemici.splice(i, 1); } continue; }
    const d = p.distanceTo(gioc.p); if (d > 95 && n.stato === 'ronda') { n.a.g.visible = d < 170; continue; } n.a.g.visible = true;
    const occ = tv.copy(p).setY(p.y + n.a.h * .85).clone(), io = new V3(gioc.p.x, gioc.p.y + (gioc.acc > .5 ? .7 : 1.1), gioc.p.z); n.controllo = (n.controllo || Math.random() * .2) - dt; if (n.controllo <= 0) { n.controllo = .2; n.vedo = d < 48 && mondo.vede(occ, io); }
    if (n.stato === 'ronda') {
      if (!n.meta) { n.attesa -= dt; n.vel *= .8; if (n.attesa <= 0) n.meta = [n.cx + (Math.random() - .5) * 13, n.cz + (Math.random() - .5) * 13]; }
      else { gira(n, n.meta[0], n.meta[1], dt * 5); n.mt = (n.mt || 0) + dt; if (muovi(n, n.meta[0], n.meta[1], 1.5, dt) < .6 || n.mt > 9) { n.meta = null; n.mt = 0; n.attesa = 1.5 + Math.random() * 4; if (Math.random() < .14) voce.grida(n.voce ? 'p5' : 'p6', dist2(n, .8)); } }
      const f = tv.set(Math.sin(n.a.g.rotation.y), 0, Math.cos(n.a.g.rotation.y)).dot(io.clone().sub(occ).setY(0).normalize()), portata = gioc.acc > .5 ? 14 : 27, cono = d < 3.5 || f > .35;
      if (n.vedo && cono && d < portata) { const era = n.sospetto; n.sospetto += dt * (1.7 - d / portata) * (gioc.acc > .5 ? .5 : 1.05); if (era < .4 && n.sospetto >= .4) voce.grida('p8', dist2(n)); } else n.sospetto = Math.max(0, n.sospetto - dt * .25);
      if (n.sospetto > .4) gira(n, gioc.p.x, gioc.p.z, dt * 3);
      if (n.sospetto >= 1) { n.stato = 'caccia'; n.perso = 0; fx.avviso(); voce.grida(n.voce ? 'p2' : 'p1', dist2(n)); allerta(p, 17); }
    } else {
      caccia++; gira(n, gioc.p.x, gioc.p.z, dt * (n.tipo === 'tasso' ? 3.2 : 7)); n.perso = n.vedo ? 0 : n.perso + dt;
      if (!n.diBoss && (n.perso > 11 || Math.hypot(p.x - n.cx, p.z - n.cz) > 62)) { n.stato = 'ronda'; n.sospetto = .2; n.meta = [n.cx, n.cz]; n.mt = -12; continue; }
      n.tiro -= dt;
      if (n.tipo === 'donnola') {
        n.cambio = (n.cambio || 1) - dt; if (n.cambio <= 0) { n.cambio = 1 + Math.random() * 2; n.lato *= -1; if (Math.random() < .07) voce.grida('p7', dist2(n)); }
        const vx = (gioc.p.x - p.x) / (d || 1), vz = (gioc.p.z - p.z) / (d || 1), av = n.vedo ? (d > 18 ? 1 : d < 9 ? -1 : 0) : 1; muovi(n, p.x + (vx * av - vz * n.lato * .8) * 3, p.z + (vz * av + vx * n.lato * .8) * 3, n.tiro < .35 ? .8 : 4.1, dt);
        if (n.tiro <= 0 && n.vedo && d < 38) { n.tiro = 1.7 + Math.random() * 1.6; fx.sale(dist2(n)); const da = occ.clone().add(new V3(0, -.3, 0)), t = d / 25, a = new V3(gioc.p.x + gioc.v.x * t * .6, gioc.p.y + .9 + d * .004, gioc.p.z + gioc.v.z * t * .6).sub(da).normalize(); a.x += (Math.random() - .5) * .07; a.z += (Math.random() - .5) * .07; sale(da.addScaledVector(a, .7), a.multiplyScalar(25), 9); }
      } else {
        if (n.carica > 0) { n.carica -= dt; muovi(n, p.x + n.dx * 4, p.z + n.dz * 4, 11, dt); if (d < 2 && !n.preso) { n.preso = true; danno(24); gioc.v.x += n.dx * 13; gioc.v.z += n.dz * 13; gioc.v.y = 5; } if (n.carica <= 0) { n.stordito = 1.7; n.tiro = 4; } schizzo(p, 1, ['#e3bd86'], { v: 1.5, dim: .15 }); }
        else if (n.stordito > 0) n.vel = 0; else if (n.tiro <= 0 && d < 17 && n.vedo) { n.prep = (n.prep || .65) - dt; n.a.pugno = true; n.vel = 0; if (n.prep <= 0) { n.prep = 0; n.a.pugno = false; n.carica = .95; n.preso = false; n.dx = (gioc.p.x - p.x) / d; n.dz = (gioc.p.z - p.z) / d; fx.avviso(); } } else if (d > 2.2) muovi(n, gioc.p.x, gioc.p.z, 3.3, dt);
      }
    }
    n.a.anima(T, dt, n.vel); n.a.dentro.rotation.z = Math.sin(n.scossa * 9) * n.scossa * .3 + (n.stordito > 0 ? Math.sin(T * 7) * .15 : 0); n.a.m.emissive.setScalar(n.scossa * .5);
    n.seg.visible = n.stato === 'caccia' ? n.perso < .1 : n.sospetto > .15; n.seg.material.map = TX[n.stato === 'caccia' ? '!' : '?']; n.seg.material.opacity = n.stato === 'caccia' ? .9 : .35 + n.sospetto * .6; n.seg.position.copy(p).setY(p.y + n.a.h + .65);
  }
  return caccia;
}
function sale(da, v, d, { g = 1.5, acqua = false, s = 1, r = .75 } = {}) { const m = new THREE.Mesh(gSale, acqua ? mAcq : mSale); m.scale.setScalar(s); m.position.copy(da); scena.add(m); sali.push({ m, v, d, g, acqua, r, t: 0 }); }
const mAcq = new THREE.MeshLambertMaterial({ color: '#4cc3d6', emissive: '#1b6c80', transparent: true, opacity: .85 });

// ---------- sorgenti
const INDICE = { mulino: 0, campane: 1, faro: 2 }, onda = [];
function accendi(nome, subito) {
  const i = INDICE[nome], l = LUOGHI[nome]; U.uVerdi.value[i].set(l.x, l.z, subito ? 105 : .1); mondo.ruscelli[i].visible = true; mondo.ruscelli[i].material.uniforms.uGiu.value = subito ? 1 : 0; if (!subito) onda.push({ i, t: 0 });
  mondo.soffioni.forEach(s => { if (s.sorgente === i) s.g.visible = true; });
}
function apriSorgente(nome) {
  st.fatte.push(nome); accendi(nome); fx.acqua(); const l = LUOGHI[nome]; st.posto = [l.x + 2, l.z + 12, Math.PI]; gioc.mele = Math.min(5, gioc.mele + 2); gioc.vita = 100;
  avviso('Sorgente riaperta', ['Ne mancano due', 'Ne manca una', 'La diga ora è aperta'][st.fatte.length - 1]); if (st.fatte.length === 3) mondo.apriCancelli(); salva();
  const radio = COPIONE.scene['radio' + st.fatte.length]; voce.sequenza([{ mulino: 'mu3', campane: 'zg5', faro: 'zl4' }[nome]], () => setTimeout(() => modo === 'gioco' && !voce.attiva && voce.sequenza(radio), 1800));
}
function aggOnde(dt) { for (const o of onda) { o.t += dt; const v = U.uVerdi.value[o.i]; v.z = Math.min(o.max || 105, v.z + dt * (o.max ? 42 : 15)); const g = mondo.ruscelli[o.i].material.uniforms.uGiu; g.value = Math.min(1, g.value + dt * .14); } }
const ordine = ['luna', 'foglia', 'sole']; let suonate = [];
function suona(c) {
  c.osc = 1; fx.campana({ luna: 392, foglia: 494, sole: 587 }[c.tipo]); schizzo(c.pos, 10, ['#ffc928', '#fff3d6'], { v: 3 }); if (st.fatte.includes('campane') || campaneOk || suonate[suonate.length - 1] === c.tipo) return;
  suonate.push(c.tipo); const k = suonate.length - 1;
  if (suonate[k] !== ordine[k]) { suonate = []; setTimeout(fx.sbaglio, 250); voce.grida('zg4'); avviso('', 'Ordine sbagliato'); }
  else if (k === 2) { campaneOk = true; avviso('', 'Le campane sono accordate. Gira la ruota!'); } else avviso('', `Campana ${k + 1} di 3`);
}
let campaneOk = false;
function colpisciGazza() {
  if (st.gazza >= 3 || T - (colpisciGazza.t || -9) < 2) return; colpisciGazza.t = T;
  st.gazza++; const g = cast.berenice; segno(true); fx.verso(); schizzo(g.g.position, 24, ['#20212e', '#fff', '#2a63b8'], { v: 3, g: 3, dim: .1, vita: 1.2 }); voce.grida('b' + st.gazza);
  if (st.gazza >= 3) { g.cade = true; }
}
function aggGazza(dt) {
  const g = cast.berenice, c = S.cima; g.g.visible = !st.chiave; if (st.chiave && modo !== 'dialogo') return; const p = g.g.position;
  if (g.cade) { const l = LUOGHI.faro, x = l.x - 7, z = l.z + 5, y = quota(x, z), v = tv.set(x - p.x, y - p.y, z - p.z), d = v.length(); if (d > .3) p.addScaledVector(v, Math.min(1, dt * 9 / d)); else { p.set(x, y, z); g.vola = false; g.giu = true; } if (g.giu) g.g.rotation.y = Math.atan2(gioc.p.x - p.x, gioc.p.z - p.z); }
  else { const v = .55 + st.gazza * .12, a = T * v, r = 15 + Math.sin(T * .37) * 4; p.set(c.x - 4 + Math.cos(a) * r, quota(c.x, c.z) + 9 + Math.sin(T * .9) * 3, c.z + 4 + Math.sin(a) * r); g.g.rotation.set(0, -a, -.35); }
  if (g.cade) g.g.rotation.z = 0; g.anima(T, dt, 0);
}

// ---------- dialoghi
let dlg = null;
function dialogo(nome, chi, fine) {
  modo = 'dialogo'; document.body.classList.add('cinema'); document.body.classList.remove('gioco'); $('hud').hidden = true; $('dialogo').hidden = false; $('scelte').replaceChildren(); voce.zitto(); if (TOUCH) $('tocco').hidden = true; else if (document.pointerLockElement) { cambioVoluto = true; document.exitPointerLock(); }
  tasti = {}; gioc.v.set(0, 0, 0); arma.visible = false; gioc.mira = 0;
  const z = cast.zolfo; z.g.visible = true; z.g.position.copy(gioc.p).setY(quota(gioc.p.x, gioc.p.z)); const a = chi.g.position; z.g.rotation.y = Math.atan2(a.x - gioc.p.x, a.z - gioc.p.z);
  if (!chi.fermo) chi.g.rotation.y = z.g.rotation.y + Math.PI; dlg = { passi: [...COPIONE.scene[nome]], chi, fine, lato: 1, scelta: null, t: 0, ultimo: null }; avanti();
}
function avanti() {
  if (!dlg) return; const p = dlg.passi.shift();
  if (!p) { const f = dlg.fine, r = dlg.scelta; dlg = null; cast.zolfo.g.visible = false; arma.visible = true; $('dialogo').hidden = true; document.body.classList.remove('cinema'); modo = 'gioco'; entra(); f && f(r); return; }
  if (Array.isArray(p)) { dlg.opzioni = p; $('scelte').replaceChildren(...p.map((r, i) => { const b = document.createElement('button'); b.textContent = `${i + 1}. ${COPIONE.battute[r[0]][1]}`; b.onclick = e => { e.stopPropagation(); risposta(i); }; return b; })); return; }
  if (COPIONE.battute[p][0] !== dlg.ultimo) { dlg.ultimo = COPIONE.battute[p][0]; dlg.taglio = true; dlg.t = 0; } voce.di(p, avanti);
}
function risposta(i) { if (!dlg || !dlg.opzioni || !dlg.opzioni[i]) return; dlg.scelta = i; dlg.passi.unshift(...dlg.opzioni[i]); dlg.opzioni = null; $('scelte').replaceChildren(); fx.tic(); avanti(); }
const pCam = new V3(), pOcc = new V3();
function camDialogo(dt) {
  const z = cast.zolfo, c = dlg.chi, parlaZ = dlg.opzioni ? true : voce.chi === 'zolfo' || (!voce.chi && dlg.ultimo === 'zolfo'), x = parlaZ ? z : c, y = parlaZ ? c : z, A = x.testaMondo(), B = y.testaMondo();
  const v = B.clone().sub(A).setY(0).normalize(), lat = new V3(-v.z, 0, v.x), dist = x.h * (c.lontano && !parlaZ ? 1.25 : 1.05) + .35; dlg.t += dt;
  pCam.copy(A).addScaledVector(v, dist).addScaledVector(lat, parlaZ ? -.62 : .62); pCam.y = Math.max(A.y + .1, quota(pCam.x, pCam.z) + .5); pCam.addScaledVector(v, -Math.min(.25, dlg.t * .03)); pOcc.copy(A); pOcc.y -= .1; pOcc.addScaledVector(lat, parlaZ ? .1 : -.1);
  cam.position.copy(pCam); cam.up.set(0, 1, 0); cam.lookAt(pOcc); cam.fov = 46; cam.updateProjectionMatrix();
}

// ---------- boss
function creaBoss() { const l = LUOGHI.diga, m = Animali.idrovora(); m.g.position.set(l.x, l.y, l.z - 9); scena.add(m.g); m.g.updateMatrixWorld(true); boss = { m, attivo: false, fase: 'pausa', attesa: 2, scoperto: null, ang: 0, colpi: 0, onde: [], vx: 1 }; mettiContessa(); }
function mettiContessa() { const c = cast.lampria; boss.m.g.add(c.g); c.g.position.set(0, 5.55, -.5); c.g.rotation.y = 0; c.fermo = true; c.lontano = true; }
function colpisciManometro(g) {
  g.vita--; segno(true); fx.testa(); fx.vapore(); schizzo(g.pos, 22, ['#fff', '#ffc928', '#c4703c'], { v: 5, dim: .09 }); barraBoss();
  if (g.vita <= 0) { boss.scoperto = null; g.vetro.material.color.set('#3a2a2a'); g.vetro.material.emissive.set('#000'); fx.scoppio(); boss.colpi++; boss.fase = 'pausa'; boss.attesa = 2.6; voce.zitto(); voce.grida('k' + boss.colpi);
    if (boss.colpi === 2) { const l = LUOGHI.diga; for (const s of [-1, 1]) { const n = nemico('donnola', l.x + s * 17, l.z + 6, 'diga', true); n.stato = 'caccia'; } } if (boss.colpi >= 3) fineBoss(); }
}
function barraBoss() { $('boss').lastElementChild.replaceChildren(...boss.m.manometri.map(g => { const s = document.createElement('span'), i = document.createElement('i'); i.style.width = g.vita / 3 * 100 + '%'; s.append(i); return s; })); }
function aggBoss(dt) {
  const b = boss, m = b.m, l = LUOGHI.diga, p = m.g.position; cast.lampria.anima(T, dt, 0); m.g.updateMatrixWorld(); m.manometri.forEach(g => g.q.getWorldPosition(g.pos)); m.c.scale.y = 1 + Math.sin(T * 12) * .006; if (!b.attivo) return;
  const d = Math.atan2(gioc.p.x - p.x, gioc.p.z - p.z) - m.g.rotation.y; m.g.rotation.y += clamp(Math.atan2(Math.sin(d), Math.cos(d)), -dt * .9, dt * .9);
  if (b.fase !== 'scoperto') { p.x += b.vx * dt * 2.4; if (Math.abs(p.x - l.x) > 11) b.vx = -Math.sign(p.x - l.x); m.ruote.forEach(r => r.rotation.x += dt * 2.4); } p.y = quota(p.x, p.z);
  if (gioc.p.distanceTo(p) < 4.4) { tv.copy(gioc.p).sub(p).setY(0).normalize(); gioc.v.addScaledVector(tv, 9); if (!b.urto || T - b.urto > 1) { b.urto = T; danno(12); } }
  b.attesa -= dt; b.tt = (b.tt || 0) - dt; const ira = b.colpi;
  if (b.fase === 'pausa' && b.attesa <= 0) { b.giro = (b.giro || 0) + 1; b.fase = b.giro % 3 === 1 ? 'bottiglie' : b.giro % 3 === 2 ? 'onda' : 'scoperto'; b.attesa = { bottiglie: 2.6, onda: 2.4, scoperto: 6.5 - ira * .6 }[b.fase]; b.tt = .4; b.n = 0; if (b.fase === 'scoperto') { b.scoperto = m.manometri.find(g => g.vita > 0); fx.vapore(); avviso('', 'Il manometro brilla: tira!'); } }
  else if (b.fase === 'bottiglie') { if (b.tt <= 0) { b.tt = .3 - ira * .05; fx.sale(.6); const da = new V3(0, 6.9, -1.6).applyMatrix4(m.g.matrixWorld), a = new V3(gioc.p.x + gioc.v.x * .6 + (Math.random() - .5) * 5, gioc.p.y, gioc.p.z + gioc.v.z * .6 + (Math.random() - .5) * 5), t = 1.25; sale(da, new V3((a.x - da.x) / t, (a.y - da.y) / t + 7 * t, (a.z - da.z) / t), 11, { g: 14, acqua: true, s: 2, r: 1.05 }); } if (b.attesa <= 0) { b.fase = 'pausa'; b.attesa = 1.1; } }
  else if (b.fase === 'onda') { if (b.tt <= 0 && b.n < 2 + (ira > 1)) { b.n++; b.tt = .95; fx.soffione(); const r = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 6, 60).rotateX(Math.PI / 2), mAcq); r.position.copy(p).setY(p.y + .3); scena.add(r); b.onde.push({ r, raggio: 3, preso: false }); } if (b.attesa <= 0) { b.fase = 'pausa'; b.attesa = 1.4; } }
  else if (b.fase === 'scoperto') { const g = b.scoperto; if (g) { const k = .5 + .5 * Math.sin(T * 14); g.vetro.material.emissive.setRGB(1, .12 + k * .35, .05); if (Math.random() < .5) schizzo(g.pos, 1, ['#fff'], { v: 1.5, su: 2, g: -2, dim: .16 }); } if (b.attesa <= 0) { if (g) g.vetro.material.emissive.set('#000'); b.scoperto = null; b.fase = 'pausa'; b.attesa = 1; } }
  for (let i = b.onde.length - 1; i >= 0; i--) { const o = b.onde[i]; o.raggio += dt * 13; o.r.scale.set(o.raggio, 9, o.raggio); const dd = Math.hypot(gioc.p.x - o.r.position.x, gioc.p.z - o.r.position.z); if (!o.preso && Math.abs(dd - o.raggio) < .7 && gioc.p.y < quota(gioc.p.x, gioc.p.z) + .55) { o.preso = true; danno(16); gioc.v.y = 6; } if (o.raggio > 34) { scena.remove(o.r); b.onde.splice(i, 1); } }
}
function pulisciBoss() { if (!boss) return; boss.onde.forEach(o => scena.remove(o.r)); boss.onde = []; sali.forEach(q => scena.remove(q.m)); sali.length = 0; nemici.filter(n => n.diBoss).forEach(togli); nemici = nemici.filter(n => !n.diBoss); $('boss').hidden = true; }
function fineBoss() {
  boss.attivo = false; pulisciBoss(); gioc.vita = 100; modo = 'attesa'; let k = 0; const iv = setInterval(() => { if (k++ > 6) return clearInterval(iv); fx.scoppio(); schizzo(tv.copy(boss.m.g.position).add(new V3((Math.random() - .5) * 4, 2 + Math.random() * 4, (Math.random() - .5) * 4)), 30, ['#fff', '#4cc3d6', '#c4703c'], { v: 7, dim: .16 }); boss.m.g.rotation.z = k * .025; }, 330);
  setTimeout(() => { const c = cast.lampria, b = boss.m.g.position; scena.add(c.g); const v = tv.copy(gioc.p).sub(b).setY(0).normalize().clone(); c.g.position.set(b.x + v.x * 5.5, 0, b.z + v.z * 5.5); c.g.position.y = quota(c.g.position.x, c.g.position.z); c.fermo = c.lontano = false; gioc.p.set(b.x + v.x * 8, 0, b.z + v.z * 8); gioc.p.y = quota(gioc.p.x, gioc.p.z); dialogo('finale', c, epilogo); }, 3200);
}
function epilogo(r) {
  st.finale = r; st.diga = true; salva(); modo = 'volo'; $('hud').hidden = true; $('tocco').hidden = true; document.body.classList.add('cinema'); document.body.classList.remove('gioco'); arma.visible = false; if (document.pointerLockElement) { cambioVoluto = true; document.exitPointerLock(); }
  const l = LUOGHI.diga; mondo.diga.getto.visible = true; mondo.diga.getto.material.uniforms.uGiu.value = 1; U.uVerdi.value[3].set(l.x, l.z, .1); mondo.ruscelli[3].visible = true; onda.push({ i: 3, t: 0, max: 420 }); fx.acqua(); fx.scoppio(); volo = { t: 0, rotta: ROTTE.fine, dur: 30 };
  voce.sequenza(COPIONE.scene[r === 0 ? 'epilogoA' : 'epilogoB'], () => setTimeout(() => { const m = Math.round(st.sec / 60); $('conti').innerHTML = `<dt>Tempo</dt><dd>${m} minut${m === 1 ? 'o' : 'i'}</dd><dt>Gabellieri storditi</dt><dd>${st.ko}</dd><dt>Mattonelle</dt><dd>${st.mattonelle.length} di 8</dd><dt>La Contessa</dt><dd>${r === 0 ? 'vende ombrelli altrove' : 'ripara i pozzi, gratis'}</dd>`; $('fine').hidden = false; try { localStorage.removeItem(CHIAVE); } catch {} modo = 'fine'; }, 1500));
}

// ---------- voli di camera
const curva = a => new THREE.CatmullRomCurve3(a.map(p => new V3(...p)));
const ROTTE = { titolo: [curva([[-60, 20, 190], [70, 26, 185], [165, 40, 60], [120, 46, -120], [-60, 62, -170], [-170, 44, -20]]), curva([[0, 9, 110], [0, 12, 110], [40, 14, 10], [40, 16, -50], [-20, 20, -60], [-40, 14, 10]])], intro: [curva([[-150, 46, 80], [-120, 30, 74], [-60, 54, -20], [60, 44, 20], [90, 30, 110], [14, 11, 180]]), curva([[-98, 16, 42], [-98, 14, 42], [-42, 30, -92], [0, 14, 20], [0, 5, 130], [0, 4.5, 163]])], fine: [curva([[-42, 34, -52], [-34, 38, -44], [20, 46, 10], [70, 40, 80], [34, 20, 168]]), curva([[-42, 28, -112], [-42, 26, -104], [-30, 10, 0], [0, 6, 100], [0, 6, 134]])] };
ROTTE.titolo.forEach(c => c.closed = true); let volo = { t: 0, rotta: ROTTE.titolo, dur: 150 };
function aggVolo(dt) { volo.t += dt; const k = volo.rotta === ROTTE.titolo ? (volo.t / volo.dur) % 1 : liscia(0, 1, Math.min(1, volo.t / volo.dur)); cam.position.copy(volo.rotta[0].getPoint(k)); cam.position.y = Math.max(cam.position.y, quota(cam.position.x, cam.position.z) + 5); cam.lookAt(volo.rotta[1].getPoint(k)); if (cam.fov !== 55) { cam.fov = 55; cam.updateProjectionMatrix(); } }

// ---------- comandi
const lasciati = []; // i rilasci valgono dal fotogramma dopo: cosi' un tocco brevissimo non va perso
let tasti = {}, lock = false, premuto = false, destro = false, cambioVoluto = false, usaPrima = false, cursore = null;
function entra() { document.body.classList.add('gioco'); $('hud').hidden = false; $('tocco').hidden = !TOUCH; if (!TOUCH) blocca(); }
function blocca() { try { const p = $('tela').requestPointerLock(); p && p.catch && p.catch(() => {}); } catch {} }
document.addEventListener('pointerlockchange', () => { const era = lock; lock = !!document.pointerLockElement; if (era && !lock) { if (cambioVoluto) cambioVoluto = false; else if (modo === 'gioco') pausa(true); } });
addEventListener('mousemove', e => { if (modo !== 'gioco' || TOUCH) return; if (lock || cursore) guarda(e.movementX, e.movementY); });
function guarda(dx, dy, k = 1) { if (Math.abs(dx) > 300 || Math.abs(dy) > 300) return; const s = .0022 * opz.sens * k * (1 - gioc.mira * .5); gioc.yaw -= dx * s; gioc.pitch = clamp(gioc.pitch - dy * s * (opz.inverti ? -1 : 1), -1.5, 1.5); }
$('tela').addEventListener('mousedown', e => { if (modo !== 'gioco' || TOUCH) return; if (!lock) { blocca(); cursore = { x: e.clientX, y: e.clientY }; if (e.button === 0) premuto = true; return; } if (e.button === 0) premuto = true; if (e.button === 2) destro = true; });
addEventListener('mouseup', e => { if (e.button === 0) lasciati.push(() => { premuto = false; }); if (e.button === 2) destro = false; cursore = null; }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { tasti = {}; premuto = destro = false; });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.code !== 'Escape') return; if (e.repeat) { if (modo === 'gioco') e.preventDefault(); return; }
  if (e.code === 'KeyT' && modo !== 'titolo') cambiaSott(!opz.sottotitoli);
  if (modo === 'dialogo') { if (/^(Digit|Numpad)[12]$/.test(e.code)) risposta(+e.code.slice(-1) - 1); else if (['Space', 'Enter', 'KeyE'].includes(e.code) && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); voce.salta(); } return; }
  if (modo === 'volo') { if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); voce.salta(); } return; }
  if (modo === 'pausa' && e.code === 'Escape') { if (!$('opzioni').hidden || !$('comandi').hidden) chiudiFogli(); else pausa(false); return; }
  if (modo !== 'gioco') return; tasti[e.code] = true; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.code === 'KeyG') lancia(); if (e.code === 'Escape' || e.code === 'KeyP') pausa(true);
});
addEventListener('keyup', e => { const t = tasti; lasciati.push(() => { t[e.code] = false; }); });
// tocco
const leva = { x: 0, y: 0, id: null }, occhio = { id: null, x: 0, y: 0 }, bott = {};
if (TOUCH) {
  document.body.classList.add('touch');
  $('tela').addEventListener('pointerdown', e => { if (modo !== 'gioco') return; $('tela').setPointerCapture(e.pointerId); if (e.clientX < innerWidth * .42 && leva.id === null) { leva.id = e.pointerId; const r = $('leva').getBoundingClientRect(); leva.cx = r.x + r.width / 2; leva.cy = r.y + r.height / 2; muoviLeva(e); } else if (occhio.id === null) { occhio.id = e.pointerId; occhio.x = e.clientX; occhio.y = e.clientY; } });
  const muoviLeva = e => { let x = (e.clientX - leva.cx) / 56, y = (e.clientY - leva.cy) / 56; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } leva.x = x; leva.y = y; $('leva').firstElementChild.style.transform = `translate(${x * 42}px,${y * 42}px)`; };
  $('tela').addEventListener('pointermove', e => { if (e.pointerId === leva.id) muoviLeva(e); else if (e.pointerId === occhio.id) { guarda(e.clientX - occhio.x, e.clientY - occhio.y, 2.3); occhio.x = e.clientX; occhio.y = e.clientY; } });
  const su = e => { if (e.pointerId === leva.id) { leva.id = null; leva.x = leva.y = 0; $('leva').firstElementChild.style.transform = ''; } if (e.pointerId === occhio.id) occhio.id = null; }; $('tela').addEventListener('pointerup', su); $('tela').addEventListener('pointercancel', su);
  [...document.querySelectorAll('#tocco button'), $('azione')].forEach(b => { const k = b.dataset.t || 'usa'; let x, y; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); bott[k] = true; x = e.clientX; y = e.clientY; if (k === 'mela') lancia(); if (k === 'pausa') pausa(true); if (k === 'mira') destro = !destro; }); b.addEventListener('pointermove', e => { if (bott[k] && k === 'tira') { guarda(e.clientX - x, e.clientY - y, 2); x = e.clientX; y = e.clientY; } }); const g = () => lasciati.push(() => { bott[k] = false; }); b.addEventListener('pointerup', g); b.addEventListener('pointercancel', g); });
}

// ---------- giocatore
function aggGiocatore(dt) {
  const g = gioc, su = tasti.Space || bott.salta, acc = tasti.KeyC || tasti.ControlLeft; let mx = (tasti.KeyD || tasti.ArrowRight ? 1 : 0) - (tasti.KeyA || tasti.ArrowLeft ? 1 : 0) + leva.x, mz = (tasti.KeyS || tasti.ArrowDown ? 1 : 0) - (tasti.KeyW || tasti.ArrowUp ? 1 : 0) + leva.y; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const corre = (tasti.ShiftLeft || tasti.ShiftRight || Math.hypot(leva.x, leva.y) > .96) && mz < -.3 && !acc && g.mira < .3; g.acc += ((acc ? 1 : 0) - g.acc) * Math.min(1, dt * 11); g.mira += ((destro ? 1 : 0) - g.mira) * Math.min(1, dt * 12);
  const suolo = quota(g.p.x, g.p.z), bagnato = suolo < -.5 && g.p.y < .1 && !sulMolo(), vmax = (corre ? 9.6 : 5.6) * (1 - g.acc * .5) * (1 - g.mira * .35) * (bagnato ? .55 : 1) * (g.plana ? 2.1 : 1), s = Math.sin(g.yaw), c = Math.cos(g.yaw), ax = (mx * c + mz * s) * vmax, az = (-mx * s + mz * c) * vmax, k = Math.min(1, dt * (g.terra ? 11 : 2.6));
  g.v.x += (ax - g.v.x) * k; g.v.z += (az - g.v.z) * k;
  if (g.terra && su && !g.saltato) { g.v.y = 8.2; g.terra = false; fx.salto(); } const eraPlana = g.plana; g.plana = !g.terra && su && g.saltato === false && g.v.y < 0 || (g.plana && su && !g.terra); if (su && !g.saltato && !g.terra && g.v.y < 2) g.plana = true; g.saltato = su;
  if (!g.terra && su && g.v.y < -1) g.plana = true; if (!su) g.plana = false; if (g.plana && !eraPlana && g.p.y > suolo + 7) voce.grida('s4');
  g.v.y -= (g.plana ? 6 : 21) * dt; if (g.plana) g.v.y = Math.max(g.v.y, -2.6); g.p.addScaledVector(g.v, dt);
  for (const q of mondo.soffioni) if (q.g.visible && Math.hypot(g.p.x - q.x, g.p.z - q.z) < 1.25 && g.p.y < quota(q.x, q.z) + 2) { g.v.y = 21; g.terra = false; g.plana = false; fx.soffione(); schizzo(g.p, 30, ['#9fe3ea', '#fff'], { v: 5, su: 7, dim: .1 }); }
  mondo.risolvi(g.p, .4, g.p.y); const r = Math.hypot(g.p.x, g.p.z); if (r > 212) { g.p.x *= 212 / r; g.p.z *= 212 / r; }
  const base = Math.max(-.75, quota(g.p.x, g.p.z), sulMolo() && g.p.y > 1 ? 1.68 : -9); if (g.p.y <= base || (g.terra && g.p.y < base + .45 && g.v.y <= 0)) { if (!g.terra && g.v.y < -9) { fx.terra(); g.rinculo = .5; } g.p.y = base; g.v.y = 0; g.terra = true; } else g.terra = false;
  const v = Math.hypot(g.v.x, g.v.z); if (g.terra && v > 1) { const pr = g.passo; g.passo += v * dt * .62; if (Math.floor(pr) !== Math.floor(g.passo)) fx.passo(); }
  g.ricarica -= dt; g.ricresci -= dt; if (g.ricresci <= 0 && g.aculei < maxAculei()) { g.aculei++; g.ricresci = .55; } if (premuto || bott.tira || tasti.KeyF) tira(); g.colpito = Math.max(0, g.colpito - dt * 1.8); g.rinculo = Math.max(0, g.rinculo - dt * 5.5);
  const b = Math.sin(g.passo * Math.PI * 2) * Math.min(1, v / 6) * (1 - g.mira); cam.position.set(g.p.x, g.p.y + 1.32 - g.acc * .5 + Math.abs(b) * .045, g.p.z); cam.rotation.set(g.pitch + g.rinculo * .012, g.yaw, (g.plana ? -mx * .07 : 0) + g.colpito * .03 * Math.sin(T * 30)); const fov = mix(74, 42, g.mira) + (corre && v > 6 ? 5 : 0) + (g.plana ? 8 : 0); if (Math.abs(cam.fov - fov) > .1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 10); cam.updateProjectionMatrix(); }
  arma.position.set(mix(.25, 0, g.mira) + b * .011, mix(-.23, -.115, g.mira) + Math.abs(b) * .012 - g.rinculo * .01, mix(-.5, -.42, g.mira) + g.rinculo * .07); arma.rotation.set(g.rinculo * .09 + (corre && v > 6 ? -.25 : 0), (corre && v > 6 ? .45 : 0) * (1 - g.mira), 0); arma.aculeo.visible = g.ricarica < .1 && g.aculei > 0;
}
const sulMolo = () => Math.abs(gioc.p.x) < 2.1 && gioc.p.z > 160 && gioc.p.z < 188;

// ---------- interazioni
let tieni = 0;
function aggAzioni(dt) {
  const p = gioc.p, vicino = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r, usa = tasti.KeyE || bott.usa, scatto = usa && !usaPrima; let a = null; usaPrima = usa;
  for (const k of ['tegola', 'ghirigoro', 'libeccio']) if (vicino(cast[k].x, cast[k].z, 3.2) && !nemici.some(n => n.vivo && n.stato === 'caccia' && n.a.g.position.distanceTo(p) < 30)) a = { t: `Parla con ${COPIONE.nomi[k]}`, f: () => parla(k) };
  if (cast.berenice.giu && !st.chiave && vicino(cast.berenice.g.position.x, cast.berenice.g.position.z, 3.6)) a = { t: 'Parla con Berenice', f: () => dialogo('gazza', cast.berenice, () => { st.chiave = true; cast.berenice.giu = false; fx.preso(); avviso('', 'Hai la chiave del faro'); salva(); }) };
  for (const n in INDICE) if (!st.fatte.includes(n) && st.tegola) { const r = S[n].position; if (vicino(r.x, r.z, 2.9)) { const no = n === 'mulino' ? nemici.some(q => q.vivo && q.zona === n) && 'Prima i gabellieri' : n === 'campane' ? !campaneOk && 'Le campane non sono accordate' : !st.chiave && 'Serve la chiave di Berenice'; a = no ? { t: no } : { t: 'Tieni premuto: gira la ruota', lungo: 2, ruota: S[n], f: () => apriSorgente(n) }; } }
  if (!a) for (const f of mondo.fichi) if (f.f.visible && vicino(f.x, f.z, 2.3)) { a = { t: "Mangia i fichi d'India", f: () => { f.f.visible = false; f.attesa = 50; gioc.vita = Math.min(100, gioc.vita + 45); gioc.aculei = maxAculei(); fx.mangia(); schizzo(tv.set(f.x, quota(f.x, f.z) + 2, f.z), 12, ['#e8403a', '#f28a2e'], { v: 2 }); if (Math.random() < .4) voce.grida('s1'); } }; break; }
  for (const f of mondo.fichi) if (!f.f.visible && (f.attesa -= dt) < 0) f.f.visible = true;
  for (const m of mondo.mattonelle) if (m.m.visible && m.m.position.distanceTo(p) < 2.2) { m.m.visible = false; st.mattonelle.push(m.i); fx.preso(); gioc.aculei = maxAculei(); voce.grida('s3'); avviso('', `Mattonella ${st.mattonelle.length} di 8: hai 3 aculei in più`); salva(); }
  const el = $('azione'); el.hidden = !a; if (!a) { tieni = 0; return; } const t = (TOUCH || !a.f ? '' : 'E  ') + a.t; if (el.testo !== t) { el.testo = t; el.innerHTML = '<span></span>'; el.firstChild.textContent = t; }
  if (a.lungo) { if (usa) { const k = Math.floor(tieni * 6); tieni += dt; a.ruota.rotateZ(-dt * 3); if (Math.floor(tieni * 6) !== k) fx.cricco(); if (tieni >= a.lungo) { tieni = 0; a.f(); } } else tieni = Math.max(0, tieni - dt * 2); el.style.setProperty('--p', tieni / a.lungo); } else { el.style.setProperty('--p', 0); if (scatto && a.f) a.f(); }
}
function parla(k) {
  const c = cast[k];
  if (k === 'tegola') { if (!st.tegola) dialogo('tegola1', c, () => { st.tegola = true; salva(); avviso('Riapri le tre sorgenti', 'Mulino, campane, faro: scegli tu da dove cominciare'); }); else dialogo('tegolaR' + (st.fatte.length === 3 ? 3 : st.fatte.length ? 1 : 0), c); }
  if (k === 'ghirigoro') dialogo(st.ghiro ? 'ghiroR' : 'ghiro1', c, () => { st.ghiro = true; salva(); });
  if (k === 'libeccio') dialogo(!st.libeccio ? 'libeccio1' : st.chiave && !st.fatte.includes('faro') ? 'libeccioK' : 'libeccioR', c, () => { st.libeccio = true; salva(); });
}
function missioni() {
  const p = gioc.p, v = n => Math.hypot(p.x - LUOGHI[n].x, p.z - LUOGHI[n].z); let qui = null; for (const n in LUOGHI) if (v(n) < LUOGHI[n].r + 6) qui = n;
  if (qui && qui !== missioni.qui) { avviso(LUOGHI[qui].nome); if (qui === 'mulino' && st.tegola && !st.fatte.includes('mulino')) voce.grida('mu1'); } missioni.qui = qui;
  if (st.fatte.length < 3 && !missioni.sbarra && mondo.diga.cancelli.some(c => c.g.position.distanceTo(p) < 7)) { missioni.sbarra = true; voce.grida('s6'); }
  if (st.fatte.length === 3 && !boss && v('diga') < 60) creaBoss();
  if (boss && !boss.attivo && !st.diga && v('diga') < 19 && modo === 'gioco') { const l = LUOGHI.diga; st.posto = [l.x, l.z + 15, 0]; gioc.p.set(l.x, l.y, l.z + 5); dialogo(missioni.vistaDiga ? 'radio3' : 'diga', cast.lampria, () => { missioni.vistaDiga = true; boss.attivo = true; boss.attesa = 1.5; $('boss').hidden = false; barraBoss(); gioc.yaw = 0; gioc.pitch = .1; avviso('', "Salta le onde, colpisci il manometro quando brilla"); salva(); }); }
}
const mete = () => { if (!st.tegola) return [[cast.tegola.x, cast.tegola.z]]; if (st.fatte.length === 3) return [[LUOGHI.diga.x, LUOGHI.diga.z]]; return Object.keys(INDICE).filter(n => !st.fatte.includes(n)).map(n => [LUOGHI[n].x, LUOGHI[n].z]); };
function obiettivo() {
  if (!st.tegola) return 'Cerca Nonna Tegola al porto'; if (boss && boss.attivo) return boss.scoperto ? 'Tira al manometro che brilla' : 'Schiva, e salta le onde'; if (st.fatte.length === 3) return 'Raggiungi la diga della Contessa'; const q = missioni.qui;
  if (q === 'mulino' && !st.fatte.includes(q)) { const n = nemici.filter(x => x.vivo && x.zona === q).length; return n ? `Stordisci i gabellieri: ne restano ${n}` : 'Gira la ruota del mulino'; }
  if (q === 'campane' && !st.fatte.includes(q)) return campaneOk ? 'Gira la ruota delle campane' : !st.ghiro ? 'Chiedi a fra Ghirigoro come si apre la sorgente' : `Suona le campane con gli aculei: ${suonate.length} di 3`;
  if (q === 'faro' && !st.fatte.includes(q)) return !st.libeccio ? 'Parla con Capitan Libeccio' : st.chiave ? 'Gira la ruota sotto il faro' : st.gazza < 3 ? `Colpisci Berenice, la gazza: ${st.gazza} di 3` : 'Fatti dare la chiave da Berenice'; return `Riapri le sorgenti: ${st.fatte.length} di 3`;
}

// ---------- interfaccia
let tAvviso; function avviso(t, s = '') { const e = $('avviso'); e.textContent = t; if (s) e.append(Object.assign(document.createElement('small'), { textContent: s })); e.classList.add('su'); clearTimeout(tAvviso); tAvviso = setTimeout(() => e.classList.remove('su'), 3200); }
const scrivi = (e, t) => { if (e.textContent !== t) e.textContent = t; }, nastro = $('nastro'), punti = []; for (let i = 0; i < 8; i++) { const s = document.createElement('span'); s.textContent = ['N', 'NO', 'O', 'SO', 'S', 'SE', 'E', 'NE'][i]; nastro.append(s); punti.push({ s, a: i * Math.PI / 4 }); } const segni = Array.from({ length: 3 }, () => { const s = document.createElement('span'); s.className = 'm'; nastro.append(s); return s; });
const sfondo = (() => { const c = document.createElement('canvas'), n = Mondo.CELLE + 1; c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const h = Mondo.griglia[i], q = h < .2 ? [46, 147, 165] : h < 2.3 ? [240, 217, 166] : [mix(222, 150, clamp(h / 45, 0, 1)), mix(178, 96, clamp(h / 45, 0, 1)), mix(98, 66, clamp(h / 45, 0, 1))]; d.data.set([...q, 255], i * 4); } x.putImageData(d, 0, 0); const k = n / Mondo.LATO; x.strokeStyle = '#fdf3dd'; x.lineWidth = 1.5; for (const s of Mondo.SENTIERI) { x.beginPath(); s.forEach(([a, b]) => x.lineTo((a + Mondo.LATO / 2) * k, (b + Mondo.LATO / 2) * k)); x.stroke(); } return c; })();
const mm = $('minimappa').getContext('2d'); let tMappa = 0;
function minimappa() {
  const z = .95, n = Mondo.CELLE + 1, L = Mondo.LATO, g = gioc; mm.setTransform(1, 0, 0, 1, 0, 0); mm.fillStyle = '#2e93a5'; mm.fillRect(0, 0, 150, 150); mm.translate(75, 75); mm.rotate(g.yaw); mm.scale(z, z); mm.translate(-g.p.x, -g.p.z); mm.drawImage(sfondo, 0, 0, n, n, -L / 2, -L / 2, L, L);
  for (const v of U.uVerdi.value) if (v.z > 0) { mm.globalCompositeOperation = 'hue'; mm.fillStyle = '#4f9a2c'; mm.beginPath(); mm.arc(v.x, v.y, v.z * .9, 0, 7); mm.globalAlpha = .7; mm.fill(); mm.globalAlpha = 1; mm.globalCompositeOperation = 'source-over'; }
  const pt = (x, y, c, r) => { const dx = x - g.p.x, dy = y - g.p.z, d = Math.hypot(dx, dy), k = Math.min(1, 66 / z / d); mm.beginPath(); mm.arc(g.p.x + dx * k, g.p.z + dy * k, r / z, 0, 7); mm.fillStyle = c; mm.fill(); mm.lineWidth = 2 / z; mm.strokeStyle = '#0f2a55'; mm.stroke(); };
  nemici.forEach(n => { if (n.vivo && n.a.g.position.distanceTo(g.p) < 55) pt(n.a.g.position.x, n.a.g.position.z, n.stato === 'caccia' ? '#d9412f' : '#ff9d6b', 4); }); mondo.fichi.forEach(f => { if (f.f.visible && Math.hypot(f.x - g.p.x, f.z - g.p.z) < 60) pt(f.x, f.z, '#8fcf4f', 3); }); mete().forEach(([x, y]) => pt(x, y, '#ffc928', 6));
  mm.setTransform(1, 0, 0, 1, 75, 75); mm.beginPath(); mm.moveTo(0, -9); mm.lineTo(6, 7); mm.lineTo(0, 3); mm.lineTo(-6, 7); mm.fillStyle = '#fdf3dd'; mm.fill(); mm.strokeStyle = '#0f2a55'; mm.lineWidth = 2; mm.stroke();
}
function aggHud(dt) {
  const w = $('bussola').clientWidth, pos = a => { let d = Math.atan2(Math.sin(a - gioc.yaw), Math.cos(a - gioc.yaw)); return [w / 2 - d / 1.25 * w / 2, Math.abs(d) < 1.4]; }; for (const q of punti) { const [x, si] = pos(q.a); q.s.style.display = si ? '' : 'none'; q.s.style.left = x + 'px'; } const mt = mete(); segni.forEach((s, i) => { if (!mt[i]) { s.style.display = 'none'; return; } let [x] = pos(Math.atan2(-(mt[i][0] - gioc.p.x), -(mt[i][1] - gioc.p.z))); s.style.display = ''; s.style.left = clamp(x, 16, w - 16) + 'px'; });
  scrivi($('obiettivo'), obiettivo()); $('vita').firstElementChild.style.width = gioc.vita + '%'; const ac = $('aculei'), mx = maxAculei(); if (ac.childElementCount !== mx) ac.replaceChildren(...Array.from({ length: mx }, () => document.createElement('i'))); if (ac.n !== gioc.aculei || ac.m !== mx) { ac.n = gioc.aculei; ac.m = mx; [...ac.children].forEach((e, i) => e.className = i < gioc.aculei ? '' : 'no'); } scrivi($('mele').children[1], String(gioc.mele));
  $('sangue').style.opacity = Math.max(gioc.colpito, gioc.vita < 30 ? .45 + Math.sin(T * 5) * .12 : 0); $('mirino').style.setProperty('--a', 5 + (1 - gioc.mira) * 5 + Math.hypot(gioc.v.x, gioc.v.z) * .7 + gioc.rinculo * 7 + 'px'); tMappa -= dt; if (tMappa < 0) { tMappa = .06; minimappa(); }
}
const mostraSott = () => { scrivi($('d-sott'), 'Sottotitoli: ' + (opz.sottotitoli ? 'sì' : 'no')); $('o-sott').checked = opz.sottotitoli; };
function cambiaSott(v) { opz.sottotitoli = v; Suono.salvaOpz(); mostraSott(); voce.aggiornaSottotitoli(); if (modo === 'gioco') avviso('', 'Sottotitoli ' + (v ? 'attivati' : 'disattivati')); }
mostraSott(); $('d-sott').onclick = e => { e.currentTarget.blur(); cambiaSott(!opz.sottotitoli); }; $('d-avanti').onclick = e => { e.currentTarget.blur(); voce.salta(); };
$('o-sott').onchange = e => cambiaSott(e.target.checked); $('o-grandi').checked = opz.grandi; $('o-grandi').onchange = e => { opz.grandi = e.target.checked; Suono.salvaOpz(); voce.aggiornaSottotitoli(); }; $('o-inverti').checked = opz.inverti; $('o-inverti').onchange = e => { opz.inverti = e.target.checked; Suono.salvaOpz(); };
for (const k of ['voci', 'musica', 'effetti', 'sens']) { $('o-' + k).value = opz[k]; $('o-' + k).oninput = e => { opz[k] = +e.target.value; Suono.regola(); Suono.salvaOpz(); }; }
$('o-prova').onclick = () => { Suono.avvia(); if (!voce.attiva) voce.di('tr0'); };
const apri = id => { $(id).hidden = false; $(id).querySelector('button,input').focus({ preventScroll: true }); }; function chiudiFogli() { $('opzioni').hidden = $('comandi').hidden = true; if (voce.id === 'tr0' && modo !== 'dialogo') voce.zitto(); }
$('b-opz').onclick = $('p-opz').onclick = () => apri('opzioni'); $('b-com').onclick = $('p-com').onclick = () => apri('comandi'); $('o-chiudi').onclick = $('c-chiudi').onclick = chiudiFogli;
function pausa(si) { if (si && modo === 'gioco') { modo = 'pausa'; tasti = {}; premuto = destro = false; voce.pausa(true); if (lock) { cambioVoluto = true; document.exitPointerLock(); } $('pausa').hidden = false; $('tocco').hidden = true; salva(); } else if (!si && modo === 'pausa') { modo = 'gioco'; tInizio = performance.now(); $('pausa').hidden = true; chiudiFogli(); voce.pausa(false); entra(); } }
$('p-riprendi').onclick = () => pausa(false); const alTitolo = () => location.reload(); $('p-esci').onclick = () => { salva(); alTitolo(); }; $('f-titolo').onclick = alTitolo;
addEventListener('visibilitychange', () => { if (document.hidden) { pausa(true); Suono.ac && Suono.ac.suspend(); } else Suono.ac && Suono.ac.resume(); });

// ---------- avvio partita
function comincia(salvata) {
  Suono.avvia(); voce.sblocca(); $('titolo').hidden = true; st = salvata || nuovoStato(); tInizio = performance.now(); st.fatte.forEach(n => accendi(n, true)); campaneOk = st.fatte.includes('campane'); if (st.fatte.length === 3) mondo.apriCancelli(); mondo.mattonelle.forEach(m => { m.m.visible = !st.mattonelle.includes(m.i); }); popola(); if (st.gazza >= 3 && !st.chiave) cast.berenice.cade = true;
  if (salvata && st.tegola) { rinasci(); arma.visible = true; cam.fov = 74; cam.updateProjectionMatrix(); modo = 'gioco'; entra(); return; }
  modo = 'volo'; document.body.classList.add('cinema'); $('dialogo').hidden = false; arma.visible = false; volo = { t: 0, rotta: ROTTE.intro, dur: 21 };
  voce.sequenza(COPIONE.scene.intro, () => { $('nero').classList.add('si'); setTimeout(() => { $('nero').classList.remove('si'); $('dialogo').hidden = true; document.body.classList.remove('cinema'); arma.visible = true; gioc.p.set(0, 1.68, 172); gioc.yaw = 0; gioc.pitch = 0; gioc.aculei = maxAculei(); modo = 'gioco'; entra(); avviso('Porto Lemme', TOUCH ? 'Cerca Nonna Tegola' : 'Muoviti con W A S D e cerca Nonna Tegola'); }, 500); });
}
$('b-nuova').onclick = () => comincia(null); const sv = leggi(); if (sv && sv.tegola) { $('b-continua').hidden = false; $('b-nuova').classList.remove('forte'); $('b-continua').onclick = () => comincia(sv); }

// ---------- ciclo
let prima = performance.now(), lento = 0; 
function passo(dt) {
  T += dt; let caccia = 0;
  if (modo === 'titolo' || modo === 'volo' || modo === 'fine') aggVolo(dt);
  if (modo === 'gioco') { aggGiocatore(dt); caccia = aggNemici(dt); aggAzioni(dt); if (modo === 'gioco') { missioni(); aggHud(dt); } }
  lasciati.splice(0).forEach(f => f());
  if (boss) aggBoss(modo === 'gioco' ? dt : 0);
  if (modo !== 'pausa') { aggProiettili(dt); aggOnde(dt); aggGazza(dt); aggParticelle(dt); }
  for (const k in cast) { const a = cast[k]; a.parla = voce.chi === k && (modo === 'dialogo' || k === 'berenice'); if (['tegola', 'ghirigoro', 'libeccio'].includes(k) || (k === 'zolfo' && a.g.visible) || (k === 'lampria' && (!boss || a.g.parent === scena))) a.anima(T, dt, 0); if (modo === 'gioco' && ['tegola', 'ghirigoro', 'libeccio'].includes(k) && a.g.position.distanceTo(gioc.p) < 7) { const d = Math.atan2(gioc.p.x - a.x, gioc.p.z - a.z) - a.g.rotation.y; a.g.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * dt * 3; } }
  if (modo === 'dialogo' && dlg) camDialogo(dt);
  const f = !st.tegola ? cast.tegola : missioni.qui === 'campane' && !st.ghiro ? cast.ghirigoro : missioni.qui === 'faro' && !st.libeccio ? cast.libeccio : cast.berenice.giu && !st.chiave ? cast.berenice : null; freccia.visible = !!f && modo === 'gioco'; if (f) { freccia.position.copy(f.g.position); freccia.position.y += f.h + .8 + Math.sin(T * 4) * .12; freccia.rotation.y = T * 2; }
  const centro = modo === 'gioco' || modo === 'dialogo' ? gioc.p : cam.position; const e = 96 / sole.shadow.mapSize.x * 8; sole.target.position.set(Math.round(centro.x / e) * e, quota(centro.x, centro.z), Math.round(centro.z / e) * e); sole.position.copy(sole.target.position).addScaledVector(DIRSOLE, 110);
  mondo.aggiorna(T, modo === 'pausa' ? 0 : dt, cam); const c = cam.position, costa = liscia(95, 190, Math.hypot(c.x, c.z)); let acqua = 0; for (const n of st.fatte) acqua = Math.max(acqua, liscia(45, 5, Math.hypot(c.x - LUOGHI[n].x, c.z - LUOGHI[n].z))); Suono.ambientazione(T, { costa, quota: clamp(c.y / 60, 0, 1), vel: modo === 'gioco' ? gioc.v.length() : 0, acqua, attivo: modo !== 'pausa' }); Suono.stato.tensione = boss && boss.attivo ? 1 : caccia ? Math.min(1, .6 + caccia * .1) : 0;
}
function ciclo(t) {
  requestAnimationFrame(ciclo); const vero = (t - prima) / 1000, dt = Math.min(.05, Math.max(0, vero)); prima = t; if (!GIOCO.fermo) { passo(dt); rend.render(scena, cam); }
  if (modo === 'gioco' && vero < .5) { lento += ((vero > 1 / 38 ? 1 : 0) - lento) * .01; if (lento > .6 && dpr > .7) { dpr = Math.max(.7, dpr * .82); rend.setPixelRatio(dpr); misura(); lento = 0; } }
}
window.GIOCO = { gioc, get st() { return st; }, get modo() { return modo; }, get nemici() { return nemici; }, get boss() { return boss; }, cast, cam, mondo, rend, scena, passo, ferisci, suona, colpisciGazza, colpisciManometro, tasti: o => Object.assign(tasti, o), tira, voce, fermo: false };
$('caricamento').hidden = true; requestAnimationFrame(ciclo);
})();
