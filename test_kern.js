// node test_kern.js: Kern mit simulierten Autos in Zeitraffer, dazu eine echte Fahrtaufzeichnung (falls vorhanden)
const K = require('./kern.js'), fs = require('fs'), path = require('path'), assert = require('assert');
const hex = b => Buffer.from(b).toString('hex');
assert.equal(hex(K.P.tempo(500, 1000)), '0624f401e80300'); assert.equal(hex(K.P.wenden()), '03320300'); assert.equal(hex(K.P.sdk()), '03900101'); assert.equal(K.P.licht(14, 0, 0).length, 18); assert.equal(K.P.spur(23).length, 12);
const log = path.join(__dirname, '..', 'logs', 'fahrt_2026-12-26_01-31-00.jsonl');
if (fs.existsSync(log)) {
  const je = {}; for (const z of fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map(JSON.parse)) if (z.r === '<-') (je[z.auto] ??= []).push([z.t, K.P.lesen(new Uint8Array(Buffer.from(z.hex.replaceAll(' ', ''), 'hex')))]);
  const a = Object.values(je).sort((x, y) => y.length - x.length)[0]; let l = new K.Leser(), karte = null;
  for (const [t, m] of a) if (m.art === 'position') { if (l.position(m, t) && !karte) karte = K.karteAusRunde(l.fertig); } else if (m.art === 'uebergang') l.uebergang(m.links, m.rechts); else if (m.art === 'verloren') l.verloren();
  assert.deepEqual(karte.map(t => t.id), [33, 39, 18, 23, 40, 36, 17, 17, 34]);
  const o = new K.Ortung(); let v = 0, gut = 0, alle = 0;
  for (const [t, m] of a) { o.rechnen(karte, t, v, 0); if (m.art === 'position') { v = m.tempo; if (o.i !== null) { alle++; gut += karte[o.i].id === m.teil; } o.position(karte, m); } else if (m.art === 'uebergang') o.uebergang(karte, t); else if (m.art === 'verloren') o.verloren(); }
  assert(alle > 50 && gut / alle > .95); console.log(`echte Fahrt: ${gut} von ${alle} richtig`);
}
async function neu(n) {
  const w = {t: 0}, s = new K.Spiel(() => w.t), f = []; w.s = s; s.funkpause = 0; w.befehle = [];
  for (let i = 1; i <= n; i++) { const d = new K.DemoFunk(i), a = new K.Auto(s, d), alt = d.schreiben.bind(d); a.name = 'A' + i; d.schreiben = b => { if (b[1] === 0x24) w.befehle.push([w.t, i, new DataView(b.buffer).getInt16(2, true)]); return alt(b); }; s.autos.push(a); f.push(d); await a.verbinden(); }
  w.lauf = async (bis, max, text) => { const e = w.t + max; while (!(typeof bis === 'function' ? bis() : w.t >= e)) { assert(w.t < e, 'Zeit abgelaufen: ' + text + ' ' + s.phase + ' ' + s.starter.map(x => x.hinweis)); w.t += .02; for (const d of f) d.schritt(.02); if (Math.round(w.t * 50) % 2 === 0) s.takt(); await null; await null; } };
  w.f = f; return w;
}
(async () => {
  let w = await neu(3), s = w.s, [A, B, C] = s.autos;
  s.waehlen(A); await w.lauf(null, .2); s.gas = .5; await w.lauf(() => A.soll === 500, 1, 'Gas'); s.lenken(1); assert.equal(A.zielSpur, 23); s.spurWahl(0); assert.equal(A.zielSpur, -68);
  assert.equal(A.version, 12386); assert.equal(K.P.tempo(500, 1000, true).length, 8);
  s.ego.name = 'Anna'; s.spurWahl(1); await w.lauf(() => s.karte && s.bestenliste().length, 60, 'Bestzeit frei'); let bz = s.bestenliste()[0]; assert(bz.name === 'Anna' && bz.auto === 'A1' && bz.zeit > 5 && s.rekord.platz === 1, JSON.stringify(bz)); const k0 = s.karte, um = {rechts: 'links', links: 'rechts'};
  assert.equal(K.schluessel(k0), K.schluessel([...k0].reverse().map(t => ({...t, form: um[t.form] || t.form})))); s.zeitGefahren(A, 1); s.zeitGefahren(A, 99); s.zeitGefahren(B, 6); assert(s.bestenliste().length === 1 && s.bestenliste()[0] === bz); s.gas = 0; await w.lauf(null, .5); s.setzeKarte(null); console.log('Bestzeiten ok', bz.zeit);
  w.befehle.length = 0; for (let i = 0; i < 100; i++) { s.gas = .1 + (i % 10) / 11; await w.lauf(null, .02); } assert(w.befehle.length <= 12 && w.befehle.length >= 6, w.befehle.length);
  s.gas = 0; await w.lauf(null, .1); assert.equal(w.befehle.at(-1)[2], 0); await w.lauf(null, 1); assert.equal(w.befehle.at(-1)[2], 0); console.log('Fahren ok');
  const arten = {demo1: 'ich', demo2: 'schwer', demo3: 'leicht'}; assert(!s.starten({}, 2, 'rennen') && s.hinweis);
  assert(s.starten(arten, 2, 'rennen')); assert.equal(s.phase, 'einlesen'); await w.lauf(null, .2); s.gas = 1;
  await w.lauf(() => s.phase === 'aufstellen', 60, 'einlesen'); assert.equal(s.karte.length, 9); w.f[2].dreht = true; await w.lauf(() => C.wende, 20, 'falsch herum');
  await w.lauf(() => s.phase === 'ampel', 90, 'aufstellen'); for (const a of s.autos) assert(a.soll === 0 && a.ort.i === 8 && !a.ort.falsch); assert.equal(new Set(w.f.map(d => Math.round(d.vers))).size, 3);
  await w.lauf(() => s.phase === 'laufend', 8, 'ampel'); await w.lauf(() => A.soll === 700, 1, 'Start');
  await w.lauf(() => A.ort.zahl >= 1, 9, 'Linie'); A.empfang(new Uint8Array([1, 0x2B])); assert.equal(A.soll, 0); s.gas = 0; await w.lauf(null, .2); s.gas = 1;
  await w.lauf(() => s.phase === 'ergebnis', 90, 'Rennen'); let r = s.rangliste(); assert(r.every(x => x.zeit > 0 && x.runde === 2) && r[2].a === C); await w.lauf(null, 1); assert(s.autos.every(a => !a.soll)); console.log('Rennen ok', r.map(x => x.a.name + ' ' + x.zeit.toFixed(1)).join(', '));
  s.gas = 0; await w.lauf(null, .2); s.starten(arten, 3, 'waffen'); await w.lauf(null, 1); s.stopp(); await w.lauf(null, .5); assert(!s.phase && s.autos.every(a => !a.soll && !a.rennsperre)); console.log('Stopp ok');
  const g = {id: 'g', name: 'Ben', a: null, gas: 0, treibt: false}; s.gaeste.push(g); s.waehlen(B, g); assert(s.fahrerVon(B) === g && s.ich === A); s.starten({demo1: 'ich', demo2: 'gast'}, 2, 'rennen'); await w.lauf(() => s.phase === 'laufend', 90, 'Gaststart'); assert.equal(s.starter.find(x => x.a === B).wer, 'Ben');
  s.gas = .5; g.gas = 1; await w.lauf(() => B.soll === 700 && A.soll === 500, 1, 'Gast fährt'); s.lenken(-1, B); await w.lauf(null, 1); s.loslassen(g); assert(B.rennsperre && !g.a); await w.lauf(() => B.soll > 500 && B.soll < 700, 3, 'Computer übernimmt'); await w.lauf(() => s.phase === 'ergebnis', 90, 'Gastrennen'); s.gaeste = []; s.setzePhase(''); s.gas = 0; await w.lauf(null, .3); console.log('Gast ok'); bz = s.bestenliste(); assert(bz.some(q => q.name === 'Anna') && !bz.some(q => q.auto === 'A3') && bz.every((q, i) => !i || q.zeit >= bz[i - 1].zeit), JSON.stringify(bz));
  // Waffenregeln an festen Stellen
  s.starten({demo1: 'ich', demo2: 'mittel', demo3: 'leicht'}, 5, 'waffen'); s.gruenesLicht(w.t); const [a, b] = [A, B].map(q => s.starter.find(x => x.a === q)), T = d => s.waffenTakt(w.t += d, 0);
  const setz = (q, weg, sp) => { Object.assign(q.ort, {zahl: Math.floor(weg), i: K.mod(Math.floor(weg), 9), f: weg % 1, v: 0, falsch: false}); q.zielSpur = sp; }, stell = (x = .5, y = 1.2, sp = 23) => { setz(A, x, 23); setz(B, y, sp); setz(C, 5.5, -68); a.bereit = {blaster: 0, mine: 0, schild: 0}; b.bereit = {...a.bereit}; };
  B.fahren(1000); stell(); s.feuern(A, 'blaster'); assert(b.hp === 80 && B.soll === 600); s.feuern(A, 'blaster'); assert.equal(b.hp, 80); T(1); assert(B.soll === 1000 && !B.limit);
  for (const q of [[.5, 1.2, -23], [.5, 2.3, 23], [1.2, .5, 23]]) { stell(...q); s.feuern(A, 'blaster'); assert.equal(b.hp, 80, q); } stell(8.7, 9.4); s.feuern(A, 'blaster'); assert.equal(b.hp, 60);
  stell(); s.feuern(B, 'schild'); s.feuern(A, 'blaster'); assert(b.hp === 60 && s.ereignisse.at(-1).art === 'block'); T(4);
  stell(2.5, 2); T(.1); s.feuern(A, 'mine'); stell(3, 2.1); T(.1); assert.equal(b.hp, 60); stell(3, 2.3); T(.1); assert(b.hp === 25 && !s.minen.length && B.soll === 300);
  for (let i = 0; i < 2; i++) { stell(); s.feuern(A, 'blaster'); } assert(b.hp === 0 && a.abschuesse === 1); T(3.1); assert.equal(b.hp, 100); stell(); s.feuern(A, 'blaster'); assert.equal(b.hp, 100); s.stopp(); console.log('Waffen ok');
  const dauer = []; for (let k = 0; k < 12; k++) { const q = await neu(3), z = q.s; z.starten({demo1: 'leicht', demo2: 'schwer', demo3: 'mittel'}, 3, 'kampf'); await q.lauf(() => z.phase === 'laufend', 200, 'Kampfstart'); const t0 = q.t; await q.lauf(() => z.phase === 'ergebnis', 310, 'Kampf'); dauer.push([Math.round(q.t - t0), z.rangliste()[0].art]); }
  console.log('Kampfdauer (s) und Sieger:', dauer.map(x => x.join(' ')).join(', ')); assert(dauer.filter(x => x[0] < 295).length >= 9, 'Kämpfe zu lang');
  w = await neu(3); s = w.s; s.starten({demo1: 'leicht', demo2: 'schwer', demo3: 'mittel'}, 3, 'kampf'); await w.lauf(() => s.phase === 'laufend', 200, 'Kampfstart'); await w.lauf(() => s.phase === 'ergebnis', 310, 'Kampf');
  r = s.rangliste(); assert(s.autos.every(q => !q.limit)); console.log('Kampf ok nach', Math.round(w.t), 's:', r.map(x => `${x.a.name} ${x.leben} Leben ${x.abschuesse} Abschüsse`).join(', '));
  // Turnier: zwei Rennen, Punkte nach Platz, danach zählt nichts mehr dazu
  w = await neu(3); s = w.s; s.turnierStart(2); for (let k = 1; k <= 2; k++) { assert(s.starten({demo1: 'leicht', demo2: 'schwer', demo3: 'mittel'}, 1, 'rennen')); await w.lauf(() => s.phase === 'ergebnis', 260, 'Turnierrennen'); assert(s.turnier.nr === k && s.turnierFertig === (k === 2)); assert.equal(s.turnier.stand.reduce((n, q) => n + q.punkte, 0), 10 * k); assert.equal(s.turnier.stand.reduce((n, q) => n + q.siege, 0), k); await w.lauf(null, 1); }
  s.werten(); assert(s.turnier.nr === 2 && s.turnier.stand.every((q, i, l) => !i || l[i - 1].punkte >= q.punkte)); s.turnierStart(0); assert(!s.turnier); console.log('Turnier ok');
  // Akku: Warnung unter 3,6 V, erst ab 3,7 V wieder weg; Abriss wird einmal gemeldet, gewolltes Trennen nicht
  w = await neu(1); s = w.s; { const a = s.autos[0], mv = v => a.empfang(new Uint8Array([3, 0x1B, v & 255, v >> 8])); let n = 0; a.gewollt = true; a.abgerissen = () => n++; mv(3650); assert(!a.akkuTief); mv(3550); assert(a.akkuTief); mv(3650); assert(a.akkuTief); mv(3720); assert(!a.akkuTief);
  a.funk.weg(); a.funk.weg(); assert.equal(n, 1); await w.lauf(() => a.da, 10, 'Wiederverbinden'); a.gewollt = false; a.funk.weg(); assert.equal(n, 1); console.log('Akku ok'); }
  console.log('ALLES OK'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
