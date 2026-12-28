// Overdrive fürs Handy: Funkprotokoll, Autos, Ortung, Rennen und Waffen. Läuft ohne Server und ohne PC.
// Protokoll nach github.com/anki/drive-sdk (Apache 2.0). Alle Zeiten in Sekunden, alle Strecken in mm.
(() => {
const DIENST = 'be15beef-6186-407e-8381-0bd89c4d8df4', LESEN = 'be15bee0-6186-407e-8381-0bd89c4d8df4', SCHREIBEN = 'be15bee1-6186-407e-8381-0bd89c4d8df4';
const MODELLE = {8: 'Ground Shock', 9: 'Skull', 10: 'Thermo', 11: 'Nuke', 12: 'Guardian', 14: 'Big Bang', 15: 'Freewheel', 16: 'X52', 17: 'X52 Ice', 18: 'MXT', 19: 'Ice Charger', 1: 'Kourai', 2: 'Boson', 3: 'Rho', 4: 'Katal'};
const KURVEN = new Set([11, 17, 18, 20, 23, 24, 27]), GERADEN = new Set([36, 39, 40, 48, 51]), ZIEL = 33, START = 34, KREUZUNG = 10;
const SPUREN = [-68, -23, 23, 68], RADIUS = 280, DREH = {rechts: 1, links: -1};
const MIN_TEMPO = 300, TEMPO_PAUSE = 0.2, ANFAHREN = 450, ABBREMSEN = 1000, STOPPEN = 2500;
const mod = (a, n) => ((a % n) + n) % n, klemm = (x, a, b) => Math.max(a, Math.min(b, x));

// --- Nachrichten ---
function paket(id, ...felder) {
  const b = []; const v = new DataView(new ArrayBuffer(4));
  for (const [art, w] of felder) {
    if (art === 'b') b.push(w & 255);
    else if (art === 'h') { v.setInt16(0, w, true); b.push(v.getUint8(0), v.getUint8(1)); }
    else { v.setFloat32(0, w, true); for (let i = 0; i < 4; i++) b.push(v.getUint8(i)); }
  }
  return new Uint8Array([b.length + 1, id, ...b]);
}
const P = {
  sdk: () => paket(0x90, ['b', 1], ['b', 1]),
  // Ab Firmware 12385 gehört ein Byte mehr dazu (Fahren auch ohne Bahnlesung)
  tempo: (v, beschl, neu) => paket(0x24, ['h', v], ['h', beschl], ['b', 0], ...(neu ? [['b', 1]] : [])),
  mitte: mm => paket(0x2C, ['f', mm]),
  spur: mm => paket(0x25, ['h', 300], ['h', 2500], ['f', mm], ['b', 0], ['b', 0]),
  wenden: () => paket(0x32, ['b', 3], ['b', 0]),
  akku: () => paket(0x1A),
  version: () => paket(0x18),
  tschuess: () => paket(0x0D),
  licht: (r, g, b, puls) => paket(0x33, ['b', 3], ...[[0, r], [3, g], [2, b]].flatMap(([k, w]) => [['b', k], ['b', puls ? 2 : 0], ['b', w], ['b', puls ? 0 : w], ['b', puls ? 20 : 0]])),
  lesen(d) {
    const v = new DataView(d.buffer, d.byteOffset, d.byteLength), n = d.length;
    if (n < 2 || n < d[0] + 1) return {art: 'defekt'};
    const i = d[1];
    if (i === 0x27 && n >= 11) return {art: 'position', ort: d[2], teil: d[3], tempo: v.getUint16(8, true), rw: !!(d[10] & 0x40)};
    if (i === 0x29 && d[0] >= 17) return {art: 'uebergang', links: d[d[0] - 1], rechts: d[d[0]]};
    if (i === 0x2B) return {art: 'verloren'};
    if (i === 0x1B && n >= 4) return {art: 'akku', mv: v.getUint16(2, true)};
    if (i === 0x19 && n >= 4) return {art: 'version', nr: v.getUint16(2, true)};
    if (i === 0x3F && n >= 6) return {art: 'lader', drauf: !!d[3]};
    return {art: 'unbekannt'};
  },
};
// Seitliche Lage aus dem Bahncode (rechts positiv), nur auf Geraden
function echteSpur(m) {
  if (!GERADEN.has(m.teil) || m.ort >= 48) return null;
  const s = Math.floor(m.ort / 3);
  return ((m.rw ? 15 - s : s) - 7.5) * 9;
}

// --- Strecke ---
class Leser {
  constructor() { this.runden = 0; this.fertig = null; this.bestaetigt = false; this.letzte = this.beste = null; this.verloren(); }
  verloren() { this.runde = []; this.teil = null; this.start = null; this.rw = false; }
  position(m, t) {
    let neu = false;
    if (m.teil === ZIEL && this.teil !== ZIEL) {
      if (this.start !== null && this.runde.length) {
        const form = r => JSON.stringify(r.map(x => [x.id, x.form]));
        this.bestaetigt = !!this.fertig && form(this.runde) === form(this.fertig);
        this.fertig = this.runde; this.runden++; neu = true;
        this.letzte = t - this.start; this.beste = Math.min(this.beste ?? 1e9, this.letzte);
      }
      this.runde = []; this.start = t;
    }
    this.teil = m.teil; this.rw = m.rw;
    return neu;
  }
  uebergang(l, r) {
    if (this.start === null) return;
    const d = l - r, t = this.teil;
    const form = KURVEN.has(t) ? (d > 0 ? 'rechts' : d < 0 ? 'links' : 'kurve?')
      : t === null || !(GERADEN.has(t) || t === ZIEL || t === START || t === KREUZUNG) ? (d >= 3 ? 'rechts' : d <= -3 ? 'links' : 'gerade') : 'gerade';
    this.runde.push({id: t, form, l, r, rw: this.rw}); this.teil = null;
  }
}
function karteAusRunde(runde) {
  if (runde.length < 4 || runde.some(x => x.id === null || x.form === 'kurve?')) return null;
  let teile = runde.map(x => ({id: x.id, form: x.form, rw: x.rw, laenge: DREH[x.form] ? Math.round(RADIUS * Math.PI / 2) : {33: 220, 34: 340}[x.id] || (GERADEN.has(x.id) ? 560 : 5 * (x.l + x.r))}));
  let x = 0, y = 0, w = 0;
  for (const t of teile) {
    const z = DREH[t.form] || 0, c = [1, 0, -1, 0][mod(w, 4)], s = [0, 1, 0, -1][mod(w, 4)];
    if (z) { x += RADIUS * (c - s * z); y += RADIUS * (s + c * z); w += z; } else { x += c * t.laenge; y += s * t.laenge; }
  }
  if (mod(w, 4) || Math.hypot(x, y) > 150) return null;
  if (teile[1].id === START) teile = [...teile.slice(1), teile[0]];  // Startlinie liegt zwischen 33 und 34
  return teile;
}
function gleicheKarte(a, b) {
  const um = {rechts: 'links', links: 'rechts'}, s = k => k.map(t => t.id + t.form), A = s(a).join();
  const r = [...b].reverse().map(t => ({id: t.id, form: um[t.form] || t.form}));
  return a.length === b.length && [s(b), s(r)].some(x => x.some((_, k) => [...x.slice(k), ...x.slice(0, k)].join() === A));
}
// Kennung einer Strecke für die Bestzeiten, in beiden Fahrtrichtungen gleich (am PC ebenso gebildet)
function schluessel(k) {
  const um = {rechts: 'links', links: 'rechts'}, s = x => x.map(t => t.id + t.form[0]).join('-');
  return [s(k), s([...k].reverse().map(t => ({id: t.id, form: um[t.form] || t.form})))].sort()[0];
}
// Lage auf der Karte: Teile aus dem Bahncode, dazwischen aus Tempo und Zeit geschätzt
class Ortung {
  constructor() { this.zahl = 0; this.falsch = false; this.wechsel = 0; this.t = null; this.verloren(); }
  verloren() { this.i = null; this.f = 0; this.v = 0; this.sauber = false; }
  rechnen(karte, t, soll, spur) {
    const dt = t - (this.t ?? t); this.t = t;
    this.v = this.v < soll ? Math.min(soll, this.v + 450 * dt) : Math.max(soll, this.v - 2500 * dt);
    if (!karte || this.i === null) return;
    const q = karte[this.i], z = (DREH[q.form] || 0) * (this.falsch ? -1 : 1);
    this.f = Math.min(0.97, this.f + this.v * dt / (q.laenge * (1 - z * spur / RADIUS)));
  }
  position(karte, m) {
    this.v = m.tempo; if (!karte) return;
    const n = karte.length, orte = karte.flatMap((x, k) => x.id === m.teil ? [k] : []);
    if (!orte.length) return;
    const nah = d => mod(d + Math.floor(n / 2), n) - Math.floor(n / 2);
    const rw = new Set(orte.map(k => karte[k].rw));
    if (rw.size === 1) { const falsch = m.rw !== [...rw][0]; if (falsch !== this.falsch) { this.falsch = falsch; this.sauber = false; } }
    if (this.i === null) {
      if (orte.length === 1) { this.zahl += nah(orte[0] - this.zahl); this.i = orte[0]; this.f = 0.3; }
    } else if (!orte.includes(this.i)) {
      this.weiter(karte, orte.map(k => nah(k - this.i)).sort((a, b) => Math.abs(a) - Math.abs(b))[0]);
      this.f = 0.3; this.sauber = false;
    }
  }
  uebergang(karte, t) {
    if (!karte || this.i === null) return;
    this.weiter(karte, this.falsch ? -1 : 1); this.f = 0; this.sauber = true; this.wechsel = t;
  }
  weiter(karte, d) { this.zahl += d; this.i = mod(this.i + d, karte.length); this.wechsel = this.t || 0; }
  weg() { return this.zahl + (this.falsch ? 1 - this.f : this.f); }
}

// --- Auto ---
// Richtwerte für eine LiPo-Zelle. Etwas Abstand zwischen den Grenzen, weil die Spannung beim Gasgeben kurz einbricht
const akkuTief = (mv, vorher) => mv > 0 && mv < (vorher ? 3700 : 3600), akkuStufe = mv => mv >= 3950 ? 4 : mv >= 3800 ? 3 : mv >= 3700 ? 2 : 1;
class Auto {
  // funk: {id, verbinden(), schreiben(bytes), trennen()}, meldet über daten(bytes) und weg()
  constructor(spiel, funk) {
    this.s = spiel; this.funk = funk; this.id = funk.id; this.name = 'Auto'; this.modell = null; this.farbe = '#d5dae0';
    this.status = 'getrennt'; this.fehler = ''; this.gewollt = false; this.naechster = 0;
    this.akku = null; this.version = 0; this.lader = false; this.leser = new Leser(); this.zurueck();
    this.akkuTief = false; this.abgerissen = () => {}; funk.daten = d => this.empfang(d); funk.weg = () => this.getrennt();
  }
  zurueck() {
    this.ort = new Ortung(); this.soll = this.wunsch = this.gesendet = 0; this.limit = null; this.tempoZeit = -9;
    this.zielSpur = 0; this.echt = null; this.wende = null; this.verlorenUm = null; this.aufBahn = false; this.gelesen = []; this.code = false;
    this.gesperrt = false; this.rennsperre = this.rennsperre || false; this.schlange = []; this.schreibt = false;
  }
  get da() { return this.status === 'verbunden'; }
  get blind() { return this.gelesen.length === 6 && this.gelesen.filter(Boolean).length <= 2; }
  async verbinden() {
    if (this.status !== 'getrennt') return;
    this.status = 'verbindet'; this.fehler = ''; this.gewollt = true;
    try {
      await this.funk.verbinden();
      this.zurueck(); this.leser.verloren(); this.status = 'verbunden';
      // Frisch eingeschaltete Autos überhören den ersten Befehl, deshalb dreimal
      for (const b of [P.sdk(), P.sdk(), P.sdk(), P.mitte(0), P.version(), P.akku()]) { b.pause = b[1] === 0x90 ? 150 : 0; this.senden(b); }
    } catch (e) { this.status = 'getrennt'; this.fehler = e.message || String(e); this.naechster = this.s.jetzt() + 4; }
  }
  getrennt() { if (this.status === 'verbunden') { if (this.gewollt) this.abgerissen(this); this.status = 'getrennt'; this.soll = this.wunsch = 0; this.ort.verloren(); this.naechster = this.s.jetzt() + 1; } }
  async trennen() { this.gewollt = false; this.fahren(0); this.senden(P.tschuess()); await new Promise(r => setTimeout(r, 200)); this.status = 'getrennt'; await this.funk.trennen(); }
  // Nacheinander schreiben; ein Stopp verdrängt wartende Tempobefehle und kommt als Nächstes dran
  senden(b) {
    if (!this.da) return;
    if (b[1] === 0x24) this.schlange = this.schlange.filter(x => x[1] !== 0x24);
    if (b[1] === 0x24 && !b[2] && !b[3]) this.schlange.unshift(b); else this.schlange.push(b);
    this.abarbeiten();
  }
  async abarbeiten() {
    if (this.schreibt) return; this.schreibt = true;
    while (this.da && this.schlange.length) {
      const b = this.schlange.shift();
      try { await this.funk.schreiben(b); }
      catch (e) { this.fehler = e.message || String(e); if (b[1] === 0x24 && !b[2] && !b[3] && this.da && (b.mal = (b.mal || 0) + 1) < 4) this.schlange.unshift(b); }
      const pause = this.s.funkpause * (b.pause || 20); if (pause) await new Promise(r => setTimeout(r, pause));
    }
    this.schreibt = false;
  }
  tempoSenden(v, t) {
    this.ort.rechnen(this.s.karte, t, this.gesendet, this.zielSpur);
    const beschl = v === 0 ? STOPPEN : v > this.gesendet ? ANFAHREN : ABBREMSEN;
    this.gesendet = v; this.tempoZeit = t; this.senden(P.tempo(v, beschl, this.version >= 12385));
  }
  fahren(v) {
    const t = this.s.jetzt(); this.wende = null;
    this.wunsch = v > 0 ? klemm(Math.round(v), MIN_TEMPO, 1200) : 0;
    this.soll = Math.min(this.wunsch, this.limit || 1200);
    if (this.soll === 0) this.tempoSenden(0, t);
    else if (this.soll !== this.gesendet && t >= this.tempoZeit + TEMPO_PAUSE) this.tempoSenden(this.soll, t);
  }
  spur(mm) { this.wende = null; this.zielSpur = klemm(mm, -68, 68); this.senden(P.spur(this.zielSpur)); }
  spurAb(echt, ziel) { this.zielSpur = ziel; this.senden(P.mitte(echt)); this.senden(P.spur(ziel)); }
  // Wenden zieht nach links: erst nach rechts, dann am Anfang einer Geraden drehen, danach Spur abgleichen
  wenden() {
    if (!this.soll || this.wende) return;
    const t = this.s.jetzt(); this.wende = {phase: 'rechts', bis: t + 12, teil: null, wieder: 0};
    this.tempoSenden(Math.min(this.soll, 300), t);
  }
  wendeSchritt(m, t) {
    const w = this.wende, neu = m.teil !== w.teil, echt = echteSpur(m); w.teil = m.teil;
    if (w.phase === 'rechts' && t > w.bis) { this.wende = null; return; }
    if (echt === null) return;
    if (w.phase === 'rechts') {
      if (echt < 30) { if (t > w.wieder) { w.wieder = t + 1; this.spurAb(echt, 45); } }
      else if (neu) { w.phase = 'gewendet'; w.ab = t + 0.8; this.leser.verloren(); this.senden(P.wenden()); }
    } else if (t > w.ab) { this.wende = null; this.spurAb(echt, echt > 0 ? 23 : -23); }  // Tempo stellt takt() wieder her
  }
  empfang(d) {
    const m = P.lesen(d), t = this.s.jetzt(), k = this.s.karte;
    if (m.art === 'position') {
      this.aufBahn = this.code = true; this.verlorenUm = null;
      if (this.leser.position(m, t)) this.s.rundeGelesen(this);
      this.ort.rechnen(this.s.karte, t, this.gesendet, this.zielSpur); this.ort.position(this.s.karte, m);
      const e = echteSpur(m); if (e !== null) this.echt = [e, t];
      if (this.wende) this.wendeSchritt(m, t);
    } else if (m.art === 'uebergang') {
      this.leser.uebergang(m.links, m.rechts); this.ort.rechnen(k, t, this.gesendet, this.zielSpur); this.ort.uebergang(k, t);
      this.gelesen = [...this.gelesen, this.code].slice(-6); this.code = false;
    } else if (m.art === 'verloren') {
      this.aufBahn = false; this.wende = null; this.gesperrt = true; this.gelesen = []; this.leser.verloren(); this.ort.verloren(); this.verlorenUm = t;
      if (this.soll) { this.soll = this.wunsch = 0; this.tempoSenden(0, t); }
    } else if (m.art === 'akku') { this.akku = m.mv; this.akkuTief = akkuTief(m.mv, this.akkuTief); }
    else if (m.art === 'version') this.version = m.nr;
    else if (m.art === 'lader') this.lader = m.drauf;
  }
  takt(t) {
    if (this.status === 'getrennt' && this.gewollt && t >= this.naechster) this.verbinden();
    if (!this.da) return;
    if (this.soll && !this.wende && this.soll !== this.gesendet && t >= this.tempoZeit + TEMPO_PAUSE) this.tempoSenden(this.soll, t);
    this.ort.rechnen(this.s.karte, t, this.gesendet, this.zielSpur);
    if (t >= (this.akkuUm || 0)) { this.akkuUm = t + 30; this.senden(P.akku()); }
  }
}

// --- Spiel ---
// Computer fahren im Verhältnis zum eingestellten Höchsttempo, in Kurven höchstens KURVE_MAX davon
const STUFEN = {leicht: 0.72, mittel: 0.86, schwer: 1}, KURVE_MAX = 750, FEUERLUST = {leicht: 0.3, mittel: 0.8, schwer: 2};
const PAUSE = {blaster: 1, mine: 4, schild: 10}, SCHADEN = {blaster: 20, mine: 35}, REICHWEITE = 1.5, AUSROLLEN = 400, PUNKTE = [5, 3, 2, 1];
class Spiel {
  constructor(jetzt) {
    this.jetzt = jetzt; this.autos = []; this.ego = {name: 'Gastgeber', a: null, gas: 0, treibt: false}; this.gaeste = []; this.rennNr = 0; this.vmax = 700; this.funkpause = 1;
    this.karte = null; this.karteNeu = () => {}; this.zeiten = {}; this.zeitenNeu = () => {}; this.rekord = null; this.phase = ''; this.modus = 'rennen'; this.runden = 3; this.starter = [];
    this.lichter = 0; this.los = 0; this.hinweis = ''; this.minen = []; this.ereignisse = []; this.nr = 0; this.zuletzt = null; this.turnier = null;
  }
  // ego = dieses Handy, gaeste = weitere Handys; alle mit denselben Feldern a, gas, treibt, name
  get ich() { return this.ego.a; } set ich(a) { this.ego.a = a; }
  get gas() { return this.ego.gas; } set gas(v) { this.ego.gas = v; }
  fahrerVon(a) { return [this.ego, ...this.gaeste].find(p => p.a === a) || null; }
  get aktiv() { return ['einlesen', 'aufstellen', 'ampel', 'laufend'].includes(this.phase); }
  // Schnellste Runde je Fahrer und Auto, zehn je Strecke. Computer zählen nicht.
  zeitGefahren(a, zeit) {
    const p = this.fahrerVon(a), k = this.karte; if (!k || !p || a.rennsperre || !(zeit > k.reduce((n, t) => n + t.laenge, 0) * 0.85 / 1300)) return;
    const s = schluessel(k), l = this.zeiten[s] || [], alt = l.find(q => q.name === p.name && q.auto === a.name); if (alt && alt.zeit <= zeit) return;
    const neu = {name: p.name, auto: a.name, farbe: a.farbe, zeit: Math.round(zeit * 100) / 100, tempo: this.vmax, tag: new Date().toISOString().slice(0, 10)};
    const liste = [...l.filter(q => q !== alt), neu].sort((x, y) => x.zeit - y.zeit).slice(0, 10), platz = liste.indexOf(neu) + 1; if (!platz) return;
    this.zeiten = {...this.zeiten, [s]: liste}; this.rekord = {a, zeit: neu.zeit, platz, bis: this.jetzt() + 4}; this.zeitenNeu();
  }
  bestenliste() { return this.karte ? this.zeiten[schluessel(this.karte)] || [] : []; }
  rundeGelesen(a) {
    if (this.karte) { const k = karteAusRunde(a.leser.fertig); if (k && gleicheKarte(k, this.karte)) this.zeitGefahren(a, a.leser.letzte); }
    if (this.karte && (!a.leser.bestaetigt || this.aktiv)) return;
    const k = karteAusRunde(a.leser.fertig);
    if (k && !(this.karte && gleicheKarte(k, this.karte))) this.setzeKarte(k);
  }
  setzeKarte(k) { this.karte = k; for (const a of this.autos) a.ort.i = null; this.karteNeu(k); }
  stopp() { this.abbruch('Rennen abgebrochen'); for (const a of this.autos) { a.gesperrt = true; a.fahren(0); } for (const p of [this.ego, ...this.gaeste]) p.treibt = false; }
  lenken(r, a = this.ich) { if (!a || a.wende || a.rennsperre) return; const z = r > 0 ? SPUREN.find(s => s > a.zielSpur + 1) : [...SPUREN].reverse().find(s => s < a.zielSpur - 1); if (z !== undefined) a.spur(z); }
  spurWahl(i, a = this.ich) { const z = SPUREN[klemm(i, 0, 3)]; if (a && !a.wende && !a.rennsperre && a.zielSpur !== z) a.spur(z); }
  waehlen(a, p = this.ego) { if (p.a && p.a !== a) this.loslassen(p); Object.assign(p, {a, gas: 0, treibt: false}); if (a) a.gesperrt = true; }
  // Fahrer steigt aus: Auto hält; mitten im Rennen übernimmt der Computer, damit es nicht im Weg steht
  loslassen(p) {
    const a = p.a, x = a && this.aktiv && this.starter.find(x => x.a === a); Object.assign(p, {a: null, gas: 0, treibt: false}); if (!a) return;
    if (x && !STUFEN[x.art]) { x.art = 'mittel'; x.wer = ''; if (!x.fertig) x.spur = this.phase === 'laufend' ? a.zielSpur : x.spur; a.rennsperre = true; } else if (!x) a.fahren(0);
  }
  gasTakt() { for (const p of [this.ego, ...this.gaeste]) this.gasFuer(p); }
  gasFuer(p) {
    const a = p.a; if (!a || !a.da) { p.treibt = false; return; }
    if (p.gas === 0) a.gesperrt = false;
    if (a.rennsperre) { p.treibt = false; return; }
    if (p.gas === 0) { if (p.treibt) { p.treibt = false; a.fahren(0); } }
    else if (!a.gesperrt && !a.wende) { const v = Math.round(MIN_TEMPO + p.gas * (this.vmax - MIN_TEMPO)); if (Math.abs(v - a.wunsch) >= 25 || (p.gas === 1 && v !== a.wunsch)) { p.treibt = true; a.fahren(v); } }
  }
  takt() {
    const t = this.jetzt(), dt = Math.min(0.2, t - (this.zuletzt ?? t)); this.zuletzt = t;
    for (const a of this.autos) a.takt(t);
    this.gasTakt(); this.rennTakt(t, dt);
  }
  // --- Rennablauf ---
  starten(arten, runden, modus, neu) {
    if (this.aktiv) return false;
    const s = Object.entries(arten).flatMap(([id, art]) => { const a = this.autos.find(a => a.id === id); return a && a.da && (art === 'ich' || art === 'gast' || STUFEN[art]) ? [this.neuerStarter(a, art)] : []; });
    this.hinweis = !s.length ? 'Wähl mindestens ein Auto aus.' : s.length > 4 ? 'Höchstens vier Autos, eins je Spur.' : modus === 'kampf' && s.length < 2 ? 'Für einen Kampf braucht es mindestens zwei Autos.' : '';
    if (this.hinweis) return false;
    s.sort((x, y) => x.a.zielSpur - y.a.zielSpur);
    ({1: [1], 2: [1, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3]})[s.length].forEach((k, i) => { s[i].spur = SPUREN[k]; });
    for (const x of s) x.a.rennsperre = true;
    Object.assign(this, {starter: s, runden, modus, minen: [], ereignisse: [], endeUm: null, lichter: 0});
    const i = s.find(x => x.art === 'ich'); if (i) this.waehlen(i.a);
    this.rennNr++;
    for (const x of s) { const p = this.fahrerVon(x.a); x.wer = STUFEN[x.art] || !p ? '' : p.name; if (p) { p.gas = 0; p.treibt = false; } x.a.gesperrt = true; }
    if (neu) this.setzeKarte(null);
    this.setzePhase(this.karte ? 'aufstellen' : 'einlesen');
    if (!this.karte) for (const x of s) x.a.leser.verloren();
    return true;
  }
  neuerStarter(a, art) {
    return {a, art, wer: '', spur: 0, steht: false, seit: 0, versuche: 0, gezaehlt: false, runde: 0, linie: null, letzte: null, beste: null, zeit: null, hinweis: '', wechsel: 0,
      hp: 100, leben: 3, abschuesse: 0, getroffen: 0, bereit: {blaster: 0, mine: 0, schild: 0}, schildBis: 0, ausBis: 0, schutzBis: 0, bremsBis: 0, raus: null, wegVorher: null, licht: null,
      get fertig() { return this.zeit !== null || this.raus !== null; }};
  }
  setzePhase(p) { this.phase = p; this.seit = this.jetzt(); }
  freigeben() { for (const x of this.starter) { x.a.limit = null; x.a.rennsperre = false; x.a.gesperrt = true; } for (const p of [this.ego, ...this.gaeste]) p.treibt = false; }
  abbruch(grund) { if (this.aktiv) { this.hinweis = grund; for (const x of this.starter) x.a.fahren(0); this.freigeben(); this.setzePhase(''); } }
  ohneFehlende() {
    if (this.phase !== 'aufstellen' || !this.starter.some(x => x.steht)) return;
    for (const x of this.starter) if (!x.steht) { x.a.rennsperre = false; x.a.gesperrt = true; x.a.fahren(0); }
    this.starter = this.starter.filter(x => x.steht);
  }
  rennTakt(t, dt) {
    const S = this.starter, p = this.phase;
    if (p === 'einlesen') {
      if (this.karte) this.setzePhase('aufstellen');
      else if (t - this.seit > 90) this.abbruch('Strecke nicht erkannt. Ist die Bahn geschlossen und sauber?');
      else for (const x of S) if (this.bereit(x, t)) this.tempo(x.a, 400);
    } else if (p === 'aufstellen') {
      for (const x of S) this.aufstellen(x, t);
      if (S.every(x => x.steht && t - x.seit > 1)) { this.gruen = t + 5.6 + Math.random() * 1.4; this.setzePhase('ampel'); }
    } else if (p === 'ampel') {
      this.lichter = Math.min(5, Math.floor(t - this.seit) + 1);
      if (t >= this.gruen) this.gruenesLicht(t);
    } else if (p === 'laufend') {
      for (const x of S) {
        this.zaehlen(x, t);
        if (x.fertig || STUFEN[x.art]) this.computer(x, t);
        else { this.bereit(x, t); if (x.a.ort.falsch && x.a.aufBahn) x.hinweis = 'Falsche Richtung'; }
      }
      if (this.modus !== 'rennen') this.waffenTakt(t, dt);
      const offen = S.filter(x => !x.fertig);
      if (!offen.length || (this.modus === 'kampf' && (offen.length <= 1 || t - this.los > 300)) || (this.endeUm && t > this.endeUm)) {
        for (const x of S) x.a.fahren(0);
        this.freigeben(); this.werten(); this.setzePhase('ergebnis');
      }
    }
  }
  // Turnier: mehrere Rennen, Punkte nach Platz. Wer im Rennen nicht ins Ziel kommt, bekommt keine; im Kampf zählt jeder Platz.
  turnierStart(von) { this.turnier = von > 1 ? {von, nr: 0, stand: []} : null; }
  get turnierFertig() { return !!this.turnier && this.turnier.nr >= this.turnier.von; }
  werten() {
    const T = this.turnier; if (!T || this.turnierFertig) return; const alt = new Map(T.stand.map(q => [q.id, q]));
    this.rangliste().forEach((x, i) => { const q = alt.get(x.a.id) || {id: x.a.id, punkte: 0, siege: 0}, n = this.modus === 'kampf' || x.zeit !== null ? PUNKTE[i] || 0 : 0; alt.set(q.id, {...q, name: x.a.name, farbe: x.a.farbe, modell: x.a.modell, wer: x.wer, art: x.art, punkte: q.punkte + n, siege: q.siege + (n && !i ? 1 : 0), plus: n, zuletzt: i}); });
    const dran = new Set(this.starter.map(x => x.a.id)), stand = [...alt.values()].map(q => dran.has(q.id) ? q : {...q, plus: 0, zuletzt: 9});
    this.turnier = {von: T.von, nr: T.nr + 1, stand: stand.sort((x, y) => y.punkte - x.punkte || y.siege - x.siege || x.zuletzt - y.zuletzt)};
  }
  gruenesLicht(t) {
    this.lichter = 0; this.los = t;
    for (const x of this.starter) { const o = x.a.ort; if (o.i !== null) o.zahl = o.i - this.karte.length; x.a.rennsperre = !!STUFEN[x.art]; x.hinweis = ''; }
    this.setzePhase('laufend');
  }
  bereit(x, t) {
    const a = x.a;
    x.hinweis = !a.da ? 'Keine Verbindung' : a.lader ? 'Steht auf dem Lader' : a.verlorenUm !== null && t - a.verlorenUm < 4 ? 'Von der Bahn. Bitte wieder aufstellen' : '';
    return !x.hinweis;
  }
  tempo(a, v) { if (a.wunsch !== v && !a.wende) a.fahren(v); }
  spurHalten(x, t) {
    const a = x.a; if (t < x.wechsel + 1) return;
    if (a.echt && t - a.echt[1] < 0.3 && Math.abs(a.echt[0] - x.spur) > 15) { x.wechsel = t; a.spurAb(a.echt[0], x.spur); }
    else if (a.zielSpur !== x.spur) { x.wechsel = t; a.spur(x.spur); }
  }
  richtung(x) {
    const a = x.a; if (!a.wende && !(a.ort.falsch && a.ort.i !== null)) return false;
    x.hinweis = 'Wendet'; if (!a.wende) { this.tempo(a, MIN_TEMPO); a.wenden(); }
    return true;
  }
  aufstellen(x, t) {
    const a = x.a, o = a.ort, n = this.karte.length;
    if (x.steht) { if (o.i !== null && o.i !== n - 1) x.steht = false; return; }
    if (!this.bereit(x, t)) { if (a.lader && a.soll) a.fahren(0); return; }
    if (this.richtung(x)) return;
    if (o.i === null) { x.hinweis = 'Sucht seine Position'; this.tempo(a, MIN_TEMPO); return; }
    x.hinweis = 'Fährt zum Start'; this.spurHalten(x, t);
    if (o.i !== n - 1) x.gezaehlt = false;
    else if (o.sauber && !x.gezaehlt) {
      x.gezaehlt = true; x.versuche++;
      if ((a.echt && Math.abs(a.echt[0] - x.spur) <= 20) || x.versuche > 2) { x.steht = true; x.seit = t; x.hinweis = 'Bereit'; a.fahren(0); return; }
    }
    this.tempo(a, n - 1 - o.i <= 2 ? MIN_TEMPO : AUSROLLEN);
  }
  zaehlen(x, t) {
    const o = x.a.ort; if (o.i === null || x.fertig) return;
    const r = Math.floor(o.zahl / this.karte.length) + 1; if (r <= x.runde) return;
    if (x.runde && x.linie !== null) { x.letzte = (o.wechsel - x.linie) / (r - x.runde); x.beste = Math.min(x.beste ?? 1e9, x.letzte); if (r - x.runde === 1 && o.sauber) this.zeitGefahren(x.a, x.letzte); }
    x.runde = r; x.linie = o.wechsel;
    if (r > this.runden && this.modus !== 'kampf') {
      x.runde = this.runden; x.zeit = o.wechsel - this.los; x.spur = x.a.zielSpur; x.a.rennsperre = true; x.a.limit = null;
      this.endeUm = this.endeUm || t + 45;
    }
  }
  computer(x, t) {
    const a = x.a, o = a.ort; if (!this.bereit(x, t) || this.richtung(x)) return;
    if (o.i === null) { this.tempo(a, MIN_TEMPO); return; }
    const k = this.karte, hier = k[o.i], bald = o.f > 0.4 ? k[(o.i + 1) % k.length] : hier, [gerade, kurve] = x.fertig ? [AUSROLLEN, AUSROLLEN] : [this.vmax, Math.min(this.vmax, KURVE_MAX)].map(v => Math.max(MIN_TEMPO, Math.round(v * STUFEN[x.art] || STUFEN.mittel)));
    let v = bald.form === 'gerade' ? gerade : kurve;
    const kampf = this.modus === 'kampf' && !x.fertig;
    if (kampf) { if (t > (x.launeBis || 0)) { x.launeBis = t + 4; x.laune = 0.88 + Math.random() * 0.24; } v = klemm(Math.round(v * x.laune / 25) * 25, MIN_TEMPO, Math.max(MIN_TEMPO, this.vmax)); }
    const vorn = this.davor(x, x.spur), mine = !x.fertig && x.art !== 'leicht' && this.mineVoraus(x, x.spur);
    if (kampf && vorn && !mine && this.spielt(vorn) && t >= vorn.ausBis) v = Math.min(v, Math.max(MIN_TEMPO, Math.floor(vorn.a.ort.v / 25) * 25));  // dranbleiben und schießen
    else if (vorn || mine) {
      const i = SPUREN.reduce((b, s, j) => Math.abs(s - x.spur) < Math.abs(SPUREN[b] - x.spur) ? j : b, 0);
      const ziele = [i - 1, i + 1].filter(j => j >= 0 && j < 4 && !this.davor(x, SPUREN[j], 0.35) && !this.mineVoraus(x, SPUREN[j]));
      if (ziele.length && t > x.wechsel + 1.5) x.spur = SPUREN[ziele[Math.floor(Math.random() * ziele.length)]];
      else if (vorn) v = Math.min(v, Math.max(MIN_TEMPO, Math.floor(vorn.a.ort.v * 0.9 / 50) * 50));
    }
    else if (!x.fertig && this.modus !== 'rennen') {  // jagen: hinter das nächste Auto setzen, sonst eigenes Tempo
      const y = this.beute(x);
      if (y && x.a.zielSpur !== y.a.zielSpur && t > x.wechsel + 2.5 && !this.mineVoraus(x, y.a.zielSpur) && !this.davor(x, y.a.zielSpur, 0.35, y)) x.spur = y.a.zielSpur;

    }
    this.spurHalten(x, t); this.tempo(a, v);
  }
  beute(x) {
    let b = null, bd = REICHWEITE;
    for (const y of this.starter) if (y !== x && this.spielt(y)) { const d = this.abstand(x.a.ort.weg(), y.a.ort.weg()); if (d > 0.3 && d < bd) { b = y; bd = d; } }
    return b;
  }
  abstand(von, nach) { const n = this.karte.length; return mod(nach - von + n / 2, n) - n / 2; }
  davor(x, spur, hinten = 0, ohne = null) {
    return this.starter.find(y => { if (y === x || y === ohne || y.a.ort.i === null || Math.abs(y.a.zielSpur - spur) >= 30) return false; const d = this.abstand(x.a.ort.weg(), y.a.ort.weg()); return d >= -hinten && d <= 0.7 && (d !== 0 || this.starter.indexOf(y) > this.starter.indexOf(x)); });
  }
  rangliste() {
    const s = [...this.starter], w = x => x.a.ort.weg();
    if (this.modus === 'kampf') return s.sort((x, y) => (x.raus !== null) - (y.raus !== null) || (x.raus !== null ? y.raus - x.raus : y.leben - x.leben || y.hp - x.hp || y.abschuesse - x.abschuesse));
    return s.sort((x, y) => (x.zeit === null) - (y.zeit === null) || (x.zeit !== null ? x.zeit - y.zeit : w(y) - w(x)));
  }
  // --- Waffen ---
  melde(art, x, ziel, mehr) { this.ereignisse = [...this.ereignisse, {nr: ++this.nr, art, x, ziel, ...mehr}].slice(-20); }
  spielt(x) { return !x.fertig && x.a.da && x.a.ort.i !== null; }
  ziel(x) {
    const r = x.a.ort.falsch ? -1 : 1, t = this.jetzt(); let b = null, bd = 1e9;
    for (const y of this.starter) { if (y === x || !this.spielt(y) || y.ausBis >= t || Math.abs(y.a.zielSpur - x.a.zielSpur) >= 30) continue; const d = r * this.abstand(x.a.ort.weg(), y.a.ort.weg()); if (d > 0 && d <= REICHWEITE && d < bd) { b = y; bd = d; } }
    return b;
  }
  mineVoraus(x, spur) { return this.minen.some(m => { const d = this.abstand(x.a.ort.weg(), m.weg); return Math.abs(m.spur - spur) <= 25 && d > 0 && d < 0.8; }); }
  feuern(a, waffe) {
    const x = this.starter.find(x => x.a === a), t = this.jetzt();
    if (this.phase !== 'laufend' || this.modus === 'rennen' || !PAUSE[waffe] || !x || !this.spielt(x) || t < x.bereit[waffe] || t < x.ausBis) return;
    x.bereit[waffe] = t + PAUSE[waffe];
    if (waffe === 'blaster') { const y = this.ziel(x); this.melde('schuss', x, y); if (y) this.treffer(y, waffe, x, t); }
    else if (waffe === 'mine') {
      const e = this.minen.filter(m => m.x === x); if (e.length >= 3) this.minen.splice(this.minen.indexOf(e[0]), 1);
      this.minen.push({weg: a.ort.weg() + (a.ort.falsch ? 0.3 : -0.3), spur: a.zielSpur, x, t}); this.melde('mine', x);
    } else { x.schildBis = t + 3; this.melde('schild', x); }
  }
  treffer(y, waffe, von, t) {
    if (t < y.schildBis || t < y.schutzBis) { this.melde('block', von, y); return; }
    y.hp -= SCHADEN[waffe]; y.getroffen++;
    if (y.hp > 0) { y.bremsBis = t + (waffe === 'blaster' ? 0.8 : 1.2); this.bremsen(y, waffe === 'blaster' ? Math.max(300, Math.floor(y.a.wunsch * 0.6)) : 300); this.melde('treffer', von, y); return; }
    y.hp = 0; y.leben--; if (von !== y) von.abschuesse++;
    y.ausBis = y.bremsBis = t + 3; y.schutzBis = t + 5; this.bremsen(y, 300); this.melde('aus', von, y);
    if (this.modus === 'kampf' && y.leben <= 0) { y.raus = t; y.spur = y.a.zielSpur; y.a.rennsperre = true; }
  }
  bremsen(y, v) { y.a.limit = v; if (y.a.soll > v && !y.a.wende) y.a.fahren(y.a.wunsch); }  // nie anhalten, sonst fährt jemand auf
  waffenTakt(t, dt) {
    this.minen = this.minen.filter(m => t - m.t < 30);
    for (const x of this.starter) {
      const a = x.a;
      if (a.limit && t >= x.bremsBis) { a.limit = null; if (x.hp <= 0) x.hp = 100; if (a.soll && a.soll < a.wunsch && !a.wende) a.fahren(a.wunsch); }
      if (this.spielt(x)) {
        const weg = a.ort.weg(), vor = x.wegVorher; x.wegVorher = weg;
        if (vor !== null && t >= x.ausBis) for (const m of this.minen) {
          if ((m.x === x && t - m.t < 2) || Math.abs(m.spur - a.zielSpur) > 25) continue;
          const p = this.abstand(vor, m.weg), q = this.abstand(weg, m.weg);
          if (p * q <= 0 && p !== 0 && Math.abs(p) < 1 && Math.abs(q) < 1) { this.minen = this.minen.filter(z => z !== m); this.melde('knall', m.x, x, {weg: m.weg, spur: m.spur}); this.treffer(x, 'mine', m.x, t); break; }
        }
        if (STUFEN[x.art] && t >= x.ausBis) {
          const lust = () => Math.random() < FEUERLUST[x.art] * dt;
          if (lust() && this.ziel(x)) this.feuern(a, 'blaster');
          if (t >= x.bereit.mine && lust() && this.starter.some(y => { const d = y !== x && this.spielt(y) ? this.abstand(weg, y.a.ort.weg()) : 0; return d < -0.3 && d > -1.5; })) this.feuern(a, 'mine');
          if (x.hp < 60 && lust() && this.starter.some(y => y !== x && this.ziel(y) === x)) this.feuern(a, 'schild');
        }
      } else x.wegVorher = null;
      const z = x.raus !== null || t < x.ausBis ? 'dunkel' : t < x.schildBis ? 'schild' : t < x.bremsBis ? 'rot' : 'farbe';
      if (z !== x.licht && a.da) { x.licht = z; const c = a.farbe, f = [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) / 255 * 14)); a.senden(P.licht(...{dunkel: [0, 0, 0], schild: [14, 14, 14], rot: [14, 0, 0], farbe: f}[z], z === 'rot')); }
    }
  }
}

// --- Funk über Web Bluetooth (Bluefy, Chrome) ---
class BleFunk {
  constructor(geraet) { this.g = geraet; this.id = geraet.id; geraet.addEventListener('gattserverdisconnected', () => this.weg()); this.hoeren = e => { const v = e.target.value; this.daten(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); }; }
  async verbinden() {
    const frist = (p, s) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('Auto antwortet nicht')), s * 1000))]);
    try {
      const server = await frist(this.g.gatt.connect(), 12), d = await frist(server.getPrimaryService(DIENST), 8);
      const lesen = await d.getCharacteristic(LESEN); this.aus = await d.getCharacteristic(SCHREIBEN);
      lesen.removeEventListener('characteristicvaluechanged', this.hoeren); lesen.addEventListener('characteristicvaluechanged', this.hoeren);
      await frist(lesen.startNotifications(), 8);
    } catch (e) { try { this.g.gatt.disconnect(); } catch {} throw e; }
  }
  schreiben(b) { return this.aus.writeValueWithoutResponse ? this.aus.writeValueWithoutResponse(b) : this.aus.writeValue(b); }
  async trennen() { try { this.g.gatt.disconnect(); } catch {} }
}

// --- Simuliertes Auto zum Ausprobieren und Testen ---
const BAHN = [[33, 220, 0], [34, 340, 0], [36, 560, 0], [17, 440, 1], [18, 440, 1], [39, 560, 0], [40, 560, 0], [20, 440, 1], [23, 440, 1]];
class DemoFunk {
  constructor(nr) { this.id = 'demo' + nr; this.i = (6 + nr) % 9; this.s = 0; this.n = 0; this.v = this.soll = 0; this.vers = 0; this.r = 1; this.dreht = false; this.an = false; }
  async verbinden() { this.an = true; }
  async trennen() { this.an = false; }
  async schreiben(d) {
    if (d[0] !== d.length - 1 || d.length > 20) throw new Error('Paketlänge falsch');
    const v = new DataView(d.buffer, d.byteOffset);
    if (d[1] === 0x24) this.soll = v.getInt16(2, true); else if (d[1] === 0x25) this.vers = v.getFloat32(6, true); else if (d[1] === 0x32) this.dreht = true;
    else if (d[1] === 0x1A) this.daten(new Uint8Array([3, 0x1B, 0x6E, 0x0F])); else if (d[1] === 0x18) this.daten(new Uint8Array([5, 0x19, 0x62, 0x30, 0, 0]));
  }
  schritt(dt) {
    if (!this.an) return;
    this.v += klemm(this.soll - this.v, -3000 * dt, 1500 * dt); this.s += this.v * dt;
    const [id, l, d0] = BAHN[this.i], d = d0 * this.r;
    if (this.dreht) { this.dreht = false; this.r = -this.r; this.vers = -this.vers; this.s = l - this.s; this.n = Math.floor(this.s / 150); return; }
    if (this.s > (this.n + 1) * 150 && this.s < l) {
      this.n++; const rw = (this.r < 0) !== !!(this.i % 2), c = klemm(Math.round(this.vers / 9 + 7.5), 0, 15), b = new Uint8Array(17), v = new DataView(b.buffer);
      b[0] = 16; b[1] = 0x27; b[2] = (rw ? 15 - c : c) * 3 + 1; b[3] = id; v.setFloat32(4, this.vers, true); v.setUint16(8, this.v, true); b[10] = rw ? 0x47 : 7; this.daten(b);
    }
    if (this.s >= l) { const b = new Uint8Array(19); b[0] = 18; b[1] = 0x29; b[17] = l / 10 + 3 * d; b[18] = l / 10 - 3 * d; this.i = mod(this.i + this.r, 9); this.s -= l; this.n = 0; this.daten(b); }
  }
}
const K = {DIENST, MODELLE, SPUREN, RADIUS, PAUSE, P, Leser, Ortung, Auto, Spiel, BleFunk, DemoFunk, BAHN, akkuTief, akkuStufe, karteAusRunde, gleicheKarte, schluessel, mod};
if (typeof module !== 'undefined') module.exports = K; else window.Kern = K;
})();
