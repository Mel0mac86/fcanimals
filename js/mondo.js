// L'isola: terreno, vegetazione, edifici, acqua, cielo.
// Le piante rinverdiscono negli shader, attorno a ogni sorgente riaperta (uniform uVerdi).
(() => {
const V3 = THREE.Vector3, C = h => new THREE.Color(h);
let seme = 7;
const caso = (a = 1, b) => { seme = (seme * 16807) % 2147483647; const r = (seme - 1) / 2147483646; return b === undefined ? r * a : a + r * (b - a); };
const liscia = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

// --- luoghi: x, z, quota, raggio spianato
const LUOGHI = {
  porto: { x: 0, z: 142, y: 3, r: 24, nome: 'Porto Lemme' },
  mulino: { x: -98, z: 42, y: 11, r: 21, nome: 'Il mulino di ponente' },
  campane: { x: 98, z: 26, y: 13, r: 23, nome: 'Le tre campane' },
  faro: { x: 78, z: -104, y: 17, r: 21, nome: 'Il faro di settentrione' },
  diga: { x: -42, z: -92, y: 23, r: 30, nome: "La diga dell'Idrovora" }
};
const SENTIERI = [
  ['porto', [-38, 104], [-72, 74], 'mulino'], ['porto', [36, 108], [74, 66], 'campane'],
  ['campane', [122, -22], [108, -66], 'faro'], ['mulino', [-112, -8], [-88, -52], 'diga'],
  ['faro', [38, -112], [6, -96], 'diga']
].map(s => s.map(p => typeof p === 'string' ? [LUOGHI[p].x, LUOGHI[p].z] : p));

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

function quotaGrezza(x, z) {
  const r = Math.hypot(x, z) + (frattale(x * .02 + 40, z * .02) - .5) * 60;
  const isola = liscia(196, 138, r);
  const monte = 30 * Math.exp(-((x + 18) ** 2 + (z + 42) ** 2) / 3400) + 9 * Math.exp(-((x - 52) ** 2 + (z + 20) ** 2) / 1500);
  let h = isola * (4 + 15 * frattale(x * .018, z * .018) + monte) - (1 - isola) * 9;
  for (const k in LUOGHI) { const l = LUOGHI[k], w = liscia(l.r * 1.9, l.r, Math.hypot(x - l.x, z - l.z)); h = mix(h, l.y, w); }
  return h;
}

// --- griglia di quote: la stessa della mesh, cosi' i piedi toccano terra
const LATO = 440, CELLE = 150, PASSO = LATO / CELLE;
const griglia = new Float32Array((CELLE + 1) ** 2);
for (let j = 0; j <= CELLE; j++) for (let i = 0; i <= CELLE; i++) griglia[j * (CELLE + 1) + i] = quotaGrezza(i * PASSO - LATO / 2, j * PASSO - LATO / 2);
function quota(x, z) {
  const gx = Math.min(CELLE - .001, Math.max(0, (x + LATO / 2) / PASSO)), gz = Math.min(CELLE - .001, Math.max(0, (z + LATO / 2) / PASSO));
  const i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, n = CELLE + 1;
  const a = griglia[j * n + i], b = griglia[j * n + i + 1], c = griglia[(j + 1) * n + i], d = griglia[(j + 1) * n + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

// --- materiali che rinverdiscono
const U = { uVerdi: { value: [new V3(0, 0, -1), new V3(0, 0, -1), new V3(0, 0, -1), new V3(0, 0, -1)] }, uTempo: { value: 0 } };
function verdeggiante(opz, verde, { vento = 0, fiore = false } = {}) {
  const m = new THREE.MeshLambertMaterial(opz);
  m.onBeforeCompile = s => {
    s.uniforms.uVerdi = U.uVerdi; s.uniforms.uTempo = U.uTempo; s.uniforms.uVerde = { value: C(verde) };
    s.vertexShader = `uniform vec3 uVerdi[4]; uniform float uTempo; attribute float aVerde; varying float vVerde;\n` + s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 base = (modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).xyz;
        vec3 w0 = base;
      #else
        vec3 w0 = (modelMatrix * vec4(position,1.)).xyz;
      #endif
      vVerde = 0.;
      for (int i=0;i<4;i++) { float d = distance(w0.xz, uVerdi[i].xy); vVerde = max(vVerde, smoothstep(uVerdi[i].z, uVerdi[i].z - 16., d) * step(0., uVerdi[i].z)); }
      ${fiore ? 'transformed *= vVerde;' : ''}
      ${vento ? `transformed.x += sin(uTempo*1.8 + w0.x*.35 + w0.z*.2) * ${vento.toFixed(3)} * max(0., position.y);` : ''}
      ${opz.vertexColors ? 'vVerde *= aVerde;' : ''}`);
    s.fragmentShader = `uniform vec3 uVerde; varying float vVerde;\n` + s.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, uVerde * (.6 + .9*dot(diffuseColor.rgb, vec3(.33))), vVerde * ${fiore ? '0.' : '.86'});`);
  };
  m.customProgramCacheKey = () => verde + vento + fiore + !!opz.vertexColors;
  return m;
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

function crea(scena, leggero) {
  const ostacoli = [];              // cilindri {x,z,r,y0,y1}
  const blocca = (x, z, r, h = 50, y0 = -50) => ostacoli.push({ x, z, r, y0, y1: quota(x, z) + h });
  const ombra = (m, dai = true, ricevi = true) => { m.castShadow = dai; m.receiveShadow = ricevi; return m; };

  // ----- terreno
  {
    const g = new THREE.PlaneGeometry(LATO, LATO, CELLE, CELLE); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, griglia[i]);
    const t = g.toNonIndexed(), q = t.attributes.position, col = new Float32Array(q.count * 3), ver = new Float32Array(q.count);
    const sabbia = C('#e9cf9a'), paglia = C('#d3a552'), ruggine = C('#b9743f'), roccia = C('#a88f83'), terra = C('#e3bd86'), fondale = C('#5f9c95');
    const c = new THREE.Color(), a = new V3(), b = new V3(), d = new V3();
    for (let i = 0; i < q.count; i += 3) {
      a.fromBufferAttribute(q, i); b.fromBufferAttribute(q, i + 1); d.fromBufferAttribute(q, i + 2);
      const x = (a.x + b.x + d.x) / 3, y = (a.y + b.y + d.y) / 3, z = (a.z + b.z + d.z) / 3;
      const ny = b.sub(a).cross(d.sub(a)).normalize().y, n = frattale(x * .06, z * .06), s = distSentiero(x, z);
      c.copy(paglia).lerp(ruggine, liscia(.42, .72, n)); let v = 1;
      const ro = liscia(.84, .68, ny); c.lerp(roccia, ro); v *= 1 - ro;
      const sa = liscia(2.6, 1.3, y); c.lerp(sabbia, sa); v *= 1 - sa;
      const st = liscia(3.4, 2, s + (n - .5) * 2); c.lerp(terra, st); v *= 1 - st * .85;
      if (y < -.4) c.lerp(fondale, liscia(-.4, -5, y));
      c.offsetHSL(0, 0, (tab[i % 65536] - .5) * .035);
      for (let k = 0; k < 3; k++) { c.toArray(col, (i + k) * 3); ver[i + k] = v; }
    }
    t.setAttribute('color', new THREE.BufferAttribute(col, 3)); t.setAttribute('aVerde', new THREE.BufferAttribute(ver, 1)); t.computeVertexNormals();
    scena.add(ombra(new THREE.Mesh(t, verdeggiante({ vertexColors: true }, '#6fa63a')), false));
  }

  // ----- mare
  const mare = new THREE.Mesh(new THREE.CircleGeometry(1100, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, fog: false, uniforms: { uTempo: U.uTempo, uQ: { value: null } },
    vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: `varying vec3 w; uniform float uTempo; uniform sampler2D uQ;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){
        float t=uTempo, dist=length(w.xz-cameraPosition.xz);
        float q=texture2D(uQ,w.xz/${LATO.toFixed(1)}+.5).r*40.-20.; if(abs(w.x)>${LATO / 2 - 4}.||abs(w.z)>${LATO / 2 - 4}.) q=-9.;
        float o=n(w.xz*.22+vec2(t*.35,t*.2))+.5*n(w.xz*.55-vec2(t*.5,0.));
        vec3 c=mix(vec3(.05,.33,.47),vec3(.17,.66,.68),smoothstep(-7.,-.3,q));
        c=mix(c,c*1.28,smoothstep(.85,1.2,o)*smoothstep(260.,20.,dist));
        float sch=smoothstep(-1.5,-.1,q+sin(t*.9+w.x*.12+w.z*.1)*.35+(o-.7)*.9);
        c=mix(c,vec3(1.,.97,.88),sch*.85);
        vec3 v=normalize(w-cameraPosition), s=normalize(vec3(-.62,.34,-.7)), r=reflect(v,normalize(vec3((o-.7)*.22,1.,(n(w.xz*.4+t*.3)-.5)*.22)));
        c+=vec3(1.,.8,.5)*pow(max(dot(r,s),0.),90.)*1.1;
        c=mix(c,vec3(.97,.80,.62),smoothstep(140.,620.,dist)*.9);
        gl_FragColor=vec4(c,mix(.82,1.,smoothstep(-.5,-5.,q)));
        #include <colorspace_fragment>
      }` }));
  {
    const n = CELLE + 1, dati = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) { dati[i * 4] = Math.min(255, Math.max(0, (griglia[i] + 20) / 40 * 255)); dati[i * 4 + 3] = 255; }
    const tx = new THREE.DataTexture(dati, n, n); tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.needsUpdate = true; mare.material.uniforms.uQ.value = tx;
  }
  mare.position.y = .15; scena.add(mare);

  // ----- cielo
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(760, 24, 14), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTempo: U.uTempo },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float uTempo;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
        vec3 c=mix(vec3(.99,.80,.58),vec3(.45,.72,.80),smoothstep(0.,.32,y)); c=mix(c,vec3(.13,.42,.64),smoothstep(.25,.95,y));
        float s=max(dot(v,normalize(vec3(-.62,.34,-.7))),0.); c+=vec3(1.,.62,.3)*pow(s,7.)*.32; c=mix(c,vec3(1.,.97,.85),smoothstep(.9982,.9988,s));
        vec2 p=v.xz/(y+.14)*1.5+uTempo*.006; float k=n(p)*.6+n(p*2.3)*.3+n(p*5.)*.12;
        c=mix(c,vec3(1.,.95,.87),smoothstep(.57,.74,k)*smoothstep(.03,.2,y)*.85);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  scena.add(cielo);

  // ----- vegetazione a istanze
  const libero = (x, z, m = 3.2) => { const y = quota(x, z); if (Math.abs(x) < 15 && z > 118) return false; if (y < 2.4 || distSentiero(x, z) < m) return false; for (const k in LUOGHI) { const l = LUOGHI[k]; if (Math.hypot(x - l.x, z - l.z) < l.r * .95) return false; } return true; };
  const pendenza = (x, z) => Math.hypot(quota(x + 1, z) - quota(x - 1, z), quota(x, z + 1) - quota(x, z - 1)) / 2;
  function semina(n, dove, parti, scala, raggio, alt) {
    const posti = []; let t = 0;
    while (posti.length < n && t++ < n * 30) { const x = caso(-180, 180), z = caso(-180, 180); if (dove(x, z)) posti.push([x, z, caso(...scala), caso(6.28)]); }
    const o = new THREE.Object3D();
    for (const [geo, mat, dai = true] of parti) {
      const im = new THREE.InstancedMesh(geo, mat, posti.length);
      posti.forEach(([x, z, s, r], i) => { o.position.set(x, quota(x, z) - .1, z); o.rotation.y = r; o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C('#fff').offsetHSL(0, 0, -caso(.16))); });
      im.castShadow = dai; im.receiveShadow = true; im.frustumCulled = false; scena.add(im);
    }
    if (raggio) posti.forEach(([x, z, s]) => blocca(x, z, raggio * s, alt * s));
    return posti;
  }
  const sfera = new THREE.IcosahedronGeometry(1, 2), pallina = new THREE.IcosahedronGeometry(1, 0), cono = new THREE.ConeGeometry(1, 1, 9), cil = new THREE.CylinderGeometry(1, 1, 1, 9), cubo = new THREE.BoxGeometry(1, 1, 1);
  const bozza = (g, f) => { const k = g.clone(), p = k.attributes.position; for (let i = 0; i < p.count; i++) { const a = 1 + (grana(p.getX(i) * 2.3 + 50, p.getY(i) * 2.3 + p.getZ(i) * 1.7 + 50) - .5) * f; p.setXYZ(i, p.getX(i) * a, p.getY(i) * a, p.getZ(i) * a); } const u = k.index ? k.toNonIndexed() : k; u.computeVertexNormals(); return u; };
  const ciuffo = bozza(new THREE.IcosahedronGeometry(1, 1), .7), legno = tinta('#7b4f35'), legnoGrigio = tinta('#8d7764');
  const unico = p => fondi(p.map(([g, m]) => [g, '#fff', m]));
  const k = leggero ? .55 : 1, monte = (x, z) => libero(x, z) && pendenza(x, z) < .75;
  // cipressi, pini a ombrello, olivi, oleandri, massi
  semina(150 * k | 0, monte, [[unico([[bozza(new THREE.SphereGeometry(1, 9, 9), .25), M(0, 4.2, 0, .95, 3.9, .95)]]), verdeggiante({ color: '#5d6b3b' }, '#2f6f3b', { vento: .012 })], [unico([[cil, M(0, .4, 0, .16, 1, .16)]]), legno]], [.8, 1.45], .5, 8);
  semina(95 * k | 0, monte, [[unico([[ciuffo, M(0, 7, 0, 3.5, 1, 3.5)], [ciuffo, M(1.5, 7.7, .4, 2.1, .8, 2.1)], [ciuffo, M(-1.4, 7.5, -.8, 1.9, .7, 1.9)]]), verdeggiante({ color: '#8b8a45' }, '#4d9440', { vento: .008 })], [unico([[new THREE.CylinderGeometry(.16, .34, 7, 7), M(0, 3.3, 0)], [new THREE.CylinderGeometry(.07, .13, 2.6, 5), M(.9, 6.2, .2, 1, 1, 1, 0, 0, -.8)]]), legno]], [.8, 1.3], .45, 7);
  semina(130 * k | 0, monte, [[unico([[ciuffo, M(0, 2.9, 0, 1.7, 1.2, 1.7)], [ciuffo, M(1.1, 2.5, .6, 1.1, .8, 1.1)], [ciuffo, M(-1, 2.6, -.5, 1.2, .9, 1.2)]]), verdeggiante({ color: '#a39e6a' }, '#82ad62', { vento: .015 })], [unico([[new THREE.CylinderGeometry(.2, .42, 2, 6), M(0, .9, 0, 1, 1, 1, 0, 0, .14)], [new THREE.CylinderGeometry(.09, .18, 1.5, 5), M(.5, 1.9, .2, 1, 1, 1, .2, 0, -.75)]]), legnoGrigio]], [.8, 1.3], .5, 3);
  semina(300 * k | 0, (x, z) => libero(x, z, 2.6), [[unico([[ciuffo, M(0, .5, 0, 1, .8, 1)], [ciuffo, M(.8, .35, .3, .6, .55, .6)]]), verdeggiante({ color: '#a9853f' }, '#5d9a3c', { vento: .03 })], [unico(Array.from({ length: 9 }, () => [pallina, M(caso(-.8, .8), caso(.85, 1.25), caso(-.8, .8), .13)])), verdeggiante({ color: '#ff5d8f' }, '#fff', { fiore: true }), false]], [.6, 1.3]);
  semina(120 * k | 0, (x, z) => quota(x, z) > -1 && distSentiero(x, z) > 4 && !Object.values(LUOGHI).some(l => Math.hypot(x - l.x, z - l.z) < l.r + 2), [[bozza(new THREE.IcosahedronGeometry(1, 1), .9), tinta('#b09a8c', { flatShading: true })]], [.5, 2.5], .85, .8);
  // erba e fiori
  {
    const filo = new THREE.BufferGeometry(), P = [];
    for (let i = 0; i < 7; i++) { const a = caso(6.28), x = caso(-.35, .35), z = caso(-.35, .35), w = .045, h = caso(.35, .8), px = Math.cos(a) * w, pz = Math.sin(a) * w; P.push(x - px, 0, z - pz, x + px, 0, z + pz, x + caso(-.2, .2), h, z + caso(-.2, .2)); }
    filo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); filo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    semina(9500 * k | 0, (x, z) => quota(x, z) > 2.4 && distSentiero(x, z) > 2, [[filo, verdeggiante({ color: '#dcb45c', side: THREE.DoubleSide }, '#8cc63f', { vento: .2 }), false]], [.7, 1.5]);
    const fiore = new THREE.IcosahedronGeometry(.055, 0).scale(1, .6, 1).translate(0, .36, 0);
    for (const c of ['#ffd23e', '#e8403a', '#fff6e8']) semina(1100 * k | 0, (x, z) => quota(x, z) > 2.4 && distSentiero(x, z) > 2, [[fiore, verdeggiante({ color: c }, '#fff', { vento: .15, fiore: true }), false]], [.8, 1.5]);
  }

  // ----- edifici
  const matC = new THREE.MeshLambertMaterial({ vertexColors: true }), matDoppio = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const posa = (pezzi, x, z, ry = 0, y = quota(x, z)) => { const m = ombra(new THREE.Mesh(fondi(pezzi), matC)); m.position.set(x, y, z); m.rotation.y = ry; scena.add(m); return m; };
  const CALCE = '#f7ecd9', COTTO = '#cc6238', BLU = '#1f5fa8', GIALLO = '#f4b62c', LEGNO = '#7b4f35', PIETRA = '#cdb499', FERRO = '#4b5560', RAME = '#c4703c', BUIO = '#3a2a2a';
  const casa = (x, z, ry, l = 7, p = 6, h = 4.2, muro = CALCE) => {
    const t = new THREE.CylinderGeometry(.01, 1, 1, 4, 1).rotateY(Math.PI / 4);
    const pezzi = [[cubo, muro, M(0, h / 2 - .5, 0, l, h + 1, p)], [t, COTTO, M(0, h + .75, 0, l * .8, 1.5, p * .8)], [cubo, BLU, M(0, 1.1, p / 2 + .03, 1.3, 2.3, .12)], [cubo, GIALLO, M(0, 2.4, p / 2 + .05, 1.7, .25, .16)], [cubo, muro, M(l * .28, h + 1.2, -p * .15, .7, 1.6, .7)]];
    for (const s of [-1, 1]) pezzi.push([cubo, BLU, M(s * l * .32, 2.1, p / 2 + .03, .95, 1.1, .1)], [cubo, '#2b3a55', M(s * l * .32, 2.1, p / 2 + .07, .5, .8, .08)], [cubo, COTTO, M(s * l * .32, 1.35, p / 2 + .25, 1.1, .3, .4)]);
    posa(pezzi, x, z, ry); const r = Math.min(l, p) / 2;
    for (const s of l > p ? [-1, 0, 1] : [0]) blocca(x + Math.cos(ry) * s * (l - p) / 2, z - Math.sin(ry) * s * (l - p) / 2, r + .35, h + .6);
  };
  const lim = (x, z, s = 1) => { const p = [[new THREE.CylinderGeometry(.13, .2, 2, 6), LEGNO, M(0, 1, 0)], [ciuffo, '#4f8d3a', M(0, 2.7, 0, 1.4, 1.15, 1.4)]]; for (let i = 0; i < 12; i++) { const a = i * 2.4; p.push([sfera, '#ffd22e', M(Math.cos(a) * 1.3, 2.1 + (i % 5) * .3, Math.sin(a) * 1.3, .15, .19, .15)]); } const m = posa(p, x, z); m.scale.setScalar(s); blocca(x, z, .3, 2); };
  // porto
  casa(-13, 132, .5); casa(13, 130, -.45, 8, 6, 5, '#f6c9a8'); casa(-21, 143, 1.1, 6, 5, 3.8, '#f3dd9a'); casa(22, 142, -1.2, 6.5, 5.5, 4.6); casa(3, 121, 0, 9, 6, 5.5, '#f9e3c0');
  lim(-5.5, 133); lim(7, 139, .9); lim(-15, 150, 1.05);
  { // molo e barche
    const p = []; for (let i = 0; i < 17; i++) p.push([cubo, i % 2 ? '#9a6b48' : '#8a5c3c', M(0, 1.55, i * 1.5, 4, .22, 1.4)]); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) p.push([cil, LEGNO, M(s * 1.9, 0, i * 4.5, .17, 5, .17)]);
    posa(p, 0, 163, 0, 0);
    const barca = new THREE.SphereGeometry(1, 12, 8, 0, 6.3, Math.PI / 2, Math.PI / 2);
    for (const [x, z, r, c] of [[4.6, 176, .2, BLU], [-5, 181, -.3, COTTO], [18, 176, 1.2, GIALLO]]) posa([[barca, c, M(0, .75, 0, 1.3, 1.1, 2.9)], [cubo, CALCE, M(0, .66, 0, 1.9, .1, .5)], [new THREE.TorusGeometry(1, .07, 5, 20), CALCE, M(0, .75, 0, 1.3, 2.9, 1, Math.PI / 2)]], x, z, r, .1).material = matDoppio;
    const pz = [[new THREE.CylinderGeometry(1.5, 1.7, 1.1, 10), PIETRA, M(0, .5, 0)], [new THREE.CylinderGeometry(1.15, 1.15, .1, 10), BUIO, M(0, 1.06, 0)], [cil, LEGNO, M(-1.3, 1.9, 0, .08, 2, .08)], [cil, LEGNO, M(1.3, 1.9, 0, .08, 2, .08)], [cubo, LEGNO, M(0, 2.9, 0, 2.9, .14, .14)]];
    posa(pz, 4, 146); blocca(4, 146, 1.7, 1.3);
  }
  const animati = [];
  // ruota-valvola di una sorgente
  const valvola = (x, z, ry) => {
    posa([[new THREE.CylinderGeometry(1.5, 1.8, 1.4, 12), PIETRA, M(0, .5, 0)], [new THREE.CylinderGeometry(.32, .42, 1.5, 10), RAME, M(0, 1.6, 0)], [new THREE.CylinderGeometry(.34, .34, 1, 10), RAME, M(0, 2.1, .4, 1, 1, 1, Math.PI / 2)]], x, z, ry); blocca(x, z, 1.5, 2.6);
    const pz = [[new THREE.TorusGeometry(.85, .1, 7, 20), '#e0382d', M()]]; for (let i = 0; i < 3; i++) pz.push([cubo, '#e0382d', M(0, 0, 0, 1.65, .1, .1, 0, 0, i * 1.047)]);
    const r = ombra(new THREE.Mesh(fondi(pz), matC)); r.position.set(x + Math.sin(ry) * 1, quota(x, z) + 2.1, z + Math.cos(ry) * 1); r.rotation.y = ry; scena.add(r); return r;
  };
  const S = {};
  { // mulino a vento
    const l = LUOGHI.mulino, x = l.x - 8, z = l.z - 5, h = 11;
    posa([[new THREE.CylinderGeometry(2.9, 4.1, h, 14), CALCE, M(0, h / 2 - .4, 0)], [new THREE.CylinderGeometry(4.15, 4.25, 1.2, 14), BLU, M(0, .4, 0)], [cono, COTTO, M(0, h + 1.3, 0, 3.5, 3.2, 3.5)], [cubo, BLU, M(0, 1.5, 3.8, 1.6, 2.9, .5)], [cubo, '#2b3a55', M(0, 6, 3.35, .9, 1.2, .3)]], x, z, .9); blocca(x, z, 4.4, h);
    const pale = [[cil, LEGNO, M(0, 0, -.6, .25, 1.8, .25, Math.PI / 2)]];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); pale.push([cubo, LEGNO, M(c * 3, s * 3, 0, 6, .14, .14, 0, 0, a)], [cubo, i % 2 ? '#f9efe0' : '#e9a13b', M(c * 3.9 - s * .65, s * 3.9 + c * .65, .05, 3.8, 1.15, .05, 0, 0, a)]); }
    const r = ombra(new THREE.Mesh(fondi(pale), matC)); r.position.set(x + Math.sin(.9) * 4.1, quota(x, z) + 9.6, z + Math.cos(.9) * 4.1); r.rotation.y = .9; scena.add(r);
    animati.push((t, dt) => { r.rotateZ(dt * (U.uVerdi.value[0].z > 0 ? .9 : .07)); });
    casa(l.x + 9, l.z - 13, -.5, 7, 5.5, 3.6, '#f3dd9a'); S.mulino = valvola(l.x - 1, l.z + 7, .5);
  }
  { // tre campanili
    const l = LUOGHI.campane, giri = [], maiolica = tipo => { // simboli
      const o = '#fff3d6', g = [[new THREE.CylinderGeometry(1, 1, .12, 20), BLU, M(0, 0, 0, 1, 1, 1, Math.PI / 2)]];
      if (tipo === 'sole') { g.push([new THREE.CylinderGeometry(.38, .38, .14, 16), GIALLO, M(0, 0, .03, 1, 1, 1, Math.PI / 2)]); for (let i = 0; i < 10; i++) g.push([cono, GIALLO, M(Math.cos(i * .628) * .62, Math.sin(i * .628) * .62, .06, .11, .32, .06, 0, 0, i * .628 - Math.PI / 2)]); }
      if (tipo === 'luna') g.push([new THREE.TorusGeometry(.44, .17, 6, 18, Math.PI * 1.15), o, M(0, 0, .07, 1, 1, .5, 0, 0, Math.PI * .42)]);
      if (tipo === 'foglia') g.push([sfera, '#9ad14b', M(.05, .08, .07, .33, .66, .05, 0, 0, -.6)], [cubo, o, M(-.1, -.12, .12, .05, 1.25, .05, 0, 0, -.6)]);
      return g;
    };
    [['sole', -13, -9], ['luna', 12, -12], ['foglia', 2, -17.5]].forEach(([tipo, dx, dz]) => {
      const x = l.x + dx, z = l.z + dz, ry = Math.atan2(-dx, -dz), h = 8, p = [[cubo, tipo === 'luna' ? '#f6c9a8' : tipo === 'sole' ? '#f3dd9a' : CALCE, M(0, h / 2 - .5, 0, 3, h + 1, 3)], [cubo, COTTO, M(0, h, 0, 3.5, .35, 3.5)], [new THREE.CylinderGeometry(.01, 1, 1, 4, 1).rotateY(Math.PI / 4), COTTO, M(0, h + 4.2, 0, 2.6, 1.5, 2.6)], [cubo, CALCE, M(0, h + 3.35, 0, 3.2, .35, 3.2)]];
      for (const a of [-1, 1]) for (const b of [-1, 1]) p.push([cubo, CALCE, M(a * 1.25, h + 1.7, b * 1.25, .45, 3.2, .45)]);
      for (const [g, c, m] of maiolica(tipo)) p.push([g, c, M(0, 5.6, 1.56, 1.2).multiply(m)]);
      posa(p, x, z, ry); blocca(x, z, 2, h);
      const pr = [[0, 1.05], [.3, 1], [.42, .72], [.5, .3], [.78, 0], [.84, -.1]].map(a => new THREE.Vector2(...a));
      const c = ombra(new THREE.Mesh(new THREE.LatheGeometry(pr, 16), new THREE.MeshLambertMaterial({ color: '#e0a63a', side: THREE.DoubleSide, emissive: '#3a2200' })));
      const perno = new THREE.Group(); perno.position.set(x, quota(x, z) + h + 3, z); perno.rotation.y = ry; c.position.y = -1.35; perno.add(c); scena.add(perno); giri.push({ tipo, perno, c, pos: perno.position.clone().add(new V3(0, -.9, 0)), osc: 0 });
    });
    animati.push((t, dt) => giri.forEach(b => { b.osc *= Math.exp(-dt * .7); b.perno.rotation.x = Math.sin(t * 5) * b.osc * .6; }));
    S.campaneLista = giri; S.campane = valvola(l.x, l.z + 2, .2);
    for (const [dx, dz, h] of [[-15, 6, 2.5], [-11, 13, 4], [13, 9, 3.4], [16, 1, 2]]) { posa([[new THREE.CylinderGeometry(.55, .65, h + .6, 9), PIETRA, M(0, h / 2 - .3, 0)], [cubo, PIETRA, M(0, 0, 0, 1.7, .5, 1.7)]], l.x + dx, l.z + dz); blocca(l.x + dx, l.z + dz, .8, h); }
  }
  { // faro
    const l = LUOGHI.faro, x = l.x + 7, z = l.z - 6, p = []; let y = -.5;
    for (let i = 0; i < 6; i++) { const a = 3.3 - i * .25; p.push([new THREE.CylinderGeometry(a - .25, a, 3, 16), i % 2 ? '#e4553f' : CALCE, M(0, y + 1.5, 0)]); y += 3; }
    p.push([new THREE.CylinderGeometry(2.9, 2.5, .4, 16), FERRO, M(0, y + .1, 0)], [new THREE.CylinderGeometry(1.2, 1.2, 2.2, 10), '#ffe9a6', M(0, y + 1.3, 0)], [cono, BLU, M(0, y + 3.3, 0, 1.9, 1.9, 1.9)], [new THREE.TorusGeometry(2.7, .06, 5, 20), FERRO, M(0, y + 1.2, 0, 1, 1, 1, Math.PI / 2)], [cubo, BLU, M(0, 1.5, 3.1, 1.5, 2.8, .5)]);
    for (let i = 0; i < 10; i++) p.push([cil, FERRO, M(Math.cos(i * .628) * 2.7, y + .7, Math.sin(i * .628) * 2.7, .05, 1, .05)]);
    posa(p, x, z, -.8); blocca(x, z, 3.5, y); S.cima = new V3(x, quota(x, z) + y + 2, z);
    casa(l.x - 12, l.z - 8, .9, 6.5, 5, 3.6); S.faro = valvola(l.x - 1, l.z + 3, -.4);
  }
  // diga: muro, lago, portone
  const diga = {};
  {
    const l = LUOGHI.diga, y = l.y, p = [];
    for (let i = -6; i <= 6; i++) { const a = i * .115; p.push([cubo, i % 2 ? '#bfa88f' : '#cdb499', M(Math.sin(a) * 34, 4, -Math.cos(a) * 34 + 9, 4.3, 17, 3, 0, -a)], [cubo, CALCE, M(Math.sin(a) * 34, 12.8, -Math.cos(a) * 34 + 9, 4.4, .7, 3.6, 0, -a)]); }
    posa(p, l.x, l.z, 0, y); for (let i = -12; i <= 12; i++) { const a = i * .0575; blocca(l.x + Math.sin(a) * 34, l.z - Math.cos(a) * 34 + 9, 1.9, 20); }
    for (const s of [-1, 1]) posa([[cubo, '#e4553f', M(0, 3, 0, 2.2, 9, .2)], [cubo, GIALLO, M(0, 5.4, .1, 1, 1, .1, 0, 0, .785)], [cil, LEGNO, M(0, 7.5, 0, .1, 2.6, .1, 0, 0, Math.PI / 2)]], l.x + s * 9.5, l.z - 21.6, 0, y + 4);
    { const q = []; for (const s of [-1, 1]) { q.push([new THREE.CylinderGeometry(1.1, 1.1, 1.6, 14), RAME, M(s * 16, 3.4, 4.4, 1, 1, 1, Math.PI / 2)], [new THREE.TorusGeometry(1.15, .16, 6, 18), GIALLO, M(s * 16, 3.4, 5.2)], [new THREE.CylinderGeometry(.95, .95, .1, 14), BUIO, M(s * 16, 3.4, 5.2, 1, 1, 1, Math.PI / 2)]); }
      q.push([cubo, FERRO, M(0, 5, .3, 8, 9.4, .5)], [cubo, RAME, M(0, 9.9, .4, 9, .6, .9)], [cubo, RAME, M(-4.2, 5, .4, .6, 9.6, .8)], [cubo, RAME, M(4.2, 5, .4, .6, 9.6, .8)]); for (let i = 0; i < 4; i++) q.push([cubo, '#3a434d', M(0, 1.6 + i * 2.2, .6, 7.6, .22, .2)]); posa(q, l.x, l.z - 23.4, 0, y); }
    diga.bocca = new V3(l.x, y + 8, l.z - 23);
    diga.getto = new THREE.Mesh(new THREE.PlaneGeometry(7, 9, 1, 8), acquaMat(.9)); diga.getto.position.set(l.x, y + 4.4, l.z - 22.6); diga.getto.visible = false; scena.add(diga.getto);
  }
  // portoni della diga sui due sentieri: cancelli che calano
  diga.cancelli = [[-60, -71.5, -.64], [-15, -92.5, 1.5]].map(([x, z, ry]) => {
    const p = []; for (let i = -5; i <= 5; i++) p.push([cubo, FERRO, M(i * .75, 2, 0, .16, 5, .16)]); for (const h of [.8, 3.9]) p.push([cubo, RAME, M(0, h, 0, 8.4, .3, .24)]);
    posa([-1, 1].flatMap(s => [[cubo, PIETRA, M(s * 4.9, 2.4, 0, 1.6, 7, 1.6)], [sfera, COTTO, M(s * 4.9, 6.4, 0, .8)]]), x, z, ry);
    const g = posa(p, x, z, ry), muri = []; for (const s of [-1, 1]) blocca(x + Math.cos(ry) * s * 4.9, z - Math.sin(ry) * s * 4.9, 1.1, 9);
    for (let i = -4; i <= 4; i++) { muri.push({ x: x + Math.cos(ry) * i, z: z - Math.sin(ry) * i, r: .8, y0: -50, y1: 60 }); } ostacoli.push(...muri); return { g, muri };
  });

  // ----- portavoce (trombe da cui parla la Contessa)
  for (const [x, z, r] of [[-6, 118, .3], [-80, 52, .8], [82, 40, -.9], [62, -94, -.5], [-58, -78, 2]]) { posa([[cil, LEGNO, M(0, 2.5, 0, .11, 5.4, .11)], [new THREE.CylinderGeometry(.14, .75, 1.3, 10, 1, true), RAME, M(0, 5, .7, 1, 1, 1, -Math.PI / 2)], [new THREE.CylinderGeometry(.14, .75, 1.3, 10, 1, true), RAME, M(0, 5, .7, .97, 1, .97, Math.PI / 2, Math.PI)], [cubo, '#e4553f', M(0, 3.7, .12, .8, 1, .05)]], x, z, r); }

  // ----- ruscelli, soffioni
  function acquaMat(op = .85) { return new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uTempo: U.uTempo, uGiu: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u; uniform float uTempo,uGiu; void main(){ if(u.y<1.-uGiu) discard; float s=sin(u.x*23.+sin(u.y*40.+uTempo*7.)*1.4)*.5+.5; float w=step(.84,fract(u.y*9.+uTempo*1.3+s*.28)); vec3 c=mix(vec3(.16,.62,.78),vec3(.35,.82,.88),s); c=mix(c,vec3(1.),max(w*.75,smoothstep(.4,.5,abs(u.x-.5))*.8)); gl_FragColor=vec4(c,${op}); \n#include <colorspace_fragment>\n}` }); }
  function ruscello(punti, largo = 2.2) {
    const cv = new THREE.CatmullRomCurve3(punti.map(([x, z]) => new V3(x, 0, z))), n = 90, P = [], UV = [], I = []; let prima = 1e9;
    for (let i = 0; i <= n; i++) { const q = cv.getPoint(i / n), t = cv.getTangent(i / n), w = largo * (.6 + i / n * .7) / 2, nx = -t.z, nz = t.x; for (const s of [-1, 1]) { P.push(q.x + nx * w * s, Math.max(.2, Math.max(quota(q.x + nx * w * s, q.z + nz * w * s), quota(q.x, q.z)) + .16), q.z + nz * w * s); UV.push((s + 1) / 2, 1 - i / n); } if (i) { const a = i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, acquaMat()); m.visible = false; m.frustumCulled = false; scena.add(m); return m;
  }
  const ruscelli = [ruscello([[-99, 50], [-108, 62], [-122, 70], [-140, 78], [-162, 86], [-196, 96]]), ruscello([[98, 30], [110, 40], [126, 44], [146, 56], [168, 62], [198, 70]]), ruscello([[77, -100], [66, -96], [60, -112], [64, -132], [60, -152], [62, -196]]), ruscello([[-42, -112], [-44, -84], [-40, -66], [-10, -40], [10, 0], [4, 50], [-6, 92], [-26, 124], [-34, 150], [-36, 196]], 4)];
  const soffioni = [[-84, 62, 0], [-106, 10, 0], [84, 44, 1], [116, -10, 1], [88, -84, 2], [44, -98, 2], [-20, 112, 0], [28, 112, 1]].map(([x, z, s]) => {
    posa([[new THREE.TorusGeometry(1.25, .3, 7, 14), PIETRA, M(0, .12, 0, 1, 1, 1, Math.PI / 2)], [new THREE.CylinderGeometry(1.15, 1.15, .1, 14), '#7fd4de', M(0, .08, 0)]], x, z);
    const g = new THREE.Mesh(new THREE.CylinderGeometry(.55, .95, 7, 10, 1, true), acquaMat(.6)); g.position.set(x, quota(x, z) + 3.5, z); g.visible = false; g.material.uniforms.uGiu.value = 1; scena.add(g); return { x, z, sorgente: s, g };
  });

  // ----- fichi d'India (cura) e mattonelle
  const cactus = fondi([[0, .8, 0, .5, .8, 0], [-.55, 1.7, 0, .42, .62, .5], [.5, 1.8, .1, .45, .66, -.45], [0, 2.1, -.1, .36, .55, .1], [.95, 1, .2, .36, .5, -1]].map(([x, y, z, a, b, r]) => [sfera, '#6c9a4c', M(x, y, z, a, b, .15, 0, 0, r)]));
  const frutti = fondi([[-.8, 2.3, 0], [-.45, 2.35, .05], [.75, 2.4, .1], [.4, 2.5, .1], [0, 2.7, -.1], [1.35, 1.2, .2]].map(([x, y, z], i) => [sfera, i % 2 ? '#e8403a' : '#f28a2e', M(x, y, z, .15, .2, .15)]));
  const fichi = [[-8, 139], [18, 133], [-30, 108], [-62, 82], [-84, 32], [-92, 55], [-108, 2], [-92, -44], [52, 90], [84, 56], [84, 20], [112, 34], [118, -36], [100, -76], [68, -90], [90, -94], [20, -108], [-62, -86], [-24, -84], [-56, -104], [-28, -104], [20, 20], [-30, 30]].map(([x, z]) => {
    const g = new THREE.Group(), f = ombra(new THREE.Mesh(frutti, matC)); g.add(ombra(new THREE.Mesh(cactus, matC)), f); g.position.set(x, quota(x, z), z); g.rotation.y = caso(6.28); scena.add(g); blocca(x, z, .6, 2); return { x, z, f, attesa: 0 };
  });
  const mattonella = fondi([[cubo, '#fdf6e6', M(0, 0, 0, .7, .7, .08)], [cubo, BLU, M(0, 0, .02, .42, .42, .08, 0, 0, .785)], [sfera, GIALLO, M(0, 0, .05, .13, .13, .04)], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [sfera, BLU, M(a * .27, b * .27, .04, .08, .08, .03)])]);
  const mattonelle = [[0, 185, 2.6], [-20, 128], [-118, 44], [-126, -20], [40, 46], [112, 12], [96, -118], [-16, -42]].map(([x, z, y], i) => { const m = new THREE.Mesh(mattonella, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#553a10' })); m.position.set(x, (y ?? quota(x, z)) + 1.3, z); scena.add(m); return { i, m }; });
  animati.push((t, dt) => mattonelle.forEach(q => { q.m.rotation.y = t * 1.6 + q.i; }));

  function risolvi(p, r, piedi) { // spinge fuori dagli ostacoli
    for (const o of ostacoli) { const dx = p.x - o.x, dz = p.z - o.z, R = o.r + r, d2 = dx * dx + dz * dz; if (d2 < R * R && piedi < o.y1 - .3) { const d = Math.sqrt(d2) || .01; p.x = o.x + dx / d * R; p.z = o.z + dz / d * R; } }
  }
  const colpisce = (x, y, z) => { if (y < quota(x, z)) return true; for (const o of ostacoli) if (y < o.y1 && (x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return true; return false; };
  function vede(a, b) { const d = a.distanceTo(b), n = Math.ceil(d / 1.2); for (let i = 1; i < n; i++) { const t = i / n; if (colpisce(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t))) return false; } return true; }

  return {
    U, S, diga, ruscelli, soffioni, fichi, mattonelle, ostacoli, risolvi, colpisce, vede, matC,
    apriCancelli() { diga.aperta = true; for (const c of diga.cancelli) for (const m of c.muri) { const i = ostacoli.indexOf(m); if (i >= 0) ostacoli.splice(i, 1); } },
    aggiorna(t, dt, cam) { U.uTempo.value = t; cielo.position.copy(cam.position); mare.position.x = cam.position.x; mare.position.z = cam.position.z; animati.forEach(f => f(t, dt)); if (diga.aperta) for (const c of diga.cancelli) c.g.position.y = Math.max(-10, c.g.position.y - dt * 2.5 * (c.g.position.y > quota(c.g.position.x, c.g.position.z) - 5.5)); }
  };
}
window.Mondo = { crea, quota, LUOGHI, SENTIERI, LATO, griglia, CELLE, distSentiero, fondi, M, caso, liscia, mix };
})();
