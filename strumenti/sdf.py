"""Piccolo scultore: forme continue (campi di distanza) fuse tra loro, trasformate in maglie con colore, materia e pelo."""
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

F = np.float32
def v(*a): return np.array(a, F)
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def rot(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    return (np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])).astype(F)

# ---------- forme
def ell(c, r, R=None):
    c, r = v(*c), v(*r)
    def f(P):
        q = P - c
        if R is not None: q = q @ R
        a = np.sqrt(((q / r) ** 2).sum(-1)); b = np.sqrt(((q / (r * r)) ** 2).sum(-1)); return a * (a - 1) / np.maximum(b, 1e-6)
    return f
def cap(a, b, ra, rb=None):
    a, b = v(*a), v(*b); rb = ra if rb is None else rb; ab = b - a; l2 = float(ab @ ab) + 1e-12
    def f(P):
        q = P - a; t = np.clip((q @ ab) / l2, 0, 1); return np.sqrt(((q - t[..., None] * ab) ** 2).sum(-1)) - (ra + (rb - ra) * t)
    return f
def catena(pts, rad, k=0):
    fs = [cap(pts[i], pts[i + 1], rad[i], rad[i + 1]) for i in range(len(pts) - 1)]
    def f(P):
        d = fs[0](P)
        for g in fs[1:]: d = smin(d, g(P), k)
        return d
    return f
def anello(c, R, r, sx=1., sz=1., Ro=None):  # toro attorno a y
    c = v(*c)
    def f(P):
        q = P - c
        if Ro is not None: q = q @ Ro
        return np.sqrt((np.sqrt((q[..., 0] / sx) ** 2 + (q[..., 2] / sz) ** 2) - R) ** 2 + q[..., 1] ** 2) - r
    return f
def scatola(c, b, r=.005, R=None):
    c, b = v(*c), v(*b)
    def f(P):
        q = P - c
        if R is not None: q = q @ R
        q = np.abs(q) - b + r; return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - r
    return f
def lama(a, b, larg, spess, piega=0):  # foglia/scheggia piatta da a (base) a b (punta)
    a, b = v(*a), v(*b); d = b - a; L = float(np.sqrt(d @ d)); d /= L; up = v(0, 0, 1) if abs(d[2]) < .9 else v(1, 0, 0); s = np.cross(d, up); s /= np.linalg.norm(s); n = np.cross(s, d)
    def f(P):
        q = P - a; t = (q @ d) / L; w = larg * np.clip(np.sin(np.clip(t, 0, 1) ** .7 * np.pi * .97 + .08), .02, 1); x = q @ s; z = q @ n - piega * np.clip(t, 0, 1) ** 2
        e = np.sqrt((x / np.maximum(w, 1e-4)) ** 2 + (z / spess) ** 2); return np.maximum((e - 1) * np.minimum(w, spess), np.maximum(-t, t - 1) * L)
    return f
def nota(P, f=1., s=0.):  # rumore morbido tra -1 e 1
    x, y, z = P[..., 0] * f + s, P[..., 1] * f + s * 1.7, P[..., 2] * f - s
    return (np.sin(x * 1.7 + np.sin(y * 2.3 + z) * 1.1) * np.cos(y * 1.9 + np.sin(z * 1.7 + x)) + np.sin(z * 2.1 + np.sin(x * 1.3 - y * 1.1) * 1.3) * .8) / 1.8
def mosso(g, amp, f, s=0.): return lambda P: g(P) + amp * nota(P, f, s)
def taglia(g, *piani):  # g limitata dove tutte le condizioni sono <= 0
    def f(P):
        d = g(P)
        for p in piani: d = np.maximum(d, p(P))
        return d
    return f
def colore(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], F) / 255

class Forma:
    """Lista ordinata di aggiunte e sottrazioni; ogni aggiunta porta colore, ruvidita', pelle, lunghezza del pelo."""
    def __init__(s): s.op = []; s.tinte = []
    def piu(s, f, col, k=.02, ruv=0., pelle=0., pelo=0., sf=.006): s.op.append((1, f, k, colore(col), ruv, pelle, pelo, sf)); return s
    def meno(s, f, k=.01): s.op.append((-1, f, k)); return s
    def tinta(s, f): s.tinte.append(f); return s
    def d(s, P):
        D = None
        for o in s.op:
            if o[0] > 0: q = o[1](P); D = q if D is None else smin(D, q, o[2])
            else: D = -smin(-D, o[1](P), o[2])
        return D
    def attributi(s, P, N):
        A = [o for o in s.op if o[0] > 0]; Q = np.stack([o[1](P) for o in A], -1); sf = np.array([o[7] for o in A], F); W = np.exp(-(Q - Q.min(-1, keepdims=True)) / sf); W /= W.sum(-1, keepdims=True)
        C = W @ np.stack([o[3] for o in A]); m = Q.argmin(-1); M = np.stack([np.array([o[4] for o in A], F)[m], np.array([o[5] for o in A], F)[m]], -1); L = W @ np.array([o[6] for o in A], F)
        for t in s.tinte: C, M, L = t(P, N, C, M, L)
        return C, M, L

def grad(f, P, e=.0015):
    G = np.stack([f(P + v(*(e if i == j else 0 for j in range(3)))) - f(P - v(*(e if i == j else 0 for j in range(3)))) for i in range(3)], -1); return G / np.maximum(np.linalg.norm(G, axis=-1, keepdims=True), 1e-9)

def scolpisci(F0, box, vox, tri, perno=(0, 0, 0), regione=None, giunto=None, interno='#3a1512', scala=.1, ao=.6, bassa=None):
    """Maglia di F0 dentro box; regione taglia la forma (le pareti del taglio prendono il colore 'interno'), giunto e' una forma che chiude il giunto."""
    lo, hi = v(*box[0]), v(*box[1]); n = np.ceil((hi - lo) / vox).astype(int) + 1
    ax = [lo[i] + np.arange(n[i], dtype=F) * F(vox) for i in range(3)]; V = np.empty(n, F)
    def tot(P):
        d = F0.d(P)
        if regione is not None: d = np.maximum(d, regione(P))
        if giunto is not None: d = np.minimum(d, giunto(P))
        return d
    Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij')
    for i in range(0, n[0], 8):
        x = ax[0][i:i + 8]; P = np.empty((len(x),) + Y.shape + (3,), F); P[..., 0] = x[:, None, None]; P[..., 1] = Y; P[..., 2] = Z; V[i:i + 8] = tot(P)
    for a in range(3): V[(slice(None),) * a + ([0, -1],)] = np.maximum(V[(slice(None),) * a + ([0, -1],)], vox * .5)
    P, T, _, _ = marching_cubes(V, 0., spacing=(vox,) * 3); P = P.astype(F) + lo; T = T[:, ::-1].astype(np.int32); R = []
    for meta in (tri, bassa or max(120, tri // 5)):
        p, t = (P, T) if len(T) <= meta else fast_simplification.simplify(P, T, target_count=int(meta), agg=3); p = p.astype(F); t = t.astype(np.int32)
        a, b, c = p[t[:, 0]], p[t[:, 1]], p[t[:, 2]]; nf = np.cross(b - a, c - a); gt = grad(tot, (a + b + c) / 3)
        if (nf * gt).sum() < 0: t = t[:, ::-1]
        N = grad(F0.d, p); tg = np.zeros(len(p), bool)
        if regione is not None: tg = (regione(p) > F0.d(p) + .0006) & (F0.d(p) < -.0018); N[tg] = grad(tot, p[tg]) if tg.any() else N[tg]
        C, M, L = F0.attributi(p, N)
        if regione is not None and tg.any():
            L[tg] = 0; dn = tg & (F0.d(p) < -.003) & (np.abs(p[:, 0]) < .034)
            if interno: C[dn] = colore(interno); M[dn] = 0
        o = sum(np.clip(h - F0.d(p + N * h), 0, h) / h for h in (scala * .12, scala * .4, scala)) / 3; C = C * (1 - ao * np.clip(o * 1.25, 0, 1))[:, None]
        R.append(dict(p=p - v(*perno), n=N, t=t, c=np.clip(C, 0, 1), m=M, l=L))
    return R
