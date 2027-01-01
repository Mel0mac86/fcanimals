# Preistoria: il fuoco rubato

Gioco d'azione e sopravvivenza 3D in prima persona, in italiano, che gira nel browser. Sasso si è addormentato di guardia
e la Gente della Tormenta ha rubato la Vecchia Brace, il fuoco del villaggio. Bisogna riportarla a casa prima dell'inverno.

È un gioco originale: nome, storia, personaggi, mappa, grafica e musica sono stati creati per questo progetto.

## Giocare

Apri `index.html` in un browser recente (non serve installare nulla), oppure:

    python3 -m http.server      # poi http://localhost:8000

| Comando | Azione |
| --- | --- |
| W A S D, mouse | muoversi, guardare |
| Clic | colpire; con l'arco tenere premuto e rilasciare |
| Da 1 a 6, rotella | clava, arco, lancia, torcia, rete, bastone d'ambra |
| E | raccogliere, parlare, suonare il flauto |
| Tab | sacca: costruire oggetti e imparare abilità |
| Q / F | curarsi / mandare il compagno contro il bersaglio |
| Maiusc / C / Spazio | correre / accucciarsi / saltare |
| T | sottotitoli sì o no |
| Esc | pausa |

Con un controller: levette per muoversi e guardare, grilletto destro per colpire, A salta, X agisce, Y cambia arma,
B si accuccia, dorsali per compagno e cura, Select apre la sacca. Su telefono e tablet compaiono i comandi a schermo. I progressi si salvano da soli nel browser.

## Grafica

Dalle Opzioni si sceglie la qualità: Alta (predefinita su computer), Media o Bassa (predefinita su telefono).
In Alta e Media i materiali sono fisici (PBR): ogni materia ha la sua ruvidità, il rilievo viene da mappe di normali
e i riflessi da una mappa del cielo che segue l'ora del giorno. In Bassa si usano materiali più leggeri.
Piante, creature, risorse, frecce e fuochi usano il GPU instancing: i pezzi uguali si disegnano in un solo comando
(`istanze()` in `js/grafica.js`); gli oggetti fissi sono uniti per zona.
Le trame sono calcolate all'avvio; le sole immagini sono quelle dei personaggi (`img/`, `js/figure.js`).

### Personaggi in 2.5D

Le persone sono figure disegnate a partire dalla tavola del progetto: piani nel mondo 3D che si girano verso chi guarda e mostrano
fronte, lato o spalle secondo l'angolo. Le figure di fronte sono ridisegnate in alta definizione con
[FLUX.2 klein](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) (Apache 2.0) usando la tavola come riferimento.
Per cambiarle: PNG trasparenti `<nome>_<vista>.png` in una cartella, poi `python strumenti/figure.py CARTELLA`
(misure in `strumenti/figure.json`), che scrive `js/figure.js`.

Ogni figura ha anche una mappa di profondità ([Depth Anything V2 Small](https://huggingface.co/depth-anything/Depth-Anything-V2-Small-hf), Apache 2.0)
che diventa rilievo e reagisce alla luce. Nei dialoghi si vede un mezzo busto con un volume vero: testa rotonda, viso ricostruito dai punti 3D, e una testa che ruota nello spazio mentre recita: `strumenti/volti.py` trova i punti del viso
([MediaPipe](https://github.com/google-ai-edge/mediapipe), Apache 2.0), `strumenti/visi.py` ne ricava bocche e palpebre, `strumenti/labiale.py`
ricava dalle registrazioni la forma delle labbra parola per parola (`js/labiale.js`). Espressione e gesto di ogni battuta stanno in `recita`, in `js/dialoghi.js`.

### Animali e armi

Sono sculture generate da codice seguendo la tavola, montate su perni e animate (`js/modelli.js`). Per cambiarle:

    pip install numpy scikit-image fast-simplification
    python strumenti/scolpisci.py lupo clava     # solo questi; senza nomi rifà tutto

## Voci e sottotitoli

Tutte le battute sono recitate in italiano (`voci/*.mp3`). I sottotitoli si accendono e spengono dalle Opzioni,
con il tasto T o con il pulsante nei dialoghi. Se un file audio non si carica, il testo compare comunque.

Il copione sta in `js/dialoghi.js`. Le voci sono create con
[Qwen3-TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base) (Apache 2.0) a partire da una descrizione scritta
di ogni personaggio: non imitano persone reali. I campioni di riferimento sono in `strumenti/campioni`.
Dopo aver cambiato una battuta, rigenera la sua voce:

    pip install qwen-tts soundfile
    python strumenti/genera_voci.py recita Qwen/Qwen3-TTS-12Hz-1.7B-Base strumenti/campioni a1 a2

## File

- `js/grafica.js`: trame procedurali, materiali, pellicce, erba, fuoco, nebbia, effetti finali
- `js/mondo.js`: valle, vegetazione, accampamenti, acqua, cielo
- `js/figure.js`: figure 2.5D dei personaggi (generato)
- `js/modelli.js`: sculture di animali e armi (generato)
- `js/animali.js`: montaggio e animazione di persone, animali e armi
- `js/suono.js`: voci, effetti e musica (sintetizzati al momento)
- `js/gioco.js`: comandi, creature, costruzione, missioni, dialoghi
- `js/three.min.js`: [three.js](https://threejs.org) 0.160.1 (MIT)
- `.claude/skills/`: 12 guide per lo sviluppo di giochi da
  [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (Apache 2.0). Non servono per giocare
