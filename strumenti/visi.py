"""Dal mezzo busto <nome>_t0.png (con i punti di volti.py) ricava i visi della recitazione, deformando il volto stesso:
<nome>_ma (A), _me (E), _mo (O), _oc (occhi chiusi).

  python strumenti/visi.py CARTELLA [nome ...]
"""
import json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from scipy.interpolate import RBFInterpolator
N = 512
SU, GIU = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308], [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308]  # bordo interno delle labbra
ESU, EGIU = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291], [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291]
MENTO = [152, 148, 176, 149, 150, 377, 400, 378, 379, 175, 199, 200, 18, 83, 313, 201, 421]
OCCHI = [([33, 246, 161, 160, 159, 158, 157, 173, 133], [33, 7, 163, 144, 145, 153, 154, 155, 133], [130, 247, 30, 29, 27, 28, 56, 190, 243]), ([263, 466, 388, 387, 386, 385, 384, 398, 362], [263, 249, 390, 373, 374, 380, 381, 382, 362], [359, 467, 260, 259, 257, 258, 286, 414, 463])]
BORDO = np.array([(x, y) for x in np.linspace(0, N, 7) for y in np.linspace(0, N, 7) if x in (0, N) or y in (0, N)], float)

def piega(im, src, dst):  # ogni punto src finisce in dst
    s, d = np.vstack([src, BORDO]), np.vstack([dst, BORDO]); d = d + np.random.default_rng(1).normal(0, .01, d.shape); g = np.linspace(0, N, 65); G = np.stack(np.meshgrid(g, g), -1).reshape(-1, 2); f = RBFInterpolator(d, s - d, kernel='linear', neighbors=60, smoothing=.5)(G).reshape(65, 65, 2); Y, X = np.mgrid[0:N, 0:N].astype(float); q = [nd.map_coordinates(f[..., i], [Y / N * 64, X / N * 64], order=1) for i in (0, 1)]
    return np.stack([nd.map_coordinates(im[..., c], [Y + q[1], X + q[0]], order=1, mode='nearest') for c in range(3)], -1)
def maschera(poli, sf):
    m = Image.new('L', (N * 2, N * 2)); ImageDraw.Draw(m).polygon([tuple(p * 2) for p in poli], fill=255); return np.asarray(m.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(sf))).astype(float)[..., None] / 255
def bocca(im, P, fh, apre, larga, mento, denti):
    c = (P[13] + P[14]) / 2; u = np.linspace(-1, 1, 11); arco = (1 - np.abs(u) ** 2.2)[:, None]; fisso = [i for i in range(468) if i not in set(SU + GIU + ESU + EGIU + MENTO)]; A, B = [P[fisso]], [P[fisso]]; alto = P[SU].copy(); basso = P[GIU].copy(); m_ = (alto + basso) / 2
    for idx, seg, ext in ((SU, -.22, 1), (GIU, .78, 1), (ESU, -.16, 1), (EGIU, .74, 1)):
        q = P[idx].copy(); base = m_ if idx in (SU, GIU) else q; t = base.copy() if idx in (SU, GIU) else q.copy(); t[:, 0] = c[0] + (t[:, 0] - c[0]) * larga; t[:, 1] += seg * apre * fh * arco[:, 0]; A.append(q); B.append(t)
        if idx is SU: sopra = t
        if idx is GIU: sotto = t
    q = P[MENTO]; A.append(q); B.append(q + [0, mento * fh]); o = piega(im, np.vstack(A), np.vstack(B)); poli = np.vstack([sopra, sotto[::-1]]); M = maschera(poli, 1.3); Y, X = np.mgrid[0:N, 0:N].astype(float); ys = np.interp(X[0], sopra[:, 0], sopra[:, 1]); yg = np.interp(X[0], sotto[:, 0], sotto[:, 1]); alt = np.maximum(yg - ys, 1); v = np.clip((Y - ys) / alt, 0, 1); lar = np.clip(np.abs(X - c[0]) / max((sopra[-1, 0] - sopra[0, 0]) / 2, 1), 0, 1)
    dentro = np.stack([52 - 30 * v, 17 - 9 * v, 15 - 8 * v], -1); lingua = np.exp(-((v - .88) / .22) ** 2 - (lar / .6) ** 2)[..., None] * min(1, apre / .07); dentro = dentro * (1 - lingua * .8) + np.array([120, 52, 48]) * lingua * .8
    h = denti * fh; td = np.clip((h - (Y - ys)) / 2.5, 0, 1) * np.clip((Y - ys) / 2, 0, 1) * (1 - lar ** 3); riga = 1 - .16 * (np.abs(((X - c[0]) / (fh * .030)) % 1 - .5) > .44); den = np.stack([196 * riga, 182 * riga, 158 * riga], -1) * (1 - .55 * lar[..., None] ** 1.5); luce = np.clip(im[int(c[1]) - 60:int(c[1]) + 60, int(c[0]) - 60:int(c[0]) + 60].mean() / 120, .55, 1.1); dentro = dentro * (1 - td[..., None]) + den * luce * td[..., None]
    return o * (1 - M) + dentro * M
def chiusi(im, P, fh):
    mossi = set(sum((a + c for a, _, c in OCCHI), [])); tolti = mossi | set(range(468, 478)); fisso = [i for i in range(468) if i not in tolti]; A, B = [P[fisso]], [P[fisso]]; righe = []
    for su, giu, piega_ in OCCHI: t = P[su] + (P[giu] - P[su]) * .90; A += [P[su], P[piega_]]; B += [t, P[piega_] + (P[giu] - P[su]) * .42]; righe.append(t)
    o = piega(im, np.vstack(A), np.vstack(B)); m = Image.new('L', (N, N)); d = ImageDraw.Draw(m)
    for t in righe: d.line([tuple(p) for p in t], fill=190, width=max(2, int(fh * .012)))
    m = np.asarray(m.filter(ImageFilter.GaussianBlur(1.1))).astype(float)[..., None] / 255; return o * (1 - m) + np.array([26, 18, 16]) * m
if __name__ == '__main__':
    cart = pathlib.Path(sys.argv[1])
    for f in sorted(cart.glob('*_t0.json')):
        n = f.stem[:-3]
        if sys.argv[2:] and n not in sys.argv[2:]: continue
        T = np.array(json.loads(f.read_text()))[:, :2]; im = Image.open(f.with_suffix('.png')).convert('RGB'); fh = np.linalg.norm(T[10] - T[152]); c = (T[10] + T[152]) / 2; l = fh * 1.5; o = c - l / 2; k = N / l; q = np.asarray(im.crop((round(o[0]), round(o[1]), round(o[0] + l), round(o[1] + l))).resize((N, N), Image.LANCZOS)).astype(float); P = (T - o) * k; h = fh * k
        for v, r in (('ma', bocca(q, P, h, .105, .98, .060, .028)), ('me', bocca(q, P, h, .060, 1.14, .022, .034)), ('mo', bocca(q, P, h, .080, .74, .040, .0)), ('oc', chiusi(q, P, h))): Image.fromarray(np.clip(r, 0, 255).astype('uint8')).save(cart / f'{n}_{v}.png'); (cart / f'{n}_{v}.json').unlink(missing_ok=True)
        print(n, round(fh), 'px di viso', flush=True)
