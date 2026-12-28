// Alle Geräusche entstehen im Browser (Web Audio), keine Tondateien. Stufen: an, effekte (ohne Motor), aus.
(() => {
let c, summe, druck, hall, rausch, braun, schleifen = null, motor = null, stufe = 'an', dreh = 0, gang = 0, gasAlt = 0;
const { PI, sin, exp, tanh, random, min, max, floor, round } = Math;
const puffer = (sek, f) => { const n = floor(c.sampleRate * sek), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); f(d, n); return b; };
const kurve = k => { const w = c.createWaveShaper(), t = new Float32Array(1025); for (let i = 0; i < 1025; i++) t[i] = tanh((i / 512 - 1) * k) / tanh(k); w.curve = t; w.oversample = '2x'; return w; };
const filter = (art, f, q = 1, db = 0) => { const b = c.createBiquadFilter(); b.type = art; b.frequency.value = f; b.Q.value = q; b.gain.value = db; return b; };
const regler = v => { const g = c.createGain(); g.gain.value = v; return g; };
const kette = (...k) => { k.reduce((a, b) => (a.connect(b), b)); return k[0]; };

const los = () => { if (stufe === 'aus') return null; try {
  if (!c) {
    c = new (window.AudioContext || window.webkitAudioContext)();
    const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; k.attack.value = .004; k.release.value = .16; summe = regler(.9); const weich = c.createWaveShaper(), w = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.6; w[i] = .93 * tanh(x); } weich.curve = w; kette(summe, k, regler(.62), weich, c.destination);   // am Ende weich begrenzen, nie hart übersteuern
    rausch = puffer(1.5, (d, n) => { for (let i = 0; i < n; i++) d[i] = random() * 2 - 1; });
    braun = puffer(2, (d, n) => { let y = 0; for (let i = 0; i < n; i++) { y = y * .985 + (random() * 2 - 1) * .17; d[i] = y; } });
    // Waffen: Verzerrer erzeugt Obertöne, damit tiefe Schläge auch aus kleinen Lautsprechern drücken; dazu Hallenhall
    druck = regler(1); const nach = regler(.8); kette(druck, filter('highpass', 45, .7), kurve(2.6), filter('peaking', 230, .8, 4), filter('peaking', 1400, .7, 3), nach, summe); hall = c.createConvolver(); hall.buffer = puffer(1.5, (d, n) => { let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (random() * 2 - 1 - y) * (.6 - .5 * t); d[i] = y * (1 - t) ** 3.2; } }); kette(nach, hall, regler(.32), summe);
    setTimeout(() => { schleifen = [[950, 14, 1], [2300, 26, .3], [4600, 44, .12]].map(([u, z, rau]) => ({u, b: v8(u, z, rau)})); }, 0);
  }
  if (c.state !== 'running') c.resume(); return c; } catch { return null; } };

/* Ein Stück V8-Lauf bei fester Drehzahl, nahtlos als Schleife. Kreuzkurbelwelle: Die acht Zündungen kommen gleichmäßig, verteilen sich
   aber ungleichmäßig auf die beiden Auspuffseiten (L R R L R L L R). Das ergibt das typische Blubbern. */
function v8(umin, zyklen, rau) {   // rau: 1 blubbert (Leerlauf), kleine Werte laufen glatt, sonst rumpelt es beim Fahren
  const sr = c.sampleRate, n = round(120 / umin * zyklen * sr), seiten = [new Float32Array(n), new Float32Array(n)], folge = [0, 1, 1, 0, 1, 0, 0, 1], eigen = folge.map(() => 1 + (random() - .5) * .36 * rau), lang = floor(sr * min(.05, 60 / umin * 1.1));
  for (let z = 0; z < zyklen * 8; z++) {
    const ab = round((z + (random() - .5) * .07 * rau) / (zyklen * 8) * n), stark = eigen[z % 8] * (1 + (random() - .5) * .24 * rau), ziel = seiten[folge[z % 8]], ton = 74 + eigen[z % 8] * 22; let r = 0;
    for (let i = 0; i < lang; i++) { const t = i / sr; r += ((random() * 2 - 1) - r) * .35; ziel[(ab + i + n) % n] += stark * ((1 - exp(-t * 2600)) * exp(-t * 105) * 1.5 - exp(-t * 48) * .52 + sin(2 * PI * ton * t) * exp(-t * 62) * .8 + r * exp(-t * 150) * (.3 + .45 * rau)); }
  }
  // Rohre: Rücklauf der Druckwelle, je Seite andere Länge; zweimal durchlaufen, damit die Naht stimmt
  const b = c.createBuffer(1, n, sr), aus = b.getChannelData(0); let spitze = 0;
  for (const [k, ms, anteil] of [[0, 5.9, 1], [1, 5.9 + 1.4 * rau, 1 - .4 * rau]]) { const x = seiten[k], y = new Float32Array(n), v = round(ms / 1000 * sr); let tief = 0; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { tief += (y[(i - v + n) % n] - tief) * .42; y[i] = x[i] - tief * .56; } for (let i = 0; i < n; i++) aus[i] += y[i] * anteil; }
  let mittel = 0; for (const q of aus) mittel += q / n; for (let i = 0; i < n; i++) spitze = max(spitze, Math.abs(aus[i] -= mittel)); for (let i = 0; i < n; i++) aus[i] = tanh(aus[i] / spitze * 2.4) * .8; return b;
}

// Bausteine: Ton von f nach bis, Rauschen durch wandernden Filter. wohin: druck (satt) oder summe (sauber)
const huelle = (laut, d, t, an, wohin) => { const g = regler(0); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + an); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.connect(wohin); return g; };
const klang = (f, bis, d, laut, form = 'sine', ab = 0, wohin = druck, an = .003) => { const t = c.currentTime + ab, o = c.createOscillator(); o.type = form; o.frequency.setValueAtTime(f, t); if (bis !== f) o.frequency.exponentialRampToValueAtTime(bis, t + d * .8); o.connect(huelle(laut, d, t, an, wohin)); o.start(t); o.stop(t + d + .02); };
const zisch = (f, bis, d, laut, art = 'lowpass', q = .8, ab = 0, wohin = druck, an = .002, quelle = rausch) => { const t = c.currentTime + ab, s = c.createBufferSource(), b = filter(art, f, q); s.buffer = quelle; s.loop = true; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(bis, t + d); s.connect(b).connect(huelle(laut, d, t, an, wohin)); s.start(t, random()); s.stop(t + d + .02); };
const wumms = (f, laut, d, ab = 0) => { klang(f * 3.2, f, .07, laut * .7, 'triangle', ab); klang(f * 1.6, f * .55, d, laut, 'sine', ab); };
const metall = (f, laut, d, ab = 0) => { for (const [k, l] of [[1, 1], [1.483, .7], [2.09, .6], [2.76, .4], [3.61, .25]]) klang(f * k, f * k * .99, d / k ** .5, laut * l, 'triangle', ab); };
const splitter = (n, ab, dauer, laut) => { for (let i = 0; i < n; i++) zisch(900 + random() * 2600, 500, .03 + random() * .05, laut * (1 - i / n * .6), 'bandpass', 3, ab + random() * dauer); };
const ducken = (auf, dauer) => { if (!motor) return; const g = motor.duck.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(auf, t, .012); g.setTargetAtTime(1, t + dauer, .16); };
const EFFEKT = {
  tipp: () => { klang(420, 260, .05, .16, 'triangle', 0, summe); zisch(2400, 1500, .02, .12, 'bandpass', 1, 0, summe); },
  start: () => { wumms(75, .7, .3); klang(196, 392, .3, .2, 'sawtooth'); zisch(400, 3000, .3, .2, 'bandpass', 1.2); },
  ampel: () => { klang(196, 196, .34, .3, 'sawtooth'); klang(392, 392, .3, .22, 'square'); klang(98, 98, .34, .4); }, gruen: () => { for (const f of [196, 392, 494, 587]) klang(f, f, .95, .17, 'sawtooth'); wumms(80, .8, .5); zisch(600, 5000, .6, .2, 'bandpass', .8); },
  // Blaster: Kanonenschlag, darüber die Entladung
  schuss: () => { ducken(.45, .18); wumms(70, 1.1, .34); zisch(7500, 260, .32, 1.1); klang(980, 58, .3, .5, 'sawtooth'); klang(640, 41, .34, .4, 'square', .012); zisch(3200, 1800, .035, 1, 'highpass'); zisch(700, 130, .6, .4, 'lowpass', .8, .06); },
  treffer: () => { ducken(.4, .22); wumms(62, 1.2, .4); zisch(5200, 180, .36, 1.2); metall(233, .22, .5, .008); splitter(5, .05, .28, .5); },
  knall: () => { ducken(.25, .5); wumms(58, 1.2, .8); zisch(7000, 240, 1.15, 1.7); zisch(900, 150, 1.7, 1.5, 'lowpass', .7, .03, druck, .02, braun); splitter(9, .12, .7, .5); },
  aus: () => { ducken(.2, .8); wumms(54, 1.3, 1); zisch(7500, 210, 1.5, 1.8); zisch(850, 130, 2.2, 1.7, 'lowpass', .7, .02, druck, .02, braun); wumms(52, 1, .6, .2); zisch(3000, 90, .8, .9, 'lowpass', .8, .2); metall(147, .22, 1, .04); splitter(14, .15, 1.1, .5); },
  block: () => { ducken(.5, .2); wumms(90, .8, .3); metall(311, .26, .75); klang(1500, 180, .28, .22, 'sawtooth'); zisch(1200, 4200, .22, .4, 'bandpass', 2); },
  schild: () => { ducken(.6, .3); for (const f of [82, 83.1, 123, 165]) klang(f, f * 2, .75, .28, 'sawtooth', 0, druck, .22); wumms(60, .7, .4, .3); zisch(250, 3800, .7, .35, 'bandpass', 2.5, 0, druck, .3); metall(440, .06, .9, .32); },
  mine: () => { ducken(.6, .12); wumms(95, .8, .14); metall(415, .16, .16); zisch(2600, 600, .07, .8, 'bandpass', 1.2); wumms(120, .6, .1, .13); metall(620, .12, .1, .13); klang(294, 294, .09, .22, 'square', .3); klang(294, 294, .09, .22, 'square', .44); },
  rekord: () => [392, 494, 659].forEach((f, i) => { klang(f, f, .4, .16, 'sawtooth', i * .12); klang(f / 2, f / 2, .4, .2, 'triangle', i * .12); }),
  sieg: () => { [[196, 294, 392], [220, 330, 440], [247, 370, 494], [294, 440, 587, 740]].forEach((a, i) => { for (const f of a) klang(f, f, i === 3 ? 1.5 : .24, .14, 'sawtooth', i * .17); wumms(70, i === 3 ? 1 : .6, i === 3 ? .6 : .2, i * .17); }); },
  ende: () => [[196, 294], [175, 262], [147, 220]].forEach((a, i) => { for (const f of a) klang(f, f, i === 2 ? .9 : .3, .16, 'sawtooth', i * .24); }),
};
// Fehlzündungen im Schubbetrieb
const knattern = n => { for (let i = 0, t = .05; i < n; i++, t += .045 + random() * .11) { const l = .45 + random() * .5; wumms(82 + random() * 30, l, .1, t); zisch(3800, 260, .08, l, 'lowpass', .8, t); } };

function motorAn() {
  const ein = regler(1), tief = filter('lowpass', 900, .8), sauber = filter('highpass', 60, .7), laut = regler(0), duck = regler(1), lagen = schleifen.map(({u, b}) => { const s = c.createBufferSource(), g = regler(0); s.buffer = b; s.loop = true; kette(s, g, ein); s.start(0, random() * b.duration); return {u, s, g}; });
  kette(ein, filter('highpass', 85, .8), regler(1.5), kurve(3.2), filter('highpass', 60, .7), filter('peaking', 150, .9, 2), filter('peaking', 310, .8, 6), filter('peaking', 900, .9, 3), sauber, tief, laut, duck, summe); return {lagen, tief, sauber, laut, duck, bis: 0};
}
const motorAus = () => { if (!motor) return; const m = motor, t = c.currentTime; motor = null; dreh = gang = gasAlt = 0; m.laut.gain.setTargetAtTime(0, t, .07); for (const q of m.lagen) q.s.stop(t + .5); };
const SCHALT = [0, .2, .38, .56, .76, 1.05];   // Tempo, bei dem der nächste Gang kommt
let zuletzt = 0;
window.Ton = {
  get stufe() { return stufe; }, stelle(w) { stufe = w; if (w !== 'an') motorAus(); },
  spiel(n) { if (los()) try { EFFEKT[n](); } catch {} },
  // v und gas von 0 bis 1; lkw dreht tiefer. Aufruf je Bild, null schaltet ab. Im Stand dreht der Motor mit dem Gas hoch.
  motor(v, gas = 0, lkw = false) {
    if (v === null || stufe !== 'an' || document.hidden) { motorAus(); return; } if (!c || c.state !== 'running' || !schleifen) return; motor ||= motorAn();
    const m = motor, t = c.currentTime, dt = min(.1, max(0, t - zuletzt)); zuletzt = t; let soll;
    if (v < .04) { gang = 0; soll = 850 + gas * 4300; } else {
      const alt = gang; gang ||= 1; while (gang < 5 && v > SCHALT[gang] + .015) gang++; while (gang > 1 && v < SCHALT[gang - 1] - .035) gang--;
      const a = SCHALT[gang - 1], x = min(1, max(0, (v - a) / (SCHALT[gang] - a))), unten = gang === 1 ? 1500 : 3000; soll = unten + (5700 - unten) * x; if (alt && gang > alt) { m.bis = t + .09; if (gas > .6) wumms(88, .4, .09); }
    }
    dreh = dreh ? dreh + (soll - dreh) * (1 - exp(-dt / (soll > dreh ? .13 : .2))) : soll; if (gasAlt > .45 && gas < .05 && dreh > 2600) knattern(3 + floor(random() * 4)); gasAlt += (gas - gasAlt) * (gas > gasAlt ? min(1, dt * 12) : 1);
    const u = dreh * (lkw ? .62 : 1) * (1 + .006 * sin(t * 9) * (dreh < 1200 ? 3 : 1)), L = m.lagen; let i = 0; while (i < L.length - 2 && u > L[i + 1].u) i++; const k = min(1, max(0, Math.log(u / L[i].u) / Math.log(L[i + 1].u / L[i].u)));
    L.forEach((q, j) => { q.s.playbackRate.setTargetAtTime(u / q.u, t, .02); q.g.gain.setTargetAtTime(j === i ? Math.cos(k * PI / 2) : j === i + 1 ? sin(k * PI / 2) : 0, t, .03); });
    m.sauber.frequency.setTargetAtTime(max(60, u / 60 * 1.7), t, .05);   // alles deutlich unter dem Zündton ist nur Rumpeln
    m.tief.frequency.setTargetAtTime(650 + gas * 2300 + dreh * .22, t, .05); m.laut.gain.setTargetAtTime(t < m.bis ? .05 : .085 + gas * .075 + min(.04, dreh / 125000), t, t < m.bis ? .012 : .05);
  },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) motorAus(); });
})();
