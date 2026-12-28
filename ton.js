// Alle Geräusche entstehen im Browser (Web Audio), keine Tondateien. Stufen: an, nur Effekte (ohne Motor), aus.
(() => {
let c, aus, rausch, motor = null, stufe = 'an';
const los = () => { if (stufe === 'aus') return null; try {
  if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); const k = c.createDynamicsCompressor(); aus = c.createGain(); aus.gain.value = .8; aus.connect(k).connect(c.destination); rausch = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (c.state !== 'running') c.resume(); return c; } catch { return null; } };
const huelle = (laut, d, t, an = .004) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + an); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.connect(aus); return g; };
// Ton von f nach bis in d Sekunden; Rauschen durch einen wandernden Filter
const klang = (f, bis, d, laut, form = 'sine', ab = 0) => { const t = c.currentTime + ab, o = c.createOscillator(); o.type = form; o.frequency.setValueAtTime(f, t); if (bis !== f) o.frequency.exponentialRampToValueAtTime(bis, t + d); o.connect(huelle(laut, d, t)); o.start(t); o.stop(t + d + .02); };
const zisch = (f, bis, d, laut, art = 'lowpass', q = 1, ab = 0, an) => { const t = c.currentTime + ab, s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = rausch; s.loop = true; b.type = art; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(bis, t + d); s.connect(b).connect(huelle(laut, d, t, an)); s.start(t, Math.random()); s.stop(t + d + .02); };
const EFFEKT = {
  tipp: () => klang(1250, 900, .04, .12, 'triangle'), start: () => { klang(520, 1040, .12, .2, 'triangle'); klang(1040, 1560, .16, .14, 'triangle', .09); },
  ampel: () => { klang(392, 392, .26, .35, 'triangle'); klang(784, 784, .2, .1, 'square'); }, gruen: () => { klang(784, 784, .75, .4, 'triangle'); klang(1568, 1568, .6, .1, 'square'); zisch(500, 5000, .7, .18, 'bandpass', .8); },
  schuss: () => { klang(2400, 210, .19, .32, 'sawtooth'); klang(1200, 110, .22, .22, 'square'); zisch(6000, 900, .1, .3, 'highpass'); },
  treffer: () => { zisch(3200, 300, .28, .7); klang(210, 55, .26, .6, 'triangle'); zisch(5200, 3000, .16, .25, 'bandpass', 7, .02); }, knall: () => { zisch(2600, 90, .85, 1); klang(150, 34, .6, .8, 'triangle'); zisch(900, 200, .5, .4, 'bandpass', 1, .05); },
  aus: () => { zisch(3400, 70, 1.3, 1); klang(130, 30, .9, .8, 'triangle'); klang(620, 70, 1.1, .16, 'sawtooth', .08); }, block: () => { for (const [f, l] of [[1180, .22], [1770, .14], [2630, .1]]) klang(f, f * .985, .5, l); zisch(4000, 7000, .12, .2, 'highpass'); },
  schild: () => { klang(260, 1040, .4, .2, 'triangle'); klang(390, 1560, .45, .12, 'sine', .05); zisch(700, 5200, .45, .16, 'bandpass', 3, 0, .2); }, mine: () => { zisch(1900, 700, .06, .5, 'bandpass', 2); klang(170, 90, .12, .4, 'triangle', .03); klang(980, 980, .06, .12, 'square', .16); },
  spur: () => zisch(900, 2600, .16, .16, 'bandpass', 1.4, 0, .06), rekord: () => [784, 988, 1319].forEach((f, i) => klang(f, f, .28, .24, 'triangle', i * .11)),
  sieg: () => { [523, 659, 784, 1047].forEach((f, i) => { klang(f, f, i === 3 ? 1 : .24, .28, 'triangle', i * .14); klang(f / 2, f / 2, i === 3 ? .9 : .22, .12, 'sawtooth', i * .14); }); }, ende: () => [523, 440, 349].forEach((f, i) => klang(f, f, .34, .22, 'triangle', i * .2)),
};
// Motor: zwei verstimmte Sägezähne und ein tieferer Rechteckton durch einen Filter, der mit dem Tempo aufgeht. Fünf Gänge.
function motorAn() { const o = [['sawtooth', 1, .5], ['sawtooth', 1.507, .3], ['square', .5, .34]].map(([form, f, l]) => { const o = c.createOscillator(), g = c.createGain(); o.type = form; g.gain.value = l; o.connect(g); o.start(); return {o, g, f}; }), b = c.createBiquadFilter(), g = c.createGain(); b.type = 'lowpass'; b.Q.value = 2.5; g.gain.value = 0; for (const q of o) q.g.connect(b); b.connect(g).connect(aus); return {o, b, g}; }
const motorAus = () => { if (!motor) return; const m = motor, t = c.currentTime; motor = null; m.g.gain.setTargetAtTime(0, t, .06); for (const q of m.o) q.o.stop(t + .5); };
window.Ton = {
  get stufe() { return stufe; }, stelle(w) { stufe = w; if (w !== 'an') motorAus(); },
  spiel(n) { if (los()) try { EFFEKT[n](); } catch {} },
  // v und gas von 0 bis 1; tief = Lkw. Aufruf je Bild, null schaltet ab
  motor(v, gas = 0, tief = false) {
    if (v === null || stufe !== 'an' || document.hidden) { motorAus(); return; } if (!c || c.state !== 'running') return; motor ||= motorAn(); const t = c.currentTime, x = Math.min(.999, Math.max(0, v)) * 5, gang = Math.floor(x), dreh = x < .05 ? .3 : .42 + (x - gang) * .5 + gang * .045, f = (tief ? 62 : 118) * (.55 + dreh * 1.5);
    for (const q of motor.o) q.o.frequency.setTargetAtTime(f * q.f, t, .05); motor.b.frequency.setTargetAtTime(380 + dreh * 1100 + gas * 1500, t, .07); motor.g.gain.setTargetAtTime(x < .05 && !gas ? .035 : .07 + gas * .08, t, .09);
  },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) motorAus(); });
})();
