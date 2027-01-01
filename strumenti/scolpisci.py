"""Scolpisce personaggi, animali e armi secondo la tavola di riferimento e scrive js/modelli.js.

  pip install numpy scikit-image fast-simplification
  python strumenti/scolpisci.py [nome ...]      (senza nomi rifa' tutto; le parti gia' fatte restano in strumenti/.sculture)
"""
import base64, json, pathlib, pickle, sys, time
from multiprocessing import Pool
import numpy as np
RADICE = pathlib.Path(__file__).resolve().parent.parent; sys.path.insert(0, str(RADICE / 'strumenti'))
import persone, bestie, armi
CASSA = RADICE / 'strumenti/.sculture'
TUTTI = {**persone.LAVORI, **bestie.LAVORI, **armi.LAVORI}

def uno(nome):
    t = time.time(); r = TUTTI[nome](); CASSA.mkdir(exist_ok=True); pickle.dump(r, open(CASSA / f'{nome}.pkl', 'wb'))
    return nome, round(time.time() - t, 1), sum(len(m[0]['t']) for m in r['parti'].values())

def impacca():
    B, testa = bytearray(), {}
    def metti(a): i = len(B); B.extend(a.tobytes()); B.extend(b'\0' * (-len(B) % 4)); return i
    for nome in TUTTI:
        f = CASSA / f'{nome}.pkl'
        if not f.exists(): continue
        r = pickle.load(open(f, 'rb')); q = dict(r['rig']); q['parti'] = {}
        for k, liv in r['parti'].items():
            o = []
            for m in liv:
                lo, hi = m['p'].min(0), m['p'].max(0); s = np.maximum(hi - lo, 1e-5); d = dict(n=len(m['p']), t=len(m['t']), lo=[round(float(x), 5) for x in lo], s=[round(float(x), 5) for x in s])
                d['o'] = [metti(np.round((m['p'] - lo) / s * 65535).astype('<u2')), metti(np.round(m['n'] * 127).astype('i1')), metti(np.round(m['c'] * 255).astype('u1')), metti(np.stack([np.round(m['m'][:, 0] * 255), np.round(m['m'][:, 1] * 255), np.clip(np.round(m['l'] * 1000), 0, 255)], -1).astype('u1')), metti(m['t'].astype('<u2'))]
                assert len(m['p']) < 65536; o.append(d)
            q['parti'][k] = o
        testa[nome] = q
    (RADICE / 'js/modelli.js').write_text("// Sculture generate da strumenti/scolpisci.py: non modificare a mano.\nwindow.MODELLI = { testa: " + json.dumps(testa, separators=(',', ':')) + ",\ndati: '" + base64.b64encode(bytes(B)).decode() + "' };\n"); return len(B)

if __name__ == '__main__':
    chi = sys.argv[1:] or list(TUTTI)
    with Pool(4) as p:
        for r in p.imap_unordered(uno, chi): print(*r, flush=True)
    print('byte', impacca())
