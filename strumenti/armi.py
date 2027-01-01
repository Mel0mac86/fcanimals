"""Le armi della tavola e le mani in prima persona. Impugnatura nell'origine, asta lungo y."""
from sdf import *
rng = np.random.default_rng(3)
LEGNO, LEGNO2, CUOIO, CORDA, SELCE, OSSO = '#7a5233', '#5b3b25', '#4b2d1c', '#b08a58', '#79818c', '#eadcbc'
W, Cu, Co = dict(ruv=.68), dict(ruv=.58), dict(ruv=.88)

def fasce(F_, prof, y0, y1, n, sp, c, incl=.3, e=.0035, **q):  # strisce avvolte attorno a un profilo
    for i in range(n): y = y0 + (y1 - y0) * (i + .5) / n; F_.piu(taglia(lambda P: prof(P) - e, lambda P, y=y: np.abs(P[..., 1] - y + P[..., 0] * incl) - sp), c, .001, **q)
def uno(F_, box, vox, tri, bassa, **rig): return dict(rig=dict(tipo='arma', **rig), parti=dict(x=scolpisci(F_, box, vox, tri, scala=.05, bassa=bassa)))

def clava():
    A = Forma(); m = mosso(catena([(0, -.17, 0), (.004, .10, 0), (0, .46, 0)], [.0215, .0185, .0235], .02), .0012, 60.); A.piu(m, LEGNO, **W); A.piu(ell((0, -.18, 0), (.029, .020, .029)), LEGNO2, .01, **W)
    sasso = ell((0, .535, 0), (.118, .142, .106)); piani = [rng.normal(size=3) for _ in range(26)]
    def testa(P):
        d = mosso(sasso, .0035, 34.)(P)
        for n in piani: n = (n / np.linalg.norm(n)).astype(F); r = float(np.sqrt((n[0] * .118) ** 2 + (n[1] * .142) ** 2 + (n[2] * .106) ** 2)); d = np.maximum(d, (P - v(0, .535, 0)) @ n - r * .935)
        return d
    A.piu(testa, '#8f8c88', .003, ruv=.72); cr = lambda P: np.abs(nota(P, 17., 4.)) * .05 + .0008
    A.meno(lambda P: np.maximum(cr(P) - .0030, -testa(P) - .006), .002)
    for s in (-1, 1): A.piu(taglia(lambda P: testa(P) - .0055, lambda P, s=s: np.abs(P[..., 0] * .72 + s * (P[..., 1] - .50) * .69) - .0125, lambda P: P[..., 1] - .60), CUOIO, .001, **Cu)
    A.piu(taglia(lambda P: ell((0, .405, 0), (.040, .045, .040))(P), lambda P: np.abs(P[..., 1] - .405) - .034), CUOIO, .006, **Cu); fasce(A, m, .30, .385, 5, .0060, CORDA, **Co); fasce(A, m, -.14, .12, 13, .0085, CUOIO, **Cu)
    return uno(A, ((-.15, -.22, -.14), (.15, .70, .14)), .0048, 5200, 900)

def profilo_arco(t):  # t da -1 a 1: forma ricurva, punte indietro e poi avanti
    a = abs(t); return np.array([0, t * .56, -.15 * np.cos(min(1, a * 1.12) * np.pi / 2) ** 1.0 - (.0 if a < .84 else (a - .84) * .34)])
def arco():
    A = Forma(); n = 26; P_ = [profilo_arco(-1 + 2 * i / n) for i in range(n + 1)]; R = [.0070 + .0105 * (1 - abs(-1 + 2 * i / n)) ** .75 for i in range(n + 1)]; m = catena(P_, R, .004); A.piu(m, '#8a5a35', **W)
    imp = lambda P: cap((0, -.065, -.150), (0, .065, -.150), .0205)(P); A.piu(imp, CUOIO, .004, **Cu); fasce(A, imp, -.06, .06, 9, .0050, '#6a4128', .25, .002, **Cu)
    for s in (-1, 1):
        for y in (.20, .30, .44, .52): q = profilo_arco(s * y / .56); A.piu(cap((0, q[1] - .016, q[2]), (0, q[1] + .016, q[2]), .0150 - .006 * y), CORDA if y > .4 else '#8f2f22', .001, **Co)
    o = uno(A, ((-.035, -.60, -.24), (.035, .60, .05)), .0042, 3600, 700); o['rig'].update(punta=[round(float(x), 4) for x in profilo_arco(.95)], presa=[0, 0, -.15]); return o

def asta(A, y0, y1, r): m = mosso(cap((0, y0, 0), (0, y1, 0), r, r * .92), .0011, 42.); A.piu(m, LEGNO, **W); return m
def punta_selce(A, y, h, l, s, k=.0015):
    g = lama((0, y, 0), (0, y + h, 0), l, s); A.piu(lambda P: g(P) + .0016 * np.abs(nota(P, 70., 2.)) + .0012 * nota(P, 150.), SELCE, k, ruv=.24)
    def scheggia(P, N, C, M, L): on = M[:, 0] < .3; C[on] *= (.72 + .45 * (nota(P[on], 46., 1.) > .1))[:, None]; return C, M, L
    A.tinta(scheggia)
def lancia():
    A = Forma(); m = asta(A, -.95, .93, .0165); punta_selce(A, .87, .33, .046, .0135); A.piu(cap((0, .84, 0), (0, .945, 0), .0235, .019), CUOIO, .004, **Cu); fasce(A, lambda P: cap((0, .83, 0), (0, .955, 0), .0235, .019)(P), .84, .945, 7, .0048, CORDA, .35, .003, **Co); fasce(A, m, -.13, .13, 12, .0078, CUOIO, **Cu)
    for s, l, x in ((1, .15, .030), (-1, .12, -.026), (1, .10, .016)): A.piu(lama((x * .7, .835, .012), (x * 2.2, .835 - l, .016), .0150, .0022), '#d9d2c6' if s > 0 else '#8f2f22', .001, **Co)
    return uno(A, ((-.085, -.98, -.035), (.085, 1.22, .035)), .0050, 3200, 620)
def freccia():
    A = Forma(); A.piu(cap((0, -.40, 0), (0, .36, 0), .0052), LEGNO, **W); punta_selce(A, .345, .095, .0165, .0058); A.piu(cap((0, .325, 0), (0, .362, 0), .0078), CORDA, .002, **Co)
    for i in range(3): t = i * 2.094; d = (np.sin(t), np.cos(t)); A.piu(scatola((d[0] * .016, -.325, d[1] * .016), (.0135, .052, .0013), .001, rot(0, t - np.pi / 2, 0)), ['#e6e0d5', '#e6e0d5', '#a8321f'][i], .0005, **Co)
    return uno(A, ((-.036, -.42, -.036), (.036, .46, .036)), .0026, 1100, 220)
def torcia():
    A = Forma(); m = mosso(catena([(0, -.20, 0), (.004, .05, .003), (0, .32, 0)], [.0175, .0165, .0215], .02), .0016, 50.); A.piu(m, LEGNO2, **W); te = mosso(ell((0, .385, 0), (.050, .092, .050)), .004, 70.); A.piu(te, '#2a211d', .006, ruv=.95)
    for s in (-1, 1): [A.piu(taglia(lambda P: te(P) - .004, lambda P, j=j, s=s: np.abs(P[..., 1] - .385 - (j - 2) * .034 + s * P[..., 0] * .7) - .0060), '#57402f' if s > 0 else '#1b1513', .001, ruv=.9) for j in range(5)]
    fasce(A, m, .245, .315, 5, .0056, CORDA, **Co); fasce(A, m, -.10, .10, 9, .0085, CUOIO, **Cu); return uno(A, ((-.075, -.23, -.075), (.075, .50, .075)), .0040, 3200, 620)
def bastone():
    A = Forma(); q = [(0, -.95, 0), (.006, -.5, .004), (-.005, 0, 0), (.006, .40, -.004), (0, .60, 0)]; m = mosso(catena(q, [.0155, .0175, .0185, .0195, .0240], .03), .0035, 26.); A.piu(m, LEGNO, **W); fasce(A, m, -.12, .12, 10, .0085, CUOIO, **Cu); fasce(A, m, .50, .575, 6, .0052, CORDA, **Co)
    for i in range(4):  # rami attorcigliati che stringono l'ambra
        C = []
        for j in range(12): u = j / 11; t = i * np.pi / 2 + u * 2.3; R = .018 + .046 * np.sin(min(1, u * 1.12) * np.pi) ** .8; C.append((np.sin(t) * R, .575 + u * .235, np.cos(t) * R))
        A.piu(catena(C, [.0125 * (1 - .62 * k / 11) for k in range(12)], .004), LEGNO2, .006, **W)
    A.piu(cap((.024, .52, 0), (.056, .40, .012), .003, .002), CORDA, .001, **Co); A.piu(ell((.058, .375, .012), (.007, .028, .007)), OSSO, .001, ruv=.35); G = Forma(); pi = [rng.normal(size=3) for _ in range(18)]
    def gemma(P):
        d = ell((0, .690, 0), (.048, .078, .046))(P)
        for n in pi: n = (n / np.linalg.norm(n)).astype(F); r = float(np.sqrt((n[0] * .048) ** 2 + (n[1] * .078) ** 2 + (n[2] * .046) ** 2)); d = np.maximum(d, (P - v(0, .690, 0)) @ n - r * .93)
        return d
    G.piu(gemma, '#ff9a1f', ruv=.1); o = uno(A, ((-.09, -.99, -.09), (.09, .84, .09)), .0050, 4200, 800, ambra=[0, .69, 0]); o['parti']['g'] = scolpisci(G, ((-.06, .60, -.06), (.06, .78, .06)), .0045, 500, scala=.04, ao=0, bassa=120); return o
def flauto():
    A = Forma(); m = catena([(0, -.17, 0), (0, -.05, 0), (.002, .08, 0), (0, .17, 0)], [.0165, .0135, .0140, .0175], .02); A.piu(m, OSSO, ruv=.34)
    for s in (-1, 1): [A.piu(ell((x, s * .182, z), (.0165, .0155, .0150)), '#dccba6', .008, ruv=.4) for x, z in ((.010, .004), (-.010, -.002))]
    [A.meno(ell((0, y, .0155), (.0052, .0052, .009)), .0015) for y in (-.095, -.06, -.025, .01, .045, .10)]; fasce(A, m, -.140, -.120, 2, .0042, '#8f2f22', .1, .0022, **Co); fasce(A, m, .128, .150, 2, .0042, '#8f2f22', .1, .0022, **Co)
    def buchi(P, N, C, M, L): on = (P[:, 2] > .0060) & (m(P) < -.0016); C[on] = colore('#2c1d14'); return C, M, L
    A.tinta(buchi); return uno(A, ((-.04, -.21, -.035), (.04, .21, .035)), .0026, 2200, 420)
def rete():
    A = Forma()  # rete raccolta, appesa al pugno
    for s in (-1, 1):
        for i in range(8): t0 = i / 8 * 2 * np.pi; C = [(np.sin(t0 + s * u * 2.6) * R, .02 - u * .36, np.cos(t0 + s * u * 2.6) * R * .8) for u in np.linspace(0, 1, 15) for R in [.016 + .085 * np.sin(min(1, u * 1.05) * np.pi * .86) ** .9]]; A.piu(catena(C, [.0046] * 15), CORDA, .002, **Co)
    A.piu(catena([(np.sin(t) * .018, .035, np.cos(t) * .018) for t in np.linspace(0, 6.3, 9)], [.0075] * 9), '#8b6a40', .002, **Co); [A.piu(ell((np.sin(i * 1.05) * .050, -.335 - .01 * (i % 2), np.cos(i * 1.05) * .042), (.014, .017, .014)), '#8f8c88', .002, ruv=.7) for i in range(6)]
    o = uno(A, ((-.13, -.38, -.11), (.13, .06, .11)), .0042, 4200, 900); T = Forma()  # rete aperta: cupola di raggio 1, si adagia sulla preda
    punto = lambda a, b: (np.sin(a) * np.sin(b) * (1 + .03 * np.sin(5 * a)), np.cos(b) * 1.0, np.cos(a) * np.sin(b) * (1 + .03 * np.cos(4 * a)))
    for s in (-1, 1):
        for i in range(12): T.piu(catena([punto(i * np.pi / 6 + s * b * .85, b) for b in np.linspace(.05, 1.75, 15)], [.017] * 15), CORDA, .004, **Co)
    T.piu(catena([punto(a, 1.75) for a in np.linspace(0, 6.2832, 31)], [.024] * 31), '#8b6a40', .006, **Co); [T.piu(ell(punto(i * np.pi / 6, 1.80), (.06, .06, .06)), '#8f8c88', .01, ruv=.7) for i in range(12)]
    o['parti']['t'] = scolpisci(T, ((-1.15, -.35, -1.15), (1.15, 1.05, 1.15)), .0155, 7000, scala=.06, bassa=2200); return o

def mano(pugno=False):
    """mano destra di Sasso vista da dietro; impugna un'asta lungo y nell'origine, avambraccio verso chi guarda"""
    H = Forma(); sk = '#b27a55'; P = dict(pelle=1, ruv=.5); g = .0 if not pugno else .010
    H.piu(ell((.040, .002, .020), (.022, .046, .036)), sk, **P); H.piu(ell((.030, .034, .034), (.020, .024, .024)), sk, .012, **P); H.piu(ell((.030, -.028, .034), (.019, .024, .024)), sk, .012, **P)
    for i in range(4):
        y = .0335 - i * .0215; l = [1, 1.06, 1.0, .88][i]; r = [.0108, .0112, .0106, .0094][i]; C = [(.046, y, -.006), (.040 * l, y - .001, -.042 * l), (.004, y - .002, -.050 * l + g), (-.027 * l + g, y - .002, -.032 + g), (-.026 + g, y - .002, -.002)]
        H.piu(catena(C, [r * 1.1, r * 1.05, r, r * .95, r * .85], .004), sk, .004, **P); H.piu(ell(C[1], (r * 1.18, r * 1.05, r * 1.18)), sk, .005, **P); H.piu(ell((.0435, y, -.008), (r * 1.2, r * .95, r * 1.1)), sk, .006, **P)
    T_ = [(.030, .042, .042), (.006, .060, .040), (-.018, .058, .026), (-.032, .050, .008)]; H.piu(catena(T_, [.0145, .0130, .0118, .0098], .005), sk, .008, **P); H.piu(ell((-.0345, .0555, .004), (.0052, .0072, .0085), rot(0, .3, .4)), '#c99a7c', .001, ruv=.3)
    b = [(.046, -.002, .052), (.062, -.016, .100), (.092, -.060, .210), (.128, -.120, .360), (.160, -.175, .500)]; av = catena(b, [.0270, .0285, .0430, .0520, .0500], .02); H.piu(av, sk, .014, **P); d = np.array(b[3]) - np.array(b[1]); d = (d / np.linalg.norm(d)).astype(F); lungo = lambda P_: (P_ - v(*b[1])) @ d
    H.piu(taglia(lambda P_: av(P_) - .0070, lambda P_: np.abs(lungo(P_) - .125) - .085), '#5b3a26', .002, **Cu)
    for s in (-1, 1): [H.piu(taglia(lambda P_: av(P_) - .0110, lambda P_, j=j, s=s: np.abs(lungo(P_) - .055 - j * .035 + s * (P_[..., 0] - .09 - lungo(P_) * .22) * .55) - .0052), '#33201500'[:7] if s < 0 else CORDA, .001, **Cu) for j in range(5)]
    fa = lambda P_: np.minimum(ell((.040, .002, .020), (.0255, .050, .040))(P_), cap((.046, -.002, .052), (.060, -.014, .092), .0300)(P_)); [H.piu(taglia(fa, lambda P_, z=z: np.abs(P_[..., 2] - z + P_[..., 1] * .5) - .0068), '#6a4630', .001, **Cu) for z in (.030, .046, .062, .078)]
    for i in range(12): t = i / 12 * 2 * np.pi; q = np.array(b[1]) + np.array(d) * .245; H.piu(mosso(ell(q + np.array([np.cos(t) * .050, np.sin(t) * .050, 0]), (.026, .026, .038)), .004, 60.), '#b3a28a', .015, ruv=.92, pelo=.030)
    return H
def mani():
    bx = ((-.055, -.24, -.075), (.225, .08, .50)); return dict(rig=dict(tipo='arma'), parti=dict(x=scolpisci(mano(), bx, .0031, 7000, scala=.03, ao=.5, bassa=1500), p=scolpisci(mano(True), bx, .0031, 7000, scala=.03, ao=.5, bassa=1500)))
LAVORI = dict(clava=clava, arco=arco, lancia=lancia, freccia=freccia, torcia=torcia, bastone=bastone, flauto=flauto, rete=rete, mani=mani)
