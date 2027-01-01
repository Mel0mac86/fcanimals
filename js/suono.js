// Voci (mp3), effetti e musica (sintetizzati: nessun campione esterno).
(() => {
const B = COPIONE.battute;
const opz = { sottotitoli: true, grandi: false, voci: 1, musica: .5, effetti: .7, sens: 1, inverti: false };
try { Object.assign(opz, JSON.parse(localStorage.getItem('tramontana-opzioni') || '{}')); } catch {}
const salvaOpz = () => { try { localStorage.setItem('tramontana-opzioni', JSON.stringify(opz)); } catch {} };

// ---------- voci
const el = { scena: new Audio(), grido: new Audio() }; for (const k in el) el[k].preload = 'auto';
const sott = () => document.getElementById('sottotitoli');
let corrente = null;      // { id, fine, timer, el }
function mostra(id, forza) {
  const s = sott(); if (!id || !(opz.sottotitoli || forza)) { s.hidden = true; return; }
  const [chi, testo] = B[id]; s.replaceChildren(Object.assign(document.createElement('b'), { textContent: COPIONE.nomi[chi] }), Object.assign(document.createElement('span'), { textContent: testo })); s.className = opz.grandi ? 'grandi' : ''; s.hidden = false;
}
function di(id, fine) {   // battuta principale: una alla volta, interrompe la precedente
  zitto(); el.grido.pause();
  const a = el.scena, c = corrente = { id, muta: false }; let finita = false;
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
  get chi() { return corrente ? B[corrente.id][0] : null; }, get attiva() { return !!corrente; }, get id() { return corrente && corrente.id; },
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
function tono(f, dur, { tipo = 'sine', vol = .2, a = .004, f2, q = 0, dest = gFx } = {}) {
  const t = ac.currentTime + q, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05);
}
function soffio(dur, { f = 1000, f2, Q = 1, vol = .3, tipo = 'bandpass', q = 0, a = .005, dest = gFx } = {}) {
  const t = ac.currentTime + q, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = rumore; s.loop = true; b.type = tipo; b.Q.value = Q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + dur + .05);
}
const FX = {
  tiro() { tono(260, .14, { tipo: 'triangle', f2: 90, vol: .35 }); soffio(.12, { f: 2600, f2: 700, vol: .35 }); },
  colpo() { tono(190, .12, { f2: 80, vol: .4 }); soffio(.07, { f: 1500, vol: .4 }); }, testa() { tono(880, .18, { tipo: 'triangle', vol: .2 }); tono(1320, .25, { tipo: 'triangle', vol: .16, q: .05 }); FX.colpo(); },
  ko() { [660, 520, 400, 300].forEach((f, i) => tono(f, .14, { tipo: 'triangle', vol: .14, q: i * .07 })); }, terra() { soffio(.06, { f: 900, vol: .18 }); }, scudo() { tono(520, .3, { tipo: 'square', vol: .07 }); tono(783, .35, { vol: .14 }); },
  sale(v = 1) { soffio(.22, { f: 800, f2: 240, vol: .45 * v }); tono(130, .16, { f2: 60, vol: .35 * v }); }, danno() { tono(120, .25, { tipo: 'sawtooth', f2: 50, vol: .25 }); soffio(.15, { f: 500, vol: .4 }); },
  scoppio() { soffio(.8, { tipo: 'lowpass', f: 1800, f2: 90, vol: .9 }); tono(90, .5, { f2: 32, vol: .7 }); }, passo() { soffio(.06, { f: 420 + Math.random() * 250, vol: .09, Q: .8 }); }, salto() { soffio(.16, { f: 500, f2: 1100, vol: .12 }); },
  preso() { [784, 988, 1175].forEach((f, i) => tono(f, .22, { tipo: 'triangle', vol: .13, q: i * .06 })); }, mangia() { for (let i = 0; i < 3; i++) soffio(.07, { f: 1300, vol: .3, q: i * .12 }); }, tic() { tono(1400, .03, { tipo: 'square', vol: .05 }); }, vuoto() { tono(300, .05, { tipo: 'square', vol: .06 }); },
  cricco() { tono(210, .05, { tipo: 'square', vol: .1 }); soffio(.04, { f: 2200, vol: .15 }); }, campana(f) { [[1, .3], [2.01, .18], [2.76, .14], [5.4, .07]].forEach(([k, v]) => tono(f * k, 3.4 / Math.sqrt(k), { vol: v })); }, sbaglio() { tono(180, .4, { tipo: 'sawtooth', f2: 110, vol: .15 }); },
  acqua() { soffio(3.5, { f: 400, f2: 1500, Q: .6, vol: .7, a: .7 }); [392, 494, 587, 784, 988, 1175].forEach((f, i) => tono(f, 1.3, { tipo: 'triangle', vol: .12, q: .25 + i * .13 })); }, vapore() { soffio(1.1, { tipo: 'highpass', f: 2500, vol: .3, a: .05 }); }, soffione() { soffio(.9, { f: 300, f2: 1900, vol: .6, a: .04 }); }, avviso() { tono(740, .12, { tipo: 'square', vol: .07 }); tono(740, .12, { tipo: 'square', vol: .07, q: .16 }); }, verso() { for (let i = 0; i < 4; i++) tono(1500 + i * 70, .05, { tipo: 'sawtooth', vol: .07, q: i * .08, f2: 900 }); }
};
const fx = new Proxy({}, { get: (_, n) => (...a) => { if (ac && ac.state === 'running') FX[n](...a); } });

// ---------- ambiente: mare, cicale, vento, acqua
const amb = {};
function ambiente() {
  const fa = (tipo, f, Q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = rumore; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = Q; g.gain.value = 0; s.connect(b).connect(g).connect(gFx); s.start(0, Math.random()); return { b, g }; };
  amb.mare = fa('lowpass', 480, .4); amb.vento = fa('bandpass', 420, .7); amb.acqua = fa('bandpass', 1100, .5); amb.cicale = fa('bandpass', 5200, 9);
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 13; g.gain.value = .02; o.connect(g); amb.trem = g; g.connect(amb.cicale.g.gain); o.start();
}
function ambientazione(t, { costa, quota, vel, acqua, attivo }) {
  if (!ac || !amb.mare) return; const v = attivo ? 1 : .25, s = (n, x) => amb[n].g.gain.setTargetAtTime(x * v, ac.currentTime, .25);
  s('mare', costa * (.24 + .12 * Math.sin(t * .8))); s('vento', .03 + quota * .1 + Math.min(.35, vel * .016)); s('acqua', acqua * .3); const c = (1 - costa * .8) * (.5 + .5 * Math.sin(t * .23)) * .045; s('cicale', c); amb.trem.gain.setTargetAtTime(c * .8 * v, ac.currentTime, .3);
}

// ---------- musica: 6/8 pizzicato generato, con tamburello quando si combatte
const scala = [0, 1, 4, 5, 7, 8, 10], nota = (g, o = 0) => 146.83 * 2 ** ((scala[((g % 7) + 7) % 7] + 12 * (Math.floor(g / 7) + o)) / 12);
const accordi = [[0, 2, 4], [0, 2, 4], [3, 5, 7], [0, 2, 4], [1, 3, 5], [1, 3, 5], [4, 6, 8], [0, 2, 4]];
let passo = 0, prossimo = 0, motivo = [], intensita = 0; let s0 = 11; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
const stato = { tensione: 0, silenzio: 0 };
function musica() {
  if (!ac || ac.state !== 'running') return;
  const par = corrente ? .28 : 1; gMu.gain.setTargetAtTime(opz.musica * par * .8, ac.currentTime, .3); intensita += (stato.tensione - intensita) * .06;
  const dur = .2 - intensita * .045; if (prossimo < ac.currentTime) prossimo = ac.currentTime + .05;
  while (prossimo < ac.currentTime + .25) {
    const q = prossimo - ac.currentTime, bar = Math.floor(passo / 6), i = passo % 6, acc = accordi[bar % 8], piano = intensita < .3;
    if (i === 0 && bar % 4 === 0) { motivo = Array.from({ length: 12 }, (_, k) => rnd() < (k % 3 === 0 ? .9 : .5) ? Math.floor(rnd() * 5) : -1); }
    const pausa = piano && Math.floor(bar / 8) % 3 === 2, m = motivo[passo % 12];
    if (m >= 0 && !pausa) { const f = nota(acc[m % 3] + (m > 2 ? 2 : 0) + 7); tono(f, .55, { tipo: 'triangle', vol: .13, q, dest: gMu }); tono(f * 2.003, .22, { tipo: 'sawtooth', vol: .022, q, dest: gMu }); if (i % 3 === 0) tono(f, .3, { tipo: 'triangle', vol: .06, q: q + dur / 2, dest: gMu }); }
    if (i === 0 || (i === 3 && !piano)) tono(nota(acc[i ? 2 : 0], -1), .7, { tipo: 'triangle', vol: .22, q, dest: gMu });
    if (i === 2 || i === 5) for (const n of acc) tono(nota(n), .2, { tipo: 'triangle', vol: .035, q, dest: gMu });
    if (i === 0 && bar % 2 === 0) for (const n of [acc[0], acc[2]]) tono(nota(n, -1) * 1.002, dur * 12, { tipo: 'sine', vol: .07, a: .6, q, dest: gMu });
    if (!piano) { soffio(.05, { f: 7500, vol: (i % 3 ? .05 : .14) * intensita, q, dest: gMu }); if (i === 0 || i === 3 || i === 4) tono(i ? 120 : 85, .16, { f2: 50, vol: .4 * intensita, q, dest: gMu }); }
    passo++; prossimo += dur;
  }
}
window.Suono = { opz, salvaOpz, voce, fx, avvia, regola, ambientazione, stato, get ac() { return ac; } };
})();
