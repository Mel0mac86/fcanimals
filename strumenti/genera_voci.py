"""Genera voci/<id>.mp3 dal copione (js/dialoghi.js) con Qwen3-TTS (licenza Apache 2.0).

Le voci non imitano persone reali: nascono da una descrizione a parole.

  pip install qwen-tts soundfile        (serve anche ffmpeg)
  python strumenti/genera_voci.py crea  MODELLO_VOICEDESIGN CARTELLA_CAMPIONI [personaggio ...]
  python strumenti/genera_voci.py recita MODELLO_BASE       CARTELLA_CAMPIONI [id ...]

Il primo passo inventa un campione per personaggio, il secondo lo usa per recitare tutte le battute
con la stessa voce. Modelli: Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign e Qwen/Qwen3-TTS-12Hz-1.7B-Base.
"""
import json, pathlib, subprocess, sys, tempfile, time
import soundfile as sf, torch
from qwen_tts import Qwen3TTSModel

RADICE = pathlib.Path(__file__).resolve().parent.parent
# personaggio: (descrizione della voce, frase campione)
VOCI = {
    "sasso": ("Male voice. Gender: male. Age: 32 years old. Pitch: low-medium warm male baritone. Texture: slightly rough, close to the microphone, clear. Calm, sincere, a little tired. Natural, realistic, conversational Italian film actor.",
              "Ho camminato tutta la notte, e adesso le gambe non mi reggono più. Però sono qui. Dimmi che cosa devo fare, e lo farò."),
    "betulla": ("Female voice. Gender: female. Age: 75 years old, elderly. Pitch: low, deep female voice. Texture: weathered, slightly hoarse and breathy. Slow pace, calm, wise grandmother with gentle irony. Natural, realistic, conversational Italian film actress.",
                "Vieni, siediti qui vicino a me. Alla mia età si parla piano, perché le parole buone sono poche, e non bisogna sprecarle."),
    "corno": ("Male voice. Gender: male. Age: 55 years old. Pitch: very low, deep bass-baritone male voice. Texture: husky, warm, thick chest resonance. Personality: grumpy but good-hearted and funny. Natural, realistic, conversational Italian film actor.",
              "Questo manico è storto. L'avrà fatto un cinghiale, con gli occhi chiusi. Lascialo qui, che domani te lo sistemo io, con calma."),
    "felce": ("Native Italian woman, about twenty-five, soft calm low-volume voice, attentive and gentle, a hint of smile, natural film acting, standard Italian accent.",
              "Senti come respira il bosco, stamattina? Se resti fermo, e non hai fretta, prima o poi è lui che viene da te."),
    "lontra": ("Female voice. Gender: female. Age: 35 years old. Pitch: medium female voice. Texture: slightly raspy. Quick, dry, sarcastic and brave. Natural, realistic, conversational Italian film actress.",
               "Ah, benissimo, sei arrivato proprio adesso che ho finito. No, no, non ti scusare. La prossima volta però porta almeno da mangiare."),
    "ghianda": ("Native Italian little girl, about eight years old, clear childish voice, curious and lively, spontaneous, natural acting, standard Italian accent.",
                "Ho trovato una pietra che sembra un pesce! La vuoi vedere? Però poi me la devi ridare, perché è la mia preferita."),
    "brina": ("Female voice. Gender: female. Age: 45 years old. Pitch: low, dark contralto female voice. Slow, controlled, quiet and intense, proud, with pain held underneath, never shouting. Natural, realistic Italian film actress.",
              "Non ho bisogno della tua pietà. Ho seppellito troppa gente sotto la neve, per avere ancora paura di uno come te."),
    "tor1": ("Native Italian man, about twenty-five, tense tenor voice, alert, out of breath from the cold, natural film acting, standard Italian accent.",
             "Hai sentito anche tu? Laggiù, dietro gli alberi. C'è qualcosa che si muove, te lo dico io, non me lo sono sognato."),
    "tor2": ("Native Italian man, about forty, gruff low gravelly voice, weary guard, natural film acting, standard Italian accent.",
             "È tutta la notte che sto qui in piedi, e non si vede niente. Solo neve, e ancora neve. Passami un po' di quella zuppa."),
}
# battute gridate o portate dal vento: solo un filo di riverbero naturale, nessuna alterazione del timbro
EFFETTI = {**dict.fromkeys(["w1", "w2", "w3", "w4"], "aecho=0.9:0.5:210|390:0.16|0.09,")}

def copione():
    t = (RADICE / "js/dialoghi.js").read_text("utf-8"); return json.loads(t[t.index("= {") + 2:].strip().rstrip(";"))["battute"]

def main():
    fase, modello, campioni, *scelti = sys.argv[1:]
    campioni = pathlib.Path(campioni); campioni.mkdir(parents=True, exist_ok=True)
    gpu = torch.cuda.is_available()
    m = Qwen3TTSModel.from_pretrained(modello, device_map="cuda:0" if gpu else "cpu", dtype=torch.bfloat16)
    if fase == "crea":
        for chi in scelti or VOCI:
            desc, frase = VOCI[chi]; t = time.time()
            w, sr = m.generate_voice_design(text=frase, language="Italian", instruct=desc)
            sf.write(campioni / f"{chi}.wav", w[0], sr); print(chi, round(len(w[0]) / sr, 1), "s di voce in", round(time.time() - t), "s", flush=True)
        return
    B = copione(); ids = scelti or list(B)
    for chi in dict.fromkeys(B[i][0] for i in ids):
        timbro = m.create_voice_clone_prompt(ref_audio=str(campioni / f"{chi}.wav"), ref_text=VOCI[chi][1])
        for id_ in [i for i in ids if B[i][0] == chi]:
            t = time.time(); w, sr = m.generate_voice_clone(text=B[id_][1], language="Italian", voice_clone_prompt=timbro)
            with tempfile.NamedTemporaryFile(suffix=".wav") as f:
                sf.write(f.name, w[0], sr)
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f.name, "-af",
                    f"silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.12,areverse,highpass=f=55,{EFFETTI.get(id_, '')}loudnorm=I=-18:TP=-1.5:LRA=11,aresample=44100",
                    "-ac", "1", "-b:a", "128k", str(RADICE / f"voci/{id_}.mp3")], check=True)
            print(id_, round(len(w[0]) / sr, 1), "s in", round(time.time() - t), "s", flush=True)

main()
