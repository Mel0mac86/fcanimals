"""Impacchetta le figure 2.5D dei personaggi (PNG trasparenti) in un foglio per personaggio e scrive js/figure.js.

  pip install pillow numpy scipy
  python strumenti/figure.py CARTELLA      (file <nome>_<vista>.png; viste: f l s, f0 f1 l1 s1 a0 a1, g gl gs, b p)

Accanto a ogni PNG ci puo' essere <nome>_<vista>.npy, la sua profondita' (Depth Anything V2): diventa rilievo e mappa di normali.
"""
import base64, io, json, pathlib, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
RADICE = pathlib.Path(__file__).resolve().parent.parent
# pari: viste portate alla stessa altezza del fronte; h: statura in metri; testa: centro del viso, viso: altezza dal mento all'attaccatura (frazioni della figura di fronte, dall'alto);
# busto: (centro del viso x, y, altezza del viso) in frazioni del ritratto; k: correzioni di scala; sella: quanto si abbassa in groppa
P = json.loads((RADICE / 'strumenti/figure.json').read_text())
ALTO = 700   # pixel della figura di fronte nel foglio

def leggi(p, colma=False):
    a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32); al = np.clip((a[..., 3] - 24) / 200, 0, 1)
    if colma:  # cinture scure scambiate per sfondo: il busto e' pieno
        y, x = np.where(al > .3); y0, h, x0, w = y.min(), np.ptp(y), x.min(), np.ptp(x); z = al[y0 + int(h * .22):y0 + int(h * .62), x0 + int(w * .30):x0 + int(w * .70)]; z[:] = np.maximum(z, 1)
    lab, n = nd.label(al > .3)
    if n > 1: gr = nd.sum(al, lab, range(1, n + 1)); al = al * ((lab == 0) | np.isin(lab, 1 + np.flatnonzero(gr > gr.max() * .02)))
    pieno = al > .92; i = nd.distance_transform_edt(~pieno, return_distances=False, return_indices=True); rgb = a[..., :3][tuple(i)]  # i bordi prendono il colore di dentro: niente alone grigio
    y, x = np.where(al > .3); return rgb, al, (x.min(), y.min(), x.max() + 1, y.max() + 1)

GX, GY = 26, 44  # griglia del rilievo
def rilievo(p, al, box, dim, h):  # -> z in metri sulla griglia, immagine delle normali (rg) e dell'ombra nelle pieghe (b)
    x0, y0, x1, y1 = box; m = al[y0:y1, x0:x1]; dentro = m > .5; w, a = dim; npy = p.with_suffix('.npy'); D = np.load(npy)[y0:y1, x0:x1] if npy.exists() else np.zeros_like(m)
    i = nd.distance_transform_edt(~nd.binary_erosion(dentro, iterations=3), return_distances=False, return_indices=True); D = D[tuple(i)]; lo, hi = np.percentile(D[dentro], [4, 97]); D = np.clip((D - lo) / max(hi - lo, 1e-4), -.15, 1.15)
    R = m.shape[0]; gonfio = np.sqrt(np.clip(nd.distance_transform_edt(dentro) / (R * .085), 0, 1)); gonfio = nd.gaussian_filter(gonfio, R * .006); mpx = h / R; z = (.55 * D + .45 * gonfio) * np.minimum(1, gonfio * 1.6) * .25 * (h / 1.8)
    zs = nd.gaussian_filter(z, 1.2); lum = nd.gaussian_filter(np.asarray(Image.open(p).convert('L'), np.float32)[y0:y1, x0:x1], .8); lum -= nd.gaussian_filter(lum, 7); fine = zs + lum / 255 * .010 * (h / 1.8)
    gy, gx = np.gradient(fine, mpx); n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); ao = np.clip(1 - (nd.gaussian_filter(z, R * .018) - z) / (.035 * h / 1.8), .35, 1)
    im = Image.fromarray(np.dstack([(n[..., 0] * .5 + .5) * 255, (n[..., 1] * .5 + .5) * 255, ao * 255]).astype('uint8')).resize((w, a), Image.LANCZOS); g = np.asarray(Image.fromarray(nd.gaussian_filter(z, 2).astype('float32')).resize((GX + 1, GY + 1), Image.BILINEAR)); return np.clip(np.round(g / .45 * 255), 0, 255).astype('uint8'), np.asarray(im)

def main(cart):
    F = {}; tot = 0
    for nome, o in P.items():
        cart_f = {p.stem.split('_', 1)[1]: p for p in cart.glob(nome + '_*.png')}
        if 'f' not in cart_f: continue
        rgb, al, b = leggi(cart_f['f']); hf = (b[3] - b[1]); z = ALTO / hf; k0 = o['h'] / ALTO; pezzi = {}
        for v, p in cart_f.items():
            rgb, al, b = leggi(p, v == 's' and 's' in o.get('pari', [])); m = 3; x0, y0, x1, y1 = max(0, b[0] - m), max(0, b[1] - m), min(al.shape[1], b[2] + m), min(al.shape[0], b[3] + m); im = Image.fromarray(np.dstack([rgb, al * 255]).astype('uint8')[y0:y1, x0:x1]); zz = 1 if v in 'bp' else ALTO / (b[3] - b[1]) if v in o.get('pari', []) else z; w, h = round((x1 - x0) * zz), round((y1 - y0) * zz); premi = im.resize((w, h), Image.LANCZOS); k = k0 * o.get('k', {}).get(v, 1); q = dict(k=round(k, 7), y=0)
            if v in 'bp':
                cx, cy, hv = o['busto']; H, W = al.shape; kb = o['viso'] * o['h'] / (hv * H); q['k'] = round(kb, 7); q['c'] = round(cx * W - x0, 1); q['y'] = round((1 - o['testa']) * o['h'] - (y1 - cy * H) * kb, 4)
            else:
                piedi = al[max(0, b[3] - int(hf * .10)):b[3]].sum(0) if v[0] != 'g' else al.sum(0); c = (np.arange(len(piedi)) * piedi).sum() / piedi.sum(); c = .5 * c + .5 * (np.arange(al.shape[1]) * al.sum(0)).sum() / al.sum(); c += o.get('cx', {}).get(v, 0) * al.shape[1]; q['c'] = round((c - x0) * zz, 1); q['y'] = -3 * k
                if v[0] == 'g': q['y'] = round(-o['sella_y'].get(v, .3) * o['h'], 4)
            q['z'], nor = rilievo(p, al, (x0, y0, x1, y1), (w, h), h * q['k']); q['z'] = base64.b64encode(q['z'].tobytes()).decode(); pezzi[v] = (premi, q, nor)
        # a scaffali, dal piu' alto
        ordine = sorted(pezzi, key=lambda v: -pezzi[v][0].height); area = sum((pezzi[v][0].width + 8) * (pezzi[v][0].height + 8) for v in ordine); L = 2048 if area > 1000 * 1900 else 2048; x = y = riga = 0
        for v in ordine:
            im, q, _ = pezzi[v]
            if x + im.width + 8 > L: x, y, riga = 0, y + riga, 0
            q['r'] = [x + 4, y + 4, im.width, im.height]; x += im.width + 8; riga = max(riga, im.height + 8)
        A = -(-(y + riga) // 64) * 64; foglio = np.zeros((A, L, 4), np.uint8); norm = np.full((A, L, 3), (128, 128, 255), np.uint8)
        for v in ordine: im, q, nn = pezzi[v]; x, y = q['r'][:2]; foglio[y:y + im.height, x:x + im.width] = np.asarray(im); norm[y:y + im.height, x:x + im.width] = nn
        pieno = foglio[..., 3] > 8; i = nd.distance_transform_edt(~pieno, return_distances=False, return_indices=True); vic = nd.distance_transform_edt(~pieno) < 10; col = foglio[..., :3][tuple(i)]; foglio[..., :3] = np.where(vic[..., None], col, 60); buf = io.BytesIO(); Image.fromarray(foglio).save(buf, 'WEBP', quality=86, method=5, exact=True); bn = io.BytesIO(); Image.fromarray(norm).save(bn, 'WEBP', quality=80, method=5); tot += buf.tell() + bn.tell()
        F[nome] = dict(h=o['h'], testa=round((1 - o['testa']) * o['h'], 4), L=L, A=A, q={v: pezzi[v][1] for v in ordine}, img='data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode(), nor='data:image/webp;base64,' + base64.b64encode(bn.getvalue()).decode()); print(nome, L, A, buf.tell() // 1024, 'kB', ordine)
    (RADICE / 'js/figure.js').write_text('// Figure 2.5D dei personaggi, generate da strumenti/figure.py: non modificare a mano.\nwindow.FIGURE = ' + json.dumps(F, separators=(',', ':')) + ';\n'); print('totale', tot // 1024, 'kB')
if __name__ == '__main__': main(pathlib.Path(sys.argv[1]))
