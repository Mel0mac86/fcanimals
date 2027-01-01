// Animali e armi: sculture (js/modelli.js) montate su perni. Persone: figure 2.5D (js/figure.js).
(() => {
const G = Grafica, V3 = THREE.Vector3, mat = o => G.corpo(o);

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

// ---------- persone in 2.5D: figure della tavola (js/figure.js) che si girano verso chi guarda
// viste: f fronte, l lato (verso destra), s spalle; f0/f1, l1, s1 passo; a0/a1 attacco; g, gl, gs in sella; b/p busto a bocca chiusa/aperta
const materiaFigura = {}, vive = new Set(), arma = k => { const g = new THREE.Group(); for (const p in RIG[k].parti) { if (p === 't') continue; const o = G.pezzo(maglia(k, p, G.qualita === 'bassa' ? 1 : 0), materia); o.geoB = maglia(k, p, 1); g.add(o); } return g; };
// ombra morbida dove poggiano i piedi
const orma = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), d = x.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, 'rgba(12,8,10,.62)'); d.addColorStop(.55, 'rgba(12,8,10,.30)'); d.addColorStop(1, 'rgba(12,8,10,0)'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); return { g: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) }; })();
const GX = 26, GY = 44; // griglia del rilievo, come in strumenti/figure.py
function trama(F, k, colore) { const t = new THREE.Texture(), im = new Image(); if (colore) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; im.onload = () => { if (G.qualita === 'bassa') { const c = document.createElement('canvas'); c.width = F.L / 2; c.height = F.A / 2; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.image = c; } else t.image = im; t.needsUpdate = true; F[k] = ''; }; im.src = F[k]; return t; }
function figura(nome) {
  if (materiaFigura[nome]) return materiaFigura[nome]; const F = FIGURE[nome];
  // le normali vengono dalla profondita' della figura: luce del sole, falo' e torcia modellano volto e vestiti
  const m = G.materiale({ map: trama(F, 'img', true), alphaTest: .5, side: THREE.DoubleSide }, { chiave: 'figura', uniformi: { uRil: { value: trama(F, 'nor') } }, pV: 'attribute float uv2y;', vertice: 'float hh=uv2y; transformed.x*=1.+.010*sin(uTempo*1.7+w0.x*3.+w0.z)*smoothstep(.35,.7,hh)*smoothstep(1.,.75,hh); transformed.y+=.006*sin(uTempo*1.7+w0.x*3.+w0.z)*smoothstep(.3,.8,hh);',
    pF: 'uniform sampler2D uRil;', colore: 'vec4 ril=texture2D(uRil,vMapUv); gOmb=ril.b; gRuv=.78; gRif=.5; diffuseColor.rgb*=1.25*mix(.72,1.,ril.b);', normale: 'vec2 rn=(ril.rg*2.-1.)*1.25; rn.x*=vMateria.y>.5?-1.:1.; normal=normalize(vAX*rn.x+vAY*rn.y+vAZ*sqrt(max(.06,1.-dot(rn,rn))));' });
  const geo = {}, nx = G.qualita === 'bassa' ? 13 : GX, ny = G.qualita === 'bassa' ? 22 : GY, sx = GX / nx, sy = GY / ny; for (const k in F.q) for (const sp of [0, 1]) { const q = F.q[k], Z = atob(q.z), [x, y, w, h] = q.r, W = w * q.k, H = h * q.k, g = new THREE.PlaneGeometry(W, H, nx, ny), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = q.c, Y = new Float32Array(p.count), M = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const a = u.getX(i), b = u.getY(i), px = (a * w - c) * q.k * (sp ? -1 : 1), z = Z.charCodeAt(Math.round((1 - b) * ny) * sy * (GX + 1) + Math.round(a * nx) * sx) / 255 * .45; Y[i] = k === 'b' || k === 'p' ? 0 : b; M[i * 2 + 1] = sp; p.setXYZ(i, px, b * H + (q.y || 0), z - .10); n.setXYZ(i, 0, 0, 1); u.setXY(i, (x + a * w) / F.L, 1 - (y + (1 - b) * h) / F.A); } if (sp) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } g.setAttribute('uv2y', new THREE.BufferAttribute(Y, 1)); g.setAttribute('aMateria', new THREE.BufferAttribute(M, 2)); g.userData = {}; geo[k + (sp ? 'm' : '')] = g; }
  return materiaFigura[nome] = { m, geo, F };
}
// ---------- mezzo busto dei dialoghi: bocca, occhi, sopracciglia, testa e mani si muovono
const BUSTO = `uniform sampler2D uRil, uFoglio; uniform vec4 uCella, uGe, uFac, uBoc, uOcA, uOcB, uSop, uMuovi, uTes; uniform vec3 uVoc; uniform vec2 uColl; uniform float uTempoB; vec2 gUv; varying float vTe; uniform vec3 uGira;
float goccia(vec2 p, vec2 c, vec2 r){ vec2 d=(p-c)/r; return exp(-dot(d,d)); }
vec2 inFoglio(vec2 p, vec2 i){ return vec2(uCella.x*(clamp(p.x,.002,.998)+i.x), 1.-uCella.y*(clamp(p.y,.002,.998)+i.y)); }
vec2 inPezza(vec2 q, float i){ return vec2(uCella.z*(clamp(q.x,.01,.99)+i), 1.-(uCella.y*2.+uCella.w*clamp(q.y,.01,.99))); }
vec4 busto(vec2 uv){
  vec2 p=vec2(uv.x/uCella.x,(1.-uv.y)/uCella.y); float asp=uColl.y;
  float te=1.-smoothstep(uColl.x-.02,uColl.x+.05,p.y); vec2 pv=vec2(uFac.x+uFac.z*.5,uColl.x);
  float la=smoothstep(.14,.36,abs(p.x-pv.x))*(1.-te); p.y+=la*uTes.w*sin(uTempoB*4.1+sign(p.x-pv.x)*1.3)*.5+la*uTes.w*.5*sin(uTempoB*6.7); p.x+=la*uTes.w*.5*sin(uTempoB*3.3);
  // mandibola, sopracciglia, sguardo: piccole deformazioni del disegno
  float ap=uVoc.x+uVoc.z*.5+uVoc.y*.25; p.y-=ap*uBoc.w*.30*goccia(p,uBoc.xy+vec2(0.,uBoc.w*1.6),vec2(uBoc.z*1.7,uBoc.w*1.5));
  vec2 f=p; float sA=goccia(p,uSop.xy,vec2(uSop.w*1.1,uSop.w*.62)), sB=goccia(p,uSop.zw*vec2(1.,0.)+vec2(0.,uSop.y),vec2(uSop.w*1.1,uSop.w*.62)); f.y+=(sA+sB)*uMuovi.z*uSop.w*.34; f.x+=(sA-sB)*min(0.,uMuovi.z)*-uSop.w*.16;
  float oA=goccia(p,uOcA.xy,uOcA.zw*vec2(.62,.80)), oB=goccia(p,uOcB.xy,uOcB.zw*vec2(.62,.80)); f-=uMuovi.xy*(oA+oB);
  vec4 t=texture2D(uFoglio,inFoglio(f,vec2(0.))), ge=mix(texture2D(uFoglio,inFoglio(p,uGe.xy)),texture2D(uFoglio,inFoglio(p,uGe.zw)),uTes2); vec4 c=mix(ge,t,te); gUv=te>.5?inFoglio(f,vec2(0.)):inFoglio(p,uTes2>.5?uGe.zw:uGe.xy);
  vec2 q=(p-uFac.xy)/uFac.zw; float mb=smoothstep(1.,.55,length((p-uBoc.xy-vec2(0.,uBoc.w*.25))/(uBoc.zw*vec2(1.25,1.45)))), so=uVoc.x+uVoc.y+uVoc.z;
  if(so>.01&&mb>.001){ vec3 b=(texture2D(uFoglio,inPezza(q,0.)).rgb*uVoc.x+texture2D(uFoglio,inPezza(q,1.)).rgb*uVoc.y+texture2D(uFoglio,inPezza(q,2.)).rgb*uVoc.z)/so; c.rgb=mix(c.rgb,b,mb*min(1.,so)); }
  if(uMuovi.w>.01){ vec4 o=abs(p.x-uOcA.x)<abs(p.x-uOcB.x)?uOcA:uOcB; vec2 e=(p-o.xy)/o.zw; float me=smoothstep(1.,.62,length(e*vec2(.72,.60))); float ciglio=mix(-1.5,1.1,uMuovi.w); c.rgb=mix(c.rgb,texture2D(uFoglio,inPezza(q,3.)).rgb,me*smoothstep(ciglio+.30,ciglio-.10,e.y)); }
  return c; }`.replace('uniform float uTempoB;', 'uniform float uTempoB, uTes2;');
// rotazione vera della testa attorno alla base del cranio (beccheggio, imbardata, rollio)
const GIRA = 'mat3 giraT(vec3 a){ float cx=cos(a.x),sx=sin(a.x),cy=cos(a.y),sy=sin(a.y),cz=cos(a.z),sz=sin(a.z); return mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx)*mat3(cz,sz,0.,-sz,cz,0.,0.,0.,1.); }';
const BX = 96, BY = 112, busti = {};
function mezzoBusto(nome) {
  const B = FIGURE[nome].bu; if (!B) return null; if (busti[nome]) return busti[nome]; const V4 = (...a) => ({ value: new THREE.Vector4(...a) }), P = B.P, cw = B.w / B.L, ch = B.h / B.A;
  const fo = trama(B, 'img', true), u = { uFoglio: { value: fo }, uRil: { value: trama(B, 'nor') }, uCella: V4(cw, ch, B.f / B.L, B.f / B.A), uGe: V4(0, 0, 0, 0), uFac: V4(...P.faccia), uBoc: V4(...P.bocca), uOcA: V4(...P.occhi[0]), uOcB: V4(...P.occhi[1]), uSop: V4(P.sopr[0][0], P.sopr[0][1], P.sopr[1][0], P.sopr[2]), uMuovi: V4(0, 0, 0, 0), uTes: V4(0, 0, 0, 0), uVoc: { value: new V3() }, uColl: { value: new THREE.Vector2(P.collo, B.h / B.w) }, uGira: { value: new V3() }, uPerno: { value: new V3(0, (1 - P.collo) * B.h * B.k + B.y + .02, .015) }, uRespiro: { value: 0 }, uTempoB: { value: 0 }, uTes2: { value: 0 } };
  const m = G.materiale({ map: fo, alphaTest: .5, side: THREE.DoubleSide }, { chiave: 'busto', uniformi: u, pV: 'uniform vec3 uGira, uPerno; uniform float uRespiro; attribute float uv2y; varying float vTe; ' + GIRA, vertice: 'vTe=uv2y; float petto=(1.-vTe); transformed.z+=uRespiro*.010*petto*smoothstep(0.,.12,transformed.z); transformed.y+=uRespiro*.004*petto; transformed=mix(transformed,giraT(uGira*vTe)*(transformed-uPerno)+uPerno,step(.001,vTe));', pF: GIRA + BUSTO, colore: 'vec4 bb=busto(vMapUv); vec4 ril=texture2D(uRil,gUv); gOmb=ril.b; gRuv=.72; gRif=.5; diffuseColor=vec4(bb.rgb*.98*mix(.70,1.,ril.b),bb.a);', normale: 'vec2 rn=ril.rg*2.-1.; vec3 nl=giraT(uGira*vTe)*vec3(rn,sqrt(max(.03,1.-dot(rn,rn)))); normal=normalize(vAX*nl.x+vAY*nl.y+vAZ*nl.z);', fine: 'float bordo=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); outgoingLight=outgoingLight*(1.-.35*bordo)+diffuseColor.rgb*bordo*mix(vec3(.55,.60,.68),vec3(.10,.13,.20),uNotteN);' });
  const Z = atob(B.z), W = B.w * B.k, H = B.h * B.k, g = new THREE.PlaneGeometry(W, H, BX, BY), p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, Y = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const a = t.getX(i), b = t.getY(i), j = (Math.round((1 - b) * BY) * (BX + 1) + Math.round(a * BX)) * 2, q = Math.min(1, Math.max(0, (P.collo + .09 - (1 - b)) / .11)); Y[i] = q * q * (3 - 2 * q); p.setXYZ(i, (a - P.centro) * W, b * H + B.y, (Z.charCodeAt(j) + Z.charCodeAt(j + 1) * 256) / 65535 * .5); n.setXYZ(i, 0, 0, 1); t.setXY(i, a * cw, 1 - (1 - b) * ch); } g.setAttribute('uv2y', new THREE.BufferAttribute(Y, 1)); g.setAttribute('aMateria', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); g.userData = {};
  return busti[nome] = { g, m, u, s: { a: 0, e: 0, o: 0, sop: 0, gx: 0, gy: 0, mx: 0, my: 0, prossimo: 0, bat: 2, ges: 0, da: 0, mix: 1, ener: 0, t: 0, id: null } };
}
const molla = (x, y, k) => x + (y - x) * Math.min(1, k);
// un fotogramma di recitazione: id della battuta e secondi trascorsi danno la bocca; COPIONE.recita da' espressione e gesto
function recita(a, dt, id, sec, durata) {
  const B = busti[a.tipo]; if (!B) return; const s = B.s, u = B.u, L = id && window.LABIALE && LABIALE[id], R = id && COPIONE.recita[id] || [0, 0, ''], c = L && a.parla ? L[Math.floor(sec / .04)] || '-' : '-', f = durata ? sec / durata : 0; s.t += dt; if (id !== s.id) { s.id = id; }
  const v = { a: [1, 0, 0], e: [0, .95, 0], i: [0, .7, 0], o: [0, 0, 1], u: [0, 0, .8], c: [.12, .32, 0] }[c] || [0, 0, 0], k = dt * 20; s.a = molla(s.a, v[0], k); s.e = molla(s.e, v[1], k); s.o = molla(s.o, v[2], k); s.ener = molla(s.ener, a.parla && c !== '-' ? 1 : 0, dt * 4); u.uVoc.value.set(s.a, s.e, s.o);
  if (s.t > s.prossimo) { s.prossimo = s.t + .5 + Math.random() * 1.9; const via = Math.random() < (a.parla ? .35 : .22); s.mx = via ? (Math.random() - .5) * 2 : 0; s.my = via ? (Math.random() - .6) * .8 : 0; } s.gx = molla(s.gx, s.mx, dt * 22); s.gy = molla(s.gy, s.my, dt * 22);
  s.bat -= dt; if (s.bat < -.17) s.bat = 1.6 + Math.random() * 3.2; const ch = s.bat < 0 ? Math.sin(Math.min(1, -s.bat / .17) * Math.PI) : 0; const acc = a.parla ? R[0] * (.65 + .35 * Math.sin(s.t * 2.3)) + s.ener * .28 * Math.max(0, Math.sin(s.t * 5.3)) : a.ascolta2 || 0; s.sop = molla(s.sop, acc, dt * 7);
  const P = FIGURE[a.tipo].bu.P, oc = P.occhi[0]; u.uMuovi.value.set(s.gx * oc[2] * .24, s.gy * oc[3] * .22, s.sop, ch);
  // testa: guarda chi ascolta, accompagna le parole, annuisce o nega
  const annuisce = R[2] === 'si' && f < .5 ? Math.sin(f * 26) * .11 : 0, nega = R[2] === 'no' && f < .55 ? Math.sin(f * 28) * .13 : 0, verso = 0; if (s.t > (s.cambio || 0)) { s.cambio = s.t + 1.1 + Math.random() * 2.2; s.yaw = (Math.random() - .42) * (a.parla ? .30 : .16); s.pit = (Math.random() - .5) * (a.parla ? .13 : .06); s.rol = (Math.random() - .5) * (a.parla ? .13 : .05); }
  s.y1 = molla(s.y1 || 0, (s.yaw || 0) + verso + s.gx * .05, dt * 3.2); s.p1 = molla(s.p1 || 0, (s.pit || 0) - s.sop * .05, dt * 3.5); s.r1 = molla(s.r1 || 0, s.rol || 0, dt * 2.4); const vz = (s.y1 + nega + Math.sin(s.t * .6) * .02) * P.verso; u.uGira.value.set(s.p1 + annuisce + s.ener * Math.sin(s.t * 6.1) * .022, Math.max(-.15, Math.min(.24, vz)) * P.verso, s.r1 + s.ener * Math.sin(s.t * 3.1) * .018); u.uRespiro.value = Math.sin(s.t * 1.6) + s.ener * .6 * Math.sin(s.t * 3.7); u.uTes.value.set(0, 0, 0, .0012 + s.ener * .005); u.uTempoB.value = s.t;
  const vuole = a.parla && f > .06 && f < .90 ? R[1] : 0; if (vuole !== s.ges && s.mix >= 1) { s.da = s.ges; s.ges = vuole; s.mix = 0; } s.mix = Math.min(1, s.mix + dt * 4.5); const cella = i => [i % 2, i >> 1]; u.uGe.value.set(...cella(s.da), ...cella(s.ges)); u.uTes2.value = s.mix * s.mix * (3 - 2 * s.mix);
}
function persona(nome) {
  const { m, geo, F } = figura(nome), g = new THREE.Group(), dentro = new THREE.Group(), quadro = new THREE.Group(), a = { tipo: nome, g, dentro, quadro, h: F.h, m: lampo(), parla: 0, passo: 0, fase: Math.random() * 6, attacco: 0, vista: 'f', verso: 0, t: 0, arma: { visible: true } }, q = {}; g.add(dentro); dentro.add(quadro); for (const k in geo) { const o = G.pezzo(geo[k], m, k[0] !== 'b' && k[0] !== 'p'); o.visible = false; quadro.add(o); q[k] = o; } a.pezzi = q; { const b = mezzoBusto(nome); if (b) { const o = G.pezzo(b.g, b.m, true); o.visible = false; quadro.add(o); q.bu = o; } } a.orma = G.pezzo(orma.g, orma.m, false); a.orma.position.y = .035; a.orma.scale.set(F.h * .62, 1, F.h * .46); g.add(a.orma);
  const tiene = { betulla: ['bastone', -.44, .95], tor1: ['lancia', -.46, .98], tor2: ['clava', -.60, .86] }[nome]; if (tiene && !q.f0) { a.arma = arma(tiene[0]); a.arma.position.set(tiene[1], tiene[2], .09); quadro.add(a.arma); a.armaX = tiene[1]; } const testa = new V3(0, F.testa, 0); a.testaMondo = v => dentro.localToWorld((v || new V3()).copy(testa).setY(testa.y - (a.seduto ? F.h * .44 : 0)));
  a.anima = (t, dt, vel = 0) => {
    t += a.fase; a.t = t; a.vel = vel; a.passo += vel * dt * 1.55 / (F.h / 1.82); a.attacco = Math.max(0, a.attacco - dt * 2.4); const k = Math.min(1, vel / 2.6), p = a.passo; dentro.position.y = Math.abs(Math.sin(p * 2)) * .045 * k; dentro.rotation.set(0, 0, 0);
    quadro.position.y = a.seduto && !q.g ? -F.h * .44 : 0; quadro.rotation.z = Math.sin(p * 2) * .022 * k + Math.sin(t * .8) * .006 + (a.parla ? Math.sin(t * 2.6) * .018 : 0); if (a.arma.children && nome !== 'betulla') { const c = a.carica ? 1 : 0, z = nome === 'tor1'; a.alza = (a.alza || 0) + (c - (a.alza || 0)) * Math.min(1, dt * 9); a.arma.position.y = tiene[2] + a.alza * (z ? .62 : .55) - a.attacco * .2; a.arma.rotation.set(z ? a.alza * 1.35 : a.attacco * 1.5 - a.alza * .5, 0, z ? 0 : .25 - a.alza * .2); if (z) a.arma.scale.setScalar(a.attacco > .2 ? .0001 : .92); } quadro.scale.y = 1 + (a.parla ? Math.abs(Math.sin(t * 5.1)) * .008 : 0);
  }; vive.add(a); return a;
}
// da che parte lo guarda la macchina da presa? si chiama un istante prima di disegnare
function guarda(cam, primo) {
  for (const a of vive) {
    let o = a.g, yaw = 0, ok = true; while (o) { if (!o.visible) ok = false; yaw += o.rotation.y; if (!o.parent) break; o = o.parent; } if (!o.isScene) { if ((a.via = (a.via || 0) + 1) > 1200) vive.delete(a); continue; } a.via = 0; if (!ok) continue;
    a.g.getWorldPosition(vW); let r = Math.atan2(cam.position.x - vW.x, cam.position.z - vW.z) - yaw; r = Math.atan2(Math.sin(r), Math.cos(r)); const R = Math.abs(r), q = a.pezzi, is = .10; let v = a.vista; if (v === 'f' ? R > .80 + is : v === 's' ? R < 2.35 - is : R < .80 - is || R > 2.35 + is) v = R < .80 ? 'f' : R > 2.35 ? 's' : 'l'; a.vista = v; const asse = v === 'f' ? 0 : v === 's' ? (r > 0 ? Math.PI : -Math.PI) : r > 0 ? 1.571 : -1.571, giro = r - asse; a.quadro.rotation.y = r - giro * .42; if (Math.abs(r) > .06) a.verso = r > 0 ? 'm' : '';
    let k = v, sp = v === 'l' ? a.verso : '';
    if (primo && primo.includes(a) && q.bu) { k = 'bu'; sp = ''; a.rVista = r; a.quadro.rotation.y = r - (r - Math.sign(r) * .27) * .55 + Math.sin(a.t * .55) * .05; }  // il ritratto e' gia' di tre quarti: la camera gli gira intorno piano
    else if (a.seduto && q.g) k = v === 'f' ? 'g' : v === 'l' ? 'gl' : 'gs';
    else if (q.f1) { const armato = a.arma.visible; if (a.carica && v !== 's') { k = 'a0'; sp = a.verso; } else if (a.attacco > .15 && v !== 's') { k = 'a1'; sp = a.verso; } else if (a.vel > .3) { const due = Math.sin(a.passo * 2) > 0; k = v === 'f' ? (due ? 'f1' : 'f0') : v === 'l' ? (due ? 'l1' : 'l') : due ? 's1' : 's'; } else if (v === 'f') k = armato ? 'f0' : 'f'; }
    if (a.tipo === 'betulla' && a.arma.children) a.arma.scale.setScalar(primo && primo.includes(a) ? .0001 : 1);
    if (a.armaX) a.arma.position.x = v === 'l' ? (a.verso ? -.13 : .13) : v === 's' ? -a.armaX : a.armaX; a.orma.visible = !a.seduto && Math.abs(a.dentro.rotation.x) < .5; k += sp; if (a.ora !== k) { if (a.ora) q[a.ora].visible = false; q[k].visible = true; a.ora = k; }
  }
}
const vW = new V3();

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
window.Animali = { crea: n => { const a = FIGURE[n] ? persona(n) : bestia(n); G.registra(a.g, a.h * 1.15 + (a.lungo || 0) * 1.6, a.m.emissive); return a; }, inMano, gFreccia, gLancia, gRete, materia, guarda, recita, busti };
})();
