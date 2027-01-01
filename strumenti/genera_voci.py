"""Genera voci/<id>.mp3 dal copione (js/dialoghi.js) con Kokoro-82M (licenza Apache 2.0).

  pip install kokoro-onnx soundfile      (serve anche ffmpeg con rubberband)
  python strumenti/genera_voci.py CARTELLA_MODELLO [--parte 0/4] [id ...]

CARTELLA_MODELLO contiene model.onnx e i file voce .bin presi da
https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX
Senza id rigenera tutto; con --parte i/n ne fa solo una fetta, per lavorare in parallelo.
"""
import json, pathlib, subprocess, sys, tempfile
import numpy as np, soundfile as sf, onnxruntime as ort
from kokoro_onnx import Kokoro

RADICE = pathlib.Path(__file__).resolve().parent.parent
# personaggio: (miscela di voci, velocita', intonazione, filtri ffmpeg extra)
VOCI = {
    "sasso":   ({"im_nicola": .85, "em_alex": .15}, 1.0, .96, ""),
    "betulla": ({"if_sara": 1}, .88, .83, "tremolo=f=5.5:d=0.12,"),
    "corno":   ({"im_nicola": .6, "bm_george": .4}, 1.02, .82, "bass=g=4,"),
    "felce":   ({"if_sara": .75, "ef_dora": .25}, .97, 1.08, ""),
    "lontra":  ({"if_sara": .7, "bf_emma": .3}, 1.1, .96, ""),
    "ghianda": ({"if_sara": .8, "ef_dora": .2}, 1.05, 1.32, ""),
    "brina":   ({"if_sara": .65, "ff_siwis": .35}, .92, .9, ""),
    "tor1":    ({"im_nicola": .7, "am_fenrir": .3}, 1.06, 1.08, ""),
    "tor2":    ({"im_nicola": .6, "am_onyx": .4}, 1.0, .9, ""),
}
VENTO = {"w1", "w2", "w3", "w4"}   # Brina portata dal vento: eco lunga e poche frequenze basse

def main():
    arg = sys.argv[1:]
    modello = pathlib.Path(arg.pop(0))
    i, n = 0, 1
    if "--parte" in arg:
        k = arg.index("--parte"); i, n = map(int, arg[k + 1].split("/")); del arg[k:k + 2]
    testo = (RADICE / "js/dialoghi.js").read_text("utf-8")
    copione = json.loads(testo[testo.index("= {") + 2:].strip().rstrip(";"))
    carica = lambda v: np.fromfile(modello / f"{v}.bin", np.float32).reshape(-1, 1, 256)
    stile = {p: sum(carica(v) * q for v, q in m[0].items()) for p, m in VOCI.items()}
    opz = ort.SessionOptions(); opz.intra_op_num_threads = 1 if n > 1 else 0
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp); np.savez(tmp / "v.npz", **stile)
        k = Kokoro.from_session(ort.InferenceSession(str(modello / "model.onnx"), opz), str(tmp / "v.npz"))
        for id_ in (arg or list(copione["battute"]))[i::n]:
            chi, frase = copione["battute"][id_]
            _, vel, tono, extra = VOCI[chi]
            if id_ in VENTO: extra += "highpass=f=260,aecho=0.8:0.6:180|340|560:0.35|0.25|0.15,"
            audio, sr = k.create(frase, voice=chi, speed=vel, lang="it")
            sf.write(tmp / "a.wav", audio, sr)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp / "a.wav"), "-af",
                f"rubberband=pitch={tono},{extra}loudnorm=I=-17:TP=-1.5,aresample=24000",
                "-ac", "1", "-b:a", "56k", str(RADICE / f"voci/{id_}.mp3")], check=True)
            print(id_, round(len(audio) / sr, 1), flush=True)

main()
