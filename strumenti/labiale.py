"""Ricava il movimento della bocca dalle registrazioni: voci/<id>.mp3 + testo -> js/labiale.js.

  pip install faster-whisper numpy        (serve anche ffmpeg)
  python strumenti/labiale.py [id ...]     (senza id rifa' tutte le battute)

Una lettera ogni 40 ms: '-' bocca chiusa, a, e, i, o, u vocali, c consonante (labbra appena aperte).
"""
import difflib, json, pathlib, re, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
RADICE = pathlib.Path(__file__).resolve().parent.parent; PASSO = .04
s = (RADICE / 'js/dialoghi.js').read_text(); COP = json.loads(s[s.index('COPIONE =') + 9:].strip().rstrip(';'))
pul = lambda w: re.sub(r"[^a-zàèéìòù]", '', w.lower())

def bocche(w):  # lettere -> (forma, durata relativa)
    o = []
    for l in w:
        l = {'à': 'a', 'è': 'e', 'é': 'e', 'ì': 'i', 'ò': 'o', 'ù': 'u'}.get(l, l)
        if l == 'h': continue
        if l in 'aeiou': o.append((l, 1.7 if l in 'aeo' else 1.2))
        else: o.append(('-' if l in 'mbp' else 'c', .8))
    return o
def traccia(m, id_, testo):
    f = RADICE / f'voci/{id_}.mp3'; x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout, np.float32); n = int(len(x) / 16000 / PASSO) + 1; seg, _ = m.transcribe(x, language='it', word_timestamps=True, beam_size=3, condition_on_previous_text=False); udite = [(pul(w.word), w.start, w.end) for g in seg for w in g.words if pul(w.word)]
    vere = [p for p in (pul(w) for w in re.findall(r"[\w’']+", testo)) if p]; tempi = [None] * len(vere)
    for a, i0, i1, j0, j1 in difflib.SequenceMatcher(None, vere, [u[0] for u in udite], autojunk=False).get_opcodes():
        if i1 == i0 or j1 == j0: continue
        t0, t1 = udite[j0][1], udite[j1 - 1][2]
        if a == 'equal':
            for k in range(i1 - i0): tempi[i0 + k] = udite[j0 + k][1:]
        else:
            L = [len(w) for w in vere[i0:i1]]; c = np.cumsum([0] + L) / sum(L)
            for k in range(i1 - i0): tempi[i0 + k] = (t0 + (t1 - t0) * c[k], t0 + (t1 - t0) * c[k + 1])
    persi = sum(t is None for t in tempi); i = 0  # le parole non riconosciute riempiono lo spazio tra le vicine
    while i < len(tempi):
        if tempi[i]: i += 1; continue
        j = i
        while j < len(tempi) and not tempi[j]: j += 1
        a, b = (tempi[i - 1][1] if i else .1), (tempi[j][0] if j < len(tempi) else n * PASSO - .2); b = max(b, a + .05); c = np.cumsum([0] + [len(w) for w in vere[i:j]]) / sum(len(w) for w in vere[i:j])
        for k in range(i, j): tempi[k] = (a + (b - a) * c[k - i], a + (b - a) * c[k - i + 1])
        i = j
    o = ['-'] * n
    for w, t in zip(vere, tempi):
        if not t: continue
        b = bocche(w); tot = sum(d for _, d in b) or 1; q = t[0]
        for l, d in b:
            e = q + (t[1] - t[0]) * d / tot
            for i in range(int(round(q / PASSO)), max(int(round(q / PASSO)) + 1, int(round(e / PASSO)))):
                if i < n: o[i] = l
            q = e
    en = np.array([np.sqrt((x[int(i * PASSO * 16000):int((i + 1) * PASSO * 16000)] ** 2).mean() + 1e-12) for i in range(n)]); so = np.percentile(en, 95) * .07; return ''.join('-' if en[i] < so else o[i] for i in range(n)), persi
if __name__ == '__main__':
    F = RADICE / 'js/labiale.js'; T = json.loads(F.read_text().split('=', 1)[1].strip().rstrip(';')) if F.exists() else {}; m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=1)
    for k in sys.argv[1:] or COP['battute']:
        T[k], persi = traccia(m, k, COP['battute'][k][1]); print(k, len(T[k]), 'parole senza tempo' if persi else '', persi or '', T[k][:70], flush=True)
        F.write_text('// Movimento della bocca battuta per battuta, generato da strumenti/labiale.py: una lettera ogni 40 ms.\nwindow.LABIALE = ' + json.dumps(T, separators=(',', ':')) + ';\n')
