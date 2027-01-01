# Tramontana

Gioco d'azione 3D in prima persona, in italiano, che gira nel browser. Su un'isola mediterranea abitata da animali,
Zolfo, un istrice, usa i propri aculei come munizioni per riaprire le tre sorgenti che la Contessa Lampria ha messo sotto chiave.

Nome, storia, personaggi, mappa, grafica e musica sono originali.

## Giocare

Apri `index.html` in un browser recente (non serve installare nulla), oppure:

    python3 -m http.server      # poi http://localhost:8000

| Comando | Azione |
| --- | --- |
| W A S D, mouse | muoversi, guardare |
| Clic / clic destro | tirare un aculeo / mirare |
| Spazio | saltare; in aria, tenuto premuto, planare |
| Maiusc / C | correre / accucciarsi |
| E | parlare, mangiare, girare le ruote |
| G | lanciare una melagrana |
| T | sottotitoli sì o no |
| Esc | pausa |

Su telefono e tablet compaiono i comandi a schermo. I progressi si salvano da soli nel browser.

## Voci e sottotitoli

Tutte le battute sono recitate in italiano (`voci/*.mp3`). I sottotitoli si accendono e spengono dalle Opzioni,
con il tasto T o con il pulsante nei dialoghi. Se un file audio non si carica, il testo compare comunque.

Il copione sta in `js/dialoghi.js`. Dopo aver cambiato una battuta, rigenera la sua voce:

    pip install kokoro-onnx soundfile
    python strumenti/genera_voci.py CARTELLA_MODELLO t1 z1

Le voci sono sintetiche, create con [Kokoro-82M](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) (Apache 2.0).

## File

- `js/mondo.js`: isola, vegetazione, edifici, acqua, cielo
- `js/animali.js`: personaggi, Idrovora, balestra
- `js/suono.js`: voci, effetti e musica (sintetizzati al momento)
- `js/gioco.js`: comandi, nemici, missioni, dialoghi
- `js/three.min.js`: [three.js](https://threejs.org) 0.160.1 (MIT)
