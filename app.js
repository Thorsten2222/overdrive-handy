// Oberfläche der Handy-Fassung. Alle Regeln stehen in kern.js.
const {Auto, Spiel, BleFunk, DemoFunk, MODELLE, SPUREN, RADIUS: R0, PAUSE, P, mod, DIENST} = Kern;
const $ = i => document.getElementById(i), NS = 'http://www.w3.org/2000/svg', FARBEN = ['#2f8fff', '#ff5a4f', '#35c46a', '#ffc531', '#b07cff', '#ff8a2b', '#25c9d0', '#ff6fb5', '#d5dae0'];
const lies = (k, x) => { try { const v = localStorage['od_' + k]; return v === undefined ? x : JSON.parse(v); } catch { return x; } }, merk = (k, v) => { try { localStorage['od_' + k] = JSON.stringify(v); } catch {} };
const el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; };
const schrift = c => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b > .18 ? '#101214' : '#fff'; };
const faerbe = (e, c) => { e.style.setProperty('--c', c); e.style.setProperty('--rohc', c); e.style.setProperty('--ct', schrift(c)); e.style.setProperty('--ci', '#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*.6).toString(16).padStart(2,'0')).join('')); };
// Zustand auf den Waffenknöpfen: Ziel, Nachladen, aktiver Schild, liegende Minen
function waffenText(b,frei,laden,ziel,schildRest,minen){const k=b.dataset.w,rest=laden*PAUSE[k],scharf=frei&&k==='blaster'&&!!ziel,an=frei&&k==='schild'&&schildRest>0;b.classList.toggle('scharf',scharf);b.classList.toggle('aktiv',an);
 const t=an?T('aktiv, ')+Math.ceil(schildRest)+' s':scharf?ziel:rest>=.2&&k!=='blaster'?T('lädt, ')+Math.ceil(rest)+' s':k==='blaster'?T('kein Ziel'):k==='mine'&&minen?minen+(minen>1?T(' liegen'):T(' liegt')):T('bereit'),e=b.lastElementChild;if(e.textContent!==t)e.textContent=t}
const sek = t => t == null ? '–' : t < 60 ? Sprache.komma(t.toFixed(2)) : Math.floor(t / 60) + ':' + Sprache.komma((t % 60).toFixed(2)).padStart(5, '0');
const setz = (e, t) => { if (e.textContent !== t) e.textContent = t; }, kraftfarbe = h => h > 50 ? '#35d06a' : h > 25 ? '#ffc531' : '#e5383b';
const gastCode = (location.hash.match(/^#g=(overdrive-[a-z0-9]{14})$/) || [])[1]; let ichId = lies('id', ''); if (!ichId) { ichId = Netz.zufall(16); merk('id', ichId); }
const s = gastCode ? new Netz.GastSpiel(gastCode, ichId, lies('name', '')) : new Spiel(() => performance.now() / 1000), netz = gastCode ? null : new Netz.Gastgeber(s); if (netz) s.ego.name = lies('name', '') || T('Gastgeber');
let demo = false, demos = [], seite = 'garage';
let bekannt = lies('autos', {}); if (!gastCode) s.karte = lies('karte', null); if (!gastCode) { s.zeiten = lies('zeiten', {}); s.zeitenNeu = () => { if (!demo) merk('zeiten', s.zeiten); }; } s.karteNeu = k => { if (!demo) merk('karte', k); };

const klick = () => Ton.spiel('tipp');
let wach = null; async function wachbleiben(an) { try { if (an && !wach) { wach = await navigator.wakeLock.request('screen'); wach.onrelease = () => { wach = null; }; } else if (!an && wach) wach.release(); } catch {} }
function zeige(n) { seite = n; for (const x of ['garage', 'setup', 'fahrt', 'ende']) $(x).hidden = x !== n; wachbleiben(n === 'fahrt'); stand = ''; }

// --- Akku ---
const volt = mv => Sprache.komma((mv / 1000).toFixed(2)) + ' V', akkuBild = a => { const n = a.akkuTief ? 1 : Kern.akkuStufe(a.akku), c = a.akkuTief ? '#ff5a4f' : n > 2 ? '#35d06a' : '#ffc531'; return `<svg viewBox="0 0 34 16" aria-hidden="true"><rect x="1" y="1" width="28" height="14" rx="4" fill="#0b0e13" stroke="#dfe4ea" stroke-width="1.5"/><rect x="30.500" y="5" width="3" height="6" rx="1" fill="#dfe4ea"/>` + Array.from({length: n}, (_, i) => `<rect x="${3.5 + i * 6}" y="3.500" width="5" height="9" rx="1" fill="${c}"/>`).join('') + '</svg>'; };
// Verbindungsabrisse des Tages mit letzter Spannung, damit man leere Akkus von Funkstörungen unterscheiden kann
let abrisse = lies('abrisse', {}); const heute = () => new Date().toDateString();
const abriss = a => { const alt = abrisse[a.id]; abrisse[a.id] = {tag: heute(), n: alt && alt.tag === heute() ? alt.n + 1 : 1, uhr: new Date().toTimeString().slice(0, 5), akku: a.akku}; if (!demo) merk('abrisse', abrisse); };
const abrissText = a => { const q = abrisse[a.id]; return q && q.tag === heute() ? T('Verbindung heute abgerissen: ') + q.n + '×, ' + T('zuletzt ') + q.uhr + (q.akku ? T(' bei ') + volt(q.akku) : '') : ''; };

// --- Garage ---
let stand = '';
const autoName = a => a.name === 'Neues Auto' ? T(a.name) : a.name;
const fahrerName = a => gastCode ? a.wer : (s.fahrerVon(a) || {name: ''}).name;
function garage() {
  const z = s.autos.map(a => [a.id, a.name, a.farbe, a.modell, a.status, a.gewollt, a.akku && Math.round(a.akku / 50), a.akkuTief, abrissText(a), a.lader, a.fehler, fahrerName(a)]).join('|') + s.aktiv; if (z === stand) return; stand = z;
  $('keins').hidden = s.autos.length > 0; $('rennen').hidden = !!gastCode || !s.autos.some(a => a.da);
  $('autos').replaceChildren(...s.autos.map(a => {
    const e = el('div', a.da ? 'wagen karte3d' : 'wagen karte3d fern zu'), n = el('button', 'nimm'), t = el('span'), b = el('span', 'bild'), m = el('button', 'mehr', T('Ändern')); faerbe(e, a.farbe); b.innerHTML = autoPortrait(a.modell, a.farbe);
    t.append(el('b', 'nn', autoName(a)), el('small', '', !a.da ? (a.status === 'verbindet' ? T('verbindet …') : a.fehler ? T('Keine Verbindung: ') + T(a.fehler) : T('getrennt, wird gesucht')) : fahrerName(a) ? fahrerName(a) + T(' fährt') : a.lader ? T('steht auf dem Lader') : gastCode && s.aktiv ? T('Rennen läuft gerade') : a.akku ? T('Akku ') + volt(a.akku) : T('bereit')));
    if (a.da && a.akku) { const q = el('span', 'akku'); q.innerHTML = akkuBild(a); t.firstChild.after(q); if (a.akkuTief && !a.lader) t.append(el('small', 'schwach', T('Akku schwach, bitte laden'))); } if (abrissText(a)) t.append(el('small', 'abriss', abrissText(a)));
    n.append(t, b); if (gastCode) m.hidden = true; n.disabled = !!fahrerName(a) || (!!gastCode && (!a.da || s.aktiv)); n.onclick = () => { if (!a.da) { a.naechster = 0; a.gewollt = true; return; } klick(); s.waehlen(a); kippStart(); if (gastCode) wunsch = a.id; else zeige('fahrt'); }; m.onclick = () => bearbeiten(a); e.append(n, m); return e; }));
}
function anlegen(funk) {
  const a = new Auto(s, funk), b = bekannt[funk.id] || {}; a.modell = b.modell ?? null; a.farbe = b.farbe || FARBEN.find(f => !s.autos.some(x => x.farbe === f)) || FARBEN[8]; a.name = b.name || MODELLE[a.modell] || 'Neues Auto'; a.abgerissen = abriss; s.autos.push(a); return a;
}
const sichern = a => { if (!demo) { bekannt[a.id] = {modell: a.modell, farbe: a.farbe, name: a.name}; merk('autos', bekannt); } };
$('dazu').onclick = async () => {
  klick(); $('gwarn').textContent = '';
  let g; try { g = await navigator.bluetooth.requestDevice({filters: [{services: [DIENST]}]}); } catch (e) { if (e.name !== 'NotFoundError') $('gwarn').textContent = T('Suche fehlgeschlagen: ') + e.message; return; }
  if (demo) { for (const a of s.autos) a.trennen(); s.autos = []; demos = []; demo = false; s.karte = lies('karte', null); s.zeiten = lies('zeiten', {}); }
  let a = s.autos.find(x => x.id === g.id); if (!a) a = anlegen(new BleFunk(g)); await a.verbinden(); if (a.da && a.modell === null) bearbeiten(a);
};
$('demo').onclick = async () => { klick(); s.stopp(); for (const a of s.autos) a.trennen(); demo = true; demos = [1, 2, 3].map(n => new DemoFunk(n)); s.autos = []; s.karte = null; s.zeiten = {}; for (const [i, d] of demos.entries()) { const a = anlegen(d); a.modell = [8, 9, 15][i]; a.name = MODELLE[a.modell]; await a.verbinden(); } };
if (!gastCode) (async () => { try { for (const g of await navigator.bluetooth.getDevices()) if (bekannt[g.id] && !demo) anlegen(new BleFunk(g)).gewollt = true; } catch {} })();
let blatt = null;
// Farbe, in der das echte Auto verkauft wurde (nächste Kennfarbe), nur als Vorschlag
const ORIGINAL = {8: 0, 9: 1, 10: 1, 11: 2, 12: 8, 14: 2, 15: 2, 16: 1, 17: 0, 18: 8, 19: 8, 1: 3, 2: 8, 3: 1, 4: 0};
function bearbeiten(a) {
  let frei = !bekannt[a.id]; const lack = k => +k === a.modell ? a.farbe : FARBEN[ORIGINAL[k]], malen = () => { for (const m of $('modelle').children) { const i = m.querySelector('img'), u = autoFoto(+m.dataset.w, lack(m.dataset.w)); if (i && u) i.src = u; } };
  blatt = a; $('blatt').hidden = false; $('blatt').scrollTop = 0; faerbe($('blatt'), a.farbe); a.senden(P.licht(14, 14, 14, true)); $('bname').value = a.name === MODELLE[a.modell] || a.name === 'Neues Auto' ? '' : a.name;
  const auf = (k, w, liste) => liste.map(b => { b.setAttribute('aria-pressed', String(b.dataset.w) === String(w)); return b; });
  $('modelle').replaceChildren(...auf(0, a.modell, Object.entries(MODELLE).sort((x, y) => (+x[0] < 5) - (+y[0] < 5)).map(([k, n]) => { const b = el('button'); b.dataset.w = k; b.innerHTML = autoPortrait(+k, lack(k)); b.append(n); b.onclick = () => { const alt = MODELLE[a.modell]; a.modell = +k; if (a.name === alt || a.name === 'Neues Auto') a.name = n; auf(0, k, [...$('modelle').children]); const f = FARBEN[ORIGINAL[k]]; if (frei && !s.autos.some(x => x !== a && x.farbe === f)) { a.farbe = f; faerbe($('blatt'), f); auf(0, f, [...$('farben').children]); } malen(); }; return b; })));
  $('farben').replaceChildren(...auf(0, a.farbe, FARBEN.map(f => { const b = el('button'); b.dataset.w = f; b.style.setProperty('--f', f); b.ariaLabel = T('Farbe ') + f; b.onclick = () => { frei = false; a.farbe = f; faerbe($('blatt'), f); auf(0, f, [...$('farben').children]); malen(); }; return b; })));
}
function blattZu() { const a = blatt; blatt = null; a.name = $('bname').value.trim() || MODELLE[a.modell] || 'Neues Auto'; const f = [1, 3, 5].map(i => Math.round(parseInt(a.farbe.slice(i, i + 2), 16) / 255 * 14)); a.senden(P.licht(...f)); sichern(a); $('blatt').hidden = true; figuren.clear(); kstand = ''; stand = ''; }
$('bok').onclick = blattZu; $('bweg').onclick = () => { const a = blatt; blattZu(); a.trennen(); s.autos = s.autos.filter(x => x !== a); if (s.ich === a) s.ich = null; };

// --- Bestzeiten ---
function zeitentafel() {
  const l = s.bestenliste(); setz($('zinfo'), !s.karte ? T('Die Strecke ist noch unbekannt. Fahr ein bis zwei Runden, dann zählen die Zeiten.') : l.length ? T('Schnellste Runde je Fahrer und Auto auf dieser Strecke (') + s.karte.length + T(' Teile).') : T('Auf dieser Strecke gibt es noch keine Zeit.'));
  $('ztab').hidden = !l.length; $('zleer').hidden = !l.length || !!gastCode; $('zleer').textContent = T('Zeiten dieser Strecke löschen'); sicher = false;
  $('zliste').replaceChildren(...l.map((q, i) => { const r = el('tr'), a = el('td', '', i + 1 + '. ' + q.name), f = el('i', 'punkt'), z = el('small'); f.style.background = q.farbe; z.append(f, q.auto); a.append(z); const t = el('td', '', sek(q.zeit)); t.append(el('small', '', Sprache.tag(q.tag) + T(' bei ') + q.tempo)); r.append(a, t); return r; }));
}
let sicher = false; $('bestzeiten').onclick = $('bestzeiten2').onclick = () => { zeitentafel(); $('zeiten').hidden = false; }; $('zzu').onclick = () => { $('zeiten').hidden = true; };
$('zleer').onclick = () => { if (!sicher) { sicher = true; $('zleer').textContent = T('Wirklich löschen? Noch einmal tippen'); return; } const k = Kern.schluessel(s.karte), {[k]: weg, ...rest} = s.zeiten; s.zeiten = rest; s.zeitenNeu(); zeitentafel(); };

// --- Auswahlleisten ---
const umschalten = [];
function leiste(id, alle, start, setze) { let jetzt; const b = alle.map(([w, t]) => { const e = el('button', '', T(t)); umschalten.push(() => setz(e, T(t))); e.onclick = () => nimm(w); $(id).append(e); return [w, e]; }); const nimm = w => { if (!alle.some(x => x[0] === w)) w = alle[0][0]; for (const [x, e] of b) e.setAttribute('aria-pressed', x === w); jetzt = w; setze(w); }; umschalten.push(() => nimm(jetzt)); nimm(start); }
let lenk = 'pfeile', easy = false, pedal = null; const pedalWeg = () => { pedal = null; for (const q of ['pg', 'pb']) $(q).classList.remove('tritt'); };
leiste('olenk', [['pfeile', 'Pfeile'], ['wischen', 'Wischen'], ['tipp', 'Antippen'], ['kippen', 'Kippen']], lies('lenk', 'pfeile'), w => { lenk = w; merk('lenk', w); $('pfeile').hidden = w !== 'pfeile'; $('flaeche').hidden = w === 'pfeile'; $('flaeche').className = w; $('flaeche').children[0].hidden = w === 'wischen'; $('mitte').hidden = w !== 'kippen'; setz($('flaeche').children[1], w === 'wischen' ? T('Hier nach links oder rechts wischen') : ''); });
leiste('ogas', [['rechts', 'rechts'], ['links', 'links']], lies('gas', 'rechts'), w => { merk('gas', w); $('fahrt').classList.toggle('gaslinks', w === 'links'); });
leiste('omodusart', [['normal', 'Normal'], ['easy', 'Easy']], lies('bedienung', 'normal'), w => { easy = w === 'easy'; merk('bedienung', w); pedalWeg(); $('fahrt').classList.toggle('easy', easy); $('pedale').hidden = !easy; });
$('vmax').value = s.vmax = lies('vmax', 700); $('vmax').oninput = () => { s.vmax = +$('vmax').value; merk('vmax', s.vmax); setz($('vt'), T('höchstens ') + s.vmax + ' mm/s'); }; setz($('vt'), T('höchstens ') + s.vmax + ' mm/s');
for (const b of $('waffen').children) { const e = el('div'), w = new Image(); w.alt = ''; w.src = WAFFENBILD[b.dataset.w]; b.querySelector('svg').replaceWith(w); e.append(w.cloneNode(), el('b', '', {blaster: 'Blaster', mine: 'Mine', schild: 'Schild'}[b.dataset.w]), el('small', '', {blaster: 'Trifft das nächste Auto vor dir auf derselben Spur. Leuchtet, wenn du ein Ziel hast.', mine: 'Bleibt hinter dir auf deiner Spur liegen, höchstens drei.', schild: 'Schützt dich drei Sekunden vor allen Treffern.'}[b.dataset.w])); $('legende').append(e); }
umschalten.push(() => $('vmax').oninput());
leiste('osprache', [['de', 'Deutsch'], ['en', 'English']], Sprache.jetzt, w => { if (w === Sprache.jetzt) return; Sprache.setze(w); for (const f of umschalten) f(); if (netz && !lies('name', '')) s.ego.name = T('Gastgeber'); stand = ''; });
let modus = 'rennen', runden = 3, arten = {};
leiste('omodus', [['rennen', 'Rennen'], ['waffen', 'Mit Waffen'], ['kampf', 'Kampf']], 'rennen', w => { modus = w; $('legende').hidden = w === 'rennen'; $('orr').hidden = w === 'kampf'; setz($('minfo'), T({rennen: 'Wer zuerst alle Runden schafft, gewinnt.', waffen: 'Treffer bremsen dich. Bei null Kraft rollst du drei Sekunden langsam, dann geht es voll weiter.', kampf: 'Jeder hat drei Leben. Wer übrig bleibt, gewinnt.'}[w])); });
leiste('orunden', [[3, '3'], [5, '5'], [10, '10'], [20, '20']], 3, w => { runden = w; });
let turnier = 0; leiste('oturnier', [[0, 'Einzeln'], [3, '3'], [5, '5'], [7, '7']], 0, w => { turnier = w; });
leiste('oton', [['an', 'An'], ['effekte', 'Ohne Motor'], ['aus', 'Aus']], lies('ton', 'an'), w => { merk('ton', w); Ton.stelle(w); });

// --- Rennen vorbereiten ---
function setup() {
  const da = s.autos.filter(a => a.da), gast = a => s.gaeste.find(g => g.a === a); for (const a of da) if (gast(a)) arten[a.id] = 'gast'; else if (arten[a.id] === 'gast') delete arten[a.id]; if (!da.some(a => arten[a.id] === 'ich')) { const frei = da.filter(a => !gast(a)), a = frei.includes(s.ich) ? s.ich : frei[0]; if (a && arten[a.id] === undefined) arten[a.id] = 'ich'; } for (const a of da) if (arten[a.id] === undefined) arten[a.id] = 'mittel';
  $('dabei').replaceChildren(...da.map(a => { const e = el('div', 'dabei'), b = el('div'), w = el('select'); faerbe(e, a.farbe); b.innerHTML = autoPortrait(a.modell, a.farbe); for (const [k, t] of [gast(a) ? ['gast', gast(a).name] : ['ich', T('Ich')], ['leicht', T('Computer leicht')], ['mittel', T('Computer mittel')], ['schwer', T('Computer schwer')], ['', T('Nicht dabei')]]) { const o = el('option', '', t); o.value = k; w.append(o); } w.value = arten[a.id]; w.ariaLabel = T('Wer fährt ') + a.name; w.onchange = () => { if (w.value === 'ich') for (const k in arten) if (arten[k] === 'ich') arten[k] = 'mittel'; arten[a.id] = w.value; setup(); }; const n = el('b', '', autoName(a)); if (a.lader) n.append(el('small', '', T('steht auf dem Lader'))); else if (a.akkuTief) n.append(el('small', 'schwach', T('Akku schwach'))); e.append(b, n, w); return e; }));
  const U = s.turnier; $('ot').hidden = !!U; $('tlauf').hidden = !U; if (U) setz($('tlauf').firstChild, T('Turnier: Rennen ') + (U.nr + 1) + T(' von ') + U.von);
  setz($('sinfo'), s.karte ? T('Strecke bekannt: ') + s.karte.length + T(' Teile. Umgebaut? Dann neu einlesen.') : T('Die Strecke ist noch unbekannt. Die Autos fahren zuerst ein bis zwei Runden und lesen sie ein.')); $('neu').hidden = !s.karte; setz($('warn'), T(s.hinweis));
}
$('tweg').onclick = () => { s.turnier = null; setup(); };
$('nochmal').onclick = () => { if (s.turnier && !s.turnierFertig) { s.setzePhase(''); los(false); if (!s.aktiv) { zeige('setup'); setup(); } } else $('rennen').onclick(); };
$('rennen').onclick = () => { klick(); if (s.turnierFertig) s.turnier = null; s.setzePhase(''); s.hinweis = ''; zeige('setup'); setup(); };
const los = neu => { Ton.spiel('start'); $('konfetti').replaceChildren(); kippStart(); if (!s.turnier || s.turnierFertig) s.turnierStart(turnier); const da = {}; for (const a of s.autos) if (a.da && arten[a.id]) da[a.id] = arten[a.id]; if (s.starten(da, runden, modus, neu)) { if (!Object.values(da).includes('ich')) s.waehlen(null); zeige('fahrt'); } else setup(); };
$('start').onclick = () => los(false); $('neu').onclick = () => los(true); $('heim').onclick = $('garage2').onclick = () => { s.setzePhase(''); s.waehlen(null); zeige('garage'); };
$('halt').onclick = () => { gasLos(); if (gastCode) { s.waehlen(null); wunsch = null; zeige('garage'); return; } const r = s.aktiv; s.stopp(); if (r) { zeige('setup'); setup(); } else { s.waehlen(null); zeige('garage'); } };
$('fehlt').firstChild.onclick = () => s.ohneFehlende();

// --- Fahren ---
let finger = null; const gasAuf = v => { s.gas = v; $('gas').style.setProperty('--g', v); $('fuell').style.height = v * 100 + '%'; };
const gasVon = e => { const r = $('gas').getBoundingClientRect(); gasAuf(Math.max(.02, Math.min(1, (r.bottom - e.clientY) / r.height * 1.1 - .05))); }; function gasLos() { finger = null; pedalWeg(); gasAuf(0); s.gasTakt(); }
$('gas').addEventListener('pointerdown', e => { if (finger !== null) return; finger = e.pointerId; $('gas').setPointerCapture(finger); (easy ? pedalVon : gasVon)(e); }); $('gas').addEventListener('pointermove', e => { if (e.pointerId === finger) (easy ? pedalVon : gasVon)(e); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('gas').addEventListener(n, e => { if (e.pointerId !== finger) return; if (easy) { finger = null; pedalWeg(); } else gasLos(); });
// Easy: oben Gas, unten Bremse, der Daumen darf dazwischen rutschen. Ohne Pedal rollt das Auto in gut zwei Sekunden aus.
function pedalVon(e) { const p = e.clientY < $('pb').getBoundingClientRect().top - 5 ? 'gas' : 'bremse'; if (p === pedal) return; pedalWeg(); pedal = p; $(p === 'gas' ? 'pg' : 'pb').classList.add('tritt'); }
function easyTakt(dt) { const a = s.ich; if (!easy || seite !== 'fahrt' || !a) return; const g = s.gas, n = pedal === 'gas' ? Math.min(1, Math.max(g, .3) + dt * .9) : a.gesperrt || a.rennsperre ? 0 : Math.max(0, g - dt * (pedal ? 2.5 : .42)); if (n !== g) gasAuf(n); }
function taste(b, f) { b.addEventListener('pointerdown', () => { b.classList.add('druck'); f(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('druck')); }
taste($('li'), () => s.lenken(-1)); taste($('re'), () => s.lenken(1)); taste($('we'), () => { if (s.ich && !s.ich.rennsperre) s.ich.wenden(); }); let lf = 0; taste($('lt'), () => { const c = [[14, 0, 0], [0, 14, 0], [0, 0, 14], [14, 14, 0], [14, 0, 14]][lf++ % 5]; if (gastCode) s.sag('licht', c); else if (s.ich) s.ich.senden(P.licht(...c, true)); });
for (const b of $('waffen').children) taste(b, () => s.ich && s.feuern(s.ich, b.dataset.w));
const fl = $('flaeche'); let wf = null, wx = 0, wz = null, wa = 0; const drehe = d => fl.style.setProperty('--rw', Math.round(130 * Math.tanh(d / 110)) + 'deg'); const tippen = e => { const r = fl.getBoundingClientRect(), i = Math.max(0, Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4))); if (i !== wz) { wz = i; s.spurWahl(i); } };
fl.addEventListener('pointerdown', e => { if (wf !== null || lenk === 'kippen') return; wf = e.pointerId; wx = wa = e.clientX; wz = null; if (lenk === 'wischen') fl.classList.add('greift'); fl.setPointerCapture(wf); if (lenk === 'tipp') tippen(e); });
fl.addEventListener('pointermove', e => { if (e.pointerId !== wf) return; if (lenk === 'tipp') return tippen(e); drehe(e.clientX - wa); const d = e.clientX - wx; if (Math.abs(d) >= 36) { s.lenken(Math.sign(d)); wx = e.clientX; } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) fl.addEventListener(n, e => { if (e.pointerId === wf) { wf = null; fl.classList.remove('greift'); drehe(0); } });
// Kippen: der Winkel bestimmt direkt die Spur, mit etwas Spiel an den Grenzen
let kipp = null, null0 = null, kippSpur = null;
async function kippStart() { null0 = null; kippSpur = null; if (lenk !== 'kippen') return; try { if (typeof DeviceOrientationEvent.requestPermission === 'function' && await DeviceOrientationEvent.requestPermission() !== 'granted') setz(fl.children[1], T('Bewegungssensor nicht erlaubt. Nimm eine andere Lenkung.')); } catch { setz(fl.children[1], T('Kein Bewegungssensor. Nimm eine andere Lenkung.')); } }
addEventListener('deviceorientation', e => {
  if (lenk !== 'kippen' || e.beta === null) return; const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180, w = mod(screen.orientation?.angle ?? window.orientation ?? 0, 360);
  const x = {0: Math.cos(b) * Math.sin(g), 90: Math.sin(b), 180: -Math.cos(b) * Math.sin(g), 270: -Math.sin(b)}[w] ?? 0; kipp = Math.asin(Math.max(-1, Math.min(1, x))) * 180 / Math.PI; if (null0 === null) null0 = kipp;
  if (seite !== 'fahrt' || !s.ich || s.ich.rennsperre) { kippSpur = null; return; } const d = kipp - null0, grenzen = [-14, 0, 14]; let i = kippSpur;
  if (i === null) i = Math.max(0, SPUREN.indexOf(s.ich.zielSpur)); while (i < 3 && d > grenzen[i] + 3) i++; while (i > 0 && d < grenzen[i - 1] - 3) i--; if (i !== kippSpur) { kippSpur = i; s.spurWahl(i); }
}); $('mitte').onclick = () => { null0 = kipp; };
// Handy weggelegt oder Seite verlassen: nichts fährt unbeaufsichtigt
const weg = () => { gasLos(); if (gastCode) { s.stopp(); return; } if (s.aktiv || s.autos.some(a => a.soll)) { const r = s.aktiv; s.stopp(); if (r) { zeige('setup'); setup(); } } }; document.addEventListener('visibilitychange', () => { if (document.hidden) weg(); else if (seite === 'fahrt') wachbleiben(true); }); addEventListener('pagehide', weg);
for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());

// --- Karte ---
let teile = [], kstand = '', figuren = new Map(), quer = null;
function legen(k, w) { let x = 0, y = 0, b = [1e9, 1e9, -1e9, -1e9]; const t = k.map(q => { const z = {rechts: 1, links: -1}[q.form] || 0, p = {x, y, w, z, l: q.laenge}; if (z) { const mx = x - Math.sin(w) * R0 * z, my = y + Math.cos(w) * R0 * z; w += z * Math.PI / 2; x = mx + Math.sin(w) * R0 * z; y = my - Math.cos(w) * R0 * z; p.d = `M${p.x} ${p.y}A${R0} ${R0} 0 0 ${z > 0 ? 1 : 0} ${x} ${y}`; } else { x += Math.cos(w) * q.laenge; y += Math.sin(w) * q.laenge; p.d = `M${p.x} ${p.y}L${x} ${y}`; } b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; return p; }); return [t, b]; }
function ort(weg, spur) { const n = teile.length, t = teile[mod(Math.floor(weg), n)], f = weg - Math.floor(weg); let x, y, w = t.w; if (t.z) { const mx = t.x - Math.sin(w) * R0 * t.z, my = t.y + Math.cos(w) * R0 * t.z; w += t.z * Math.PI / 2 * f; x = mx + Math.sin(w) * R0 * t.z; y = my - Math.cos(w) * R0 * t.z; } else { x = t.x + Math.cos(w) * t.l * f; y = t.y + Math.sin(w) * t.l * f; } return [x - Math.sin(w) * spur, y + Math.cos(w) * spur, w]; }
function karte() {
  const r = $('feld').getBoundingClientRect(), breit = r.width >= r.height, z = JSON.stringify(s.karte) + breit; if (z === kstand) return; kstand = z; figuren.clear(); teile = []; $('karte').innerHTML = ''; $('leer').hidden = !!s.karte; if (!s.karte) return;
  let b; [teile, b] = legen(s.karte, 0); if ((b[2] - b[0] >= b[3] - b[1]) !== breit) [teile, b] = legen(s.karte, Math.PI / 2); $('karte').setAttribute('viewBox', `${b[0] - 110} ${b[1] - 110} ${b[2] - b[0] + 220} ${b[3] - b[1] + 220}`);
  const linie = teile.map((t, i) => i ? t.d.replace(/^M[^AL]+/, '') : t.d).join(''), zug = (c, w) => `<path d="${linie}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`, t = teile[0]; let ziel = `<g transform="translate(${t.x} ${t.y}) rotate(${t.w * 180 / Math.PI})">`; for (let q = 0; q < 2; q++) for (let i = 0; i < 6; i++) ziel += `<rect x="${q * 28 - 28}" y="${i * 31.3 - 94}" width="28" height="31.3" fill="${(i + q) % 2 ? '#101214' : '#f1f3f5'}"/>`;
  $('karte').innerHTML = '<defs><linearGradient id="kegel" gradientUnits="userSpaceOnUse" x1="0" y1="-80" x2="0" y2="-300"><stop stop-color="#fff6d8" stop-opacity=".6"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></linearGradient></defs><g transform="translate(0 62)">' + zug('#0009', 236) + '</g><g transform="translate(0 30)">' + zug('#6b2a06', 208) + '</g><g transform="translate(0 15)">' + zug('#a8450c', 208) + '</g>' + zug('#ff7a1c30', 250) + zug('#ff8a33', 208) + zug('#ffd2a8', 194) + zug('#1b1f25', 188) + zug('#262c34', 96) + [-45, 0, 45].map(v => { let d = ''; for (let i = 0; i <= teile.length * 12; i++) { const o = ort(i / 12, v); d += (i ? 'L' : 'M') + o[0].toFixed(0) + ' ' + o[1].toFixed(0); } return `<path d="${d}" fill="none" stroke="#8d99a5" stroke-width="5" stroke-dasharray="44 50"/>`; }).join('') + ziel + '</g><g id="minen"></g><g id="wagen"></g><g id="effekte"></g>';
}
function figur(a) { let f = figuren.get(a); if (!f) { const g = document.createElementNS(NS, 'g'), u = document.createElementNS(NS, 'circle'), oben = autoFoto(a.modell, a.farbe, true); g.innerHTML = '<path d="M-32-78L-78-300H6L-14-78zM14-78L-6-300H78L32-78z" fill="url(#kegel)"/><rect x="-46" y="-80" width="96" height="176" rx="30" fill="#0006"/>' + (oben ? `<image href="${oben}" x="-52" y="-100" width="104" height="208"/>` : autoBild(a.modell).replace('<svg ', '<svg x="-46" y="-92" width="92" height="184" ')); for (const [k, v] of Object.entries({r: 105, fill: '#7fd4ff33', stroke: '#7fd4ff', 'stroke-width': 9})) u.setAttribute(k, v); g.append(u); $('wagen').append(g); g.style.setProperty('--c', a.farbe); f = {g, u, p: null, s: 0}; figuren.set(a, f); } return f; }
function zeichen(tag, attr, ms) { const e = document.createElementNS(NS, tag); for (const k in attr) e.setAttribute(k, attr[k]); $('effekte').append(e); e.animate([{opacity: 1}, {opacity: 0}], {duration: ms, fill: 'forwards'}).onfinish = () => e.remove(); }
// Funken: kleine Kreise fliegen vom Treffer weg
const funken = (weg, spur, farben, n, weit) => { const [x, y] = ort(weg, spur); for (let i = 0; i < n; i++) { const e = document.createElementNS(NS, 'circle'), w = Math.random() * 6.3, d = weit * (.4 + Math.random() * .6); for (const [k, v] of Object.entries({cx: x, cy: y, r: 8 + Math.random() * 12, fill: farben[i % farben.length]})) e.setAttribute(k, v); $('effekte').append(e); e.animate([{transform: 'none', opacity: 1}, {transform: `translate(${Math.cos(w) * d}px,${Math.sin(w) * d}px)`, opacity: 0}], {duration: 350 + Math.random() * 350, easing: 'ease-out', fill: 'forwards'}).onfinish = () => e.remove(); } };
const wumm = () => { const f = $('feld'); f.classList.remove('wumm'); void f.offsetWidth; f.classList.add('wumm'); };
const ring = (weg, spur, stroke, r, ms) => { const [cx, cy] = ort(weg, spur); zeichen('circle', {cx, cy, r, fill: 'none', stroke, 'stroke-width': 24}, ms); };
let letztes = 0, treffer = 0;
function ereignisse() {
  for (const e of s.ereignisse) { if (e.nr <= letztes) continue; letztes = e.nr; const v = e.x && figuren.get(e.x.a), z = e.ziel && figuren.get(e.ziel.a), n = teile.length; if (!n) continue;
    if (e.art === 'schuss' && v && v.p !== null) { const bis = z && z.p !== null ? v.p + mod(z.p - v.p + n / 2, n) - n / 2 : v.p + (e.x.a.ort.falsch ? -1.5 : 1.5), p = []; for (let i = 0; i <= 12; i++) p.push(ort(v.p + (bis - v.p) * i / 12, v.s).slice(0, 2).join(' ')); for (const [stroke, w] of [[e.x.a.farbe + '55', 54], [e.x.a.farbe, 26], ['#fff', 9]]) zeichen('path', {d: 'M' + p.join('L'), fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round'}, 420); Ton.spiel('schuss'); }
    if ((e.art === 'treffer' || e.art === 'aus') && z && z.p !== null) { ring(z.p, z.s, e.art === 'aus' ? '#ff2b2e' : '#ffc531', e.art === 'aus' ? 200 : 130, e.art === 'aus' ? 900 : 450); funken(z.p, z.s, ['#fff', '#ffc531', '#ff5a1c'], e.art === 'aus' ? 22 : 10, e.art === 'aus' ? 330 : 190); if (e.ziel.a === s.ich) wumm(); Ton.spiel(e.art); }
    if (e.art === 'block' && z && z.p !== null) { ring(z.p, z.s, '#7fd4ff', 130, 400); Ton.spiel('block'); } if (e.art === 'knall') { ring(e.weg, e.spur, '#ff8a2b', 180, 700); funken(e.weg, e.spur, ['#ffe0a0', '#ff8a2b', '#8a8f96'], 16, 280); Ton.spiel('knall'); } if (e.art === 'mine' || e.art === 'schild') Ton.spiel(e.art); }
}

// --- Bild für Bild ---
let rekordTon = 0, gezeigt = 0, phase = '', lichter = 0, gruen = 0, vorher = 0;
function fahrt(t, dt) {
  const a = s.ich, p = s.phase, x = s.starter.find(x => x.a === a && a), bew = s.aktiv && s.modus !== 'rennen', kampf = s.modus === 'kampf'; karte();
  if (p === 'ampel' && s.lichter > lichter) Ton.spiel('ampel'); if (p === 'laufend' && phase === 'ampel') { Ton.spiel('gruen'); gruen = t; } lichter = s.lichter; const g = p === 'laufend' && t - gruen < 1200; $('ampel').hidden = !(p === 'ampel' || g); $('ampel').className = g ? 'gruen' : ''; [...$('ampel').children].forEach((e, i) => { e.className = i < s.lichter ? 'an' : ''; }); phase = p;
  if (teile.length) { for (const q of s.autos) { const f = figur(q), o = q.ort, da = q.da && o.i !== null; f.g.style.display = da ? '' : 'none'; if (!da) { f.p = null; continue; } const soll = o.weg(), l = teile[mod(o.i, teile.length)].l; if (f.p === null || Math.abs(soll - f.p) > 1.5) { f.p = soll; f.s = q.zielSpur; } else f.p += o.v / l * (o.falsch ? -1 : 1) * dt, f.p += (soll - f.p) * Math.min(1, dt * 6); f.s += (q.zielSpur - f.s) * Math.min(1, dt * 5); const [X, Y, w] = ort(f.p, o.falsch ? -f.s : f.s), y = s.aktiv && s.starter.find(y => y.a === q), jt = s.jetzt(); f.g.setAttribute('transform', `translate(${X.toFixed(1)} ${Y.toFixed(1)}) rotate(${(w * 180 / Math.PI + (o.falsch ? -90 : 90)).toFixed(1)})`); f.u.style.display = y && jt < y.schildBis ? '' : 'none'; f.g.style.opacity = y && (jt < y.ausBis || y.raus !== null) ? .35 : 1; }
    $('minen').innerHTML = p === 'laufend' ? s.minen.map(m => { const [X, Y] = ort(m.weg, m.spur); return `<g transform="translate(${X} ${Y})"><path d="M0-38V38M-38 0H38M-27-27L27 27M27-27L-27 27" stroke="#f1f3f5" stroke-width="8"/><circle r="24" fill="#101214" stroke="${m.x.a.farbe}" stroke-width="10"/></g>`; }).join('') : ''; ereignisse(); }
  const offen = ['einlesen', 'aufstellen', 'ampel'].includes(p), jt = s.jetzt(); faerbe($('fahrt'), a ? a.farbe : '#d5dae0'); setz($('aname'), a ? autoName(a) : T('Zuschauen')); const ib = a && autoFoto(a.modell, a.farbe); $('ifoto').hidden = !ib; if (ib && $('ifoto').src !== ib) $('ifoto').src = ib; $('halt').textContent = gastCode ? T('Aussteigen') : s.aktiv ? T('Abbrechen') : T('Stopp'); for (const q of ['lenk', 'gas']) $(q).style.visibility = a ? '' : 'hidden';
  let h = p === 'einlesen' ? T('Strecke wird eingelesen') : p === 'aufstellen' ? (x ? T(x.hinweis) : T('Autos fahren zum Start')) : p === 'ampel' ? T('Gleich geht es los') : ''; if (!h && a) h = !a.da ? T('Keine Verbindung, suche …') : x && s.aktiv && (x.hinweis || jt < x.ausBis) ? T(x.hinweis) || T('Getroffen! Gleich geht es weiter') : a.lader ? T('Auf dem Lader. Stell es auf die Bahn.') : a.wende ? T('wendet …') : a.blind ? T('Liest die Bahn schlecht') : a.gesperrt && s.gas ? T('Gas kurz loslassen') : a.akkuTief && t % 7000 < 3000 ? T('Akku schwach, bitte laden') : T('Letzte ') + sek(x && s.aktiv ? x.letzte : a.leser.letzte); const R = s.rekord; if (R && a && R.a === a && jt < R.bis) { h = (R.platz === 1 ? T('Bestzeit! ') : T('Dein Rekord: ')) + sek(R.zeit); if (R.bis !== rekordTon) { rekordTon = R.bis; Ton.spiel('rekord'); } } setz($('hinweis'), h);
  if (x && p === 'laufend') { const pl = s.rangliste().indexOf(x) + 1; setz($('rang'), x.fertig ? (x.raus !== null ? T('Ausgeschieden') : T('Im Ziel\nPlatz ') + pl) : kampf ? T('Platz ') + pl + T(' von ') + s.starter.length : T('Platz ') + pl + T('\nRunde ') + Math.max(1, x.runde) + '/' + s.runden); } else setz($('rang'), s.aktiv || !a ? '' : T('Beste\n') + sek(a.leser.beste));
  const ak = a && a.da && a.akku ? akkuBild(a) : ''; if ($('iakku').dataset.v !== ak) { $('iakku').dataset.v = ak; $('iakku').innerHTML = ak; $('iakku').ariaLabel = ak ? T('Akku ') + volt(a.akku) : ''; } $('iakku').classList.toggle('leer', !!a && !!a.akkuTief);
  if (a && easy) setz($('ptempo'), offen ? T('ab Grün') : (a.rennsperre ? 0 : a.soll) + ' mm/s');
  if (a) { const [b, c] = $('gastext').children, v = (a.rennsperre ? 0 : Math.min(1, a.soll / s.vmax)).toFixed(2); if ($('gas').dataset.v !== v) { $('gas').dataset.v = v; $('gastext').style.setProperty('--v', v); } setz(b, a.soll && !a.rennsperre ? String(a.soll) : T('Gas')); setz(c, offen ? T('ab Grün') : a.soll && !a.rennsperre ? 'mm/s' : T('halten zum Fahren')); if (lenk === 'tipp' || lenk === 'kippen') fl.children[0].style.left = SPUREN.reduce((b, q, i) => Math.abs(q - a.zielSpur) < Math.abs(SPUREN[b] - a.zielSpur) ? i : b, 0) * 25 + '%'; if (lenk === 'wischen') { const i = SPUREN.reduce((b, q, i) => Math.abs(q - a.zielSpur) < Math.abs(SPUREN[b] - a.zielSpur) ? i : b, 0); if (fl.dataset.s !== String(i)) { fl.dataset.s = i; [...$('spurled').children].forEach((b, j) => b.classList.toggle('an', j === i)); } } $('we').disabled = !!a.wende || a.rennsperre; }
  const fehlt = p === 'aufstellen' && s.starter.some(x => x.steht) && s.starter.some(x => !x.steht), w = bew && x && !fehlt && !a.ort.falsch; $('fehlt').hidden = !fehlt || !!gastCode; $('waffen').hidden = !w; $('extra').hidden = (fehlt && !gastCode) || !!w || !a; $('kraft').hidden = !(bew && x);
  if (bew && x) { const [k, l] = $('kraft').children, i = k.firstElementChild; i.style.width = x.hp + '%'; i.style.background = kraftfarbe(x.hp); setz(l, kampf ? '♥'.repeat(Math.max(0, x.leben)) + '♡'.repeat(3 - Math.max(0, x.leben)) : String(x.hp)); for (const b of $('waffen').children) { const q = b.dataset.w; b.style.setProperty('--laden', Math.max(0, (x.bereit[q] - jt) / PAUSE[q]).toFixed(2)); b.disabled = p !== 'laufend' || jt < x.ausBis || x.fertig; const z = q === 'blaster' && !b.disabled && x.a.ort.i !== null ? s.ziel(x) : null; waffenText(b, !b.disabled, Math.max(0, (x.bereit[q] - jt) / PAUSE[q]), z ? z.a.name : '', x.schildBis - jt, s.minen.filter(m => m.x === x || m.x.a === x.a).length); } if (x.getroffen > treffer) { $('blitz').className = ''; void $('blitz').offsetWidth; $('blitz').className = 'an'; } treffer = x.getroffen; }
  if (p === 'ergebnis' && gezeigt !== s.rennNr) { gezeigt = s.rennNr; zeige('ende'); ergebnis(); } else if (p === '' && s.hinweis && s.starter.length && s.hinweis.startsWith('Strecke nicht')) { zeige('setup'); setup(); }
}
function ergebnis() {
  gasLos(); konfetti(); const l = s.rangliste(), K = s.modus === 'kampf', B = s.modus !== 'rennen', wer = x => x.wer && x.a === s.ich ? T('du') : x.wer || T('Computer ') + T(x.art); phase = ''; setz($('sieger'), l[0] && (K || l[0].zeit !== null) ? (l[0].wer && l[0].a === s.ich ? T('Du gewinnst!') : (l[0].wer || l[0].a.name) + T(' gewinnt')) : T('Rennen beendet')); setz($('t1'), K ? T('Leben') : T('Zeit')); setz($('t2'), B ? T('Abschüsse') : T('Beste Runde'));
  $('podest').replaceChildren(...[1, 0, 2].map(i => { const x = l[i], e = el('div'); if (!x || (!K && x.zeit === null)) return e; const g = el('div'), q = el('div', 's', i + 1); faerbe(e, x.a.farbe); g.innerHTML = autoPortrait(x.a.modell, x.a.farbe); q.style.height = [92, 64, 46][i] + 'px'; e.append(g, el('b', '', x.a.name), el('small', '', wer(x)), q); return e; }));
  turnierStand(l, wer);
  $('tab').replaceChildren(...l.map((x, i) => { const r = el('tr'); r.append(el('td', '', i + 1 + '. ' + x.a.name), el('td', '', K ? Math.max(0, x.leben) : x.zeit !== null ? sek(x.zeit) : T('nicht im Ziel')), el('td', '', B ? x.abschuesse : sek(x.beste))); return r; }));
}
// Turnierstand unter dem Rennergebnis; nach dem letzten Rennen gehören Überschrift und Podest dem Gesamtsieger
function turnierStand(l, wer) {
  const U = s.turnier, fertig = !!U && U.nr >= U.von, ich = s.ich && s.ich.id; $('tstand').hidden = !U; setz($('nochmal'), T(U && !fertig ? 'Nächstes Rennen' : 'Neues Rennen')); Ton.spiel(l[0] && (fertig ? U.stand[0].id === ich : l[0].wer && l[0].a === s.ich) ? 'sieg' : 'ende'); if (!U) return;
  const fahrer = q => q.wer && q.id === ich ? T('du') : q.wer || T('Computer ') + T(q.art); setz($('tkopf'), fertig ? T('Endstand') : T('Turnier nach Rennen ') + U.nr + T(' von ') + U.von);
  $('ttab').replaceChildren(...U.stand.map((q, i) => { const r = el('tr'), a = el('td', '', i + 1 + '. ' + q.name), p = el('i', 'punkt'), z = el('small'); p.style.background = q.farbe; z.append(p, fahrer(q)); a.append(z); r.append(a, el('td', '', '+' + q.plus), el('td', 'gesamt', q.punkte)); return r; }));
  if (!fertig) return; const e = U.stand[0]; setz($('sieger'), e.wer && e.id === ich ? T('Du gewinnst das Turnier!') : (e.wer || e.name) + T(' gewinnt das Turnier'));
  $('podest').replaceChildren(...[1, 0, 2].map(i => { const q = U.stand[i], e = el('div'); if (!q) return e; const g = el('div'), n = el('div', 's', i + 1); faerbe(e, q.farbe); g.innerHTML = autoPortrait(q.modell, q.farbe); n.style.height = [92, 64, 46][i] + 'px'; e.append(g, el('b', '', q.name), el('small', '', q.punkte + T(' Punkte')), n); return e; }));
}
function konfetti() { $('konfetti').replaceChildren(...Array.from({length: 46}, (_, i) => { const e = el('i'), x = Math.random() * 100; e.style.left = x + '%'; e.style.background = FARBEN[i % FARBEN.length]; e.animate([{transform: 'none'}, {transform: `translate(${Math.random() * 120 - 60}px,${innerHeight + 40}px) rotate(${Math.random() * 1400 - 700}deg)`}], {duration: 1800 + Math.random() * 1800, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.4,.7,1)', fill: 'forwards'}).onfinish = () => e.remove(); return e; })); }
let taktum = performance.now();
setInterval(() => { const n = performance.now(), dt = Math.min(.25, (n - taktum) / 1000); taktum = n; easyTakt(dt); if (demo) for (let r = dt; r > 0; r -= .02) for (const d of demos) d.schritt(Math.min(r, .02)); s.takt(); if (netz) netz.takt(); mehrspieler(); if (seite === 'garage') garage(); }, 40);
function bild(t) { const dt = Math.min(.1, (t - vorher) / 1000); vorher = t; requestAnimationFrame(bild); if (seite === 'fahrt') { fahrt(t, dt); klangbild(); } else Ton.motor(null); }
// Motor des eigenen Autos nach gemessenem Tempo
function klangbild() { const a = s.ich; if (!a || !a.da) { Ton.motor(null); return; } const v = a.ort.i === null || !a.ort.v ? a.soll : a.ort.v; Ton.motor(v / 1200, easy && pedal !== 'gas' ? 0 : s.gas, a.modell > 14 && a.modell < 18); }
// --- Weitere Handys ---
let wunsch = null, gstand = '';
$('name').value = lies('name', ''); $('name').onchange = () => { const n = $('name').value.trim(); merk('name', n); if (gastCode) { s.name = n; s.sag('name', n); } else s.ego.name = n || T('Gastgeber'); };
if (netz) $('dazuhandy').onclick = () => {
  klick(); netz.oeffnen(); const url = location.href.split('#')[0] + '#g=' + netz.code, q = qrcode(0, 'M'); q.addData(url); q.make(); $('qr').innerHTML = q.createSvgTag({cellSize: 6, margin: 18, scalable: true}); $('einladen').hidden = false;
  $('teilen').hidden = !navigator.share; $('teilen').onclick = () => navigator.share({title: 'Overdrive', url}).catch(() => {});
}; $('ezu').onclick = () => { $('einladen').hidden = true; };
function mehrspieler() {
  if (netz) { const z = T(netz.fehler) || (!netz.bereit ? T('Verbinde mit der Vermittlung …') : s.gaeste.length ? T('Dabei: ') + s.gaeste.map(g => g.name + (g.a ? ' (' + g.a.name + ')' : '')).join(', ') : T('Bereit. Noch kein weiteres Handy verbunden.')); setz($('estand'), z); const g = s.gaeste.map(g => g.id + g.name + (g.a && g.a.id)).join(); if (g !== gstand) { gstand = g; if (seite === 'setup') setup(); } return; }
  $('wartet').hidden = s.offen; setz($('wtext'), T(s.fehler) || T('Verbinde mit dem ersten Handy …')); $('keins').hidden = s.autos.length > 0;
}
if (gastCode) {
  setz($('garage').querySelector('h1'), 'Wähl dein Auto'); setz($('keins'), 'Noch kein Auto verbunden. Das macht das erste Handy.'); for (const q of ['dazu', 'dazuhandy', 'demo', 'nochmal', 'tempozeile', 'vtzeile']) $(q).hidden = true; setz($('garage2'), 'Weiter');
  $('garage2').onclick = () => zeige(s.ich ? 'fahrt' : 'garage');
  s.neu = () => { if (seite === 'garage' && s.ich && wunsch === s.ich.id) zeige('fahrt'); else if (seite === 'fahrt' && !s.ich) { if (wunsch && !s.aktiv) { s.waehlen({id: wunsch}); } if (!wunsch || s.aktiv) zeige('garage'); } else if (seite === 'ende' && s.phase !== 'ergebnis') zeige(s.ich ? 'fahrt' : 'garage'); };
} else if (!navigator.bluetooth) { $('ohne').hidden = false; $('dazu').hidden = true; $('keins').hidden = true; } Sprache.seite(); zeige('garage'); requestAnimationFrame(bild); autoFotosDa.then(() => { stand = ''; if (seite === 'setup') setup(); });
