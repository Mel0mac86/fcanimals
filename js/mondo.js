// La valle: terreno, lago, boschi, ghiacciaio, accampamenti, cielo con giorno, notte e aurora.
(() => {
const G = Grafica, V3 = THREE.Vector3, C = h => new THREE.Color(h);
let seme = 7;
const caso = (a = 1, b) => { seme = (seme * 16807) % 2147483647; const r = (seme - 1) / 2147483646; return b === undefined ? r * a : a + r * (b - a); };
const liscia = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

// --- luoghi: x, z, quota, raggio spianato
const LUOGHI = {
  villaggio: { x: 6, z: 62, y: 5, r: 27, nome: 'Il villaggio del lago' },
  bosco: { x: -112, z: -6, y: 15, r: 19, nome: 'Il bosco di betulle' },
  acque: { x: 112, z: 14, y: 14, r: 21, nome: 'Le acque calde' },
  prigione: { x: 54, z: -42, y: 15, r: 12, nome: 'Il campo sul fiume' },
  ghiaccio: { x: 92, z: -112, y: 27, r: 23, nome: 'Sotto il ghiaccio' },
  cerchio: { x: -40, z: -124, y: 32, r: 33, nome: 'Il cerchio di ghiaccio' },
  lupi: { x: -52, z: 44, y: 8, r: 11, nome: '' },
  radura: { x: 66, z: 76, y: 8, r: 10, nome: 'La radura di Felce' }
};
const SENTIERI = [
  ['villaggio', 'lupi', [-84, 22], 'bosco'], ['villaggio', [40, 66], 'radura', [92, 50], 'acque'],
  ['villaggio', [26, 22], [44, -10], 'prigione', [74, -72], 'ghiaccio'], ['bosco', [-104, -52], [-78, -92], 'cerchio'], ['ghiaccio', [44, -130], [6, -128], 'cerchio']
].map(s => s.map(p => typeof p === 'string' ? [LUOGHI[p].x, LUOGHI[p].z] : p));
const POZZE = [[-9, 5, 3.6], [-3, 10, 2.6], [6, 9, 3], [-12, -5, 2.4]];
const inPozza = (x, z, m = .9) => POZZE.some(([a, b, r]) => Math.hypot(x - LUOGHI.acque.x - a, z - LUOGHI.acque.z - b) < r + m);
const LAGO = { x: 4, z: 138, a: 78, b: 50 };
const FIUME = [[16, -150], [20, -104], [8, -72], [-14, -44], [-20, -12], [-12, 18], [-34, 34], [-30, 64], [-26, 96], [-14, 118]];
const GUADI = [[-32, 50, 9], [14, -129, 12], [-14, -28, 8]];   // passaggi a piedi

// --- rumore
const tab = Array.from({ length: 65536 }, () => caso());
const grana = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), u = liscia(0, 1, x - i), v = liscia(0, 1, z - j);
  const t = (a, b) => tab[((a & 255) << 8) | (b & 255)];
  return mix(mix(t(i, j), t(i + 1, j), u), mix(t(i, j + 1), t(i + 1, j + 1), u), v);
};
const frattale = (x, z) => grana(x, z) * .55 + grana(x * 2.1 + 9, z * 2.1) * .28 + grana(x * 4.3, z * 4.3 + 5) * .17;

const distSeg = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
const distSentiero = (x, z) => { let m = 1e9; for (const s of SENTIERI) for (let i = 1; i < s.length; i++) m = Math.min(m, distSeg(x, z, s[i - 1], s[i])); return m; };

const distFiume = (x, z) => { let m = 1e9; for (let i = 1; i < FIUME.length; i++) m = Math.min(m, distSeg(x, z, FIUME[i - 1], FIUME[i])); return m; };
const nelLago = (x, z) => Math.hypot((x - LAGO.x) / LAGO.a, (z - LAGO.z) / LAGO.b) + (frattale(x * .04, z * .04) - .5) * .3;

function quotaGrezza(x, z) {
  const r = Math.hypot(x, z) + (frattale(x * .02 + 40, z * .02) - .5) * 50, nord = liscia(40, -130, z);
  let h = 4.5 + 9 * frattale(x * .02, z * .02) + 19 * nord + 12 * Math.exp(-((x + 46) ** 2 + (z + 48) ** 2) / 900) + 13 * Math.exp(-((x - 72) ** 2 + (z - 2) ** 2) / 700);
  h += liscia(165, 232, r) * (48 + 46 * frattale(x * .035 + 7, z * .035)) * (z > 90 ? .55 : 1);
  for (const k in LUOGHI) { const l = LUOGHI[k], w = liscia(l.r * 1.8, l.r, Math.hypot(x - l.x, z - l.z)); h = mix(h, l.y, w); }
  h = mix(h, -6, liscia(1.08, .74, nelLago(x, z)));
  h -= liscia(7, 1.5, distFiume(x, z)) * 1.5 * liscia(-1, 3, h);
  return h;
}

// --- griglia di quote: la stessa della mesh, cosi' i piedi toccano terra
const LATO = 460, CELLE = 158, PASSO = LATO / CELLE;
const griglia = new Float32Array((CELLE + 1) ** 2);
for (let j = 0; j <= CELLE; j++) for (let i = 0; i <= CELLE; i++) griglia[j * (CELLE + 1) + i] = quotaGrezza(i * PASSO - LATO / 2, j * PASSO - LATO / 2);
function quota(x, z) {
  const gx = Math.min(CELLE - .001, Math.max(0, (x + LATO / 2) / PASSO)), gz = Math.min(CELLE - .001, Math.max(0, (z + LATO / 2) / PASSO));
  const i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, n = CELLE + 1;
  const a = griglia[j * n + i], b = griglia[j * n + i + 1], c = griglia[(j + 1) * n + i], d = griglia[(j + 1) * n + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

const neve = (x, y, z) => Math.max(liscia(-62, -98, z + (frattale(x * .05, z * .05) - .5) * 46), liscia(38, 52, y));

// --- materiali
const U = G.U;
const frasca = (o, vento = .02) => G.materiale(o, { chiave: 'frasca' + vento, vertice: `transformed.x += sin(uTempo*1.7 + w0.x*.35 + w0.z*.2) * ${vento.toFixed(3)} * max(0., position.y);`, colore: 'vec4 a=tre(uTrama,vPM*.5,normalize(vNM)); diffuseColor.rgb*=.6+.8*a.r;' });

// unisce geometrie colorate in una sola (posizione, normale, colore)
function fondi(pezzi) {
  const P = [], N = [], K = [], Q = [];
  for (const [g0, colore, matrice] of pezzi) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (matrice) g.applyMatrix4(matrice);
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
    const c = C(colore); for (let i = 0; i < g.attributes.position.count; i++) K.push(c.r, c.g, c.b); const q = Grafica.materia(colore); for (let i = 0; i < g.attributes.position.count; i++) Q.push(q[0], q[1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aMateria', new THREE.Float32BufferAttribute(Q, 2));
  return g;
}
const M = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));

const PELLE = '#b98a5e', PELLE2 = '#9a6d48', OSSO = '#efe4cc', LEGNO = '#6d4c38', PIETRA = '#8b8a8f', OCRA = '#b5482e', GHIACCIO = '#a9dcec', CARBONE = '#2b2528';

function crea(scena, leggero) {
  const ostacoli = [], animati = [];
  const blocca = (x, z, r, h = 50, y0 = -50) => { const o = { x, z, r, y0, y1: quota(x, z) + h }; ostacoli.push(o); return o; };
  const libera = l => { for (const o of l) { const i = ostacoli.indexOf(o); if (i >= 0) ostacoli.splice(i, 1); } };
  const ombra = (m, dai = true, ricevi = true) => { m.castShadow = dai; m.receiveShadow = ricevi; return m; };

  // ----- terreno: i pesi dei materiali stanno nei vertici, la mescola avviene nello shader
  const suolo = new Uint8Array((CELLE + 1) ** 2 * 4);
  {
    const g = new THREE.PlaneGeometry(LATO, LATO, CELLE, CELLE); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, w = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = griglia[i]; p.setY(i, y); let calpesto = 0; for (const k of ['villaggio', 'bosco', 'acque', 'prigione', 'cerchio']) { const l = LUOGHI[k]; calpesto = Math.max(calpesto, liscia(l.r * .62, l.r * .2, Math.hypot(x - l.x, z - l.z)) * .62); }
      const nv = neve(x, y, z), q = [Math.max(liscia(4, 1, distSentiero(x, z)), calpesto * (1 - nv)), nv, Math.max(liscia(5.5, 2, distFiume(x, z)), liscia(2.4, 1, y), inPozza(x, z, 2) ? 1 : 0), Math.min(1, liscia(.4, .68, frattale(x * .06, z * .06)) * .75 + liscia(75, 20, Math.hypot(x + 105, z)) * .55)];
      q.forEach((v, k) => { w[i * 4 + k] = v; suolo[i * 4 + k] = Math.max(0, Math.min(255, v * 255)); });
    }
    g.setAttribute('aSuolo', new THREE.BufferAttribute(w, 4)); g.computeVertexNormals(); scena.add(ombra(new THREE.Mesh(g, G.terreno()), false));
  }
  const segui = G.vicino(scena, griglia, suolo, CELLE, LATO);

  // ----- acqua: lago e fiume
  const acqua = (scorre, base, chiaro) => { const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...U, c0: { value: C(base) }, c1: { value: C(chiaro) }, uFondo: { value: fondale } },
    vertexShader: 'varying vec3 w; varying vec2 u; void main(){ u=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: `varying vec3 w; varying vec2 u; uniform vec3 c0,c1; uniform sampler2D uTrama,uFondo; ${G.RUMORE} ${G.CIELO}
      void main(){ float t=uTempo, dist=length(w-cameraPosition); vec3 v=(w-cameraPosition)/dist; float prof=w.y-(texture2D(uFondo,((w.xz/${LATO.toFixed(1)}+.5)*${CELLE.toFixed(1)}+.5)/${(CELLE + 1).toFixed(1)}).r*24.-12.);
        ${scorre ? 'vec2 p=vec2(u.x*2.4,u.y*64.-t*.9), p2=vec2(u.x*6.,u.y*150.-t*2.1);' : 'vec2 p=w.xz*.16+t*vec2(.06,.04), p2=w.xz*.55-t*vec2(.09,.05);'}
        vec2 g=(texture2D(uTrama,p*.12).rg-.5)*.5+(texture2D(uTrama,p2*.12+.4).rg-.5)*.35+(texture2D(uTrama,p2*.31+t*.01).gr-.5)*.25; float fa=1./(1.+dist*.018); vec3 n=normalize(vec3(g.x*${scorre ? '.75' : '.42'}*fa,1.,g.y*${scorre ? '.75' : '.42'}*fa));
        vec3 r=reflect(v,n); r.y=abs(r.y); float fr=.03+.97*pow(1.-max(dot(-v,n),0.),5.); vec3 cielo=volta(r); float mo=.20+.13*f2(vec2(atan(r.x,r.z)*3.5,1.)); vec3 riva=mix(vec3(.10,.085,.06),vec3(.20,.20,.22),smoothstep(.06,.2,r.y))*mix(1.,.1,uNotte)*mix(vec3(1.),vec3(1.5,.9,.7),uAlba); cielo=mix(riva,cielo,smoothstep(mo-.02,mo+.03,r.y)); if(uNotte>.1){ float al=smoothstep(.3,.42,r.y)*smoothstep(.95,.5,r.y)*n2(vec2(atan(r.x,-r.z)*9.,t*.1)); cielo+=uNotte*al*vec3(.05,.5,.28); }
        float pr=clamp(prof*${scorre ? '.9' : '.34'},0.,1.); vec3 c=mix(c1,c0,pr)*mix(1.,.16,uNotte)*(.55+.45*max(uSole.y,.2)); c=mix(c,cielo,clamp(fr,0.,.92)); float sp=pow(max(dot(r,uSole),0.),420.)*7.+pow(max(dot(r,uSole),0.),60.)*.35; c+=mix(mix(vec3(1.,.9,.7),vec3(1.5,.7,.3),uAlba),vec3(.25,.32,.45),uNotte)*sp;
        float sc=${scorre ? 'smoothstep(.56,.72,texture2D(uTrama,p2*.16).r+texture2D(uTrama,p*.3).g*.18-.06)+smoothstep(.34,.5,abs(u.x-.5)+(texture2D(uTrama,p2*.2).g-.5)*.3)*.65' : 'smoothstep(.34,.02,prof*.9+sin(t*.8+w.x*.15)*.12+(texture2D(uTrama,w.xz*.06+t*.01).r-.5)*1.6)*.38'}; c=mix(c,vec3(.80,.88,.92)*mix(1.,.16,uNotte),clamp(sc,0.,.9));
        float ne=1.-exp(-dist*.0034); c=mix(c,uNebbia,ne); float al=${scorre ? 'mix(.55,.93,pr)' : 'mix(.35,.97,pr)'}; al=max(al,fr); al=max(al,clamp(sc,0.,1.)*.8); gl_FragColor=vec4(c,al${scorre ? '*smoothstep(.5,.44,abs(u.x-.5))' : ''});
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); m.onBeforeCompile = () => {}; return m; };
  const fondale = (() => { const n = CELLE + 1, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = Math.max(0, Math.min(255, (griglia[i] + 12) / 24 * 255)); d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), acqua(false, '#0a2a33', '#3b6b62')); m.scale.set(110, 1, 76); m.position.set(LAGO.x, .35, LAGO.z + 6); scena.add(m); }
  {
    const cv = new THREE.CatmullRomCurve3(FIUME.map(([x, z]) => new V3(x, 0, z)), false, 'catmullrom', .5), n = 170, P = [], UV = [], I = []; let giu = 1e9;
    for (let i = 0; i <= n; i++) { const q = cv.getPoint(i / n), t = cv.getTangent(i / n), w = 2.6; giu = Math.min(giu, Math.max(.3, quota(q.x, q.z) + .75)); for (const s of [-1, 1]) { P.push(q.x - t.z * w * s, Math.max(.3, quota(q.x, q.z) + .42), q.z + t.x * w * s); UV.push((s + 1) / 2, i / n); } if (i) { const a = i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); const m = new THREE.Mesh(g, acqua(true, '#14404c', '#4f8a86')); m.frustumCulled = false; scena.add(m);
  }

  // ----- cielo: giorno, tramonto, stelle e aurora
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; ${G.RUMORE} ${G.CIELO}
      float nuv(vec2 q){ return f2(q)*.72+f2(q*2.7+5.)*.28; }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.), t=uTempo; vec3 c=volta(v); float s=max(dot(v,uSole),0.);
        c=mix(c,mix(mix(vec3(9.,8.,6.),vec3(9.,4.6,1.8),uAlba),vec3(1.5,1.7,2.),uNotte),smoothstep(.99955,.99975,s));
        if(uNotte>.05){ vec2 z=v.xz/(1.+v.y)*190., iz=floor(z); float hh=h2(iz); float st=step(.985,hh)*smoothstep(.42,.05,length(fract(z)-.5-.3*(vec2(h2(iz+7.),h2(iz+13.))-.5))); c+=st*uNotte*(.35+.65*fract(hh*771.))*(.7+.3*sin(t*3.+hh*900.))*smoothstep(.02,.25,y)*1.5;
          float x=atan(v.x,-v.z); for(int i=0;i<3;i++){ float fi=float(i); float on=n2(vec2(x*2.+t*.025+fi*7.,t*.03+fi))*.34+n2(vec2(x*7.-t*.04,fi*3.))*.09, base=.16+fi*.13+on, al=smoothstep(base-.015,base+.02,y)*exp(-max(y-base,0.)*(6.5-fi)); al*=.3+.9*pow(n2(vec2(x*34.+t*.16+fi*9.,1.)),1.4)*(.5+n2(vec2(x*9.,t*.12))); al*=smoothstep(2.6,1.1,abs(x+.15*fi)); c+=uNotte*al*mix(vec3(.05,1.,.42),vec3(.55,.12,.9),smoothstep(base+.02,base+.32,y))*(.95-.22*fi); } }
        vec2 q=v.xz/(y+.16)*.85+t*.0035; float n=nuv(q), cop=smoothstep(.50,.74,n)*smoothstep(.015,.16,y); float n1=nuv(q+uSole.xz*.16/(y+.3)); float lu=clamp(.62+(n-n1)*4.,0.,1.3); vec3 nu=mix(mix(mix(vec3(.50,.55,.63),vec3(1.12,1.07,1.),lu),mix(vec3(.30,.24,.36),vec3(1.7,.78,.40),lu),uAlba),mix(vec3(.012,.018,.035),vec3(.07,.09,.14),lu),uNotte); nu+=mix(vec3(1.,.8,.5),vec3(1.6,.7,.25),uAlba)*pow(s,14.)*(1.-cop)*.9*(1.-uNotte); c=mix(c,nu,cop*mix(.9,.55,uNotte));
        gl_FragColor=vec4(mix(c,uNebbia,smoothstep(.13,0.,v.y)*.85),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  cielo.material.onBeforeCompile = () => {}; cielo.frustumCulled = false; cielo.renderOrder = -1; scena.add(cielo);

  // ----- forme
  const sfera = new THREE.IcosahedronGeometry(1, 2), pallina = new THREE.IcosahedronGeometry(1, 0), cono = new THREE.ConeGeometry(1, 1, 8), cil = new THREE.CylinderGeometry(1, 1, 1, 8), cubo = new THREE.BoxGeometry(1, 1, 1), tronco = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
  const bozza = (g, f) => { const k = g.clone(), p = k.attributes.position; for (let i = 0; i < p.count; i++) { const a = 1 + (grana(p.getX(i) * 2.3 + 50, p.getY(i) * 2.3 + p.getZ(i) * 1.7 + 50) - .5) * f; p.setXYZ(i, p.getX(i) * a, p.getY(i) * a, p.getZ(i) * a); } const u = k.index ? k.toNonIndexed() : k; u.computeVertexNormals(); return u; };
  const ciuffo = bozza(new THREE.IcosahedronGeometry(1, 1), .7), masso = (() => { const g = new THREE.IcosahedronGeometry(1, G.qualita === 'bassa' ? 2 : 4), p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = grana(v.x * 1.5 + 50, v.y * 1.5 + v.z * 1.1 + 50), b = grana(v.x * 3.4 + 20, v.z * 3.4 - v.y * 2 + 20), c = grana(v.y * 7 + 30, v.x * 6 + v.z * 5 + 30), d = Math.max(Math.abs(v.x + v.y * .3), Math.abs(v.z - v.y * .2) * 1.04, Math.abs(v.y) * 1.1); v.multiplyScalar((.56 + .5 / Math.max(.62, d) * .55) * (.78 + a * .5 + b * .2 + c * .07)); p.setXYZ(i, v.x, v.y, v.z); } return G.smussa(g); })(), ciottolo = bozza(new THREE.IcosahedronGeometry(.8, 1), .5), unico = p => fondi(p.map(([g, m]) => [g, '#fff', m]));

  // ----- vegetazione
  const inLuogo = (x, z, k = .95) => Object.values(LUOGHI).some(l => Math.hypot(x - l.x, z - l.z) < l.r * k);
  const pendenza = (x, z) => Math.hypot(quota(x + 1, z) - quota(x - 1, z), quota(x, z + 1) - quota(x, z - 1)) / 2;
  const libero = (x, z, m = 3.2) => quota(x, z) > 1.6 && distSentiero(x, z) > m && distFiume(x, z) > 4.5 && !inLuogo(x, z) && pendenza(x, z) < .9;
  const lontani = []; // zone di piante piccole, da nascondere oltre una certa distanza
  // piante: semina() sceglie i posti, pianta() crea un gruppo di istanze per forma e per zona di 72 m.
  // I colori diversi stanno nello stesso gruppo; la scheda grafica salta le zone fuori vista o troppo lontane
  const lotti = new Map(), pianta = () => { const o = new THREE.Object3D(); for (const { geo, mat, dai, oltre, voci } of lotti.values()) { const zone = new Map(); for (const v of voci) { const k = Math.floor((v[0] + 230) / 72) + ',' + Math.floor((v[1] + 230) / 72); zone.has(k) ? zone.get(k).push(v) : zone.set(k, [v]); }
    for (const l of zone.values()) { const im = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, z, s, r, c], n) => { o.position.set(x, quota(x, z) - .12, z); o.rotation.y = r; o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n, c); }); im.castShadow = dai; im.receiveShadow = true; im.matrixAutoUpdate = false; im.computeBoundingSphere(); im.boundingSphere.radius += 1.5; if (oltre) lontani.push({ im, c: im.boundingSphere.center, d: oltre + im.boundingSphere.radius }); scena.add(im); } } lotti.clear(); };
  function semina(n, dove, parti, scala, raggio, alt, area = 205, oltre = 0) {
    const posti = []; let t = 0; while (posti.length < n && t++ < n * 40) { const x = caso(-area, area), z = caso(-area, area); if (dove(x, z)) posti.push([x, z, caso(...scala), caso(6.28)]); }
    for (const [geo, mat, dai = true, vario = .16, colore = '#fff'] of parti) { const k = geo.uuid + mat.uuid; if (!lotti.has(k)) lotti.set(k, { geo, mat, dai, oltre, voci: [] }); const l = lotti.get(k).voci, c = C(colore);  posti.forEach((q, i) => { const v = C('#fff').offsetHSL(0, 0, -((i * .618) % 1) * vario); l.push([...q, v.multiply(c)]); }); }
    if (raggio) posti.forEach(([x, z, s]) => blocca(x, z, raggio * s, alt * s)); return posti;
  }
  const k = G.qualita === 'bassa' ? .5 : G.qualita === 'media' ? .8 : 1, freddo = (x, z) => neve(x, quota(x, z), z), vc = (o = {}) => ({ vertexColors: true, ...o });
  const alta = G.qualita !== 'bassa', fogl = G.foglieBetulla(), chioma = [0, 1].map(v => G.carte([{ c: [0, 5.7, 0], r: [1.5, 1.9, 1.5], n: alta ? 58 : 26, s: alta ? 1.15 : 1.6 }, { c: [v ? .8 : -.7, 7.1, .3], r: [.9, 1.25, .9], n: alta ? 26 : 10, s: 1.05 }, { c: [v ? -.9 : .9, 4.3, -.3], r: [1, .75, 1], n: alta ? 20 : 8, s: 1 }]));
  const tronchi = fondi([[tronco(.075, .19, 7.4, 9), '#e9e3d6', M(0, 3.5, 0)], ...Array.from({ length: 24 }, (_, i) => [new THREE.SphereGeometry(1, 6, 4), '#2a2422', M(Math.cos(i * 2.4) * (.17 - i * .0035), .35 + i * .27, Math.sin(i * 2.4) * (.17 - i * .0035), .06 + (i % 3) * .02, .022 + (i % 4) * .008, .06, 0, -i * 2.4)]), ...[[.5, 4.2, -.85], [-.45, 4.9, .8], [.35, 5.7, -.6]].map(([x, y, q]) => [tronco(.02, .05, 1.7, 5), '#cfc7b8', M(x, y, x * .3, 1, 1, 1, 0, 0, q)])]), matBetulla = G.corteccia({ vertexColors: true });
  const bosco = (x, z) => libero(x, z) && freddo(x, z) < .3;
  const mBet = G.fronda(fogl, {}, .07);
  [['#d98f1a', 105], ['#b9501a', 75], ['#b5a02a', 60]].forEach(([c, n], i) => semina(n * k | 0, (x, z) => bosco(x, z) && (x < -20 || grana(x * .04, z * .04) > .55), [[chioma[i % 2], mBet, true, .22, c], [tronchi, matBetulla]], [.85, 1.55], .28, 6));
  const gAb = G.abete(8.6, 2.5, alta ? 17 : 9), legnoA = G.corteccia({ color: '#4a3528' }), troncoA = tronco(.05, .25, 8.2, 8).translate(0, 4, 0);
  semina(190 * k | 0, (x, z) => libero(x, z) && freddo(x, z) < .35, [[gAb, G.fronda(G.ramoAbete(false), { color: '#5d7a50' }, .035), true, .25], [troncoA, legnoA]], [.75, 1.75], .32, 6); semina(160 * k | 0, (x, z) => libero(x, z) && freddo(x, z) > .5, [[gAb, G.fronda(G.ramoAbete(true), { color: '#c3d0d8' }, .02), true, .12], [troncoA, legnoA]], [.75, 1.85], .32, 6);
  semina(260 * k | 0, (x, z) => libero(x, z, 2.4) && freddo(x, z) < .4, [[G.carte([{ c: [0, .4, 0], r: [.75, .5, .75], n: alta ? 24 : 12, s: .75 }, { c: [.6, .28, .3], r: [.4, .3, .4], n: 9, s: .55 }]), G.fronda(G.cespo(), { color: '#9c3a22' }, .04), true, .3]], [.6, 1.5], 0, 0, 205, 120);
  const mR = G.roccia(), mRn = G.roccia({ neve: 1, color: '#7d8490' });
  semina(200 * k | 0, (x, z) => quota(x, z) > -1 && distSentiero(x, z) > 4 && !inLuogo(x, z, 1.05) && pendenza(x, z) < .9 && freddo(x, z) < .5, [[masso, mR]], [.5, 3], .85, .8);
  semina(120 * k | 0, (x, z) => distSentiero(x, z) > 4 && !inLuogo(x, z, 1.05) && pendenza(x, z) < .9 && freddo(x, z) > .6, [[masso, mRn]], [.6, 3.2], .85, .9);
  semina(420 * k | 0, (x, z) => (distFiume(x, z) > 2.2 && distFiume(x, z) < 5 && quota(x, z) > .5), [[G.smussa(ciottolo), mR, false]], [.15, .5], 0, 0, 205, 45);
  {
    const filo = new THREE.BufferGeometry(), P = [], Nn = [], Kc = []; for (let i = 0; i < 9; i++) { const a = caso(6.28), x = caso(-.35, .35), z = caso(-.35, .35), w = .03, h = caso(.35, .85), ox = caso(-.25, .25), oz = caso(-.25, .25); P.push(x - Math.cos(a) * w, 0, z - Math.sin(a) * w, x + Math.cos(a) * w, 0, z + Math.sin(a) * w, x + ox, h, z + oz); Nn.push(0, 1, 0, 0, 1, 0, 0, 1, 0); Kc.push(.3, .3, .3, .3, .3, .3, 1.15, 1.1, 1); }
    filo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); filo.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); filo.setAttribute('color', new THREE.Float32BufferAttribute(Kc, 3));
    const mF = v => G.materiale({ side: THREE.DoubleSide, vertexColors: true }, { chiave: 'filo' + v, vertice: `transformed.x+=sin(uTempo*1.7+w0.x*.35+w0.z*.2)*${v.toFixed(3)}*max(0.,position.y);`, normale: 'normal=normalize(vNormal);', fine: 'float tr=pow(max(dot(normalize(vPM-cameraPosition),uSoleN),0.),3.)*(1.-uNotteN); outgoingLight+=diffuseColor.rgb*tr*.8;' });
    const mFilo = mF(.2); for (const [c, n] of [['#6f6a26', 4200], ['#8a5a1e', 3600], ['#5c3a1c', 1500]]) semina(n * k | 0, (x, z) => quota(x, z) > 1.2 && !inPozza(x, z) && distSentiero(x, z) > 1.8 && distFiume(x, z) > 3 && freddo(x, z) < .3, [[filo, mFilo, false, .16, c]], [.7, 1.6], 0, 0, 175, G.qualita === 'alta' ? 70 : 45);
    semina(520 * k | 0, (x, z) => (nelLago(x, z) < 1.12 && quota(x, z) > -.3 && quota(x, z) < 1.3), [[fondi(Array.from({ length: 12 }, (_, i) => i % 4 ? [new THREE.ConeGeometry(.022, 1, 4), '#8d8344', M(caso(-.45, .45), .9, caso(-.45, .45), 1, caso(1.5, 2.6), 1, caso(-.16, .16), 0, caso(-.16, .16))] : [cil, '#4b2d1a', M(caso(-.3, .3), 1.7, caso(-.3, .3), .035, .26, .035)])), frasca({ vertexColors: true }, .06), false]], [.8, 1.3]);
  }

  // ----- costruzioni
  const matC = G.misto(), matP = matC; pianta();
  const posa = (pezzi, x, z, ry = 0, y = quota(x, z), mat = matP) => { const m = ombra(new THREE.Mesh(fondi(pezzi), mat)); m.position.set(x, y, z); m.rotation.y = ry; m.userData.fisso = true; scena.add(m); return m; }, mobile = m => { m.userData.fisso = false; return m; }, sciolto = (geo, mat, x, y, z, ry, raggio, lim) => { const m = G.pezzo(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; scena.add(m); G.registra(m, raggio).lim = lim; return m; };
  const zanna = (r, t) => new THREE.TorusGeometry(r, t, 6, 12, 2);
  const capanna = (c1, c2, r = 3) => { // pelli tese su pali, ingresso di zanne
    const p = [[new THREE.ConeGeometry(r, 4.1, 9), c1, M(0, 1.95, 0)], [cubo, CARBONE, M(0, 1, r * .8, 1.25, 2, .7, -.45)]];
    for (let i = 0; i < 9; i++) { const a = i * .698 + .35; p.push([cil, LEGNO, M(Math.sin(a) * r * .43, 2.35, Math.cos(a) * r * .43).multiply(M(0, 0, 0, 1, 1, 1, 0, a)).multiply(M(0, 0, 0, .055, 5.7, .055, -Math.atan2(r, 4.3)))]); if (i % 2) p.push([cubo, c2, M(Math.sin(a) * r * .63, 1.5, Math.cos(a) * r * .63).multiply(M(0, 0, 0, 1, 1, 1, 0, a)).multiply(M(0, 0, 0, 1, 1.4, .08, -Math.atan2(r, 4.3), 0, .15))]); }
    for (const s of [-1, 1]) p.push([zanna(1.25, .1), OSSO, M(s * .25, .55, r * .98, 1, 1.35, 1, -.15, s > 0 ? 0 : Math.PI, 0)]);
    for (let i = 0; i < 10; i++) { const a = .9 + i * .5; p.push([pallina, PIETRA, M(Math.sin(a) * r, .1, Math.cos(a) * r, .34, .28, .34)]); } return p;
  };
  // ----- fuochi
  const fuochi = [], vampe = new THREE.InstancedMesh(G.gFiamma, G.fiamma(), 24); vampe.frustumCulled = false; scena.add(vampe);
  function fuoco(x, z, scala = 1, acceso = true, y = quota(x, z), base = true) {
    let sotto = null; if (base) { const p = []; for (let i = 0; i < 9; i++) p.push([pallina, i % 2 ? PIETRA : '#6f6e74', M(Math.cos(i * .698) * .95, .08, Math.sin(i * .698) * .95, .27, .22, .27)]); for (let i = 0; i < 4; i++) p.push([cil, CARBONE, M(0, .22, 0, .09, 1.3, .09, 0, i * .8, 1.35)]); sotto = posa(p, x, z, 0, y); sotto.scale.setScalar(Math.max(1, scala * .8)); }
    const g = new THREE.Group(); g.position.set(x, y + .12, z); scena.add(g); const f = { x, z, y, g, scala, acceso, sotto }; fuochi.push(f); return f;
  }
  animati.push(t => { let n = 0; fuochi.forEach((f, i) => { f.g.visible = f.acceso && f.scala > 0; if (!f.g.visible || n > 23) return; const o = t * 9 + i * 7; f.g.scale.set(f.scala * (1 + Math.sin(o * 1.3) * .08), f.scala * (1 + Math.sin(o) * .14 + Math.sin(o * 2.3) * .08), f.scala); f.g.updateMatrix(); vampe.setMatrixAt(n++, f.g.matrix); }); vampe.count = n; vampe.visible = n > 0; vampe.instanceMatrix.needsUpdate = true; });
  // vaso della brace
  const vaso = (x, z, y = quota(x, z)) => { posa([[masso, PIETRA, M(0, .3, 0, .8, .55, .8)], [cil, PELLE2, M(0, .78, 0, .5, .06, .5)]], x, z, 0, y); const g = new THREE.Group(), v = ombra(new THREE.Mesh(fondi([[new THREE.LatheGeometry([[0, 0], [.22, 0], [.38, .22], [.34, .46], [.22, .58], [.28, .68], [.2, .66]].map(a => new THREE.Vector2(...a)), 10), '#a65a3a', M()], [new THREE.TorusGeometry(.37, .03, 5, 12), OSSO, M(0, .28, 0, 1, 1, 1, Math.PI / 2)]]), G.misto({ side: THREE.DoubleSide }))); g.add(v); g.position.set(x, y + .82, z); scena.add(g); const f = fuoco(x, z, .34, true, y + 1.36, false); blocca(x, z, .75, 1.7); return { g, f, x, z }; };

  const S = { vasi: {} };
  // ----- villaggio
  const V = LUOGHI.villaggio, capanne = [];
  S.brace = fuoco(V.x, V.z, 0, false); S.brace.g.scale.setScalar(0); blocca(V.x, V.z, .9, .6);
  posa(Array.from({ length: 12 }, (_, i) => [masso, i % 3 ? PIETRA : '#a19ea0', M(Math.cos(i * .5236) * 2.5, .12, Math.sin(i * .5236) * 2.5, .52, .36 + (i % 4) * .05, .46, 0, i * 2.1)]), V.x, V.z);
  const casa = (dx, dz, c1, c2, r, subito) => { const x = V.x + dx, z = V.z + dz, m = mobile(posa(capanna(c1, c2, r), x, z, Math.atan2(-dx, -dz))); const q = { m, fatta: false, x, z, costruisci(ora) { if (q.fatta) return; q.fatta = true; m.visible = true; blocca(x, z, r * .92, 4); if (!ora) { m.scale.y = .02; q.cresce = true; } } }; m.visible = false; if (subito) q.costruisci(true); capanne.push(q); return q; };
  casa(-12, -8, PELLE, PELLE2, 3.1, true); casa(2, -15, '#a87a52', '#c49a6c', 3.3, true);
  casa(-15, 6, '#8f8a84', '#b1aaa0', 3.1); casa(14, -7, '#a5673f', '#8a5334', 3.1); casa(16, 7, '#c0a06c', '#9d7c4c', 3.1); casa(-7, 15, '#b06a48', PELLE, 2.8);
  animati.push((t, dt) => capanne.forEach(q => { if (q.cresce) { q.m.scale.y = Math.min(1, q.m.scale.y + dt * .6); if (q.m.scale.y >= 1) q.cresce = false; } }));
  { // rastrelliere, canoa, osso totem
    const ras = [[cil, LEGNO, M(-1.3, .9, 0, .06, 2, .06)], [cil, LEGNO, M(1.3, .9, 0, .06, 2, .06)], [cil, LEGNO, M(0, 1.8, 0, .05, 2.9, .05, 0, 0, Math.PI / 2)], [cubo, '#b0553b', M(-.7, 1.35, 0, .3, .8, .05)], [cubo, '#c06a45', M(0, 1.4, 0, .3, .7, .05)], [cubo, '#b0553b', M(.7, 1.3, 0, .32, .9, .05)]]; posa(ras, V.x + 7, V.z + 9, .5); posa(ras, V.x - 5, V.z - 12, -.9);
    posa([[new THREE.SphereGeometry(1, 10, 6, 0, 6.3, Math.PI / 2, Math.PI / 2), PELLE2, M(0, .6, 0, .7, .7, 2.6)], [cubo, LEGNO, M(0, .5, .5, 1.2, .07, .3)], [cubo, LEGNO, M(0, .5, -.8, 1.2, .07, .3)]], 2, 100, .6, .2, G.misto({ side: THREE.DoubleSide }));
    for (const s of [-1, 1]) posa([[new THREE.TorusGeometry(3.1, .2, 7, 14, 1.9), OSSO, M(0, -.1, 0, 1, 1.25, 1, 0, s > 0 ? 0 : Math.PI, 0)], [pallina, PIETRA, M(s * 3, .1, 0, .6, .5, .6)]], V.x - 23.5, V.z - 6 + s * .2, 1.2);
  }
  // ----- accampamenti della Tormenta
  const tenda = (x, z, ry, r = 2.4) => { posa(capanna('#aeb9c4', '#8797a8', r), x, z, ry); blocca(x, z, r * .92, 4); };
  const stendardo = (x, z, ry = 0) => posa([[cil, LEGNO, M(0, 2, 0, .07, 4.4, .07)], [new THREE.TorusGeometry(.5, .07, 5, 10, 4.2), OSSO, M(0, 4.4, 0, 1, 1, 1, 0, 0, 2.6)], [cubo, '#3f6f96', M(0, 3.1, .05, .7, 1.3, .05)], [cono, '#e8f2f8', M(0, 3.1, .1, .2, .7, .05)]], x, z, ry);
  { const l = LUOGHI.bosco; tenda(l.x - 10, l.z - 7, 1); tenda(l.x - 11, l.z + 6, 1.8); tenda(l.x + 2, l.z - 13, 0); fuoco(l.x + 2, l.z + 2, 1.2); S.vasi.bosco = vaso(l.x - 5, l.z - 2); stendardo(l.x + 12, l.z + 9, .8); stendardo(l.x - 3, l.z - 6); for (const [a, b] of [[7, -6], [4, 9], [-3, 10]]) { posa([[cil, LEGNO, M(0, .5, 0, .5, 2.6, .5, 0, 0, Math.PI / 2)]], l.x + a, l.z + b, a); blocca(l.x + a, l.z + b, 1, 1.1); } }
  { const l = LUOGHI.prigione; tenda(l.x - 7, l.z - 4, 1.2); fuoco(l.x + 1, l.z + 3); stendardo(l.x + 8, l.z + 4); S.gabbia = mobile(posa([...Array.from({ length: 14 }, (_, i) => [cil, LEGNO, M(Math.cos(i * .449) * 1.5, 1.2, Math.sin(i * .449) * 1.5, .07, 2.6, .07)]), [new THREE.TorusGeometry(1.5, .07, 5, 14), PELLE, M(0, 2.1, 0, 1, 1, 1, Math.PI / 2)]], l.x + 4, l.z - 5)); S.gabbiaMuri = [blocca(l.x + 4, l.z - 5, 1.7, 3)]; }
  // ----- acque calde e grotta dipinta
  {
    const l = LUOGHI.acque; S.pozze = POZZE.map(([dx, dz, r]) => { const x = l.x + dx, z = l.z + dz; posa([[new THREE.CylinderGeometry(1, 1, 1, 40), '#3fa9a6', M(0, .12, 0, r, .1, r)], [new THREE.CylinderGeometry(1, 1, 1, 40), '#1d7f8c', M(0, .135, 0, r * .72, .1, r * .72)], [new THREE.CylinderGeometry(1, 1, 1, 40), '#0f5566', M(0, .15, 0, r * .42, .1, r * .42)], ...Array.from({ length: 15 }, (_, i) => [masso, i % 3 ? '#c9a27a' : '#dcc7a4', M(Math.cos(i * .42) * r, .08, Math.sin(i * .42) * r, .5, .32, .5)])], x, z); return new V3(x, quota(x, z) + .3, z); });
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const tx = new THREE.CanvasTexture(c);
      S.pozze.forEach((p, k) => { for (let i = 0; i < 5; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })), f = i / 5 + k * .13, ax = caso(-1.6, 1.6), az = caso(-1.6, 1.6); scena.add(m); animati.push(t => { const u = (t * .13 + f) % 1; m.position.set(p.x + ax + Math.sin(t * .5 + f * 9) * .5, p.y + u * 4.2, p.z + az); m.scale.setScalar(1.4 + u * 3.6); m.material.opacity = Math.sin(u * Math.PI) * mix(.6, .16, U.uNotte.value); }); } }); }
    const rocce = [[-7, -12, 4.5, 7], [-4.5, -17, 4.5, 8], [1, -20, 5, 9], [7, -18, 5, 8], [10, -12, 4.5, 7], [-8, -7, 2.6, 4], [11.5, -6.5, 2.8, 4.5]]; for (const [dx, dz, r, h] of rocce) { posa([[masso, '#8d7f79', M(0, h * .3, 0, r * 1.1, h * .8, r * 1.1)]], l.x + dx, l.z + dz, dx); blocca(l.x + dx, l.z + dz, r * .82, 20); }
    posa([[masso, '#7c706c', M(0, 0, 0, 9.5, 2.4, 7.5)]], l.x + 1.5, l.z - 14.5, 0, l.y + 8.2); S.vasi.acque = vaso(l.x + 1.5, l.z - 11.5); S.grotta = new V3(l.x + 1.5, l.y + 2, l.z - 9);
    // pitture: mani e animali tracciati qui, non copiati da grotte vere
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); const mano = (a, b, s, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, 15 * s, 0, 7); x.fill(); x.lineCap = 'round'; x.strokeStyle = col; x.lineWidth = 8 * s; for (let i = 0; i < 5; i++) { const an = -2.5 + i * .46, d = (i ? 38 : 30) * s; x.beginPath(); x.moveTo(a + Math.cos(an) * 10 * s, b + Math.sin(an) * 10 * s); x.lineTo(a + Math.cos(an) * d, b + Math.sin(an) * d); x.stroke(); } };
    mano(70, 180, 1.1, '#9d3320'); mano(140, 200, .8, '#c9762c'); mano(450, 90, 1, '#9d3320'); mano(405, 195, .7, '#3a2623'); mano(215, 60, .7, '#c9762c');
    const bestia = (a, b, s, col, corna) => { x.save(); x.translate(a, b); x.scale(s, s); x.fillStyle = x.strokeStyle = col; x.lineWidth = 7; x.beginPath(); x.ellipse(0, 0, 52, 23, .05, 0, 7); x.fill(); x.beginPath(); x.ellipse(-60, -18, 19, 12, .5, 0, 7); x.fill(); for (const q of [-36, -24, 28, 40]) { x.beginPath(); x.moveTo(q, 12); x.lineTo(q - 7, 54); x.stroke(); } x.lineWidth = 4; for (let i = 0; i < corna; i++) { x.beginPath(); x.moveTo(-58, -28); x.quadraticCurveTo(-50 + i * 15, -62, -72 + i * 26, -80); x.stroke(); } x.restore(); }; bestia(300, 130, 1, '#7a2718', 3); bestia(190, 130, .55, '#3a2623', 2); bestia(400, 120, .5, '#b0602a', 0);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const q = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshLambertMaterial({ map: tx, transparent: true, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .25, polygonOffset: true, polygonOffsetFactor: -4 })); const fondo = posa([[cubo, '#9a8a80', M(0, 0, 0, 9.5, 5, .6)]], l.x + 1.5, l.z - 16, 0, l.y + 2.6); q.position.set(0, .1, .33); fondo.add(q); blocca(l.x + 1.5, l.z - 17, 2.5, 20); fuoco(l.x + 5, l.z - 11, .7); fuoco(l.x - 2, l.z - 11, .7);
  }
  // ----- ghiacciaio: gola chiusa da due muri di ghiaccio
  const matG = G.ghiaccio({ shininess: 90, specular: '#9fc4d6' });
  {
    const l = LUOGHI.ghiaccio, gugl = G.smussa((() => { const g = new THREE.ConeGeometry(1, 1, 22, 16).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), q = 1 + (Math.abs(Math.sin(a * 2.5 + y * 1.5)) - .5) * .3 + (grana(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + y * 6 + 9) - .5) * .5; p.setXYZ(i, x * q + (y + .5) * .12, y, z * q); } return g; })()), guglia = (x, z, r, h) => { posa([[gugl, GHIACCIO, M(0, h * .45, 0, r, h, r)], [gugl, '#d6f1fa', M(r * .6, h * .25, r * .3, r * .6, h * .6, r * .6)]], x, z, x, quota(x, z), matG); blocca(x, z, r * .78, 30); };
    for (let i = 0; i < 15; i++) { const a = 1.97 + .6 + i * (Math.PI * 2 - 1.2) / 14; guglia(l.x + Math.cos(a) * 12.5, l.z + Math.sin(a) * 12.5, 3.6, 10 + (i % 3) * 3); }
    const d = new V3(Math.cos(1.97), 0, Math.sin(1.97)), n = new V3(-d.z, 0, d.x); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const p = 13 + i * 3.6; guglia(l.x + d.x * p + n.x * s * 5.4, l.z + d.z * p + n.z * s * 5.4, 2.9, 8 + (i % 2) * 2); }
    S.muri = [21, 14].map(p => { const x = l.x + d.x * p, z = l.z + d.z * p, m = posa([-1.5, -.5, .5, 1.5].flatMap(i => [[masso, i > 0 ? '#bfe8f4' : GHIACCIO, M(i * 1.9, 1.5, 0, 1.5, 2.5, 1)], [masso, '#dcf5fb', M(i * 1.9 + .6, 3.4, 0, 1.2, 1.6, .9)]]), x, z, -Math.atan2(n.z, n.x), quota(x, z), G.ghiaccio({ shininess: 90, specular: '#9fc4d6' })), c = []; for (let i = -2; i <= 2; i++) c.push(blocca(x + n.x * i * 1.7, z + n.z * i * 1.7, 1.1, 30)); mobile(m); return { m, x, z, vita: 1, c, sciolto: false, apri() { this.sciolto = true; m.visible = false; libera(c); } }; });
    S.vasi.ghiaccio = vaso(l.x, l.z); fuoco(l.x + d.x * 28 + 6, l.z + d.z * 28, 1.1); S.golaDir = d;
  }
  // ----- cerchio di ghiaccio
  {
    const l = LUOGHI.cerchio; S.pilastri = []; const gPil = fondi([[bozza(new THREE.CylinderGeometry(.75, 1.2, 6.5, 6, 3), .35), GHIACCIO, M(0, 2.9, 0)], [bozza(new THREE.ConeGeometry(.8, 1.6, 6), .3), '#e3f7fc', M(0, 6.7, 0)]]);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .5, x = l.x + Math.cos(a) * 15, z = l.z + Math.sin(a) * 15; const m = sciolto(gPil, matG, x, quota(x, z), z, a, 9), c = [blocca(x, z, 1.25, 9)]; S.pilastri.push({ m, x, z, su: true, rompi() { this.su = false; m.visible = false; libera(c); } }); }
    for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9 + .1, x = l.x + Math.cos(a) * 31, z = l.z + Math.sin(a) * 31; if (distSentiero(x, z) < 4.5) continue; posa([[bozza(new THREE.BoxGeometry(2.4, 7, 1.6, 1, 3, 1), .3), '#98a0aa', M(0, 2.6, 0)], [cubo, '#eef4f9', M(0, 6.3, 0, 2.3, .4, 1.6)]], x, z, -a + Math.PI / 2); blocca(x, z, 1.5, 9); }
    S.falo = fuoco(l.x, l.z - 24, 1.6); tenda(l.x - 9, l.z - 25, .4); tenda(l.x + 10, l.z - 25, -.4); stendardo(l.x - 4, l.z - 26); stendardo(l.x + 4, l.z - 26);
    S.fuocoNuovo = fuoco(l.x, l.z + 4, 0, false);
  }

  // ----- risorse da raccogliere
  const gLegna = fondi([[cil, '#7d5a42', M(0, .14, 0, .12, 1.4, .12, 0, .2, 1.57)], [cil, '#8d6a50', M(.05, .14, .28, .1, 1.2, .1, 0, -.3, 1.57)], [cil, '#6d4c38', M(0, .34, .13, .1, 1.3, .1, 0, .5, 1.57)]]);
  const scheggia = G.smussa(bozza(new THREE.IcosahedronGeometry(1, 2), .55)), gSelce = fondi([[scheggia, '#3f4450', M(0, .2, 0, .42, .34, .36)], [scheggia, '#5d6675', M(.35, .13, .2, .25, .2, .22)], [scheggia, '#c9ced6', M(-.05, .4, .05, .2, .1, .16)]]);
  const gErba = fondi([...Array.from({ length: 6 }, (_, i) => [cono, '#5f8f5a', M(Math.cos(i) * .15, .25, Math.sin(i) * .15, .06, .6, .03, Math.sin(i) * .5, 0, -Math.cos(i) * .5)]), ...Array.from({ length: 5 }, (_, i) => [pallina, '#8fd3e8', M(Math.cos(i * 1.3) * .25, .55 + (i % 2) * .15, Math.sin(i * 1.3) * .25, .1)])]);
  const nodi = [], metti = (tipo, geo, n, dove) => { let t = 0, c = 0; while (c < n && t++ < n * 60) { const x = caso(-165, 165), z = caso(-165, 120); if (!dove(x, z) || Math.hypot(x - V.x, z - V.z) < 12 || ['radura', 'lupi', 'prigione'].some(k => Math.hypot(x - LUOGHI[k].x, z - LUOGHI[k].z) < 7) || ostacoli.some(o => Math.hypot(o.x - x, o.z - z) < o.r + .8)) continue; c++; aggiungi(tipo, geo, x, z); } }, aggiungi = (tipo, geo, x, z) => { const m = sciolto(geo, matC, x, quota(x, z), z, caso(6.28), 1.2, 95); nodi.push({ tipo, x, z, m, attesa: 0 }); };
  for (const [x, z] of [[-6, 70], [12, 75], [20, 62], [-10, 50], [24, 48], [-22, 42], [32, 72]]) aggiungi('legna', gLegna, x, z); for (const [x, z] of [[0, 78], [-14, 62], [26, 70], [14, 44], [-30, 52]]) aggiungi('selce', gSelce, x, z);
  const t0 = (x, z) => quota(x, z) > 1.4 && distFiume(x, z) > 4 && pendenza(x, z) < .8; metti('legna', gLegna, 62, t0); metti('selce', gSelce, 46, (x, z) => t0(x, z) && distSentiero(x, z) < 34); metti('erbe', gErba, 44, (x, z) => t0(x, z) && freddo(x, z) < .5);
  // disegni perduti: pietre dipinte da trovare
  const gPietra = fondi([[masso, '#d8c6a8', M(0, 0, 0, .42, .55, .2)], [pallina, OCRA, M(0, -.03, .17, .13, .15, .06)], ...Array.from({ length: 5 }, (_, i) => [cubo, OCRA, M(Math.cos(-2.5 + i * .46) * -.19, .1 + Math.sin(.6 + i * .5) * .12, .17, .045, .17, .05, 0, 0, .7 - i * .35)])]);
  const pietre = [[30, 92], [-62, 74], [-142, 22], [-70, -56], [128, 44], [82, -10], [36, -96], [112, -84]].map(([x, z], i) => { const m = new THREE.Mesh(gPietra, G.misto({ emissive: '#4a2410' })); m.position.set(x, Math.max(.6, quota(x, z)) + 1.1, z); scena.add(m); return { i, m }; }); animati.push(t => pietre.forEach(q => { q.m.rotation.y = t * 1.4 + q.i; }));

  G.unisci(scena);
  // ----- collisioni
  function risolvi(p, r, piedi) { for (const o of ostacoli) { const dx = p.x - o.x, dz = p.z - o.z, R = o.r + r, d2 = dx * dx + dz * dz; if (d2 < R * R && piedi < o.y1 - .3) { const d = Math.sqrt(d2) || .01; p.x = o.x + dx / d * R; p.z = o.z + dz / d * R; } } }
  const colpisce = (x, y, z) => { if (y < quota(x, z)) return true; for (const o of ostacoli) if (y < o.y1 && (x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return true; return false; };
  function vede(a, b) { const d = a.distanceTo(b), n = Math.ceil(d / 1.2); for (let i = 1; i < n; i++) { const t = i / n; if (colpisce(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t))) return false; } return true; }
  return { U, S, capanne, fuochi, nodi, pietre, ostacoli, risolvi, colpisce, vede, matC, blocca, falo(x, z) { const f = fuoco(x, z, 1.1); f.mio = true; const m = fuochi.filter(q => q.mio); if (m.length > 3) { const v = m[0]; scena.remove(v.g); scena.remove(v.sotto); fuochi.splice(fuochi.indexOf(v), 1); } return f; }, aggiorna(t, dt, cam) { U.uTempo.value = t; cielo.position.copy(cam.position); segui(cam); const c = cam.position; for (const q of lontani) q.im.visible = (q.c.x - c.x) ** 2 + (q.c.z - c.z) ** 2 < q.d * q.d; animati.forEach(f => f(t, dt)); } };
}
window.Mondo = { crea, quota, LUOGHI, SENTIERI, LATO, griglia, CELLE, LAGO, FIUME, distSentiero, distFiume, neve, fondi, M, caso, liscia, mix };
})();
