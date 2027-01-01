"""Impacchetta le figure 2.5D dei personaggi (PNG trasparenti) in un foglio per personaggio e scrive js/figure.js.

  pip install pillow numpy scipy
  python strumenti/figure.py CARTELLA      (file <nome>_<vista>.png; viste: f l s, f0 f1 l1 s1 a0 a1, g gl gs, t0-t3 pose del mezzo busto, ma me mo oc visi)

Accanto a ogni PNG ci puo' essere <nome>_<vista>.npy, la sua profondita' (Depth Anything V2): diventa rilievo e mappa di normali.
"""
import base64, io, json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import griddata
RADICE = pathlib.Path(__file__).resolve().parent.parent
# pari: viste portate alla stessa altezza del fronte; h: statura in metri; testa: centro del viso, viso: altezza dal mento all'attaccatura (frazioni della figura di fronte, dall'alto);
# busto: (centro del viso x, y, altezza del viso) in frazioni del ritratto; k: correzioni di scala; sella: quanto si abbassa in groppa
P = json.loads((RADICE / 'strumenti/figure.json').read_text())
ALTO = 700   # pixel della figura di fronte nel foglio

def leggi(p, colma=False, lima=0):  # lima: pixel tolti al bordo, dove resta il colore scuro dello sfondo
    a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32); al = np.clip((a[..., 3] - 24) / 200, 0, 1)
    if colma:  # cinture scure scambiate per sfondo: il busto e' pieno
        y, x = np.where(al > .3); y0, h, x0, w = y.min(), np.ptp(y), x.min(), np.ptp(x); z = al[y0 + int(h * .22):y0 + int(h * .62), x0 + int(w * .30):x0 + int(w * .70)]; z[:] = np.maximum(z, 1)
    if lima: al = nd.gaussian_filter(np.clip((nd.distance_transform_edt(al > .5) - lima) / 1.5 + .5, 0, 1), .6)
    lab, n = nd.label(al > .3)
    if n > 1: gr = nd.sum(al, lab, range(1, n + 1)); al = al * ((lab == 0) | np.isin(lab, 1 + np.flatnonzero(gr > gr.max() * .02)))
    pieno = nd.binary_erosion(al > .92, iterations=3) if lima else al > .92; i = nd.distance_transform_edt(~pieno, return_distances=False, return_indices=True); rgb = a[..., :3][tuple(i)]  # i bordi prendono il colore di dentro: niente alone grigio
    y, x = np.where(al > .3); return rgb, al, (x.min(), y.min(), x.max() + 1, y.max() + 1)

GX, GY = 26, 44  # griglia del rilievo
def rilievo(p, al, box, dim, h):  # -> z in metri sulla griglia, immagine delle normali (rg) e dell'ombra nelle pieghe (b)
    x0, y0, x1, y1 = box; m = al[y0:y1, x0:x1]; dentro = m > .5; w, a = dim; npy = p.with_suffix('.npy'); D = np.load(npy)[y0:y1, x0:x1] if npy.exists() else np.zeros_like(m)
    i = nd.distance_transform_edt(~nd.binary_erosion(dentro, iterations=3), return_distances=False, return_indices=True); D = D[tuple(i)]; lo, hi = np.percentile(D[dentro], [4, 97]); D = np.clip((D - lo) / max(hi - lo, 1e-4), -.15, 1.15)
    R = m.shape[0]; gonfio = np.sqrt(np.clip(nd.distance_transform_edt(dentro) / (R * .085), 0, 1)); gonfio = nd.gaussian_filter(gonfio, R * .006); mpx = h / R; z = (.55 * D + .45 * gonfio) * np.minimum(1, gonfio * 1.6) * .25 * (h / 1.8)
    zs = nd.gaussian_filter(z, 1.2); lum = nd.gaussian_filter(np.asarray(Image.open(p).convert('L'), np.float32)[y0:y1, x0:x1], .8); lum -= nd.gaussian_filter(lum, 7); fine = zs + lum / 255 * .010 * (h / 1.8)
    gy, gx = np.gradient(fine, mpx); n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); ao = np.clip(1 - (nd.gaussian_filter(z, R * .018) - z) / (.035 * h / 1.8), .35, 1)
    im = Image.fromarray(np.dstack([(n[..., 0] * .5 + .5) * 255, (n[..., 1] * .5 + .5) * 255, ao * 255]).astype('uint8')).resize((w, a), Image.LANCZOS); g = np.asarray(Image.fromarray(nd.gaussian_filter(z, 2).astype('float32')).resize((GX + 1, GY + 1), Image.BILINEAR)); return np.clip(np.round(g / .45 * 255), 0, 255).astype('uint8'), np.asarray(im)

def simile(a, b):  # similitudine che porta i punti a sui punti b: (scala, rotazione) complessa e spostamento
    a, b = np.array(a) @ [1, 1j], np.array(b) @ [1, 1j]; ma, mb = a.mean(), b.mean(); m = ((b - mb) * np.conj(a - ma)).sum() / (abs(a - ma) ** 2).sum(); return m, mb - m * ma
def sposta(im, m, t, dim):  # applica la similitudine a un'immagine
    i = 1 / m; j = -t * i; return im.transform(dim, Image.AFFINE, (i.real, -i.imag, j.real, i.imag, i.real, j.imag), Image.BICUBIC)
FERMI = [33, 133, 263, 362, 168, 6, 1, 4, 127, 356, 234, 454]  # angoli degli occhi, naso, tempie
BX, BY = 96, 112  # griglia del mezzo busto
OVALE = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
def volume(p, al, T3, collo, mpx, dim):  # il mezzo busto come solido: testa rotonda, viso dai punti 3D, corpo gonfio; z in metri
    h, w = al.shape; dentro = al > .5; d = nd.distance_transform_edt(dentro) * mpx; tondo = lambda r: np.sqrt(np.clip(1 - (1 - np.minimum(d / r, 1)) ** 2, 0, 1)); yo = int(T3[[33, 263], 1].mean()); riga = np.flatnonzero(dentro[yo]); rt = np.clip((riga.max() - riga.min()) / 2 * mpx, .07, .125)
    npy = p.with_suffix('.npy'); D = np.load(npy) if npy.exists() else np.zeros_like(al); i = nd.distance_transform_edt(~nd.binary_erosion(dentro, iterations=4), return_distances=False, return_indices=True); D = D[tuple(i)]; lo, hi = np.percentile(D[dentro], [3, 98]); D = np.clip((D - lo) / max(hi - lo, 1e-4), -.1, 1.1)
    Y = np.arange(h)[:, None] / h; te = 1 - np.clip((Y - collo + .02) / .10, 0, 1); te = te * te * (3 - 2 * te); testa = rt * tondo(rt) * .95; corpo = .10 * tondo(.13) + .15 * D * tondo(.04); ov = T3[OVALE]; M = Image.new('L', (w, h)); ImageDraw.Draw(M).polygon([tuple(q[:2]) for q in ov], fill=255); fh = np.linalg.norm(T3[10, :2] - T3[152, :2]); M = nd.gaussian_filter(nd.binary_erosion(np.asarray(M) > 0, iterations=int(fh * .05)).astype(np.float32), fh * .045)
    gy, gx = np.mgrid[0:h:2, 0:w:2]; f = griddata(T3[:468, :2], -T3[:468, 2] * mpx, (gx, gy), 'linear'); f = np.where(np.isnan(f), 0, f); f = nd.zoom(nd.gaussian_filter(f, fh * .008), 2, order=1)[:h, :w]; rif = -ov[:, 2].mean() * mpx; base = testa[np.clip(ov[:, 1].astype(int), 0, h - 1), np.clip(ov[:, 0].astype(int), 0, w - 1)].mean(); viso = base + (f - rif) * 1.05; testa = testa * (1 - M) + viso * M; z = np.maximum(testa * te + corpo * (1 - te), 0) * np.minimum(1, d / .012)
    zs = nd.gaussian_filter(z, fh * .010); lum = nd.gaussian_filter(np.asarray(Image.open(p).convert('L'), np.float32), 1); lum -= nd.gaussian_filter(lum, 8); gy, gx = np.gradient(zs + lum / 255 * .0045, mpx); n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); ao = np.clip(1 - (nd.gaussian_filter(z, fh * .10) - z) / .05, .45, 1)
    im = Image.fromarray(np.dstack([(n[..., 0] * .5 + .5) * 255, (n[..., 1] * .5 + .5) * 255, ao * 255]).astype('uint8')).resize(dim, Image.LANCZOS); g = np.asarray(Image.fromarray(zs.astype('float32')).resize((BX + 1, BY + 1), Image.BILINEAR)); return np.clip(np.round(g / .5 * 65535), 0, 65535).astype('<u2'), np.asarray(im)
def busto(nome, o, cart, viso_m, testa_m):
    """foglio del mezzo busto: quattro pose (riposo, spiega, cuore, mani aperte) e quattro visi (A, E, O, occhi chiusi)"""
    pu = lambda v: np.array(json.loads((cart / f'{nome}_{v}.json').read_text()))[:, :2]; T0 = pu('t0'); T3 = np.array(json.loads((cart / f'{nome}_t0.json').read_text())); rgb, al, b = leggi(cart / f'{nome}_t0.png', lima=3); h0, w0 = al.shape; z = 640 / w0; w, h = 640, round(h0 * z); fh = np.linalg.norm(T0[10] - T0[152])
    im0 = Image.fromarray(np.dstack([rgb, al * 255]).astype('uint8')); pose = [im0]
    for v in ('t1', 't2', 't3'):
        f = cart / f'{nome}_{v}.png'
        if f.exists() and f.with_suffix('.json').exists(): r_, a_, _ = leggi(f, lima=3); m, t = simile(pu(v)[FERMI], T0[FERMI]); pose.append(sposta(Image.fromarray(np.dstack([r_, a_ * 255]).astype('uint8')), m, t, (w0, h0))); print('  ', nome, v, 'scala', round(abs(m), 3), 'scarto', round(float(np.abs(pu(v)[1] - T0[1]).max()), 1))
        else: pose.append(im0)
    c = (T0[10] + T0[152]) / 2; lato = fh * 1.5; x0, y0 = c - lato / 2; base = np.asarray(im0.convert('RGB').crop((round(x0), round(y0), round(x0 + lato), round(y0 + lato))).resize((320, 320), Image.LANCZOS)).astype(float); pezze = []
    for v in ('ma', 'me', 'mo', 'oc'):
        f = cart / f'{nome}_{v}.png'
        if not f.exists(): pezze.append(Image.fromarray(base.astype('uint8'))); continue
        q = Image.open(f).convert('RGB'); k = lato / q.width; m, t = simile(pu(v)[FERMI] * k, T0[FERMI] - [x0, y0]) if f.with_suffix('.json').exists() else (1, 0); q = np.asarray(sposta(q.resize((round(lato),) * 2, Image.LANCZOS), m, t, (round(lato),) * 2).resize((320, 320), Image.LANCZOS)).astype(float)
        zona = (slice(70, 250), slice(90, 230)); q = (q - q[zona].mean((0, 1))) * np.clip(base[zona].std((0, 1)) / (q[zona].std((0, 1)) + 1e-3), .85, 1.15) + base[zona].mean((0, 1)); pezze.append(Image.fromarray(np.clip(q, 0, 255).astype('uint8')))
    L, A = w * 2, h * 2 + 320; foglio = np.zeros((A, L, 4), np.uint8); norm = np.full((A, L, 3), (128, 128, 255), np.uint8); kb = viso_m / (fh * z) * o.get('busto_k', 1); zg = None
    for i, im in enumerate(pose):
        q = np.asarray(im.resize((w, h), Image.LANCZOS)); x, y = i % 2 * w, i // 2 * h; foglio[y:y + h, x:x + w] = q; f = cart / f'{nome}_t{i}.png'; f = f if f.exists() else cart / f'{nome}_t0.png'; aa = np.asarray(Image.open(f).convert('RGBA'))[..., 3] / 255.; g, nn = volume(cart / f'{nome}_t0.png' if i == 0 else f, aa.astype(np.float32), T3, float((T0[152][1] + fh * .12) / h0), kb * z, (w, h)); norm[y:y + h, x:x + w] = nn; zg = g if i == 0 else zg
    for i, q in enumerate(pezze): foglio[h * 2:, i * 320:i * 320 + 320, :3] = np.asarray(q); foglio[h * 2:, i * 320:i * 320 + 320, 3] = 255
    pieno = foglio[..., 3] > 8; i = nd.distance_transform_edt(~pieno, return_distances=False, return_indices=True); vic = nd.distance_transform_edt(~pieno) < 10; foglio[..., :3] = np.where(vic[..., None], foglio[..., :3][tuple(i)], 60); im, nr = io.BytesIO(), io.BytesIO(); Image.fromarray(foglio).save(im, 'WEBP', quality=88, method=5, exact=True); Image.fromarray(norm).save(nr, 'WEBP', quality=78, method=5)
    fr = lambda x, y, *d: [round(float(x / w0), 4), round(float(y / h0), 4)] + [round(float(e), 4) for e in d]; occhio = lambda e, i, su, giu: fr(*((T0[e] + T0[i]) / 2), abs(T0[e][0] - T0[i][0]) * .66 / w0, max(abs(T0[su][1] - T0[giu][1]) * 1.5, abs(T0[e][0] - T0[i][0]) * .40) / h0); bo = (T0[0] + T0[17]) / 2; so = [T0[[70, 63, 105, 66, 107]].mean(0), T0[[336, 296, 334, 293, 300]].mean(0)]
    P = dict(faccia=fr(x0, y0, lato / w0, lato / h0), bocca=fr(*bo, abs(T0[61][0] - T0[291][0]) * .62 / w0, fh * .125 / h0), occhi=[occhio(33, 133, 159, 145), occhio(263, 362, 386, 374)], sopr=[fr(*so[0]), fr(*so[1]), round(float(abs(T0[70][0] - T0[107][0]) * .5 / w0), 4)], collo=round(float((T0[152][1] + fh * .12) / h0), 4), verso=1 if T0[1][0] >= (T0[234][0] + T0[454][0]) / 2 else -1, centro=round(float(c[0] / w0), 4)); d64 = lambda x: 'data:image/webp;base64,' + base64.b64encode(x.getvalue()).decode(); print('  ', nome, 'busto', L, A, (im.tell() + nr.tell()) // 1024, 'kB')
    return dict(L=L, A=A, w=w, h=h, f=320, k=round(kb, 7), y=round(testa_m - (h - c[1] * z) * kb, 4), z=base64.b64encode(zg.tobytes()).decode(), P=P, img=d64(im), nor=d64(nr))

def main(cart):
    F = {}; tot = 0
    for nome, o in P.items():
        cart_f = {v: p for p in cart.glob(nome + '_*.png') if (v := p.stem.split('_', 1)[1])[0] != 't' and v not in ('ma', 'me', 'mo', 'oc')}
        if 'f' not in cart_f: continue
        rgb, al, b = leggi(cart_f['f']); hf = (b[3] - b[1]); vj = cart / f'{nome}_f.json'
        if vj.exists(): q = json.loads(vj.read_text()); o['testa'] = ((q[10][1] + q[152][1]) / 2 - b[1]) / hf; o['viso'] = float(np.hypot(q[10][0] - q[152][0], q[10][1] - q[152][1])) / hf
        z = ALTO / hf; k0 = o['h'] / ALTO; pezzi = {}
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
        if (cart / f'{nome}_t0.json').exists(): F[nome]['bu'] = busto(nome, o, cart, o['viso'] * o['h'], F[nome]['testa'])
    (RADICE / 'js/figure.js').write_text('// Figure 2.5D dei personaggi, generate da strumenti/figure.py: non modificare a mano.\nwindow.FIGURE = ' + json.dumps(F, separators=(',', ':')) + ';\n'); print('totale', tot // 1024, 'kB')
if __name__ == '__main__': main(pathlib.Path(sys.argv[1]))
