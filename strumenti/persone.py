"""Le persone della tavola. Coordinate in metri per una statura di 1,82; z in avanti, x positivo = lato sinistro di chi guarda da dietro."""
from sdf import *
rng = np.random.default_rng(7)
DENTE, CUOIO, CUOIO2, CORDA = '#efe2c4', '#5b3a26', '#3c2619', '#a07a4c'
HIP, KNEE, SH, EL, WR = .93, .50, 1.45, 1.17, .92
COLLO = 1.52

G = {  # aspetto: proporzioni, volto, colori
 'sasso':   dict(h=1.82, w=1.27, m=1.36, pelle='#b27a55', cap='#1d1512', barba='#1d1512', occhi='#4a2f1b', ciglia=1.25, naso=1.1, masc=1.08, dipinto='#b5301f', lab='#8d5140'),
 'betulla': dict(h=1.62, w=1.04, m=.9, f=1, pelle='#b98862', cap='#b9b6b4', occhi='#5d4a33', ciglia=.8, naso=1.15, masc=.95, vecchia=1, lab='#96604a', veste=1),
 'corno':   dict(h=1.90, w=1.52, m=1.58, pelle='#b57c58', cap='#9a3c14', barba='#a8430f', occhi='#4f4a2c', ciglia=1.35, naso=1.25, masc=1.18, lab='#94553f'),
 'felce':   dict(h=1.68, w=.92, m=.88, f=1, pelle='#a8714e', cap='#14100f', occhi='#3f76b5', ciglia=.9, naso=.82, masc=.86, dipinto='#3c7fd0', lab='#a9574a'),
 'lontra':  dict(h=1.72, w=1.0, m=1.0, f=1, pelle='#bb8560', cap='#4a2c1b', occhi='#47688c', ciglia=.9, naso=.9, masc=.92, dipinto='#3568b4', dip2='#b5402c', lab='#a85a4a'),
 'ghianda': dict(h=1.22, w=.86, m=.84, f=1, bimba=1, pelle='#c48c66', cap='#55301c', occhi='#4d6a86', ciglia=.75, naso=.68, masc=.84, lab='#b5644f'),
 'brina':   dict(h=1.84, w=.98, m=.9, f=1, pelle='#d0a48b', cap='#c9ced8', occhi='#4f95d6', ciglia=.9, naso=.88, masc=.88, dipinto='#3c7fd0', lab='#a8625c', veste=1, cigliacol='#6d6f78'),
 'tor1':    dict(h=1.82, w=1.22, m=1.26, pelle='#a87455', cap='#211814', barba='#1f1815', occhi='#3b2a1c', ciglia=1.2, naso=1.1, masc=1.02, lab='#875040'),
 'tor2':    dict(h=1.94, w=1.46, m=1.52, pelle='#ad7a5b', cap='#5d5e63', barba='#63656b', occhi='#5d6c78', ciglia=1.35, naso=1.22, masc=1.14, dipinto='#8d2f22', lab='#875040'),
}

def ciocca(p0, dirz, lung, r, n=6, giu=.6, onda=.01, f=9., s=0.):
    """curva di una ciocca: parte lungo dirz, poi cade"""
    p, d = np.array(p0, float), np.array(dirz, float); d /= np.linalg.norm(d); P = [p.copy()]; l = lung / n
    for i in range(n): d = d + np.array([0, -giu, 0]) * (i + 1) / n; d /= np.linalg.norm(d); p = p + d * l; P.append(p + np.array([np.sin(i * f / n + s), 0, np.cos(i * f / n + s * 1.3)]) * onda * (i + 1) / n)
    return P, [r * (1 - .75 * (i / n) ** 1.6) for i in range(n + 1)]

def testa(nome, o):
    T = Forma(); sk, mm, nn, f, b = o['pelle'], o['masc'], o['naso'], o.get('f', 0), o.get('bimba', 0); P = dict(pelle=1, ruv=.5)
    a = lambda g, k=.02, c=sk, **q: T.piu(g, c, k, **{**P, **q})
    due = lambda g: [g(s) for s in (-1, 1)]
    a(cap((0, -.10, -.03), (0, .09, -.02), .050 + .016 * (mm - .8) * 2.5, .047 + .01 * mm)); a(ell((0, .205, -.018), (.086, .094, .104)), .03); a(ell((0, .150, .024), (.066, .092, .074)), .03); a(ell((0, .214, .032), (.066, .05, .054)), .03)
    a(ell((0, .098, .030), (.056 * mm, .046, .060)), .025); a(ell((0, .070, .082), (.022 * mm, .018, .020)), .02)
    due(lambda s: a(ell((s * .050 * mm, .102, .002), (.018, .032, .030)), .025)); due(lambda s: a(ell((s * (.047 if not b else .042), .150 if not b else .132, .066), (.022 + .008 * b, .015 + .012 * b, .022)), .022))
    # arcata, orbite, palpebre
    due(lambda s: a(cap((s * .014, .199, .098), (s * .056, .197, .076), .0105 if not f else .0075, .009), .016)); due(lambda s: T.meno(ell((s * .0335, .1775, .112), (.021, .0145, .019)), .014))
    RO = .0168 if not f else .0182; RO += .0025 * b; E = [(s * .0335, .1765, .0815 + (.0168 - RO)) for s in (-1, 1)]
    for s, e in zip((-1, 1), E): a(taglia(ell(e, (RO * 1.17,) * 3), lambda P, e=e: -ell((e[0], e[1] - .0004, e[2] + RO), (RO * 1.0, RO * ({'betulla': .36, 'ghianda': .60}.get(nome, .38 if not f else .49)), RO * 1.3), rot(0, 0, s * .13))(P)), .005)
    # naso
    a(cap((0, .192, .094), (0, .146, .117 + .004 * nn), .0085, .0105 * nn), .014); a(ell((0, .1405, .121 + .004 * nn), (.0132 * nn, .0115 * nn, .0125)), .01); due(lambda s: a(ell((s * .0125 * nn, .1375, .1105), (.0075 * nn, .0075, .0105)), .007)); due(lambda s: T.meno(ell((s * .0062 * nn, .1315, .1165), (.0034, .003, .005)), .003))
    # bocca
    a(ell((0, .108, .084), (.030, .026, .022)), .018); lb = o['lab']; L = dict(c=lb, ruv=.36)
    a(catena([(-.0215, .1055, .0965), (-.008, .1105, .1065), (0, .1092, .1075), (.008, .1105, .1065), (.0215, .1055, .0965)], [.002, .0052 + .0012 * f, .0048 + .001 * f, .0052 + .0012 * f, .002]), .006, **L); a(catena([(-.019, .1025, .0965), (0, .0995, .1055), (.019, .1025, .0965)], [.0022, .0066 + .0014 * f, .0022]), .006, **L); T.meno(catena([(-.024, .1045, .099), (0, .1050, .1125), (.024, .1045, .099)], [.0013, .0019, .0013]), .002)
    due(lambda s: a(ell((s * .089, .168, -.008), (.011, .029, .019), rot(0, s * .35, s * .1)), .01)); due(lambda s: T.meno(ell((s * .100, .170, -.002), (.006, .019, .011), rot(0, s * .35, 0)), .006))
    if o.get('vecchia'):
        due(lambda s: T.meno(catena([(s * .018, .138, .109), (s * .032, .118, .098), (s * .036, .098, .087)], [.0018, .0028, .0015]), .006)); due(lambda s: [T.meno(cap((s * .060, .176 + j * .007, .074), (s * .073, .172 + j * .011, .056), .0014), .004) for j in (-1, 0, 1)]); [T.meno(cap((-.040, .222 + j * .011, .0865 - j * .002), (.040, .222 + j * .011, .0865 - j * .002), .0013), .005) for j in (0, 1, 2)]; due(lambda s: T.meno(ell((s * .034, .157, .104), (.016, .003, .008)), .006))
    # sopracciglia
    cc, cg = o.get('cigliacol', o['cap']), o['ciglia']; fiero = .006 if not f else -.001
    due(lambda s: T.piu(catena([(s * .013, .1995 - fiero * .7, .1055), (s * .036, .2065, .0985), (s * .058, .1985, .0775)], [.0046 * cg, .0048 * cg, .0018 * cg]), cc, .003, ruv=.8, pelo=.004, sf=.002))
    H = dict(ruv=.62); cp = o['cap']
    def capo(avanti=.0, sp=.012, pelo=.012, basso=.10, k=.01):  # calotta con attaccatura
        g = mosso(ell((0, .208, -.022), (.088 + sp, .096 + sp, .108 + sp)), .0035, 75.)
        T.piu(taglia(g, lambda P: -ell((0, .150, .118), (.086, .112 - avanti, .104))(P), lambda P: basso - P[..., 1] + np.clip(P[..., 2] + .01, 0, 1) * 1.1), cp, k, pelo=pelo, **H)
    def ciocche(lista, r, pelo=.010, k=.008, c=None, **q):
        for i, (p0, d, l) in enumerate(lista): P, R = ciocca(p0, d, l, r * rng.uniform(.8, 1.2), s=i * 2.1, **q); T.piu(catena(P, R, .004), c or cp, k, pelo=pelo, **H)
    def sulcranio(th, ph, e=.004): return (np.sin(th) * np.sin(ph) * (.092 + e), .208 + np.cos(ph) * (.100 + e), -.022 + np.cos(th) * np.sin(ph) * (.112 + e))  # th: 0 = fronte
    def pettinate(ths, lung, r, e=.012, ph0=.10, ph1=1.35, sguardo=.10, pelo=.010, k=.008, onda=.012, riga=0., giu=1.0):  # dalla riga giu' lungo il cranio, poi cadono
        for i, t in enumerate(ths):
            A = [np.array(sulcranio(t, p, e + .004 * np.sin(i * 1.7))) + np.array([riga, 0, 0]) * (1 - p / ph1) for p in np.linspace(ph0, ph1, 6)]; fuori = np.array([np.sin(t) * sguardo, -1, np.cos(t) * sguardo * .6]); l = lung * rng.uniform(.88, 1.1); B_, _ = ciocca(A[-1], fuori, l, r, n=7, giu=giu, onda=onda, s=i * 2.1); P = A + B_[1:]; n = len(P) - 1
            T.piu(catena(P, [r * (.55 + .45 * min(1, j / 3)) * (1 - .8 * max(0, (j - 6) / (n - 6)) ** 1.7) for j in range(n + 1)], .003), cp, k, pelo=pelo, **H)
    def indietro(us, lung, r, e=.014, al0=.98, pelo=.012, k=.008, onda=.016, alza=0., giu=.9):  # dall'attaccatura verso la nuca, poi cadono
        for i, u in enumerate(us):
            q = np.sqrt(max(.05, 1 - .72 * u * u)); a0 = al0 * (1 - .35 * abs(u)); A = [np.array([u * .088 * (1 + .12 * np.sin(np.pi * j / 6)), .208 + np.cos(al) * (.100 + e + alza * np.sin(np.pi * j / 6)) * q - .035 * abs(u) ** 2, -.022 + np.sin(al) * (.112 + e)]) for j, al in enumerate(np.linspace(a0, -1.35, 7))]; l = lung * rng.uniform(.85, 1.12); B_, _ = ciocca(A[-1], (u * .35, -.75, -.55), l, r, n=7, giu=giu, onda=onda, s=i * 2.3); P = A + B_[1:]; n = len(P) - 1
            T.piu(catena(P, [r * (.6 + .4 * min(1, j / 3)) * (1 - .82 * max(0, (j - 6) / (n - 6)) ** 1.6) for j in range(n + 1)], .003), cp, k, pelo=pelo, **H)
    def barba(lung, larg, c, n=15, baffi=1.):
        T.piu(taglia(mosso(ell((0, .088, .034), (.066 * mm, .062, .078)), .003, 80.), lambda P: P[..., 1] - .128 - np.abs(P[..., 0]) * .55 + np.clip(.06 - P[..., 2], 0, 1) * -.2, lambda P: -ell((0, .1035, .105), (.021, .0085, .03))(P)), c, .008, pelo=.012, **H)
        for i in range(n):
            u = (i / (n - 1) - .5) * 2; x = u * .060 * mm * larg; P, R = ciocca((x, .070 + .030 * u * u, .088 - .052 * u * u), (u * .5, -.35, .75 - .6 * abs(u)), lung * (1 - .45 * abs(u) ** 1.5) * rng.uniform(.85, 1.15), .0155 * larg, giu=1.5, onda=.008, s=i * 1.9); T.piu(catena(P, R, .006), c, .010, pelo=.012, **H)
        for s in (-1, 1): T.piu(catena([(s * .002, .1215, .1165), (s * .018, .1195, .1085), (s * .034, .1085, .093), (s * .040, .092, .083)], [.0055 * baffi, .0078 * baffi, .0062 * baffi, .003]), c, .005, pelo=.007, **H)
    lati = lambda n, a=.95: [sgn * u for u in np.linspace(a, 2.75, n) for sgn in (-1, 1)]
    if nome == 'sasso': capo(avanti=.004); barba(.085, 1.0, o['barba']); indietro(np.linspace(-1, 1, 13), .17, .0170, onda=.026, alza=.014, pelo=.014); indietro(np.linspace(-1.02, 1.02, 10), .21, .0160, e=.004, al0=.5, onda=.030, pelo=.014)
    if nome == 'corno': capo(avanti=.010, sp=.014); barba(.20, 1.35, o['barba'], 21, 1.5); indietro(np.linspace(-1, 1, 13), .13, .0185, onda=.020, alza=.016, pelo=.014); indietro(np.linspace(-1.05, 1.05, 11), .16, .0175, e=.004, al0=.5, onda=.022, pelo=.014)
    if nome == 'tor2': capo(avanti=.008); barba(.135, 1.15, o['barba'], 17, 1.3); indietro(np.linspace(-1, 1, 13), .09, .0175, onda=.016, alza=.012, pelo=.014); indietro(np.linspace(-1, 1, 10), .11, .0165, e=.004, al0=.5, onda=.016, pelo=.014)
    if nome == 'tor1':
        barba(.105, 1.0, o['barba']); pc = '#cfc8bd'  # cappuccio di pelo
        g = mosso(ell((0, .185, -.038), (.142, .165, .150)), .008, 38.); T.piu(taglia(g, lambda P: -ell((0, .150, .135), (.088, .128, .150))(P), lambda P: -ell((0, .18, -.02), (.103, .118, .118))(P) - .0), pc, .01, ruv=.9, pelo=.034)
        for i in range(17): u = i / 16 * 2 * np.pi; T.piu(ell((np.sin(u) * .104, .155 + np.cos(u) * .137, .060 - .02 * abs(np.sin(u))), (.026, .026, .030)), '#e6e0d6', .02, ruv=.9, pelo=.042)
    if nome == 'betulla':
        capo(avanti=.004, sp=.010, basso=.06); pettinate(lati(12, .62), .20, .0165, e=.010, sguardo=.16, onda=.010)
        for s in (-1, 1):
            for i in range(15): y = .120 - i * .032; w = .034 - .0007 * i; T.piu(ell((s * (.092 + .010 * np.sin(i * .25)) + (-1) ** i * .0100, y, .052 + .088 * min(1, i / 6)), (w * .74, w * .86, w * .66), rot(0, 0, (-1) ** i * .75)), cp if i % 3 else '#d3d0cd', .003, pelo=.008, **H)
            T.piu(anello((s * .088, -.345, .140), .016, .007), CORDA, .002); T.piu(ell((s * .088, -.380, .140), (.021, .034, .018)), cp, .004, pelo=.012, **H)
    if nome == 'felce':
        capo(avanti=.004, sp=.018, pelo=.010, basso=.05)
        for i in range(74):  # ricci a molla
            t = .62 + (i * 2.39996) % 5.04; p = .25 + 1.35 * ((i * .6180) % 1); q = np.array(sulcranio(t, p, .012)); d = np.array([np.sin(t), .10 - .55 * p, np.cos(t) * .9 - .15]); d /= np.linalg.norm(d); l = rng.uniform(.13, .19) + .06 * p; n = 13; r0 = rng.uniform(.0095, .0125); C = []
            for j in range(n + 1): a_ = j / n; fi = j * 1.35 + i; C.append(q + d * l * .42 * np.sin(a_ * 1.5) + np.array([0, -1, 0]) * l * a_ ** 1.5 * .9 + np.array([np.cos(fi), 0, np.sin(fi)]) * .0145 * min(1, a_ * 3))
            T.piu(catena(C, [r0 * (1 - .45 * (j / n) ** 2) for j in range(n + 1)], .002), cp, .003, pelo=.005, **H)
    if nome == 'lontra': capo(avanti=.000, sp=.014, pelo=.010, basso=.03); pettinate(lati(13, .58), .125, .0185, e=.016, sguardo=.10, onda=.006, riga=-.022, giu=.8)
    if nome == 'ghianda':
        capo(avanti=.006, sp=.014, pelo=.010, basso=.07)
        for s in (-1, 1):
            c = np.array([s * .128, .300, -.030]); T.piu(mosso(ell(c, (.062, .060, .062)), .007, 60.), cp, .008, pelo=.022, **H); T.piu(anello((s * .092, .266, -.026), .017, .0075, Ro=rot(0, 0, s * .8)), CORDA, .002)
            for i in range(14): d = np.array([np.cos(i * 2.4) * .9 + s * .5, np.sin(i * 1.7) * .9, np.sin(i * 2.4)]); d /= np.linalg.norm(d); P, R = ciocca(c + d * .046, d, .050, .0145, n=4, giu=.25, onda=.008, s=i); T.piu(catena(P, R, .003), cp, .006, pelo=.016, **H)
        ciocche([((-.03 + j * .012, .294, .068), (-.5 + j * .18, -.25, .55), .070) for j in range(7)] + [((s * .082, .215, .030), (s * .25, -.9, .18), .085) for s in (-1, 1)], .0115, onda=.005, giu=1.3)
    if nome == 'brina':
        capo(avanti=.004, sp=.010, pelo=.010, basso=.05); pettinate(lati(13, .60), .40, .0185, e=.010, sguardo=.14, onda=.020, pelo=.012)
        T.piu(anello((0, .262, -.010), .110, .0085, 1., 1.14, rot(-.14)), '#8fc4e6', .003, ruv=.14)
        for i in range(13): u = (i - 6) * .36; l = .110 - abs(i - 6) * .0085 + (.022 if i % 2 == 0 else -.018); q = (np.sin(u) * .110, .258 + .014 * np.cos(u), -.010 + np.cos(u) * .125); T.piu(lama(q, (q[0] * 1.24, q[1] + l, q[2] * 1.14 + .01), .0125, .0085), '#6fb6e6' if i % 2 else '#b5dff5', .002, ruv=.1)
    # pittura sul volto, guance, labbra scure nella barba
    dp, d2 = o.get('dipinto'), o.get('dip2')
    def dipingi(P, N, C, M, L):
        x, y, z = P.T; ax = np.abs(x); skin = (M[:, 1] > .5)
        g = np.exp(-(((ax - .050) / .018) ** 2 + ((y - .140) / .018) ** 2)) * skin * (z > .03); C += g[:, None] * (np.array([.09, -.01, -.02]) if (f or b) else np.array([.05, -.01, -.02])); g = np.exp(-((x / .014) ** 2 + ((y - .138) / .014) ** 2)) * skin * (z > .1); C += g[:, None] * np.array([.05, -.01, -.01])
        if b: l = ((np.sin(x * 900) * np.cos(y * 1100 + x * 300)) > .82) & (ax < .05) & (np.abs(y - .145) < .02) & skin; C[l] *= .82
        if dp:
            if nome in ('sasso', 'tor2'): on = np.zeros(len(x), bool); [on.__ior__((np.abs(y - (.162 - j * .0135) + (ax - .05) * .42) < .0044 - (ax - .05) * .03) & (ax > .040) & (ax < .078) & (z > .01)) for j in range(3)]
            else: on = (np.abs(y - .1505 + (ax - .045) * .28) < .0105 * np.clip((ax - .020) / .02, 0, 1)) & (ax > .020) & (ax < .080) & (z > .02)
            on &= skin; C[on] = colore(dp) * (.9 + .1 * C[on])
            if d2: on = (np.abs(y - .1335 + (ax - .05) * .3) < .0035) & (ax > .035) & (ax < .068) & (z > .03) & skin; C[on] = colore(d2)
        return C, M, L
    T.tinta(dipingi); return T, E, RO

BOCCA = .1045
def parti_testa(nome, o):
    T, E, R = testa(nome, o); sopra, sotto, lati, dietro = .33, -.11, .125, -.17
    box = {'sasso': ((-.17, -.11, -.33), (.17, .36, .17)), 'corno': ((-.19, -.16, -.31), (.19, .36, .20)), 'tor2': ((-.17, -.11, -.27), (.17, .36, .18)), 'tor1': ((-.19, -.09, -.23), (.19, .38, .17)), 'betulla': ((-.18, -.43, -.25), (.18, .34, .18)), 'felce': ((-.27, -.12, -.27), (.27, .38, .17)), 'lontra': ((-.16, -.11, -.21), (.16, .34, .16)), 'ghianda': ((-.25, -.11, -.19), (.25, .42, .16)), 'brina': ((-.21, -.34, -.27), (.21, .44, .19))}[nome]
    barb = .06 if o.get('barba') else 0
    def mandib(P):  # <= 0 dentro la mandibola: sotto la linea della bocca, davanti al cardine, sopra la gola
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; linea = y - BOCCA - np.clip(.085 - z, 0, 1) * .12; lato = np.abs(x) - (.078 * o['masc'] + barb); return np.maximum(np.maximum(linea, .018 - z + np.clip(.075 - y, 0, 1) * (.55 if not barb else -.1)), lato)
    volto = lambda P: np.maximum(np.maximum(.040 - P[..., 2], np.abs(P[..., 0]) - .082), np.maximum(BOCCA - .03 - P[..., 1], P[..., 1] - .232))
    fv = scolpisci(T, ((-.09, .06, .03), (.09, .24, .16)), .0025, 7000, (0, 0, 0), lambda P: np.maximum(volto(P), -mandib(P)), bassa=900)
    m = scolpisci(T, ((-.13, -.17, 0), (.13, .13, .21)), .0030, 3200 if barb else 2000, (0, .112, .012), mandib, bassa=420)
    t = scolpisci(T, box, .0036, {'felce': 9000, 'sasso': 7000, 'brina': 8000}.get(nome, 6500), (0, 0, 0), lambda P: np.maximum(-mandib(P), -volto(P) - .0015), bassa=1100)
    return dict(t=t, v=fv, m=m), E, R

def corpo(nome, o):
    w, mu, f, b = o['w'], o['m'], o.get('f', 0), o.get('bimba', 0); C = Forma(); due = lambda g: [g(s) for s in (-1, 1)]; sk = dict(pelle=1, ruv=.5)
    c1, c2 = {'sasso': ('#4b3122', '#3a2519'), 'betulla': ('#4a382a', '#3d2d21'), 'corno': ('#46372c', '#2f241c'), 'felce': ('#4f6330', '#6f8640'), 'lontra': ('#3a5f8c', '#2c4a70'), 'ghianda': ('#b3621f', '#c97a2c'), 'brina': ('#31528a', '#dfe4ee'), 'tor1': ('#4a3525', '#3a5070'), 'tor2': ('#48352a', '#3b2c22')}[nome]
    st = dict(ruv=.86)
    a = lambda g, c=c1, k=.03, **q: C.piu(g, c, k, **{**st, **q})
    pancia = {'corno': .05, 'tor2': .025}.get(nome, 0)
    vita = lambda P: smin(smin(ell((0, 1.00, 0), (.142 * w * (1.03 if f else 1), .12, .112 + pancia * .6))(P), ell((0, 1.14, .008 + pancia * .5), (.128 * w * (.88 if f else 1), .12, .100 + pancia))(P), .05), ell((0, 1.32, .004), (.172 * w, .150, .112 + .012 * (mu - 1) + pancia * .4))(P), .05)
    a(mosso(vita, .0025, 40.)); a(cap((0, 1.42, -.02), (0, 1.56, -.03), .075 * (.8 + .2 * mu), .052), o['pelle'], .03, **sk)
    if f and not b: a(ell((0, 1.315, .070), (.118 * w, .060, .052)), k=.04)
    due(lambda s: a(ell((s * .150 * w, 1.455, -.010), (.085 * w, .055, .075)), k=.04))
    fascia = lambda y, h, e, c, **q: a(taglia(lambda P: vita(P) - e, lambda P: np.abs(P[..., 1] - y) - h), c, .004, **q)
    def gonna(y0, y1, r0, r1, c, n=14, den=.045, e=.010, k=.006, **q):
        def g(P):
            x, y, z = P.T if P.ndim == 2 else (P[..., 0], P[..., 1], P[..., 2]); t = np.clip((y0 - y) / (y0 - y1), 0, 1.1); th = np.arctan2(x, z); R_ = (r0 + (r1 - r0) * t) * (1 + .035 * np.sin(n * th) * t); rr = np.sqrt((x / w) ** 2 + (z / .86) ** 2); d = np.abs(rr - R_) - e; orlo = y1 + den * (.5 + .5 * np.cos(n * th + 1.)) ** 1.5; return np.maximum(np.maximum(d, y - y0), orlo - y)
        a(g, c, k, **q)
    def mantello(c, lung=.05, y=1.475, sp=1., c_=None):
        for i in range(20): t = i / 20 * 2 * np.pi; C.piu(mosso(ell((np.sin(t) * .190 * w * sp, y - .012 - .035 * abs(np.sin(t)), np.cos(t) * .118 - .012), (.072 * sp, .062, .062)), .006, 50., i), c if i % 3 else (c_ or c), .03, ruv=.92, pelo=lung)
        due(lambda s: C.piu(mosso(ell((s * .232 * w, y - .062, -.008), (.080, .078, .092)), .006, 45.), c, .03, ruv=.92, pelo=lung))
    def denti(y=1.405, n=5, l=.060, z=.135, a_=.10):
        C.piu(catena([(np.sin(u) * .12 * w, y + .055 * abs(np.sin(u)) ** 1.3, z * np.cos(u) * .98 + .012) for u in np.linspace(-1.25, 1.25, 13)], [.0045] * 13), CUOIO2, .002)
        for i in range(n): u = (i - (n - 1) / 2) * a_ / .12 * 1.9 / n * 1.6; q = (np.sin(u) * .12 * w, y + .055 * abs(np.sin(u)) ** 1.3, z * np.cos(u) + .016); ll = l * (1.1 - .12 * abs(i - (n - 1) / 2)); C.piu(catena([q, (q[0] * 1.05, q[1] - ll * .55, q[2] + .014), (q[0] * 1.0, q[1] - ll, q[2] + .004)], [.0105, .0085, .0018], .004), DENTE, .002, ruv=.32)
    def tracolla(s, c=CUOIO, e=.012, l=.018): a(taglia(lambda P: vita(P) - e, lambda P: np.abs((P[..., 1] - 1.26) * .74 - s * P[..., 0] * .68) - l, lambda P: P[..., 1] - 1.47, lambda P: .98 - P[..., 1]), c, .003)
    def legacci(y0, y1, n): [C.piu(catena([(-.035 * (1 if i % 2 else -1), y0 - i * (y0 - y1) / n, .118 + pancia), (.035 * (1 if i % 2 else -1), y0 - (i + 1) * (y0 - y1) / n, .118 + pancia)], [.0035, .0035]), CORDA, .002) for i in range(n)]
    if nome in ('sasso', 'tor1', 'tor2'):
        p1, p2 = {'sasso': ('#b3a28a', '#8f7d66'), 'tor1': ('#c9bfae', '#a89b88'), 'tor2': ('#b9ab95', '#94866f')}[nome]
        gonna(1.03, .66, .150, .215, c2, 11, .07); gonna(1.02, .78, .156, .205, CUOIO, 9, .09); fascia(1.015, .030, .016, CUOIO2); C.piu(ell((0, 1.015, .135 + pancia), (.034, .030, .012)), '#a8834a', .003, ruv=.45); tracolla(1); tracolla(-1)
        mantello(p1, .058, c_=p2); denti(n=5 if nome != 'tor1' else 6)
        due(lambda s: a(ell((s * .135 * w, .94, .075), (.035, .045, .028)), CUOIO, .006))
    if nome == 'corno':
        gonna(1.02, .66, .160, .235, c2, 11, .05); due(lambda s: C.piu(mosso(ell((s * .215 * w, 1.455, -.012), (.090, .060, .088)), .006, 45.), '#4a3a2e', .03, ruv=.92, pelo=.045)); cu = '#57402f'
        a(taglia(lambda P: np.abs(vita(P) - .016) - .007, lambda P: np.abs(P[..., 0]) - (.120 + np.clip(1.20 - P[..., 1], 0, 1) * .16) * w / 1.2, lambda P: -P[..., 2] + .02, lambda P: P[..., 1] - 1.415), cu, .003, ruv=.55); gonna(1.03, .60, .172, .222, cu, 5, .02)
        due(lambda s: C.piu(catena([(s * .085 * w, 1.40, .128), (s * .105 * w, 1.50, .05), (s * .09 * w, 1.47, -.09), (-s * .05 * w, 1.25, -.145)], [.014] * 4, .01), CUOIO, .004, ruv=.5)); due(lambda s: C.piu(ell((s * .088 * w, 1.395, .142), (.014, .014, .007)), '#b08a4e', .002, ruv=.35))
        fascia(1.02, .028, .030, CUOIO2); C.piu(mosso(lama((-.035, 1.235, .190), (.045, 1.285, .188), .030, .013), .002, 120.), '#8b929c', .002, ruv=.24); C.piu(mosso(lama((.07, 1.08, .212), (.085, .99, .212), .020, .010), .002, 120.), '#6d7480', .002, ruv=.24); C.piu(mosso(lama((-.07, 1.08, .212), (-.085, .99, .212), .020, .010), .002, 120.), '#59606c', .002, ruv=.24)
    if nome == 'felce':
        gonna(1.06, .62, .150, .214, c1, 9, .08); verdi = ['#5f7a34', '#7c9743', '#48602a', '#8ba24c']
        for r_, (y, R_, n, l) in enumerate([(1.49, .115, 13, .105), (1.455, .165, 17, .105), (1.05, .155, 15, .15), (.93, .178, 17, .17), (.81, .198, 17, .17)]):
            for i in range(n): t = (i + .5 * (r_ % 2)) / n * 2 * np.pi; q = np.array([np.sin(t) * R_ * (1.12 if r_ < 2 else w), y, np.cos(t) * R_ * .78]); d = np.array([np.sin(t) * (.55 if r_ < 2 else .22), -1, np.cos(t) * (.45 if r_ < 2 else .2)]); d /= np.linalg.norm(d); C.piu(ell(q + d * l * .45, (.030, l * .55, .0075), rot(0, t, 0) @ rot(-(.5 if r_ < 2 else .2), 0, 0)), verdi[(i + r_) % 4], .002, ruv=.7)
        fascia(1.075, .016, .012, CUOIO); C.piu(ell((0, 1.44, .118), (.016, .016, .009)), '#c9a05a', .002, ruv=.4)
    if nome == 'lontra':
        gonna(1.03, .64, .152, .212, c1, 9, .05); C.piu(taglia(lambda P: np.abs(np.sqrt((P[..., 0] / w) ** 2 + (P[..., 2] / .86) ** 2) - (.150 + np.clip(1.03 - P[..., 1], 0, 1) * .16)) - .009, lambda P: np.abs(P[..., 0]) - .060, lambda P: -P[..., 2], lambda P: P[..., 1] - 1.03, lambda P: .58 - P[..., 1]), '#b9c6d4', .003, ruv=.85)
        fascia(1.02, .024, .014, CUOIO); tracolla(-1, CUOIO, .016)
        for i in range(15): t = i / 15 * 2 * np.pi; C.piu(ell((np.sin(t) * .165 * w, 1.475 - .025 * abs(np.sin(t)), np.cos(t) * .105 - .01), (.070, .050, .055)), '#47709f', .03, ruv=.9, pelo=.012)
        C.piu(mosso(ell((-.200 * w, 1.40, 0), (.095, .125, .105)), .004, 40.), '#47709f', .03, ruv=.9, pelo=.012)
        for s in (-1, 1):  # rete a tracolla
            for j in range(9): a(taglia(lambda P: np.abs(vita(P) - .030) - .0045, lambda P, j=j, s=s: np.abs((P[..., 1] - 1.22) + s * P[..., 0] * 1.0 - (j - 4) * .058) - .0048, lambda P: P[..., 1] - 1.45 - P[..., 0] * .3, lambda P: 1.02 - P[..., 1] + P[..., 0] * .5, lambda P: -.045 - P[..., 0], lambda P: -P[..., 2] - .02), CORDA, .001)
    if nome == 'ghianda':
        gonna(1.12, .44, .150, .262, c1, 13, .05, .016, ruv=.9, pelo=.018); fascia(1.07, .018, .014, CUOIO)
        for i in range(18): t = i / 18 * 2 * np.pi; C.piu(mosso(ell((np.sin(t) * .175 * w, 1.455 - .040 * abs(np.sin(t)), np.cos(t) * .115 - .01), (.072, .066, .060)), .006, 50., i), c2, .03, ruv=.92, pelo=.036)
    if nome == 'betulla':
        gonna(1.06, .05, .140, .300, c1, 15, .03, .014, pelo=.014); C.piu(taglia(lambda P: np.abs(np.sqrt((P[..., 0] / w) ** 2 + (P[..., 2] / .86) ** 2) - (.152 + np.clip(1.50 - P[..., 1], 0, 2) * .118)) - .012, lambda P: .052 + (1.5 - P[..., 1]) * .03 - np.where(P[..., 2] > 0, np.abs(P[..., 0]), 1.), lambda P: P[..., 1] - 1.45, lambda P: .07 - P[..., 1]), '#6a4f38', .02, ruv=.92, pelo=.020)
        for i in range(18): t = i / 18 * 2 * np.pi; C.piu(mosso(ell((np.sin(t) * .170, 1.47 - .035 * abs(np.sin(t)), np.cos(t) * .110 - .02), (.075, .065, .065)), .005, 45., i), '#7b5f46', .03, ruv=.92, pelo=.032)
        C.piu(ell((0, 1.455, -.115), (.115, .10, .070)), '#6a4f38', .03, ruv=.92, pelo=.018); C.piu(catena([(np.sin(u) * .150, 1.055 - .01 * np.cos(u), np.cos(u) * .135) for u in np.linspace(0, 6.283, 17)], [.008] * 17), CORDA, .002); C.piu(catena([(.03, 1.05, .140), (.045, .93, .165), (.040, .80, .180)], [.007, .007, .010]), CORDA, .002); legacci(1.38, 1.16, 4)
    if nome == 'brina':
        gonna(1.07, .04, .148, .280, c1, 13, .02, .014); C.piu(taglia(lambda P: np.abs(np.sqrt((P[..., 0] / w) ** 2 + (P[..., 2] / .86) ** 2) - (.150 + np.clip(1.07 - P[..., 1], 0, 2) * .135)) - .007, lambda P: np.abs(P[..., 0]) - .048 - (1.07 - P[..., 1]) * .03, lambda P: -P[..., 2], lambda P: P[..., 1] - 1.07, lambda P: .07 - P[..., 1]), '#e3e8f0', .003)
        fascia(1.08, .022, .014, '#8d96a8', ruv=.4); C.piu(ell((0, 1.08, .125), (.020, .020, .010)), '#9fd4f2', .002, ruv=.1)
        C.piu(taglia(lambda P: mosso(lambda Q: np.abs(np.sqrt((Q[..., 0] / (w * 1.12)) ** 2 + ((Q[..., 2] + .01) / .92) ** 2) - (.185 + np.clip(1.46 - Q[..., 1], 0, 2) * .150 * (1 + .05 * np.sin(11 * np.arctan2(Q[..., 0], Q[..., 2]))))) - .014, .004, 30.)(P), lambda P: .100 + (1.46 - P[..., 1]) * .11 - np.where(P[..., 2] > 0, np.abs(P[..., 0]), 1.), lambda P: P[..., 1] - 1.47, lambda P: .03 - P[..., 1]), '#dfe3ea', .02, ruv=.92, pelo=.034)
        mantello('#eceff4', .060, 1.475, 1.12, '#d3d9e4')
    return C

def braccio(nome, o):
    """un braccio (lato +x): spalla in (Sx, SH, 0), mano socchiusa pronta a impugnare"""
    w, mu, f = o['w'], o['m'], o.get('f', 0); Sx = .205 * w; B = Forma(); sk = o['pelle']; P = dict(pelle=1, ruv=.5)
    manica = {'betulla': '#5f4733', 'brina': '#31528a', 'tor1': '#3a5070', 'ghianda': '#b3621f', 'lontra': '#3a5f8c'}.get(nome)
    q = [(Sx + .008, SH - .03, 0), (Sx + .022, 1.30, -.004), (Sx + .030, EL, -.004), (Sx + .036, 1.08, .010), (Sx + .042, WR, .032)]; r = [.054 * mu, .050 * mu, .039 * mu, .042 * mu, .0265 * (.6 + .4 * mu)]
    B.piu(catena(q[:3], r[:3], .02), manica or sk, .02, **(dict(ruv=.88) if manica else P)); B.piu(ell((Sx + .012, SH - .035, -.002), (.060 * mu, .070, .062 * mu)), manica or sk, .02, **(dict(ruv=.88) if manica else P)); B.piu(catena(q[2:], r[2:], .02), manica if nome in ('betulla', 'brina', 'tor1') else sk, .015, **(dict(ruv=.88) if nome in ('betulla', 'brina', 'tor1') else P))
    hs = (.9 + .1 * mu) * (1 if not f else .9); hx, hy, hz = Sx + .046, WR - .060, .048; H = lambda x, y, z: (hx + x * hs, hy + y * hs, hz + z * hs)
    B.piu(ell(H(0, .008, 0), (.018 * hs, .042 * hs, .037 * hs)), sk, .012, **P); B.piu(cap(q[4], H(0, .03, -.002), .0255 * (.6 + .4 * mu), .022 * hs), sk, .012, **P)
    for i in range(4):  # dita piegate attorno a un'impugnatura lungo z
        z = .030 - i * .0195; l = [1, 1.08, 1.02, .85][i]; B.piu(catena([H(.006, -.028, z), H(.004, -.056 * l, z), H(-.018, -.070 * l, z), H(-.034, -.052 * l, z), H(-.033, -.034, z)], [.0105 * hs, .0098 * hs, .0094 * hs, .0088 * hs, .0078 * hs], .004), sk, .005, **P)
    B.piu(catena([H(-.006, .020, .032), H(-.022, -.002, .046), H(-.036, -.026, .038)], [.0125 * hs, .0112 * hs, .0090 * hs], .005), sk, .008, **P)
    if nome in ('sasso', 'corno', 'tor1', 'tor2', 'felce', 'lontra'):  # bracciali fasciati
        bra = lambda P_: catena(q[2:], [x + .007 for x in r[2:]], .02)(P_); B.piu(taglia(bra, lambda P_: np.abs(P_[..., 1] - 1.015) - .070), CUOIO if nome != 'felce' else '#5a4630', .003, ruv=.6)
        for j in range(4): B.piu(taglia(lambda P_: bra(P_) - .0045, lambda P_, j=j: np.abs(P_[..., 1] - (.962 + j * .035) + (P_[..., 0] - Sx) * .25) - .0055), CUOIO2, .001, ruv=.55)
    if nome in ('sasso', 'tor2'): B.piu(taglia(lambda P_: catena(q[:3], [x + .008 for x in r[:3]], .02)(P_), lambda P_: np.abs(P_[..., 1] - 1.335) - .012), CUOIO2, .002, ruv=.55)
    if nome in ('betulla', 'brina'): B.piu(taglia(lambda P_: np.abs(catena(q[2:], [x + .020 for x in r[2:]], .02)(P_)) - .008, lambda P_: P_[..., 1] - 1.13, lambda P_: WR + .01 - P_[..., 1]), '#6a4f38' if nome == 'betulla' else '#e6eaf1', .006, ruv=.9, pelo=.018)
    return B, (Sx, SH, 0), (Sx + .030, EL, -.004), H(-.016, -.040, .002)

def gamba(nome, o):
    w, mu, f = o['w'], o['m'], o.get('f', 0); x = .092 * (.6 + .4 * w); L = Forma(); m_ = .75 + .25 * mu; cal = {'sasso': '#3b2b20', 'corno': '#3a2d24', 'tor1': '#3d2c20', 'tor2': '#3a2b21', 'felce': o['pelle'], 'lontra': '#4a3626', 'ghianda': '#4d3524', 'brina': '#dfe4ee', 'betulla': '#4d3928'}[nome]; p = dict(pelle=1, ruv=.5) if cal == o['pelle'] else dict(ruv=.86)
    L.piu(catena([(x, HIP, 0), (x + .008, .72, .006), (x + .012, KNEE, .006), (x + .014, .36, -.012), (x + .016, .12, -.012)], [.088 * m_, .074 * m_, .052 * m_, .054 * m_, .036 * m_], .03), cal, .02, **p); L.piu(ell((x + .012, KNEE, .030), (.036 * m_, .040, .028)), cal, .02, **p)
    pel, st = {'sasso': '#b9a88e', 'corno': '#8d785f', 'tor1': '#c9bfae', 'tor2': '#a89a83', 'felce': '#9b8766', 'lontra': '#b3a086', 'ghianda': '#c4a47c', 'brina': '#eceff4', 'betulla': '#8a7258'}[nome], CUOIO
    B = lambda e: catena([(x + .014, .345, -.010), (x + .016, .12, -.010)], [.062 * m_ + e, .050 * m_ + e], .02); L.piu(taglia(B(0), lambda P: P[..., 1] - .36), st, .006, ruv=.75); L.piu(mosso(anello((x + .014, .365, -.008), .048 * m_, .024), .005, 60.), pel, .006, ruv=.92, pelo=.034)
    L.piu(ell((x + .018, .050, .045), (.046 * m_, .044, .112)), st, .02, ruv=.7); L.piu(ell((x + .018, .020, .045), (.049 * m_, .018, .118)), CUOIO2, .004, ruv=.8); L.piu(mosso(ell((x + .016, .135, .0), (.055 * m_, .035, .060)), .004, 60.), pel, .01, ruv=.92, pelo=.022)
    if nome == 'felce': L.piu(taglia(mosso(ell((x + .012, KNEE, .010), (.066 * m_, .075, .070 * m_)), .002, 60.), lambda P: np.abs(P[..., 1] - KNEE) - .050), '#5a4630', .004, ruv=.7); [L.piu(taglia(ell((x + .012, KNEE, .010), (.070 * m_, .080, .074 * m_)), lambda P, j=j: np.abs(P[..., 1] - KNEE - (j - 1) * .030 + (P[..., 0] - x) * .3) - .005), CUOIO2, .001) for j in range(3)]
    for j in range(4): L.piu(taglia(B(.007), lambda P, j=j: np.abs(P[..., 1] - (.20 + j * .038) + (P[..., 0] - x) * (.5 if j % 2 else -.5)) - .006), CORDA if j % 2 else CUOIO2, .001)
    return L, (x, HIP, 0), (x + .012, KNEE, .006)

def fai(nome):
    o = G[nome]; w = o['w']; parti, E, R = parti_testa(nome, o); C = corpo(nome, o); lungo = o.get('veste')
    X = .30 * w + .10 + (.10 if lungo else 0); parti['c'] = scolpisci(C, ((-X, .02 if lungo else .50, -.36 - .06 * bool(lungo)), (X, 1.60, .36)), .0085 if not lungo else .0105, 7500, (0, 0, 0), bassa=1300)
    B, s, e, mano = braccio(nome, o); bx = ((s[0] - .11 * o['m'] - .02, .74, -.12), (s[0] + .15 * o['m'] + .04, 1.56, .15)); gm = lambda c, r: ell(c, (r,) * 3)
    parti['b'] = scolpisci(B, bx, .0062, 1300, s, lambda P: e[1] - P[..., 1], gm(e, .037 * o['m']), None, bassa=280); parti['a'] = scolpisci(B, bx, .0048, 3200, e, lambda P: P[..., 1] - e[1], gm(e, .0365 * o['m']), None, bassa=520)
    L, h, k = gamba(nome, o); lx = ((h[0] - .13, 0, -.14), (h[0] + .15, 1.03, .20)); m_ = .75 + .25 * o['m']
    parti['g'] = scolpisci(L, lx, .0075, 800, h, lambda P: k[1] - P[..., 1], gm(k, .050 * m_), None, bassa=180); parti['s'] = scolpisci(L, lx, .0068, 2200, k, lambda P: P[..., 1] - k[1], gm(k, .0495 * m_), None, bassa=420)
    r = lambda a: [round(float(x), 4) for x in a]
    return dict(rig=dict(tipo='persona', h=o['h'], collo=[0, 1.470 if o.get('bimba') else 1.492 if o.get('f') else 1.512, .004], cardine=[0, .112, .012], occhi=r(E[1]), ro=round(R, 4), iride=o['occhi'], pelle=o['pelle'], spalla=r(s), gomito=r(np.array(e) - np.array(s)), mano=r(np.array(mano) - np.array(e)), anca=r(h), ginocchio=r(np.array(k) - np.array(h)), veste=int(bool(lungo)), bimba=int(bool(o.get('bimba')))), parti=parti)
LAVORI = {n: (lambda n=n: fai(n)) for n in G}
