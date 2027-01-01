// Personaggi: animali in piedi, costruiti con forme semplici e animati via codice.
(() => {
const { fondi, M } = Mondo, V3 = THREE.Vector3;
const S = new THREE.SphereGeometry(1, 14, 11), K = new THREE.ConeGeometry(1, 1, 10), L = new THREE.CylinderGeometry(1, 1, 1, 12), B = new THREE.BoxGeometry(1, 1, 1);
const T = (r, t, a = 6.3) => new THREE.TorusGeometry(r, t, 7, 20, a), Cn = (a, b) => new THREE.CylinderGeometry(a, b, 1, 12);
const mat = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const occhi = (y, z, d, r = .05, iride = '#1c1410', bianco = '#fffaf0') => [-1, 1].flatMap(s => [[S, bianco, M(s * d, y, z, r * 1.25, r * 1.35, r * .8)], [S, iride, M(s * d, y, z + r * .5, r * .75, r * .9, r * .6)], [S, '#fff', M(s * d + r * .25, y + r * .35, z + r * 1, r * .2)]]);

// ogni ricetta: parti con perno. testa/mandibola/braccia/gambe/coda
const RICETTE = {
  zolfo() {
    const P = '#5a4638', C = '#e8d3b4', V = '#c9402f', aculei = (n, r, l, y0, apertura) => Array.from({ length: n }, (_, i) => { const u = (i * .618) % 1, v = i / n, a = (u - .5) * apertura, e = .25 + v * .95; return [i % 2 ? '#fbf2df' : '#2c211c', M(Math.sin(a) * r, y0 + v * .55, -Math.cos(a) * r * .9, .026, l, .026).multiply(new THREE.Matrix4()), a, e, l]; });
    const spine = (n, r, l, y0, al, ap) => aculei(n, r, l, y0, ap).flatMap(([c, , a, e], i) => { const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize()), d = new V3(0, 1, 0).applyQuaternion(q), b = new V3(Math.sin(a) * r, y0 + (i / n) * al, -Math.cos(a) * r); const f = (k0, k1, c, w) => [Cn(w * .6, w), c, new THREE.Matrix4().compose(b.clone().addScaledVector(d, l * (k0 + k1) / 2), q, new V3(1, l * (k1 - k0), 1))]; return [f(0, .4, '#2c211c', .022), f(.4, .7, '#fbf2df', .019), f(.7, .88, '#2c211c', .014), f(.88, 1.1, '#fbf2df', .009)]; });
    return { h: 1.35, corpo: [[S, P, M(0, .72, 0, .33, .42, .3)], [S, C, M(0, .7, .1, .25, .34, .24)], [Cn(.29, .36), '#2f6f8f', M(0, .78, 0, 1, .42, .95)], [B, '#f4b62c', M(0, .8, .31, .07, .36, .03)], [T(.24, .07), V, M(0, 1.03, .02, 1, 1, 1.2, Math.PI / 2)], [B, V, M(.12, .88, .29, .1, .3, .04, 0, 0, .2)], ...spine(70, .22, .62, .55, .5, 3)], testa: [0, 1.12, .02, [[S, P, M(0, .14, 0, .25, .24, .25)], [S, C, M(0, .07, .2, .16, .13, .17)], [S, '#1c1410', M(0, .12, .37, .06, .05, .05)], ...[-1, 1].flatMap(s => [[S, P, M(s * .2, .27, -.02, .08, .09, .04)], [S, '#d99a86', M(s * .2, .27, .015, .05, .06, .02)], [B, '#2c211c', M(s * .1, .285, .2, .1, .025, .03, 0, 0, s * .18)]]), ...occhi(.19, .2, .1, .048, '#3a1d0c'), ...spine(26, .13, .42, .2, .2, 2.4)], [0, .02, .2, [[S, C, M(0, 0, .05, .1, .045, .12)]]]], braccio: [.34, .95, .03, [[S, P, M(0, -.16, 0, .085, .2, .085)], [S, C, M(0, -.36, .02, .08)]]], gamba: [.15, .4, 0, [[S, P, M(0, -.14, 0, .12, .2, .12)], [S, '#3a2a22', M(0, -.34, .06, .11, .07, .18)]]] };
  },
  tegola() {
    const P = '#8ba05e', C = '#c9cf8f';
    const g = [[S, P, M(0, .62, 0, .36, .42, .3)], [S, '#e7d6a4', M(0, .62, .12, .33, .42, .24)], [S, '#7a5230', M(0, .74, -.18, .52, .58, .4)], [T(.5, .06), '#5b3a22', M(0, .72, -.06, 1, 1.12, 1)], [B, '#b73b4d', M(0, .45, .36, .5, .5, .03, -.1)], [T(.3, .07), '#b73b4d', M(0, 1.08, .0, 1, 1, 1.3, Math.PI / 2)]];
    for (const [x, y] of [[0, .78], [.26, .95], [-.26, .95], [.28, .55], [-.28, .55], [0, 1.1], [0, .42]]) g.push([S, '#a97a45', M(x, y, -.52 + (x * x + (y - .76) ** 2) * .75, .13, .13, .05)]);
    return { h: 1.55, corpo: g, testa: [0, 1.12, .1, [[L, P, M(0, 0, 0, .11, .3, .11)], [S, P, M(0, .25, .05, .2, .2, .23)], [S, C, M(0, .17, .17, .14, .09, .13)], [S, '#5b6b38', M(.05, .22, .29, .012)], [S, '#5b6b38', M(-.05, .22, .29, .012)], ...occhi(.3, .2, .1, .042, '#2a2a18'), ...[-1, 1].flatMap(s => [[T(.075, .012), '#d9a62e', M(s * .1, .3, .26)], [B, '#5f7040', M(s * .1, .385, .22, .11, .022, .03, 0, 0, -s * .2)]]), [B, '#d9a62e', M(0, .31, .27, .06, .012, .012)], [S, '#f2e4c8', M(0, .3, -.03, .235, .225, .235)], [S, '#1f5fa8', M(.12, .47, .05, .035)], [S, '#1f5fa8', M(-.12, .47, .05, .035)], [S, '#1f5fa8', M(0, .51, .0, .035)], [S, '#f2e4c8', M(0, .1, .05, .12, .07, .12)], [S, P, M(0, .27, .09, .185, .185, .2)]], [0, .13, .15, [[S, C, M(0, 0, .04, .12, .04, .12)]]]], braccio: [.38, .88, .08, [[S, P, M(0, -.17, 0, .1, .22, .1)], [S, P, M(0, -.38, .03, .09)]], [[L, '#6b4226', M(0, -.66, .1, .028, 1.1, .028)], [T(.08, .026, 3.3), '#6b4226', M(.0, -.1, .02, 1, 1, 1, 0, Math.PI / 2)]]], gamba: [.19, .3, 0, [[S, P, M(0, -.12, 0, .14, .2, .14)], [S, P, M(0, -.25, .07, .13, .06, .18)]]] };
  },
  ghirigoro() {
    const P = '#a88c74', C = '#f1e2cb', T1 = '#6d4a30';
    return { h: 1.25, corpo: [[Cn(.24, .44), T1, M(0, .5, 0, 1, .9, .9)], [S, T1, M(0, .92, 0, .28, .18, .26)], [L, '#e8d9b8', M(0, .6, 0, .37, .05, .34)], [L, '#e8d9b8', M(.14, .38, .36, .02, .42, .02)], [T(.22, .08), '#5a3b25', M(0, 1, -.03, 1, 1, 1.2, Math.PI / 2)]], testa: [0, 1.03, .02, [[S, P, M(0, .17, 0, .27, .25, .25)], [S, C, M(0, .1, .16, .17, .13, .14)], [S, '#d77f86', M(0, .15, .3, .04, .032, .03)], ...[-1, 1].flatMap(s => [[S, P, M(s * .22, .37, -.03, .13, .14, .05)], [S, '#e7b0a6', M(s * .22, .37, .01, .085, .1, .03)], [S, '#4a382e', M(s * .12, .2, .17, .1, .065, .07)], [B, '#1c1410', M(s * .12, .18, .245, .1, .016, .02, 0, 0, s * .15)], [B, '#fff', M(s * .18, .09, .24, .2, .006, .006, 0, 0, s * .15)]])], [0, .05, .16, [[S, C, M(0, 0, .03, .08, .035, .08)]]]], braccio: [.27, .88, .06, [[Cn(.08, .13), T1, M(0, -.16, 0, 1, .36, 1)], [S, P, M(0, -.36, .02, .07)]]], gamba: [.13, .12, .05, [[S, P, M(0, -.06, .1, .09, .06, .16)]]], coda: [0, .3, -.3, [[S, P, M(0, .2, -.2, .13, .34, .16, -.5)], [S, C, M(0, .5, -.32, .1, .16, .12, -.3)]]] };
  },
  libeccio() {
    const P = '#fbf5ea', A = '#f0932b';
    return { h: 1.95, corpo: [[S, P, M(0, .95, 0, .43, .52, .42)], [Cn(.36, .46), '#1d3f6e', M(0, .88, -.02, 1, .74, 1)], [S, P, M(0, .98, .22, .24, .42, .26)], ...[-.14, .14].flatMap(x => [.72, .9, 1.08].map(y => [S, '#f4b62c', M(x * 1.6, y, .42, .03)])), [L, P, M(0, 1.45, .05, .11, .5, .11)], [T(.19, .07), '#e4553f', M(0, 1.27, .03, 1, 1, 1.2, Math.PI / 2)]], testa: [0, 1.68, .06, [[S, P, M(0, .05, 0, .2, .19, .21)], [S, P, M(0, .2, -.15, .05, .16, .05, -.9)], [S, A, M(0, .0, .48, .1, .045, .45)], [S, '#d96a1f', M(0, -.03, .9, .04, .07, .05)], ...[-1, 1].flatMap(s => [[S, '#f5b58a', M(s * .13, .08, .1, .07, .08, .07)], [B, '#9a8f83', M(s * .12, .17, .14, .13, .035, .05, 0, 0, -s * .3)]]), ...occhi(.08, .14, .13, .036)], [0, -.05, .1, [[S, '#f7b24e', M(0, -.05, .32, .1, .11, .36)]]]], braccio: [.42, 1.18, 0, [[S, '#1d3f6e', M(.02, -.25, -.02, .09, .36, .2)], [S, '#2a2a33', M(.02, -.55, -.08, .06, .2, .13)]]], gamba: [.17, .48, 0, [[L, A, M(0, -.2, 0, .045, .5, .045)], [S, A, M(0, -.44, .1, .15, .035, .2)]]] };
  },
  lampria() {
    const P = '#dcb98a', C = '#f8ead2', N = '#3a2a24', A = '#7a1f4b', macchie = [];
    const coda = []; for (let i = 0; i < 11; i++) { const t = i / 10; coda.push([S, i % 2 ? N : P, M(Math.sin(t * 3) * .18, t * .95 - .1 + t * t * .2, -.12 - Math.sin(t * 2.6) * .55, .1 - t * .02, .1, .1 - t * .02)]); }
    return { h: 1.85, corpo: [[new THREE.LatheGeometry([[.52, 0], [.5, .1], [.38, .45], [.23, .88], [.27, 1.1], [.2, 1.33], [.08, 1.42]].map(a => new THREE.Vector2(...a)), 18), A, M()], [T(.5, .045), '#f4b62c', M(0, .06, 0, 1, 1, 1, Math.PI / 2)], [L, '#f4b62c', M(0, .89, 0, .245, .05, .235)], [S, C, M(0, 1.2, .16, .13, .18, .09)], [new THREE.CylinderGeometry(.42, .16, .36, 16, 1, true, Math.PI - 1.75, 3.5), '#f6e9cf', M(0, 1.5, 0)], [new THREE.CylinderGeometry(.41, .15, .36, 16, 1, true, Math.PI - 1.75, 3.5), A, M(0, 1.49, -.012)], [S, '#39c0c8', M(0, 1.35, .21, .045, .06, .03)]], testa: [0, 1.5, .03, [[L, P, M(0, -.04, 0, .09, .22, .09)], [S, P, M(0, .14, 0, .18, .18, .19)], [S, C, M(0, .07, .17, .085, .07, .15)], [S, '#2a1a18', M(0, .105, .315, .032, .026, .025)], ...[-1, 1].flatMap(s => [[K, P, M(s * .13, .36, -.02, .085, .26, .05, 0, 0, -s * .22)], [K, '#e5a596', M(s * .13, .345, .012, .055, .19, .03, 0, 0, -s * .22)], [S, N, M(s * .07, .08, .21, .03, .07, .05, 0, 0, s * .5)], [B, N, M(s * .09, .255, .16, .1, .018, .02, 0, 0, s * .32)], [S, N, M(s * .1, .28, -.1, .035, .02, .05)], [B, '#fff', M(s * .15, .07, .24, .2, .005, .005, 0, 0, s * .12)], [S, '#39c0c8', M(s * .17, .17, -.03, .022, .04, .022)]]), ...occhi(.17, .15, .085, .042, '#2f7d3a', '#e9f0a8'), [T(.07, .011), '#f4b62c', M(.085, .17, .2)]], [0, .035, .14, [[S, C, M(0, 0, .05, .055, .026, .09)]]]], braccio: [.25, 1.27, 0, [[S, A, M(0, -.15, 0, .08, .19, .08)], [S, '#f6e9cf', M(0, -.36, .01, .055, .15, .055)], [S, N, M(0, -.5, .02, .05)]]], gamba: null, coda: [0, .5, -.25, coda] };
  },
  berenice() {
    const N = '#20212e', P = '#fdfaf2', A = '#2a63b8';
    return { h: 1.1, corpo: [[S, N, M(0, .62, 0, .23, .3, .25)], [S, P, M(0, .52, .09, .19, .24, .19)], [B, A, M(0, .5, -.45, .2, .03, .6, .35)], [B, '#1b8f78', M(0, .46, -.62, .12, .03, .5, .35)], [S, '#f4d35e', M(0, .76, .2, .04, .05, .03)]], testa: [0, .88, .04, [[S, N, M(0, .08, 0, .17, .165, .17)], [K, '#2c2c33', M(0, .07, .24, .05, .22, .045, Math.PI / 2)], ...occhi(.12, .12, .085, .034, '#1c1410', '#f4d35e'), [Cn(.17, .15), '#1d3f6e', M(0, .25, 0, 1, .1, 1)], [S, '#fdf6e6', M(0, .33, -.01, .23, .08, .23)], [B, '#14233c', M(0, .21, .15, .24, .02, .15, .2)], [S, '#f4b62c', M(0, .26, .17, .03)]], [0, .03, .1, [[K, '#3a3a42', M(0, 0, .09, .035, .16, .02, Math.PI / 2)]]]], braccio: [.2, .78, 0, [[S, N, M(.14, 0, 0, .22, .035, .15)], [S, A, M(.36, 0, -.05, .24, .028, .13)], [S, P, M(.5, .005, -.03, .12, .025, .08)]]], gamba: [.08, .34, 0, [[L, '#2c2c33', M(0, -.15, 0, .016, .34, .016)], [S, '#2c2c33', M(0, -.32, .05, .05, .014, .09)]]] };
  },
  donnola() {
    const P = '#b5662f', C = '#fdf0da', G = '#f2b632', BL = '#244f91';
    return { h: 1.6, corpo: [[S, P, M(0, .75, 0, .22, .5, .2)], [Cn(.21, .28), G, M(0, .9, 0, 1, .58, .9)], [B, BL, M(0, .68, 0, .5, .08, .46)], [B, '#f9efe0', M(0, .92, .2, .07, .6, .1, 0, 0, .6)], [T(.17, .05), BL, M(0, 1.2, .01, 1, 1, 1.2, Math.PI / 2)], [S, C, M(0, 1.2, .1, .1, .12, .08)]], testa: [0, 1.22, .03, [[L, P, M(0, .02, 0, .1, .2, .1)], [S, P, M(0, .18, 0, .17, .16, .2)], [S, C, M(0, .11, .15, .1, .08, .14)], [S, '#2a1712', M(0, .15, .29, .035, .03, .03)], ...[-1, 1].flatMap(s => [[S, P, M(s * .15, .29, -.02, .07, .07, .035)], [B, '#4a230e', M(s * .08, .265, .16, .1, .025, .03, 0, 0, s * .35)]]), ...occhi(.21, .15, .08, .036), [S, BL, M(0, .36, -.02, .17, .1, .17)], [new THREE.CylinderGeometry(.36, .36, .035, 3), BL, M(0, .33, -.02, 1, 1, .95)], [T(.1, .02), '#fdf0da', M(0, .36, .15, 1, 1, .5)]], [0, .07, .12, [[S, C, M(0, 0, .04, .07, .03, .1)]]]], braccio: [.25, 1.08, .02, [[S, G, M(0, -.14, 0, .08, .18, .08)], [S, P, M(0, -.34, .02, .065)]]], gamba: [.11, .42, 0, [[S, BL, M(0, -.12, 0, .11, .2, .11)], [S, '#3a2a22', M(0, -.34, .05, .09, .08, .16)]]], coda: [0, .4, -.18, [[S, P, M(0, .05, -.25, .08, .08, .32, .4)], [S, '#2a1712', M(0, .2, -.54, .07, .07, .14, .5)]]], arma: [[L, '#6b4226', M(0, 0, .1, .045, .6, .045, Math.PI / 2)], [Cn(.13, .05), '#c4703c', M(0, 0, .55, 1, .45, 1, Math.PI / 2)], [S, '#fdf6e6', M(0, .1, .12, .1)]] };
  },
  tasso() {
    const P = '#6f6a68', C = '#fbf3e4', G = '#f2b632', BL = '#244f91';
    return { h: 2, corpo: [[S, P, M(0, .9, 0, .52, .62, .46)], [Cn(.46, .56), G, M(0, .98, 0, 1, .7, .9)], [B, BL, M(0, .66, 0, 1.06, .13, .96)], [S, '#c4703c', M(0, .66, .5, .12, .1, .05)], [S, P, M(0, 1.42, 0, .36, .22, .33)]], testa: [0, 1.5, .08, [[S, C, M(0, .18, 0, .29, .26, .3)], [S, C, M(0, .1, .28, .15, .12, .2)], [S, '#1c1410', M(0, .14, .47, .06, .05, .05)], ...[-1, 1].flatMap(s => [[S, '#25201f', M(s * .145, .2, .08, .09, .24, .27)], [S, '#25201f', M(s * .25, .38, -.04, .08, .09, .05)], [B, '#111', M(s * .14, .33, .28, .14, .035, .05, 0, 0, s * .4)]]), ...occhi(.24, .315, .14, .035, '#1c1410', '#ffe3a0'), [S, BL, M(0, .42, -.03, .24, .1, .24)], [new THREE.CylinderGeometry(.46, .46, .04, 3), BL, M(0, .4, -.03)]], [0, .03, .2, [[S, C, M(0, 0, .08, .11, .05, .15)]]]], braccio: [.55, 1.25, .05, [[S, G, M(0, -.18, 0, .16, .26, .16)], [S, P, M(0, -.45, .05, .14)]]], gamba: [.24, .45, 0, [[S, BL, M(0, -.14, 0, .2, .24, .2)], [S, '#2a211c', M(0, -.37, .08, .17, .1, .25)]]], scudo: [[Cn(.62, .62), '#8a5c3c', M(0, 0, 0, 1, .1, 1, Math.PI / 2)], [T(.6, .05), '#c4703c', M()], [T(.3, .035), '#c4703c', M(0, 0, .04)], [S, '#c4703c', M(0, 0, .06, .14, .14, .1)]] };
  }
};

const cache = {};
function parte(tipo, nome, pezzi, materiale) { const k = tipo + nome; const g = cache[k] || (cache[k] = fondi(pezzi)); const m = new THREE.Mesh(g, materiale); m.castShadow = true; return m; }
function crea(tipo) {
  const r = RICETTE[tipo](), g = new THREE.Group(), dentro = new THREE.Group(), m = mat(); g.add(dentro);
  const a = { tipo, g, dentro, h: r.h, m, parla: 0, passo: 0, fase: Math.random() * 6, guarda: 0 };
  a.corpo = parte(tipo, 'corpo', r.corpo, m); dentro.add(a.corpo);
  const perno = (n, [x, y, z, pz], s = 1) => { const p = new THREE.Group(); p.position.set(x * s, y, z); const q = parte(tipo, n, pz, m); if (s < 0) q.scale.x = -1, q.material = a.ms ||= Object.assign(mat(), { side: THREE.DoubleSide }); p.add(q); dentro.add(p); return p; };
  a.testa = perno('testa', r.testa); const j = r.testa[4]; a.mand = new THREE.Group(); a.mand.position.set(j[0], j[1], j[2]); a.mand.add(parte(tipo, 'mand', j[3], m)); a.testa.add(a.mand);
  a.bd = perno('braccio', r.braccio); a.bs = perno('braccio', r.braccio, -1); if (r.braccio[4]) a.bd.add(parte(tipo, 'mano', r.braccio[4], m));
  if (r.gamba) { a.gd = perno('gamba', r.gamba); a.gs = perno('gamba', r.gamba, -1); }
  if (r.coda) a.coda = perno('coda', r.coda);
  if (r.arma) { a.arma = parte(tipo, 'arma', r.arma, m); a.arma.position.set(.08, .95, .3); dentro.add(a.arma); }
  if (r.scudo) { a.scudo = parte(tipo, 'scudo', r.scudo, m); a.scudo.position.set(-.25, 1, .62); dentro.add(a.scudo); }
  a.testaMondo = v => a.testa.getWorldPosition(v || new V3()).add(new V3(0, .15, 0));
  a.anima = (t, dt, vel = 0) => {
    t += a.fase; a.passo += vel * dt * 2.6; const s = Math.sin(a.passo), q = Math.min(1, vel / 3);
    dentro.position.y = Math.abs(s) * .07 * q; a.corpo.scale.y = 1 + Math.sin(t * 2) * .012; dentro.rotation.x = q * .08;
    if (a.gd) { a.gd.rotation.x = s * .85 * q; a.gs.rotation.x = -s * .85 * q; }
    const pr = a.parla ? 1 : 0;
    a.mand.rotation.x = pr * (.1 + .32 * Math.abs(Math.sin(t * 10.5) * Math.sin(t * 6.3)));
    a.testa.rotation.x = Math.sin(t * 1.3) * .03 + pr * Math.sin(t * 4.2) * .06; a.testa.rotation.z = pr * Math.sin(t * 2.7) * .07; a.testa.rotation.y = a.guarda + Math.sin(t * .7) * .06;
    if (tipo === 'berenice') { const f = a.vola ? Math.sin(t * 17) * .9 : -1.2; a.bd.rotation.z = f; a.bs.rotation.z = -f; }
    else if (a.arma) { a.bd.rotation.x = -1.15; a.bs.rotation.x = -1.3; a.bs.rotation.z = .5; a.bd.rotation.z = -.15; }
    else if (a.scudo) { a.bs.rotation.x = -.9; a.bd.rotation.x = a.pugno ? -2.3 : -.4 - s * .6 * q; }
    else { a.bd.rotation.x = -s * .7 * q - pr * (.45 + Math.sin(t * 3.1) * .35); a.bs.rotation.x = s * .7 * q - pr * Math.max(0, Math.sin(t * 2.2 + 1)) * .7; a.bd.rotation.z = .12; a.bs.rotation.z = -.12; if (tipo === 'tegola') { a.bd.rotation.x = -.12; } }
    if (a.coda) { a.coda.rotation.y = Math.sin(t * 1.6) * .3; a.coda.rotation.x = Math.sin(t * 1.1) * .06; }
  };
  return a;
}

// --- Idrovora: la macchina della Contessa
function idrovora() {
  const R = '#c4703c', F = '#4b5560', O = '#f4b62c', g = new THREE.Group(), m = mat();
  const c = new THREE.Mesh(fondi([
    [L, R, M(0, 3, 0, 2.1, 4.6, 2.1, Math.PI / 2)], ...[-2, 0, 2].map(z => [T(2.12, .12), O, M(0, 3, z)]), [S, R, M(0, 3, 2.3, 2.1, 2.1, .9)], [S, R, M(0, 3, -2.3, 2.1, 2.1, .9)],
    [B, F, M(0, 1.1, 0, 3.4, .5, 5.4)], [L, F, M(1.2, 5.6, -1.6, .32, 2, .32)], [L, F, M(-1.2, 5.4, -1.6, .32, 1.6, .32)], [Cn(.55, .32), O, M(1.2, 6.8, -1.6, 1, .5, 1)], [Cn(.55, .32), O, M(-1.2, 6.4, -1.6, 1, .5, 1)],
    [B, '#7a1f4b', M(0, 5.35, -.55, 1.5, .5, 1.3)], [B, '#7a1f4b', M(0, 6.2, -1.1, 1.6, 1.9, .25)], [T(.8, .1, 3.15), O, M(0, 7.1, -1.1)], [Cn(.85, .35), R, M(0, 2.2, 3.5, 1, 1.5, 1, Math.PI / 2)], [T(.85, .1), O, M(0, 2.2, 4.25)],
    [S, '#fff3d6', M(-.8, 3.8, 3.05, .46, .46, .22)], [S, '#fff3d6', M(.8, 3.8, 3.05, .46, .46, .22)], [S, '#2a1a18', M(-.72, 3.75, 3.25, .19, .19, .08)], [S, '#2a1a18', M(.72, 3.75, 3.25, .19, .19, .08)], [B, F, M(-.8, 4.25, 3.1, 1.1, .2, .4, 0, 0, -.3)], [B, F, M(.8, 4.25, 3.1, 1.1, .2, .4, 0, 0, .3)]]), m); c.castShadow = true; g.add(c);
  const ruote = [[-1.95, 1.7], [1.95, 1.7], [-1.95, -1.7], [1.95, -1.7]].map(([x, z]) => { const r = new THREE.Mesh(fondi([[T(1, .17), F, M(0, 0, 0, 1, 1, 1, 0, Math.PI / 2)], ...[0, 1, 2].map(i => [B, O, M(0, 0, 0, .12, 2, .14, i * 1.047)]), [L, O, M(0, 0, 0, .25, .4, .25, 0, 0, Math.PI / 2)]]), m); r.position.set(x, 1.1, z); r.castShadow = true; g.add(r); return r; });
  const manometri = [[-1.75, 4.6, 1.5], [1.75, 4.6, 1.5], [0, 2.2, 4.35]].map(([x, y, z], i) => {
    const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = i === 0 ? -.35 : i === 1 ? .35 : 0;
    const vetro = new THREE.Mesh(new THREE.CylinderGeometry(.56, .56, .16, 20).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f9efe0', emissive: '#000' }));
    q.add(vetro, new THREE.Mesh(fondi([[T(.6, .11), O, M(0, 0, .04)], [B, '#1c1410', M(.1, .12, .11, .06, .5, .03, 0, 0, -.7)], [B, R, M(0, -.1, -.35, .4, .4, .6)]]), m)); g.add(q); return { q, vetro, vita: 3, pos: new V3() };
  });
  return { g, c, ruote, manometri };
}

// --- zampa e balestra in prima persona
function balestra() {
  const g = new THREE.Group(), W = '#8a5c3c', m = mat(), b = new THREE.Mesh(fondi([
    [B, W, M(0, 0, .12, .055, .065, 1.06)], [B, '#6b4226', M(0, -.09, .14, .045, .15, .07, .3)], [B, '#f4b62c', M(0, .005, -.37, .07, .075, .05)],
    ...[-1, 1].flatMap(s => [[B, '#c4703c', M(s * .12, .01, -.37, .24, .03, .045, 0, -s * .25)], [B, '#c4703c', M(s * .27, .01, -.31, .12, .025, .035, 0, -s * .65)], [B, '#fbf2df', M(s * .155, .02, -.19, .33, .006, .006, 0, s * .62)]]),
    [S, '#5a4638', M(.005, -.1, .15, .065, .06, .075)], [S, '#5a4638', M(.07, -.17, .33, .07, .07, .2, -.35, .25)], [L, '#2f6f8f', M(.11, -.23, .46, .085, .16, .085, 1.1, 0, -.2)], [S, '#5a4638', M(-.05, -.05, -.12, .05, .045, .06)], [S, '#5a4638', M(-.13, -.15, .03, .055, .055, .2, -.5, -.5)], [L, '#2f6f8f', M(-.24, -.25, .2, .075, .2, .075, 1, 0, .6)]]), m);
  const a = new THREE.Mesh(aculeoGeo, m); a.position.set(0, .045, -.2); g.add(b, a); g.aculeo = a; return g;
}
const aculeoGeo = fondi([[Cn(.005, .012), '#fbf2df', M(0, 0, -.19, 1, .1, 1, -Math.PI / 2)], [Cn(.012, .014), '#2c211c', M(0, 0, -.09, 1, .12, 1, -Math.PI / 2)], [Cn(.014, .014), '#fbf2df', M(0, 0, .03, 1, .12, 1, -Math.PI / 2)], [Cn(.014, .008), '#2c211c', M(0, 0, .15, 1, .14, 1, -Math.PI / 2)]]);
window.Animali = { crea, idrovora, balestra, aculeoGeo };
})();
