// La valle: terreno, lago, boschi, ghiacciaio, accampamenti, cielo con giorno, notte e aurora.
(() => {
const V3 = THREE.Vector3, C = h => new THREE.Color(h);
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
const U = { uTempo: { value: 0 }, uNotte: { value: 0 }, uAlba: { value: 0 }, uSole: { value: new V3(0, 1, 0) }, uNebbia: { value: C('#d9d3cb') } };
function frasca(opz, vento = .02) {   // materiale che ondeggia al vento
  const m = new THREE.MeshLambertMaterial(opz);
  m.onBeforeCompile = s => { s.uniforms.uTempo = U.uTempo; s.vertexShader = 'uniform float uTempo;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 w0 = (modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).xyz; transformed.x += sin(uTempo*1.7 + w0.x*.35 + w0.z*.2) * ${vento.toFixed(3)} * max(0., position.y);
      #endif`); };
  m.customProgramCacheKey = () => 'v' + vento; return m;
}
const tinta = (c, x = {}) => new THREE.MeshLambertMaterial({ color: c, ...x });

// unisce geometrie colorate in una sola (posizione, normale, colore)
function fondi(pezzi) {
  const P = [], N = [], K = [];
  for (const [g0, colore, matrice] of pezzi) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (matrice) g.applyMatrix4(matrice);
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
    const c = C(colore); for (let i = 0; i < g.attributes.position.count; i++) K.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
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

  // ----- terreno: muschio, foglie di betulla, roccia, neve
  {
    const g = new THREE.PlaneGeometry(LATO, LATO, CELLE, CELLE); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, griglia[i]);
    const t = g.toNonIndexed(), q = t.attributes.position, col = new Float32Array(q.count * 3), c = new THREE.Color(), a = new V3(), b = new V3(), d = new V3();
    const muschio = C('#7f8446'), foglie = C('#b87a35'), torba = C('#6a5638'), roccia = C('#7e7b80'), nevaio = C('#e9eff5'), ombraN = C('#b9cfe2'), terra = C('#8f7153'), ghiaia = C('#9c9488'), fondo = C('#3c5a58');
    for (let i = 0; i < q.count; i += 3) {
      a.fromBufferAttribute(q, i); b.fromBufferAttribute(q, i + 1); d.fromBufferAttribute(q, i + 2);
      const x = (a.x + b.x + d.x) / 3, y = (a.y + b.y + d.y) / 3, z = (a.z + b.z + d.z) / 3, ny = b.sub(a).cross(d.sub(a)).normalize().y, n = frattale(x * .06, z * .06), s = distSentiero(x, z);
      c.copy(muschio).lerp(torba, liscia(.5, .3, n)).lerp(foglie, liscia(.5, .68, n) * .9 + liscia(70, 20, Math.hypot(x + 105, z)) * .5);
      c.lerp(roccia, liscia(.84, .68, ny)); const nv = neve(x, y, z); c.lerp(ny > .9 ? nevaio : ombraN, nv * liscia(.6, .78, ny));
      c.lerp(terra, liscia(3.2, 1.8, s + (n - .5) * 2) * (1 - nv * .75)); c.lerp(ghiaia, Math.max(liscia(5, 2, distFiume(x, z)), liscia(1.9, .7, y))); if (y < 0) c.lerp(fondo, liscia(0, -4, y));
      c.offsetHSL(0, 0, (tab[i % 65536] - .5) * .04); for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
    }
    t.setAttribute('color', new THREE.BufferAttribute(col, 3)); t.computeVertexNormals(); scena.add(ombra(new THREE.Mesh(t, new THREE.MeshLambertMaterial({ vertexColors: true })), false));
  }

  // ----- acqua: lago e fiume
  const rumoreGLSL = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
  const acqua = (scorre, base, chiaro) => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...U, c0: { value: C(base) }, c1: { value: C(chiaro) } },
    vertexShader: 'varying vec3 w; varying vec2 u; void main(){ u=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: `varying vec3 w; varying vec2 u; uniform float uTempo,uNotte,uAlba; uniform vec3 uSole,uNebbia,c0,c1; ${rumoreGLSL}
      void main(){ float t=uTempo, dist=length(w.xz-cameraPosition.xz); ${scorre ? 'vec2 p=vec2(u.x*5.,u.y*120.-t*1.6);' : 'vec2 p=w.xz*.2+vec2(t*.15,t*.1);'}
        float o=n(p)+.5*n(p*2.7-t*.3); vec3 c=mix(c0,c1,smoothstep(.3,1.2,o)); ${scorre ? 'c=mix(c,vec3(.93,.97,1.),smoothstep(1.02,1.12,o)+smoothstep(.42,.5,abs(u.x-.5))*.6);' : ''}
        vec3 v=normalize(w-cameraPosition), r=reflect(v,normalize(vec3((o-.7)*.16,1.,(n(p*1.7+t*.2)-.5)*.16)));
        float f=pow(1.-max(-v.y,0.),3.); c=mix(c,mix(mix(vec3(.62,.75,.84),vec3(.95,.66,.48),uAlba),vec3(.05,.1,.2),uNotte),f*.75);
        c*=mix(1.,.28,uNotte); c+=mix(vec3(1.,.86,.66),vec3(.5,.6,.8)*.5,uNotte)*pow(max(dot(r,uSole),0.),120.); c+=uNotte*vec3(.1,.6,.4)*smoothstep(.2,.6,r.y)*n(r.xz*4.+t*.05)*f*.5;
        c=mix(c,uNebbia,smoothstep(90.,330.,dist)*.9); gl_FragColor=vec4(c,${scorre ? '.9' : '.94'});
        #include <colorspace_fragment>
      }` });
  { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), acqua(false, '#1f4f5c', '#3e7f88')); m.scale.set(110, 1, 76); m.position.set(LAGO.x, .35, LAGO.z + 6); scena.add(m); }
  {
    const cv = new THREE.CatmullRomCurve3(FIUME.map(([x, z]) => new V3(x, 0, z)), false, 'catmullrom', .5), n = 170, P = [], UV = [], I = []; let giu = 1e9;
    for (let i = 0; i <= n; i++) { const q = cv.getPoint(i / n), t = cv.getTangent(i / n), w = 2.6; giu = Math.min(giu, Math.max(.3, quota(q.x, q.z) + .75)); for (const s of [-1, 1]) { P.push(q.x - t.z * w * s, Math.max(.3, quota(q.x, q.z) + .42), q.z + t.x * w * s); UV.push((s + 1) / 2, i / n); } if (i) { const a = i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); const m = new THREE.Mesh(g, acqua(true, '#2b6a78', '#5aa7ae')); m.frustumCulled = false; scena.add(m);
  }

  // ----- cielo: giorno, tramonto, stelle e aurora
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float uTempo,uNotte,uAlba; uniform vec3 uSole,uNebbia; ${rumoreGLSL}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.), t=uTempo;
        vec3 g=mix(vec3(.80,.84,.85),vec3(.33,.55,.72),smoothstep(0.,.55,y)); vec3 a=mix(vec3(.98,.62,.40),vec3(.36,.38,.58),smoothstep(0.,.5,y)); vec3 k=mix(vec3(.07,.12,.22),vec3(.015,.03,.085),smoothstep(0.,.5,y));
        vec3 c=mix(mix(g,a,uAlba),k,uNotte); float s=max(dot(v,uSole),0.); c+=mix(vec3(1.,.8,.55),vec3(.3,.4,.6),uNotte)*pow(s,9.)*.3*(1.-uNotte*.6); c=mix(c,mix(vec3(1.,.95,.82),vec3(.9,.94,1.),uNotte),smoothstep(.9986,.9991,s));
        vec2 q=v.xz/(y+.2)*1.3+t*.004; float n1=n(q)*.55+n(q*2.2)*.3+n(q*5.)*.15; c=mix(c,mix(mix(vec3(.96,.96,.95),vec3(1.,.72,.55),uAlba),vec3(.05,.07,.13),uNotte),smoothstep(.5,.78,n1)*smoothstep(.02,.22,y)*.8);
        if(uNotte>.05){ vec2 z=floor(v.xz/(y+.35)*150.); float st=step(.9965,h(z))*smoothstep(.05,.3,y); c+=st*uNotte*(.5+.5*sin(t*2.+h(z+3.)*40.))*.9;
          float x=atan(v.x,-v.z), on=n(vec2(x*2.2+t*.03,t*.05))*.5+n(vec2(x*6.-t*.05,2.))*.16, base=.22+on*.42, al=smoothstep(base,base+.03,y)*smoothstep(base+.42,base+.04,y); al*=.45+.55*n(vec2(x*26.+t*.2,1.)); al*=smoothstep(2.5,.6,abs(x));
          c+=uNotte*al*mix(vec3(.12,.95,.55),vec3(.62,.2,.85),smoothstep(base,base+.36,y))*.75; }
        gl_FragColor=vec4(mix(c,uNebbia,smoothstep(.07,0.,y)*.8),1.);
        #include <colorspace_fragment>
      }` }));
  cielo.frustumCulled = false; cielo.renderOrder = -1; scena.add(cielo);

  // ----- forme
  const sfera = new THREE.IcosahedronGeometry(1, 2), pallina = new THREE.IcosahedronGeometry(1, 0), cono = new THREE.ConeGeometry(1, 1, 8), cil = new THREE.CylinderGeometry(1, 1, 1, 8), cubo = new THREE.BoxGeometry(1, 1, 1), tronco = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
  const bozza = (g, f) => { const k = g.clone(), p = k.attributes.position; for (let i = 0; i < p.count; i++) { const a = 1 + (grana(p.getX(i) * 2.3 + 50, p.getY(i) * 2.3 + p.getZ(i) * 1.7 + 50) - .5) * f; p.setXYZ(i, p.getX(i) * a, p.getY(i) * a, p.getZ(i) * a); } const u = k.index ? k.toNonIndexed() : k; u.computeVertexNormals(); return u; };
  const ciuffo = bozza(new THREE.IcosahedronGeometry(1, 1), .7), masso = bozza(new THREE.IcosahedronGeometry(1, 1), .9), unico = p => fondi(p.map(([g, m]) => [g, '#fff', m]));

  // ----- vegetazione
  const inLuogo = (x, z, k = .95) => Object.values(LUOGHI).some(l => Math.hypot(x - l.x, z - l.z) < l.r * k);
  const pendenza = (x, z) => Math.hypot(quota(x + 1, z) - quota(x - 1, z), quota(x, z + 1) - quota(x, z - 1)) / 2;
  const libero = (x, z, m = 3.2) => quota(x, z) > 1.6 && distSentiero(x, z) > m && distFiume(x, z) > 4.5 && !inLuogo(x, z) && pendenza(x, z) < .9;
  function semina(n, dove, parti, scala, raggio, alt, area = 205) {
    const posti = []; let t = 0; while (posti.length < n && t++ < n * 40) { const x = caso(-area, area), z = caso(-area, area); if (dove(x, z)) posti.push([x, z, caso(...scala), caso(6.28)]); }
    const o = new THREE.Object3D();
    for (const [geo, mat, dai = true, vario = .16] of parti) { const im = new THREE.InstancedMesh(geo, mat, posti.length); posti.forEach(([x, z, s, r], i) => { o.position.set(x, quota(x, z) - .12, z); o.rotation.y = r; o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C('#fff').offsetHSL(0, 0, -((i * .618) % 1) * vario)); }); im.castShadow = dai; im.receiveShadow = true; im.frustumCulled = false; scena.add(im); }
    if (raggio) posti.forEach(([x, z, s]) => blocca(x, z, raggio * s, alt * s)); return posti;
  }
  const k = leggero ? .55 : 1, freddo = (x, z) => neve(x, quota(x, z), z), vc = (o = {}) => ({ vertexColors: true, ...o });
  const betulla = c => [[unico([[ciuffo, M(0, 5.4, 0, 1.5, 1.7, 1.5)], [ciuffo, M(.7, 6.8, .3, 1, 1.2, 1)], [ciuffo, M(-.8, 4.5, -.3, 1, .9, 1)], [ciuffo, M(.2, 4.2, .9, .9, .8, .9)]]), frasca({ color: c }, .02)], [fondi([[tronco(.1, .2, 6), '#ece7dc', M(0, 2.9, 0)], ...Array.from({ length: 9 }, (_, i) => [cubo, '#37302f', M(Math.cos(i * 2.4) * .12, .7 + i * .5, Math.sin(i * 2.4) * .12, .14, .07, .14, 0, i * 2.4)]), [tronco(.04, .07, 1.6, 5), '#ece7dc', M(.45, 4.4, .1, 1, 1, 1, 0, 0, -.7)]]), new THREE.MeshLambertMaterial(vc())]];
  const bosco = (x, z) => libero(x, z) && freddo(x, z) < .3;
  for (const [c, n] of [['#e0a02e', 105], ['#cf6f27', 75], ['#c9b23a', 60]]) semina(n * k | 0, (x, z) => bosco(x, z) && (x < -20 || grana(x * .04, z * .04) > .55), betulla(c), [.85, 1.5], .28, 6);
  const abete = (nv) => [[fondi([0, 1, 2, 3].flatMap(i => { const r = 1.75 - i * .38, y = 1.9 + i * 1.35; return [[new THREE.ConeGeometry(r, 2.1, 8), nv ? '#40595a' : ['#2f4a3c', '#345242', '#3a5a48', '#42654f'][i], M(0, y, 0, 1, 1, 1, 0, i)], ...(nv ? [[new THREE.ConeGeometry(r * .8, 1.55, 8), '#eaf1f7', M(0, y + .36, 0, 1, 1, 1, 0, i)]] : [])]; })), frasca(vc(), .01)], [tronco(.16, .26, 1.6), tinta('#4f3a2e')]];
  semina(190 * k | 0, (x, z) => libero(x, z) && freddo(x, z) < .35, abete(false), [.8, 1.7], .32, 6); semina(150 * k | 0, (x, z) => libero(x, z) && freddo(x, z) > .5, abete(true), [.8, 1.8], .32, 6);
  semina(230 * k | 0, (x, z) => libero(x, z, 2.4) && freddo(x, z) < .4, [[fondi([[ciuffo, '#9c3f2a', M(0, .45, 0, .9, .65, .9)], [ciuffo, '#b9592f', M(.6, .3, .3, .55, .45, .55)], ...Array.from({ length: 8 }, () => [pallina, '#5a1420', M(caso(-.7, .7), caso(.7, 1), caso(-.7, .7), .08)])]), frasca(vc(), .03)]], [.6, 1.4]);
  semina(200 * k | 0, (x, z) => quota(x, z) > -1 && distSentiero(x, z) > 4 && !inLuogo(x, z, 1.05) && pendenza(x, z) < .9 && freddo(x, z) < .5, [[masso, tinta('#86858b', { flatShading: true })]], [.5, 3], .85, .8);
  semina(120 * k | 0, (x, z) => distSentiero(x, z) > 4 && !inLuogo(x, z, 1.05) && pendenza(x, z) < .9 && freddo(x, z) > .6, [[fondi([[masso, '#8593a5', M()], [masso, '#eef4f9', M(0, .32, 0, .93, .78, .93)]]), new THREE.MeshLambertMaterial(vc({ flatShading: true }))]], [.6, 3.2], .85, .9);
  {
    const filo = new THREE.BufferGeometry(), P = []; for (let i = 0; i < 7; i++) { const a = caso(6.28), x = caso(-.35, .35), z = caso(-.35, .35), w = .045, h = caso(.35, .9); P.push(x - Math.cos(a) * w, 0, z - Math.sin(a) * w, x + Math.cos(a) * w, 0, z + Math.sin(a) * w, x + caso(-.2, .2), h, z + caso(-.2, .2)); }
    filo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); filo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    for (const [c, n] of [['#a8a052', 4200], ['#c8883c', 3600], ['#8a5a38', 1500]]) semina(n * k | 0, (x, z) => quota(x, z) > 1.2 && distSentiero(x, z) > 1.8 && distFiume(x, z) > 3 && freddo(x, z) < .3, [[filo, frasca({ color: c, side: THREE.DoubleSide }, .2), false]], [.7, 1.6], 0, 0, 175);
    semina(420 * k | 0, (x, z) => (nelLago(x, z) < 1.12 && quota(x, z) > -.3 && quota(x, z) < 1.3), [[unico(Array.from({ length: 7 }, () => [cil, M(caso(-.4, .4), .9, caso(-.4, .4), .025, caso(1.4, 2.4), .025, caso(-.1, .1), 0, caso(-.1, .1))])), frasca({ color: '#9a8a4c' }, .06), false]], [.8, 1.3]);
  }

  // ----- costruzioni
  const matC = new THREE.MeshLambertMaterial({ vertexColors: true }), matP = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const posa = (pezzi, x, z, ry = 0, y = quota(x, z), mat = matP) => { const m = ombra(new THREE.Mesh(fondi(pezzi), mat)); m.position.set(x, y, z); m.rotation.y = ry; scena.add(m); return m; };
  const zanna = (r, t) => new THREE.TorusGeometry(r, t, 6, 12, 2);
  const capanna = (c1, c2, r = 3) => { // pelli tese su pali, ingresso di zanne
    const p = [[new THREE.ConeGeometry(r, 4.1, 9), c1, M(0, 1.95, 0)], [cubo, CARBONE, M(0, 1, r * .8, 1.25, 2, .7, -.45)]];
    for (let i = 0; i < 9; i++) { const a = i * .698 + .35; p.push([cil, LEGNO, M(Math.sin(a) * r * .43, 2.35, Math.cos(a) * r * .43).multiply(M(0, 0, 0, 1, 1, 1, 0, a)).multiply(M(0, 0, 0, .055, 5.7, .055, -Math.atan2(r, 4.3)))]); if (i % 2) p.push([cubo, c2, M(Math.sin(a) * r * .63, 1.5, Math.cos(a) * r * .63).multiply(M(0, 0, 0, 1, 1, 1, 0, a)).multiply(M(0, 0, 0, 1, 1.4, .08, -Math.atan2(r, 4.3), 0, .15))]); }
    for (const s of [-1, 1]) p.push([zanna(1.25, .1), OSSO, M(s * .25, .55, r * .98, 1, 1.35, 1, -.15, s > 0 ? 0 : Math.PI, 0)]);
    for (let i = 0; i < 10; i++) { const a = .9 + i * .5; p.push([pallina, PIETRA, M(Math.sin(a) * r, .1, Math.cos(a) * r, .34, .28, .34)]); } return p;
  };
  // ----- fuochi
  const fuochi = [], matFiamma = [new THREE.MeshBasicMaterial({ color: '#ff7a1c', transparent: true, opacity: .74, depthWrite: false }), new THREE.MeshBasicMaterial({ color: '#ffd95e' })], gF = bozza(new THREE.ConeGeometry(.5, 1.5, 7, 3).translate(0, .65, 0), .5);
  function fuoco(x, z, scala = 1, acceso = true, y = quota(x, z), base = true) {
    if (base) { const p = []; for (let i = 0; i < 9; i++) p.push([pallina, i % 2 ? PIETRA : '#6f6e74', M(Math.cos(i * .698) * .95, .08, Math.sin(i * .698) * .95, .27, .22, .27)]); for (let i = 0; i < 4; i++) p.push([cil, CARBONE, M(0, .22, 0, .09, 1.3, .09, 0, i * .8, 1.35)]); posa(p, x, z, 0, y).scale.setScalar(Math.max(1, scala * .8)); }
    const g = new THREE.Group(), a = new THREE.Mesh(gF, matFiamma[0]), b = new THREE.Mesh(gF, matFiamma[1]); b.scale.setScalar(.58); b.position.z = .12; g.add(a, b); g.position.set(x, y + .12, z); scena.add(g); const f = { x, z, y, g, a, b, scala, acceso }; fuochi.push(f); return f;
  }
  animati.push(t => fuochi.forEach((f, i) => { f.g.visible = f.acceso && f.scala > 0; if (!f.g.visible) return; const o = t * 9 + i * 7; f.g.scale.set(f.scala * (1 + Math.sin(o * 1.3) * .08), f.scala * (1 + Math.sin(o) * .14 + Math.sin(o * 2.3) * .08), f.scala); f.g.rotation.y = t * 1.3 + i; f.b.rotation.y = -t * 3; }));
  // vaso della brace
  const vaso = (x, z, y = quota(x, z)) => { posa([[masso, PIETRA, M(0, .3, 0, .8, .55, .8)], [cil, PELLE2, M(0, .78, 0, .5, .06, .5)]], x, z, 0, y); const g = new THREE.Group(), v = ombra(new THREE.Mesh(fondi([[new THREE.LatheGeometry([[0, 0], [.22, 0], [.38, .22], [.34, .46], [.22, .58], [.28, .68], [.2, .66]].map(a => new THREE.Vector2(...a)), 10), '#a65a3a', M()], [new THREE.TorusGeometry(.37, .03, 5, 12), OSSO, M(0, .28, 0, 1, 1, 1, Math.PI / 2)]]), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); g.add(v); g.position.set(x, y + .82, z); scena.add(g); const f = fuoco(x, z, .34, true, y + 1.36, false); blocca(x, z, .75, 1.7); return { g, f, x, z }; };

  const S = { vasi: {} };
  // ----- villaggio
  const V = LUOGHI.villaggio, capanne = [];
  S.brace = fuoco(V.x, V.z, 0, false); S.brace.g.scale.setScalar(0); blocca(V.x, V.z, .9, .6);
  posa(Array.from({ length: 12 }, (_, i) => [cubo, i % 3 ? PIETRA : '#a19ea0', M(Math.cos(i * .5236) * 2.5, .25, Math.sin(i * .5236) * 2.5, .9, .8, .5, 0, -i * .5236)]), V.x, V.z);
  const casa = (dx, dz, c1, c2, r, subito) => { const x = V.x + dx, z = V.z + dz, m = posa(capanna(c1, c2, r), x, z, Math.atan2(-dx, -dz)); const q = { m, fatta: false, x, z, costruisci(ora) { if (q.fatta) return; q.fatta = true; m.visible = true; blocca(x, z, r * .92, 4); if (!ora) { m.scale.y = .02; q.cresce = true; } } }; m.visible = false; if (subito) q.costruisci(true); capanne.push(q); return q; };
  casa(-12, -8, PELLE, PELLE2, 3.1, true); casa(2, -15, '#a87a52', '#c49a6c', 3.3, true);
  casa(-15, 6, '#8f8a84', '#b1aaa0', 3.1); casa(14, -7, '#a5673f', '#8a5334', 3.1); casa(16, 7, '#c0a06c', '#9d7c4c', 3.1); casa(-7, 15, '#b06a48', PELLE, 2.8);
  animati.push((t, dt) => capanne.forEach(q => { if (q.cresce) { q.m.scale.y = Math.min(1, q.m.scale.y + dt * .6); if (q.m.scale.y >= 1) q.cresce = false; } }));
  { // rastrelliere, canoa, osso totem
    const ras = [[cil, LEGNO, M(-1.3, .9, 0, .06, 2, .06)], [cil, LEGNO, M(1.3, .9, 0, .06, 2, .06)], [cil, LEGNO, M(0, 1.8, 0, .05, 2.9, .05, 0, 0, Math.PI / 2)], [cubo, '#b0553b', M(-.7, 1.35, 0, .3, .8, .05)], [cubo, '#c06a45', M(0, 1.4, 0, .3, .7, .05)], [cubo, '#b0553b', M(.7, 1.3, 0, .32, .9, .05)]]; posa(ras, V.x + 7, V.z + 9, .5); posa(ras, V.x - 5, V.z - 12, -.9);
    posa([[new THREE.SphereGeometry(1, 10, 6, 0, 6.3, Math.PI / 2, Math.PI / 2), PELLE2, M(0, .6, 0, .7, .7, 2.6)], [cubo, LEGNO, M(0, .5, .5, 1.2, .07, .3)], [cubo, LEGNO, M(0, .5, -.8, 1.2, .07, .3)]], 2, 100, .6, .2, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    for (const s of [-1, 1]) posa([[new THREE.TorusGeometry(3.1, .2, 7, 14, 1.9), OSSO, M(0, -.1, 0, 1, 1.25, 1, 0, s > 0 ? 0 : Math.PI, 0)], [pallina, PIETRA, M(s * 3, .1, 0, .6, .5, .6)]], V.x - 23.5, V.z - 6 + s * .2, 1.2);
  }
  // ----- accampamenti della Tormenta
  const tenda = (x, z, ry, r = 2.4) => { posa(capanna('#aeb9c4', '#8797a8', r), x, z, ry); blocca(x, z, r * .92, 4); };
  const stendardo = (x, z, ry = 0) => posa([[cil, LEGNO, M(0, 2, 0, .07, 4.4, .07)], [new THREE.TorusGeometry(.5, .07, 5, 10, 4.2), OSSO, M(0, 4.4, 0, 1, 1, 1, 0, 0, 2.6)], [cubo, '#3f6f96', M(0, 3.1, .05, .7, 1.3, .05)], [cono, '#e8f2f8', M(0, 3.1, .1, .2, .7, .05)]], x, z, ry);
  { const l = LUOGHI.bosco; tenda(l.x - 10, l.z - 7, 1); tenda(l.x - 11, l.z + 6, 1.8); tenda(l.x + 2, l.z - 13, 0); fuoco(l.x + 2, l.z + 2, 1.2); S.vasi.bosco = vaso(l.x - 5, l.z - 2); stendardo(l.x + 12, l.z + 9, .8); stendardo(l.x - 3, l.z - 6); for (const [a, b] of [[7, -6], [4, 9], [-3, 10]]) { posa([[cil, LEGNO, M(0, .5, 0, .5, 2.6, .5, 0, 0, Math.PI / 2)]], l.x + a, l.z + b, a); blocca(l.x + a, l.z + b, 1, 1.1); } }
  { const l = LUOGHI.prigione; tenda(l.x - 7, l.z - 4, 1.2); fuoco(l.x + 1, l.z + 3); stendardo(l.x + 8, l.z + 4); S.gabbia = posa([...Array.from({ length: 14 }, (_, i) => [cil, LEGNO, M(Math.cos(i * .449) * 1.5, 1.2, Math.sin(i * .449) * 1.5, .07, 2.6, .07)]), [new THREE.TorusGeometry(1.5, .07, 5, 14), PELLE, M(0, 2.1, 0, 1, 1, 1, Math.PI / 2)]], l.x + 4, l.z - 5); S.gabbiaMuri = [blocca(l.x + 4, l.z - 5, 1.7, 3)]; }
  // ----- acque calde e grotta dipinta
  {
    const l = LUOGHI.acque; S.pozze = [[-9, 5, 3.6], [-3, 10, 2.6], [6, 9, 3], [-12, -5, 2.4]].map(([dx, dz, r]) => { const x = l.x + dx, z = l.z + dz; posa([[cil, '#6fd6d0', M(0, .12, 0, r, .1, r)], [cil, '#2fa3ac', M(0, .15, 0, r * .6, .1, r * .6)], ...Array.from({ length: 15 }, (_, i) => [masso, i % 3 ? '#c9a27a' : '#dcc7a4', M(Math.cos(i * .42) * r, .08, Math.sin(i * .42) * r, .5, .32, .5)])], x, z); return new V3(x, quota(x, z) + .3, z); });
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
  const matG = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#1d4257', transparent: true, opacity: .93 });
  {
    const l = LUOGHI.ghiaccio, guglia = (x, z, r, h) => { posa([[bozza(new THREE.ConeGeometry(1, 1, 6, 2), .5), GHIACCIO, M(0, h * .45, 0, r, h, r)], [bozza(new THREE.ConeGeometry(1, 1, 5, 2), .5), '#d6f1fa', M(r * .6, h * .25, r * .3, r * .6, h * .6, r * .6)]], x, z, x, quota(x, z), matG); blocca(x, z, r * .78, 30); };
    for (let i = 0; i < 15; i++) { const a = 1.97 + .6 + i * (Math.PI * 2 - 1.2) / 14; guglia(l.x + Math.cos(a) * 12.5, l.z + Math.sin(a) * 12.5, 3.6, 10 + (i % 3) * 3); }
    const d = new V3(Math.cos(1.97), 0, Math.sin(1.97)), n = new V3(-d.z, 0, d.x); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const p = 13 + i * 3.6; guglia(l.x + d.x * p + n.x * s * 5.4, l.z + d.z * p + n.z * s * 5.4, 2.9, 8 + (i % 2) * 2); }
    S.muri = [21, 14].map(p => { const x = l.x + d.x * p, z = l.z + d.z * p, m = posa([-1.5, -.5, .5, 1.5].flatMap(i => [[masso, i > 0 ? '#bfe8f4' : GHIACCIO, M(i * 1.9, 1.5, 0, 1.5, 2.5, 1)], [masso, '#dcf5fb', M(i * 1.9 + .6, 3.4, 0, 1.2, 1.6, .9)]]), x, z, -Math.atan2(n.z, n.x), quota(x, z), matG.clone()), c = []; for (let i = -2; i <= 2; i++) c.push(blocca(x + n.x * i * 1.7, z + n.z * i * 1.7, 1.1, 30)); return { m, x, z, vita: 1, c, sciolto: false, apri() { this.sciolto = true; m.visible = false; libera(c); } }; });
    S.vasi.ghiaccio = vaso(l.x, l.z); fuoco(l.x + d.x * 28 + 6, l.z + d.z * 28, 1.1); S.golaDir = d;
  }
  // ----- cerchio di ghiaccio
  {
    const l = LUOGHI.cerchio; S.pilastri = [];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .5, x = l.x + Math.cos(a) * 15, z = l.z + Math.sin(a) * 15; const m = posa([[bozza(new THREE.CylinderGeometry(.75, 1.2, 6.5, 6, 3), .35), GHIACCIO, M(0, 2.9, 0)], [bozza(new THREE.ConeGeometry(.8, 1.6, 6), .3), '#e3f7fc', M(0, 6.7, 0)]], x, z, a, quota(x, z), matG), c = [blocca(x, z, 1.25, 9)]; S.pilastri.push({ m, x, z, su: true, rompi() { this.su = false; m.visible = false; libera(c); } }); }
    for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9 + .1, x = l.x + Math.cos(a) * 31, z = l.z + Math.sin(a) * 31; if (distSentiero(x, z) < 4.5) continue; posa([[bozza(new THREE.BoxGeometry(2.4, 7, 1.6, 1, 3, 1), .3), '#7e8794', M(0, 2.6, 0)], [cubo, '#eef4f9', M(0, 6.3, 0, 2.3, .4, 1.6)]], x, z, -a + Math.PI / 2); blocca(x, z, 1.5, 9); }
    S.falo = fuoco(l.x, l.z - 24, 1.6); tenda(l.x - 9, l.z - 25, .4); tenda(l.x + 10, l.z - 25, -.4); stendardo(l.x - 4, l.z - 26); stendardo(l.x + 4, l.z - 26);
    S.fuocoNuovo = fuoco(l.x, l.z + 4, 0, false);
  }

  // ----- risorse da raccogliere
  const gLegna = fondi([[cil, '#7d5a42', M(0, .14, 0, .12, 1.4, .12, 0, .2, 1.57)], [cil, '#8d6a50', M(.05, .14, .28, .1, 1.2, .1, 0, -.3, 1.57)], [cil, '#6d4c38', M(0, .34, .13, .1, 1.3, .1, 0, .5, 1.57)]]);
  const gSelce = fondi([[masso, '#3f4450', M(0, .2, 0, .42, .34, .36)], [masso, '#5d6675', M(.35, .13, .2, .25, .2, .22)], [masso, '#c9ced6', M(-.05, .4, .05, .2, .1, .16)]]);
  const gErba = fondi([...Array.from({ length: 6 }, (_, i) => [cono, '#5f8f5a', M(Math.cos(i) * .15, .25, Math.sin(i) * .15, .06, .6, .03, Math.sin(i) * .5, 0, -Math.cos(i) * .5)]), ...Array.from({ length: 5 }, (_, i) => [pallina, '#8fd3e8', M(Math.cos(i * 1.3) * .25, .55 + (i % 2) * .15, Math.sin(i * 1.3) * .25, .1)])]);
  const nodi = [], metti = (tipo, geo, n, dove) => { let t = 0, c = 0; while (c < n && t++ < n * 60) { const x = caso(-165, 165), z = caso(-165, 120); if (!dove(x, z) || Math.hypot(x - V.x, z - V.z) < 12 || ostacoli.some(o => Math.hypot(o.x - x, o.z - z) < o.r + .8)) continue; c++; aggiungi(tipo, geo, x, z); } }, aggiungi = (tipo, geo, x, z) => { const m = ombra(new THREE.Mesh(geo, matC)); m.position.set(x, quota(x, z), z); m.rotation.y = caso(6.28); scena.add(m); nodi.push({ tipo, x, z, m, attesa: 0 }); };
  for (const [x, z] of [[-6, 70], [12, 75], [20, 62], [-10, 50], [24, 48], [-22, 42], [32, 72]]) aggiungi('legna', gLegna, x, z); for (const [x, z] of [[0, 78], [-14, 62], [26, 70], [14, 44], [-30, 52]]) aggiungi('selce', gSelce, x, z);
  const t0 = (x, z) => quota(x, z) > 1.4 && distFiume(x, z) > 4 && pendenza(x, z) < .8; metti('legna', gLegna, 62, t0); metti('selce', gSelce, 46, (x, z) => t0(x, z) && distSentiero(x, z) < 34); metti('erbe', gErba, 44, (x, z) => t0(x, z) && freddo(x, z) < .5);
  // disegni perduti: pietre dipinte da trovare
  const gPietra = fondi([[masso, '#d8c6a8', M(0, 0, 0, .42, .55, .2)], [pallina, OCRA, M(0, -.03, .17, .13, .15, .06)], ...Array.from({ length: 5 }, (_, i) => [cubo, OCRA, M(Math.cos(-2.5 + i * .46) * -.19, .1 + Math.sin(.6 + i * .5) * .12, .17, .045, .17, .05, 0, 0, .7 - i * .35)])]);
  const pietre = [[30, 92], [-62, 74], [-142, 22], [-70, -56], [128, 44], [82, -10], [36, -96], [112, -84]].map(([x, z], i) => { const m = new THREE.Mesh(gPietra, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#4a2410' })); m.position.set(x, Math.max(.6, quota(x, z)) + 1.1, z); scena.add(m); return { i, m }; }); animati.push(t => pietre.forEach(q => { q.m.rotation.y = t * 1.4 + q.i; }));

  // ----- collisioni
  function risolvi(p, r, piedi) { for (const o of ostacoli) { const dx = p.x - o.x, dz = p.z - o.z, R = o.r + r, d2 = dx * dx + dz * dz; if (d2 < R * R && piedi < o.y1 - .3) { const d = Math.sqrt(d2) || .01; p.x = o.x + dx / d * R; p.z = o.z + dz / d * R; } } }
  const colpisce = (x, y, z) => { if (y < quota(x, z)) return true; for (const o of ostacoli) if (y < o.y1 && (x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return true; return false; };
  function vede(a, b) { const d = a.distanceTo(b), n = Math.ceil(d / 1.2); for (let i = 1; i < n; i++) { const t = i / n; if (colpisce(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t))) return false; } return true; }
  return { U, S, capanne, fuochi, nodi, pietre, ostacoli, risolvi, colpisce, vede, matC, blocca, aggiorna(t, dt, cam) { U.uTempo.value = t; cielo.position.copy(cam.position); animati.forEach(f => f(t, dt)); } };
}
window.Mondo = { crea, quota, LUOGHI, SENTIERI, LATO, griglia, CELLE, LAGO, FIUME, distSentiero, distFiume, neve, fondi, M, caso, liscia, mix };
})();
