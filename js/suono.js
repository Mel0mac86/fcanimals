// Voci (mp3), effetti e musica (sintetizzati: nessun campione esterno).
(() => {
const B = COPIONE.battute;
const opz = { sottotitoli: true, grandi: false, voci: 1, musica: .5, effetti: .7, sens: 1, inverti: false, scossa: 1, calma: false };
if (matchMedia('(prefers-reduced-motion:reduce)').matches) { opz.scossa = .2; opz.calma = true; }
try { Object.assign(opz, JSON.parse(localStorage.getItem('preistoria-opzioni') || '{}')); } catch {}
const salvaOpz = () => { try { localStorage.setItem('preistoria-opzioni', JSON.stringify(opz)); } catch {} };

// ---------- voci
const el = { scena: new Audio(), grido: new Audio() }; for (const k in el) el[k].preload = 'auto';
const sott = () => document.getElementById('sottotitoli');
let corrente = null;      // { id, fine, timer, el }
function mostra(id, forza) {
  const s = sott(); if (!id || !(opz.sottotitoli || forza)) { s.hidden = true; return; }
  const [chi, testo] = B[id]; s.replaceChildren(Object.assign(document.createElement('b'), { textContent: COPIONE.nomi[chi] }), Object.assign(document.createElement('span'), { textContent: testo }), Object.assign(new Image(), { src: `img/${chi}.webp`, alt: '' })); s.className = opz.grandi ? 'grandi' : ''; s.hidden = false;
}
function di(id, fine) {   // battuta principale: una alla volta, interrompe la precedente
  zitto(); el.grido.pause();
  const a = el.scena, c = corrente = { id, muta: false, da: performance.now() }; let finita = false;
  const chiudi = () => { if (finita || corrente !== c) return; finita = true; clearTimeout(c.timer); corrente = null; mostra(null); fine && fine(); };
  const senzaVoce = () => { if (corrente !== c || c.muta) return; c.muta = true; mostra(id, true); c.timer = setTimeout(chiudi, 1200 + B[id][1].length * 62); }; // se l'audio manca, il testo appare comunque
  a.onended = () => { c.timer = setTimeout(chiudi, 260); }; a.onerror = senzaVoce;
  a.src = `voci/${id}.mp3`; a.volume = Math.min(1, opz.voci); mostra(id);
  const p = a.play(); if (p) p.catch(e => { if (e.name !== 'AbortError') senzaVoce(); });
  c.chiudi = chiudi; c.a = a;
}
function zitto() { if (!corrente) return; clearTimeout(corrente.timer); corrente = null; el.scena.onended = el.scena.onerror = null; el.scena.pause(); mostra(null); }
let coda = [];
function sequenza(ids, fine) { coda = [...ids]; const avanti = () => coda.length ? di(coda.shift(), avanti) : fine && fine(); avanti(); }
function grida(id, vol = 1) { // battute volanti in gioco: non coprono mai i dialoghi
  if (corrente || (!el.grido.paused && !el.grido.ended) || vol < .05) return false;
  const a = el.grido; a.src = `voci/${id}.mp3`; a.volume = Math.min(1, opz.voci * vol); a.onended = a.onerror = () => { if (!corrente) mostra(null); }; mostra(id); const p = a.play(); if (p) p.catch(() => { if (!corrente) mostra(null); }); return true;
}
const voce = {
  di, grida, sequenza, zitto() { coda = []; zitto(); el.grido.pause(); mostra(null); },
  salta() { corrente && corrente.chiudi && (el.scena.pause(), corrente.chiudi()); },
  get chi() { return corrente ? B[corrente.id][0] : null; }, get attiva() { return !!corrente; }, get id() { return corrente && corrente.id; }, get tempo() { return !corrente ? 0 : corrente.muta ? (performance.now() - corrente.da) / 1000 : el.scena.currentTime; }, get durata() { return !corrente ? 0 : !corrente.muta && el.scena.duration > 0 ? el.scena.duration : ((window.LABIALE || {})[corrente.id] || '').length * .04; },
  aggiornaSottotitoli() { mostra(corrente ? corrente.id : null, corrente && corrente.muta); },
  pausa(si) { if (!corrente || corrente.muta) return; if (si) el.scena.pause(); else el.scena.play().catch(() => {}); },
  sblocca() { for (const a of Object.values(el)) { a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='; const p = a.play(); p && p.catch(() => {}); } }
};

// ---------- effetti
let ac, gFx, gMu, rumore;
function avvia() {
  if (ac) { ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A();
  const lim = ac.createDynamicsCompressor(); lim.connect(ac.destination); gFx = ac.createGain(); gMu = ac.createGain(); gFx.connect(lim); gMu.connect(lim);
  rumore = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  ambiente(); setInterval(musica, 90); regola();
}
const regola = () => { if (ac) gFx.gain.value = opz.effetti; };
let uscita = null, stona = 1; // uscita: pan del suono in corso; stona: piccola variazione, per non sentire mai due colpi identici
function tono(f, dur, { tipo = 'sine', vol = .2, a = .004, f2, q = 0, dest = uscita || gFx } = {}) {
  const t = ac.currentTime + q, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; if (dest !== gMu) { f *= stona; f2 = f2 && f2 * stona; } o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05);
}
function soffio(dur, { f = 1000, f2, Q = 1, vol = .3, tipo = 'bandpass', q = 0, a = .005, dest = uscita || gFx } = {}) {
  const t = ac.currentTime + q, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = rumore; s.loop = true; b.type = tipo; b.Q.value = Q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + dur + .05);
}
const FX = {
  tendi() { soffio(.3, { f: 300, f2: 700, Q: 6, vol: .12, a: .1 }); }, tiro() { tono(190, .16, { tipo: 'triangle', f2: 70, vol: .4 }); soffio(.18, { f: 2400, f2: 500, vol: .3 }); }, lancio() { soffio(.3, { f: 400, f2: 1300, vol: .35 }); },
  fendente() { soffio(.2, { f: 500, f2: 1500, Q: 2, vol: .3, a: .04 }); }, colpo() { tono(160, .13, { f2: 60, vol: .5 }); soffio(.08, { f: 1100, vol: .45 }); }, testa() { FX.colpo(); tono(620, .2, { tipo: 'triangle', vol: .16 }); }, ko() { [330, 262, 196].forEach((f, i) => tono(f, .18, { tipo: 'triangle', vol: .15, q: i * .09 })); }, terra() { soffio(.06, { f: 900, vol: .18 }); },
  danno() { tono(110, .25, { tipo: 'sawtooth', f2: 50, vol: .25 }); soffio(.15, { f: 500, vol: .4 }); }, schianto() { soffio(1, { tipo: 'lowpass', f: 2600, f2: 90, vol: .9 }); [2100, 2900, 3700].forEach((f, i) => tono(f, .5, { vol: .07, q: i * .05 })); tono(70, .6, { f2: 30, vol: .8 }); },
  passo() { soffio(.07, { f: 300 + Math.random() * 260, vol: .1, Q: .8 }); }, neve() { soffio(.11, { f: 1500 + Math.random() * 500, vol: .09, Q: 1.5 }); }, salto() { soffio(.16, { f: 500, f2: 1000, vol: .12 }); },
  preso() { tono(520, .08, { tipo: 'triangle', vol: .14 }); soffio(.07, { f: 1800, vol: .25, Q: 3 }); }, costruito() { [0, .13, .26].forEach(q => { tono(240, .07, { tipo: 'square', vol: .08, q }); soffio(.05, { f: 2600, vol: .3, q, Q: 4 }); }); FX.festa(.4); }, festa(q = 0) { [294, 349, 440, 587].forEach((f, i) => FX.nota(f * 2, .5, q + i * .12)); },
  nota(f = 880, d = .7, q = 0) { tono(f, d, { vol: .2, a: .05, q }); tono(f * 2, d * .6, { vol: .04, a: .05, q }); soffio(d * .7, { f: f * 2, Q: 7, vol: .1, a: .04, q }); }, sbaglio() { tono(310, .4, { tipo: 'sawtooth', f2: 240, vol: .1 }); }, mangia() { for (let i = 0; i < 3; i++) soffio(.07, { f: 1300, vol: .3, q: i * .12 }); }, tic() { tono(900, .03, { tipo: 'triangle', vol: .1 }); }, vuoto() { tono(200, .06, { tipo: 'triangle', vol: .12 }); },
  ringhio(v = 1) { tono(95, .5, { tipo: 'sawtooth', f2: 70, vol: .22 * v, a: .06 }); soffio(.5, { f: 320, vol: .25 * v, a: .08 }); }, ruggito(v = 1) { tono(85, 1.1, { tipo: 'sawtooth', f2: 42, vol: .4 * v, a: .12 }); soffio(1.1, { f: 420, f2: 160, vol: .6 * v, a: .12 }); }, ululato(v = 1) { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(270, t); o.frequency.linearRampToValueAtTime(560, t + .5); o.frequency.setValueAtTime(560, t + 1.1); o.frequency.linearRampToValueAtTime(350, t + 2.3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13 * v, t + .4); g.gain.linearRampToValueAtTime(0, t + 2.4); o.connect(g).connect(gFx); o.start(t); o.stop(t + 2.5); },
  fiamma() { soffio(1.1, { f: 500, f2: 1400, vol: .6, a: .15 }); }, scioglie() { soffio(.5, { tipo: 'highpass', f: 3200, vol: .14, a: .1 }); }, corno() { [0, .02].forEach(d => tono(98 + d * 60, 2.1, { tipo: 'sawtooth', vol: .13, a: .3 })); }, avviso() { tono(440, .1, { tipo: 'triangle', vol: .16 }); tono(587, .14, { tipo: 'triangle', vol: .16, q: .1 }); }
};
const INTONATI = new Set(['nota', 'festa', 'avviso', 'costruito', 'corno']);
const fx = new Proxy({}, { get: (_, n) => (...a) => { if (!ac || ac.state !== 'running') return; stona = INTONATI.has(n) ? 1 : 2 ** ((Math.random() - .5) * .2); try { FX[n](...a); } finally { stona = 1; } } });
function da(pan, f) { if (!ac || !ac.createStereoPanner) return f(); const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(gFx); uscita = p; try { f(); } finally { uscita = null; setTimeout(() => p.disconnect(), 4000); } }

// ---------- ambiente: vento, acqua, fuoco, grilli, uccelli
const amb = {};
function ambiente() {
  const fa = (tipo, f, Q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = rumore; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = Q; g.gain.value = 0; s.connect(b).connect(g).connect(gFx); s.start(0, Math.random()); return { b, g }; };
  amb.vento = fa('bandpass', 380, .8); amb.acqua = fa('bandpass', 900, .5); amb.fuoco = fa('bandpass', 1500, .7); amb.grilli = fa('bandpass', 4300, 14); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 9; g.gain.value = 0; o.connect(g); amb.trem = g; g.connect(amb.grilli.g.gain); o.start();
}
let uccello = 4;
function ambientazione(t, dt, { freddo, notte, acqua, fuoco, attivo }) {
  if (!ac || !amb.vento) return; const v = attivo ? 1 : .2, s = (n, x) => amb[n].g.gain.setTargetAtTime(x * v, ac.currentTime, .25);
  s('vento', .05 + freddo * .2 + .04 * Math.sin(t * .4)); amb.vento.b.frequency.setTargetAtTime(330 + freddo * 260 + 110 * Math.sin(t * .31), ac.currentTime, .4); s('acqua', acqua * .32); s('fuoco', fuoco * (.1 + Math.random() * .14)); const g = notte * (1 - freddo) * .05; s('grilli', g); amb.trem.gain.setTargetAtTime(g * v, ac.currentTime, .3);
  if (attivo && (uccello -= dt) < 0) { uccello = 3 + Math.random() * 7; if (notte < .3 && freddo < .5) { const f = 2100 + Math.random() * 1400; for (let i = 0; i < 2 + Math.random() * 3; i++) tono(f, .11, { f2: f * (1.1 + Math.random() * .3), vol: .025, q: i * .16 }); } else if (notte > .6 && Math.random() < .2) fx.ululato(.35); }
}

// ---------- musica: tamburi a cornice, bordone e flauto pentatonico, generati al momento
const penta = [0, 3, 5, 7, 10], nota = (g, o = 0) => 146.83 * 2 ** ((penta[((g % 5) + 5) % 5] + 12 * (Math.floor(g / 5) + o)) / 12);
let passo = 0, prossimo = 0, intensita = 0, grado = 4, s0 = 23; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647, stato = { tensione: 0, notte: 0 };
const tam = (q, f, v) => { tono(f, .32, { f2: f * .55, vol: v, q, dest: gMu }); soffio(.05, { f: f * 9, vol: v * .25, q, dest: gMu }); };
function musica() {
  if (!ac || ac.state !== 'running') return;
  gMu.gain.setTargetAtTime(opz.musica * (corrente ? .28 : 1), ac.currentTime, .3); intensita += (stato.tensione - intensita) * .07;
  const dur = .27 - intensita * .09; if (prossimo < ac.currentTime) prossimo = ac.currentTime + .05;
  while (prossimo < ac.currentTime + .25) {
    const q = prossimo - ac.currentTime, i = passo % 16, bar = Math.floor(passo / 16), lotta = intensita > .35;
    if (i === 0) for (const [g, v] of [[0, .09], [3, .045]]) tono(nota(g, -1) * (1 + rnd() * .003), dur * 17, { tipo: 'triangle', vol: v, a: 1, q, dest: gMu });
    if (lotta) { if ([0, 3, 6, 8, 11, 14].includes(i)) tam(q, i % 8 === 0 ? 82 : 118, .34 * intensita); if (i % 2) soffio(.04, { f: 5200, vol: .07 * intensita, q, dest: gMu }); if (i === 12) tam(q, 175, .2); if (i % 8 === 4) tono(nota(rnd() < .5 ? 0 : 2, 0), .3, { tipo: 'sawtooth', vol: .035, q, dest: gMu }); }
    else if (bar % 2 === 0 && (i === 0 || i === 10)) tam(q, 86, .13);
    if (!lotta && bar % 4 < 3 && i % 2 === 0 && rnd() < (i % 4 ? .18 : .5)) { grado = Math.max(0, Math.min(9, grado + Math.floor(rnd() * 5) - 2)); const f = nota(grado, 1), d = dur * (2 + rnd() * 5); tono(f, d, { vol: .085, a: .07, q, dest: gMu }); tono(f * 1.004, d, { vol: .03, a: .12, q, dest: gMu }); soffio(d * .5, { f: f * 2, Q: 8, vol: .035, a: .05, q, dest: gMu }); }
    passo++; prossimo += dur;
  }
}
window.Suono = { opz, salvaOpz, voce, fx, avvia, regola, ambientazione, stato, da, get ac() { return ac; } };
})();
