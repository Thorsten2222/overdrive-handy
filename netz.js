// Mehrere Handys: Der Gastgeber funkt mit den Autos und führt das Spiel, Gäste sind Lenkrad mit eigener Anzeige.
// PeerJS vermittelt nur das Kennenlernen; danach sprechen die Handys in der Regel direkt miteinander.
(() => {
const {Spiel, Ortung, SPUREN, PAUSE, P} = Kern;
const STUMM = 1, MAX_GAESTE = 4, zahl = (x, ersatz = 0) => Number.isFinite(x) ? x : ersatz, farbe = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#d5dae0', text = (x, n) => String(x ?? '').slice(0, n);
const zufall = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');

class Gastgeber {
  constructor(spiel) { this.s = spiel; this.code = 'overdrive-' + zufall(14); this.bereit = false; this.fehler = ''; this.naechster = 0; this.nr = 0; }
  oeffnen() {
    if (this.peer) return;
    const p = this.peer = new Peer(this.code);
    p.on('open', () => { this.bereit = true; this.fehler = ''; });
    p.on('disconnected', () => { this.bereit = false; setTimeout(() => { if (!p.destroyed) p.reconnect(); }, 2000); });
    p.on('error', e => { this.fehler = e.type === 'network' || e.type === 'server-error' ? 'Vermittlung nicht erreichbar. Hat dieses Handy Internet?' : e.type === 'browser-incompatible' ? 'Dieser Browser kann sich nicht mit anderen Handys verbinden.' : 'Verbindungsfehler: ' + e.type; if (p.destroyed) { this.peer = null; this.bereit = false; } });
    p.on('connection', v => this.neuerGast(v));
  }
  neuerGast(v) {
    const m = v.metadata || {}, id = text(m.id, 40);
    for (const g of [...this.s.gaeste]) if (g.id === id) { this.weg(g); g.v.close(); }  // dasselbe Handy nach Neuladen
    if (this.s.gaeste.length >= MAX_GAESTE) { v.on('open', () => v.close()); return; }
    const g = {id, name: text(m.name, 16).trim() || T('Gast'), v, a: null, gas: 0, treibt: false, zuletzt: this.s.jetzt(), karte: undefined};
    v.on('open', () => { if (!this.s.gaeste.includes(g)) this.s.gaeste.push(g); this.zurueckgeben(g); });
    v.on('data', d => { try { this.befehl(g, d); } catch {} });
    v.on('close', () => this.weg(g)); v.on('error', () => this.weg(g));
  }
  // Nach einem Verbindungsabriss mitten im Rennen bekommt der Gast sein Auto vom Computer zurück
  zurueckgeben(g) {
    const s = this.s, x = s.aktiv && s.starter.find(x => x.gast === g.id && !x.fertig && !s.fahrerVon(x.a)); if (!x) return;
    x.gast = null; x.art = 'gast'; x.wer = g.name; s.waehlen(x.a, g); x.a.rennsperre = s.phase !== 'laufend';
  }
  weg(g) { const x = g.a && this.s.aktiv && this.s.starter.find(x => x.a === g.a); if (x) x.gast = g.id; this.s.loslassen(g); this.s.gaeste = this.s.gaeste.filter(x => x !== g); }
  befehl(g, d) {
    const s = this.s, a = g.a; g.zuletzt = s.jetzt(); if (!d || typeof d !== 'object') return;
    if (d.w === 'gas') g.gas = Math.max(0, Math.min(1, zahl(d.x)));
    else if (d.w === 'waehlen') { const n = s.autos.find(q => q.id === d.x); if (n && n.da && !s.aktiv && !s.fahrerVon(n)) { s.loslassen(g); s.waehlen(n, g); } }
    else if (d.w === 'los') s.loslassen(g);
    else if (d.w === 'name') g.name = text(d.x, 16).trim() || T('Gast');
    else if (!a) return;
    else if (d.w === 'lenk') s.lenken(d.x > 0 ? 1 : -1, a);
    else if (d.w === 'spur') s.spurWahl(Math.round(zahl(d.x)), a);
    else if (d.w === 'feuer') s.feuern(a, d.x);
    else if (d.w === 'wenden') { if (!a.rennsperre) a.wenden(); }
    else if (d.w === 'licht' && Array.isArray(d.x)) a.senden(P.licht(...d.x.slice(0, 3).map(q => Math.max(0, Math.min(14, zahl(q) | 0))), true));
  }
  takt() {
    const s = this.s, t = s.jetzt(); if (!s.gaeste.length) return;
    for (const g of s.gaeste) if (g.gas && t - g.zuletzt > STUMM) g.gas = 0;  // Funkstille: Gas weg
    if (t < this.naechster) return; this.naechster = t + 0.09;
    const z = this.zustand(t);
    for (const g of s.gaeste) {
      if (!g.v.open || (g.v.dataChannel && g.v.dataChannel.bufferedAmount > 60000)) continue;  // hängende Leitung nicht vollstopfen
      const neu = g.karte !== s.karte, zn = neu || g.zeiten !== s.zeiten; g.karte = s.karte; g.zeiten = s.zeiten;
      try { g.v.send({...z, ich: g.a ? g.a.id : null, ...(neu ? {karte: s.karte} : {}), ...(zn ? {zeiten: s.bestenliste()} : {})}); } catch {}
    }
  }
  zustand(t) {
    const s = this.s, r = x => Math.round(x * 1000) / 1000;
    return {t: r(t), phase: s.phase, modus: s.modus, runden: s.runden, lichter: s.lichter, los: r(s.los), hinweis: s.hinweis, vmax: s.vmax, rennNr: s.rennNr, turnier: s.turnier, rekord: s.rekord && t < s.rekord.bis ? {a: s.rekord.a.id, zeit: s.rekord.zeit, platz: s.rekord.platz, bis: s.rekord.bis} : null,
      autos: s.autos.map(a => { const f = s.fahrerVon(a); return {id: a.id, name: a.name, farbe: a.farbe, modell: a.modell, da: a.da, lader: a.lader, akku: a.akku, wende: !!a.wende, blind: a.blind, gesperrt: a.gesperrt, sperre: a.rennsperre, soll: a.soll, spur: a.zielSpur, bahn: a.aufBahn, wer: f ? f.name : '', o: [a.ort.i, a.ort.zahl, r(a.ort.f), Math.round(a.ort.v), a.ort.falsch], l: [a.leser.letzte, a.leser.beste]}; }),
      starter: s.starter.map(x => ({id: x.a.id, art: x.art, wer: x.wer, steht: x.steht, runde: x.runde, letzte: x.letzte, beste: x.beste, zeit: x.zeit, hinweis: x.hinweis, hp: x.hp, leben: x.leben, abschuesse: x.abschuesse, getroffen: x.getroffen, bereit: x.bereit, schildBis: x.schildBis, ausBis: x.ausBis, raus: x.raus})),
      minen: s.minen.map(m => [r(m.weg), m.spur, m.x.a.id]), ereignisse: s.ereignisse.map(e => ({nr: e.nr, art: e.art, x: e.x.a.id, ziel: e.ziel ? e.ziel.a.id : null, weg: e.weg, spur: e.spur}))};
  }
}

// Spiegelt das Spiel des Gastgebers und schickt nur eigene Befehle; hat dieselben Felder wie Spiel, damit die Anzeige gleich bleibt
class GastSpiel extends Spiel {
  constructor(code, id, name) {
    super(() => performance.now() / 1000 + this.versatz); this.versatz = 0; this.gast = true; this.code = code; this.id = id; this.name = name; this.offen = false; this.empfangen = -9; this.fehler = ''; this.gasUm = 0; this.neu = () => {}; this.verbinden();
  }
  verbinden() {
    this.offen = false; clearTimeout(this.uhr);
    if (!this.peer || this.peer.destroyed) {
      this.peer = new Peer(); this.peer.on('open', () => this.waehlenVerbindung());
      this.peer.on('error', e => { this.fehler = e.type === 'peer-unavailable' ? 'Das erste Handy ist nicht erreichbar. Ist die Seite dort offen? Sonst den QR-Code neu scannen.' : e.type === 'browser-incompatible' ? 'Dieser Browser kann sich nicht mit anderen Handys verbinden.' : 'Keine Verbindung. Hat dieses Handy Internet?'; this.nochmal(); });
      this.peer.on('disconnected', () => { if (!this.peer.destroyed && !this.offen) this.nochmal(); });
    } else if (this.peer.disconnected) { this.peer.destroy(); this.verbinden(); } else if (this.peer.open) this.waehlenVerbindung();
  }
  waehlenVerbindung() {
    if (this.v) { const alt = this.v; this.v = null; alt.close(); }
    const v = this.v = this.peer.connect(this.code, {reliable: true, serialization: 'json', metadata: {id: this.id, name: this.name}});
    v.on('open', () => { if (v !== this.v) return; this.offen = true; this.fehler = ''; this.empfangen = performance.now() / 1000; clearTimeout(this.uhr); });
    v.on('data', d => { if (v === this.v) this.zustand(d); }); v.on('close', () => { if (v === this.v) { this.offen = false; this.nochmal(); } });
    clearTimeout(this.uhr); this.uhr = setTimeout(() => { if (!this.offen) this.verbinden(); }, 12000);
  }
  nochmal() { clearTimeout(this.uhr); this.uhr = setTimeout(() => this.verbinden(), 2500); }
  bestenliste() { return this.liste || []; }
  sag(w, x) { if (this.offen && this.v.open) this.v.send({w, x}); }
  zustand(d) {
    const jetzt = performance.now() / 1000, sprung = zahl(d.t) - jetzt; this.empfangen = jetzt;
    this.versatz = Math.abs(sprung - this.versatz) > 0.5 ? sprung : this.versatz + (sprung - this.versatz) * 0.1;
    if ('karte' in d) this.karte = Array.isArray(d.karte) && d.karte.length < 200 ? d.karte.map(q => ({id: zahl(q.id), form: text(q.form, 8), rw: !!q.rw, laenge: zahl(q.laenge, 560) || 560})) : null;
    const alt = new Map(this.autos.map(a => [a.id, a])), n = this.karte ? this.karte.length : 1;
    this.autos = d.autos.slice(0, 20).map(q => {
      const a = alt.get(q.id) || {id: q.id, ort: new Ortung(), wenden: () => this.sag('wenden'), senden: () => {}};
      const [i, z, f, v, falsch] = q.o; Object.assign(a.ort, {i: i === null || !this.karte ? null : Kern.mod(zahl(i), n), zahl: zahl(z), f: zahl(f), v: zahl(v), falsch: !!falsch});
      return Object.assign(a, {name: text(q.name, 30), farbe: farbe(q.farbe), modell: q.modell === null ? null : zahl(q.modell), da: !!q.da, status: q.da ? 'verbunden' : 'getrennt', lader: !!q.lader, akku: q.akku ? zahl(q.akku) : null, akkuTief: Kern.akkuTief(zahl(q.akku), !!a.akkuTief), wende: !!q.wende, blind: !!q.blind, gesperrt: !!q.gesperrt, rennsperre: !!q.sperre, soll: zahl(q.soll), zielSpur: zahl(q.spur), aufBahn: !!q.bahn, wer: text(q.wer, 16), leser: {letzte: q.l[0], beste: q.l[1]}});
    });
    const auto = i => this.autos.find(a => a.id === i);
    const starter = d.starter.slice(0, 4).flatMap(q => { const a = auto(q.id); if (!a) return []; const x = this.starter.find(x => x.a === a) || this.neuerStarter(a, q.art); const {id, ...rest} = q; for (const k of ['art', 'wer', 'steht', 'runde', 'letzte', 'beste', 'zeit', 'hinweis', 'hp', 'leben', 'abschuesse', 'getroffen', 'bereit', 'schildBis', 'ausBis', 'raus']) x[k] = rest[k]; x.hp = zahl(x.hp); x.leben = Math.max(0, Math.min(3, zahl(x.leben))); return [x]; });
    const wer = i => starter.find(x => x.a.id === i);
    Object.assign(this, {starter, phase: text(d.phase, 12), modus: text(d.modus, 8), runden: zahl(d.runden, 3), lichter: zahl(d.lichter), los: zahl(d.los), hinweis: text(d.hinweis, 200), vmax: zahl(d.vmax, 700), rennNr: zahl(d.rennNr),
      minen: d.minen.slice(0, 20).flatMap(([weg, spur, i]) => wer(i) ? [{weg: zahl(weg), spur: zahl(spur), x: wer(i)}] : []), ereignisse: d.ereignisse.flatMap(e => wer(e.x) ? [{nr: zahl(e.nr), art: text(e.art, 8), x: wer(e.x), ziel: wer(e.ziel), weg: zahl(e.weg), spur: zahl(e.spur)}] : [])});
    if (Array.isArray(d.zeiten)) this.liste = d.zeiten.slice(0, 10).map(q => ({name: text(q.name, 16), auto: text(q.auto, 30), farbe: farbe(q.farbe), zeit: zahl(q.zeit), tempo: zahl(q.tempo), tag: text(q.tag, 10)}));
    const U = d.turnier; this.turnier = U && Array.isArray(U.stand) ? {von: zahl(U.von), nr: zahl(U.nr), stand: U.stand.slice(0, 20).map(q => ({id: q.id, name: text(q.name, 30), farbe: farbe(q.farbe), modell: q.modell === null ? null : zahl(q.modell), wer: text(q.wer, 16), art: text(q.art, 8), punkte: zahl(q.punkte), siege: zahl(q.siege), plus: zahl(q.plus)}))} : null;
    this.rekord = d.rekord ? {a: auto(d.rekord.a), zeit: zahl(d.rekord.zeit), platz: zahl(d.rekord.platz), bis: zahl(d.rekord.bis)} : null;
    this.ego.a = d.ich ? auto(d.ich) || null : null; this.neu();
  }
  takt() {
    const t = performance.now() / 1000;
    if (this.offen && t - this.empfangen > 5) { this.offen = false; this.fehler = 'Verbindung verloren.'; this.verbinden(); }
    if (t >= this.gasUm + 0.1) this.gasTakt();
  }
  gasTakt() { this.gasUm = performance.now() / 1000; if (this.ich) this.sag('gas', this.gas); }
  lenken(r) { this.sag('lenk', r); }
  spurWahl(i) { this.sag('spur', i); }
  feuern(a, w) { this.sag('feuer', w); }
  waehlen(a) { this.gas = 0; if (a) this.sag('waehlen', a.id); else { this.ego.a = null; this.sag('los'); } }
  stopp() { this.gas = 0; this.gasTakt(); }
}
window.Netz = {Gastgeber, GastSpiel, zufall};
})();
