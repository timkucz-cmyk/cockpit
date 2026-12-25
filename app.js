/* Stunden-Cockpit – Freifläche und Bausteine */
'use strict';

/* ---------- Helfer ---------- */
const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
function h(tag, p = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) {
    if (k === 'klick') e.addEventListener('click', v);
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kinder.filter(k => k != null && k !== false));
  return e;
}
function icon(name) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icon'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONS[name] || '';
  return s;
}
/* Knopf nur mit Icon: Text steht im Tooltip und für Vorleseprogramme */
const ik = (name, text, klick, klasse = 'rund') => h('button', { type: 'button', className: klasse, title: text, 'aria-label': text, klick }, icon(name));
const setzeIcon = (el, name) => { if (el.dataset.i !== name) { el.dataset.i = name; el.replaceChildren(icon(name)); } };
const setzeText = (el, t) => { if (el.textContent !== t) el.textContent = t; };
const mmss = s => { s = Math.ceil(s - .05); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const grenze = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Zustand ---------- */
const SPEICHER = 'lmg-cockpit-1';
let Z = { teile: [], fertig: false, thema: null, eigene: [], kal: null };
function laden() {
  try {
    const d = JSON.parse(localStorage.getItem(SPEICHER));
    if (d && Array.isArray(d.teile)) Z = { ...Z, ...d, teile: d.teile.filter(gueltig), eigene: Array.isArray(d.eigene) ? d.eigene : [] };
  } catch { /* beschädigt oder gesperrt: leer beginnen */ }
}
const gueltig = w => w && TYPEN[w.typ] && [w.x, w.y, w.w, w.h].every(Number.isFinite) && w.d && typeof w.d === 'object';
let sichernTakt;
function sichern() {
  clearTimeout(sichernTakt);
  sichernTakt = setTimeout(jetztSichern, 150);
}
function jetztSichern() { try { localStorage.setItem(SPEICHER, JSON.stringify(Z)); } catch { /* privat */ } }
addEventListener('pagehide', jetztSichern);

/* ---------- Uhrwerk: läuft gegen die Uhrzeit, übersteht Neuladen und Sperre ---------- */
const uhr = min => ({ dauer: min * 60, rest: min * 60, bis: null });
const rest = u => u.bis ? Math.max(0, (u.bis - Date.now()) / 1000) : u.rest;
const laeuft = u => u.bis !== null;
function starten(u) { if (u.rest <= 0) u.rest = u.dauer; u.bis = Date.now() + u.rest * 1000; tonBereit(); wach(); }
function anhalten(u) { u.rest = rest(u); u.bis = null; wach(); }
function mehr(u, sek) {
  if (!laeuft(u) && u.rest === u.dauer) { u.dauer = u.rest = grenze(u.dauer + sek, 60, 5940); return; }
  const r = rest(u), neu = grenze(r + sek, 0, 5940);
  if (neu > r || neu > 0) { u.dauer = Math.max(u.dauer, neu); u.rest = neu; if (laeuft(u)) u.bis = Date.now() + neu * 1000; }
}

/* ---------- Gong ---------- */
let ton;
function tonBereit() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  // iPad: sonst schweigt der Gong im Stumm-Modus
  if (!mikro.gewollt) sitzung('playback');
  ton ??= new A();
  if (ton.state !== 'running') ton.resume().catch(() => {});
}
function sitzung(typ) { try { if (navigator.audioSession) navigator.audioSession.type = typ; } catch { /* alt */ } }
function gong() {
  mikro.ueberhoeren(3);
  if (!ton) return;
  ton.resume().catch(() => {});
  const t = ton.currentTime + .03;
  for (const [f, laut, dauer] of [[262, .5, 2.4], [524, .3, 1.8], [786, .16, 1.2], [1088, .1, .7]]) {
    const o = ton.createOscillator(), g = ton.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dauer);
    o.connect(g).connect(ton.destination); o.start(t); o.stop(t + dauer);
  }
}

/* ---------- Bildschirm wach halten, solange etwas läuft ---------- */
let sperre = null, sperreFragt = false;
async function wach() {
  const noetig = mikro.zustand === 'an' || Z.teile.some(w => w.d.uhr && laeuft(w.d.uhr));
  if (!noetig) { sperre?.release().catch(() => {}); sperre = null; return; }
  if ((sperre && !sperre.released) || sperreFragt || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  sperreFragt = true;
  try { sperre = await navigator.wakeLock.request('screen'); } catch { sperre = null; }
  sperreFragt = false;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wach(); else jetztSichern(); });

/* ---------- Mikrofon ---------- */
let auswertung = null, horcher = null, pegelDb = -100;
const mikro = new Mikro((db, dt) => {
  pegelDb = db;
  if (horcher) return horcher(db);
  if (auswertung) auswertung.messen(db, dt);
  ampelnZeigen();
}, zustand => {
  if (zustand !== 'an') auswertung?.reset();
  if (zustand === 'an' && !Z.kal && !$('#dialog').open) dialogMessen();
  if ($('#dialog').open && dialogNeu) dialogNeu();
  ampelnZeigen(); wach();
});
function mikroAn() {
  if (Z.kal) auswertung = new Auswertung(Z.kal);
  sitzung('play-and-record');
  mikro.start();
}
function mikroAus() { mikro.stopp(); auswertung = null; sitzung('playback'); }
function ampelnZeigen() { for (const w of Z.teile) if (w.typ === 'ampel') knoten.get(w.id)?.zeige(); }

/* ---------- Ring ---------- */
function ring() {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('class', 'ring'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<circle class="bahn" cx="50" cy="50" r="45.500"/><circle class="bogen" cx="50" cy="50" r="45.500" pathLength="100" transform="rotate(-90 50 50)"/><g class="mitte"></g>';
  const bogen = s.querySelector('.bogen');
  return { svg: s, mitte: s.querySelector('.mitte'), stand(a) { bogen.setAttribute('stroke-dasharray', `${grenze(a, 0, 1) * 100} 200`); } };
}

const ZEITEN = [1, 3, 5, 10, 15, 20, 45, 60, 90];

/* ---------- Bausteine ----------
   einzig: höchstens einmal auf der Fläche
   neu(): Startdaten; bau(koerper, w): füllt den Baustein und gibt zeige() zurück */
const TYPEN = {
  timer: {
    name: 'Timer', masse: [.35, .6], neu: () => ({ uhr: uhr(10) }),
    bau(k, w) {
      const u = w.d.uhr, r = ring();
      r.mitte.innerHTML = '<text class="ziffern" x="50" y="51" text-anchor="middle" dominant-baseline="central"></text><text class="bis" x="50" y="73" text-anchor="middle"></text>';
      const [zahl, bis] = r.mitte.children;
      const lauf = ik('start', 'Start', () => { laeuft(u) ? anhalten(u) : starten(u); zeige(); sichern(); }, 'rund haupt');
      const wahl = h('div', { className: 'wahl' }, ...ZEITEN.map(m =>
        h('button', { type: 'button', 'aria-label': m + ' Minuten', klick() { Object.assign(u, uhr(m)); zeige(); sichern(); } }, String(m))));
      const gross = h('button', { type: 'button', className: 'buehne', title: 'Zeit wählen', klick() {
        if (!laeuft(u)) dialogZeit(m => { Object.assign(u, uhr(m)); zeige(); sichern(); });
      } }, r.svg);
      k.append(gross, wahl, h('div', { className: 'knoepfe' },
        ik('minus', '1 Minute weniger', () => { mehr(u, -60); zeige(); sichern(); }), lauf,
        ik('plus', '1 Minute mehr', () => { mehr(u, 60); zeige(); sichern(); }),
        ik('zurueck', 'Zurücksetzen', () => { Object.assign(u, uhr(u.dauer / 60)); zeige(); sichern(); }, 'rund leise')));
      function zeige() {
        const s = rest(u), an = laeuft(u);
        if (an && s <= 0) { const spaet = Date.now() - u.bis > 5000; u.bis = null; u.rest = 0; if (!spaet) gong(); ansage('Zeit ist um'); sichern(); wach(); }
        setzeText(zahl, mmss(s)); zahl.classList.toggle('lang', s >= 600);
        setzeText(bis, laeuft(u) ? 'bis ' + new Date(u.bis).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '');
        r.stand(s / u.dauer);
        k.classList.toggle('um', !laeuft(u) && u.rest <= 0);
        k.classList.toggle('bereit', !laeuft(u) && u.rest === u.dauer);
        setzeIcon(lauf, laeuft(u) ? 'halt' : 'start');
        lauf.title = laeuft(u) ? 'Pause' : 'Start'; lauf.setAttribute('aria-label', lauf.title);
      }
      return zeige;
    },
  },

  ampel: {
    name: 'Lautstärke', masse: [.22, .7], einzig: true, neu: () => ({ stufe: 0 }),
    bau(k, w) {
      const STUFEN = [['haken', 'Gut'], ['leiser', 'Leiser'], ['laut', 'Zu laut']];
      const lichter = STUFEN.map(([i, t], n) => h('button', { type: 'button', className: 'licht l' + n, 'aria-label': t, klick() {
        if (mikro.zustand === 'an') return;
        w.d.stufe = n; zeige(); sichern();
      } }, icon(i)));
      const wort = h('div', { className: 'stichwort' });
      const nadel = h('i'), m1 = h('b'), m2 = h('b'), balken = h('div', { className: 'pegel' }, nadel, m1, m2);
      const hinweis = h('div', { className: 'hinweis' });
      const an = h('button', { type: 'button', className: 'pille', klick() {
        if (mikro.zustand === 'an') mikroAus(); else mikroAn();
      } });
      const einst = ik('regler', 'Empfindlichkeit', () => dialogMessen(), 'rund leise');
      k.append(h('div', { className: 'gehaeuse' }, ...[2, 1, 0].map(n => lichter[n])), wort, balken, hinweis, h('div', { className: 'knoepfe' }, an, einst));
      const HINWEIS = { aus: '', fragt: 'Mikrofon erlauben', an: 'Nur Pegel, keine Aufnahme', tippen: 'Messung angehalten', verweigert: 'Mikrofon gesperrt', fehlt: 'Kein Mikrofon', unsicher: 'Mikrofon nur über https', stumm: 'Kein Signal' };
      let altIcon;
      function zeige() {
        const z = mikro.zustand, auto = z === 'an' && auswertung;
        const stufe = auto ? auswertung.stufe : w.d.stufe;
        lichter.forEach((l, n) => { l.classList.toggle('an', n === stufe && (z !== 'an' || !!auto)); l.setAttribute('aria-pressed', n === stufe); });
        setzeText(wort, STUFEN[stufe][1]); wort.dataset.stufe = stufe;
        k.classList.toggle('auto', z === 'an');
        const neu = z === 'an' ? 'hand' : 'mikro';
        if (neu !== altIcon) { altIcon = neu; an.replaceChildren(icon(neu), z === 'an' ? 'Von Hand' : 'Automatisch'); }
        setzeText(hinweis, HINWEIS[z]); hinweis.classList.toggle('warnt', !['aus', 'fragt', 'an'].includes(z));
        einst.hidden = z !== 'an';
        if (auto && auswertung.wert !== null) skala(balken, nadel, m1, m2, auswertung);
      }
      return zeige;
    },
  },

  auftrag: {
    name: 'Auftrag', masse: [.45, .4], neu: () => ({ text: '' }),
    bau(k, w) {
      const t = h('div', { className: 'zettel', role: 'button', tabIndex: 0, title: 'Tippen zum Schreiben' });
      const f = h('textarea', { className: 'zettel', placeholder: 'S. 84 Nr. 3', hidden: true, 'aria-label': 'Auftrag', maxLength: 400 });
      const b = schreibblatt(w.d, () => { werkzeuge(); sichern(); });
      const leer = h('div', { className: 'blattleer' }, icon('schreiben'));
      const platz = h('div', { className: 'papier' }, t, f, leer, b.blatt);
      const mitStift = () => w.d.art === 'stift';
      const wechsel = ik('schreiben', '', () => {
        if (!f.hidden) f.blur();
        w.d.art = mitStift() ? 'text' : 'stift'; zeige(); sichern();
        if (!mitStift() && !w.d.text) schreiben();
      }, 'rund leise wechsel');
      const wahl = [[0, 'Stift'], [1, 'Stift rot'], [2, 'Stift blau'], ['radierer', 'Radierer']].map(([n, name]) => [n, ik(n === 'radierer' ? n : 'schreiben', name, () => b.waehle(n), 'rund werk w-' + n)]);
      const zurueck = ik('strichweg', 'Letzten Strich zurück', () => b.zurueck(), 'rund werk w-zurueck'), weg = ik('muell', 'Alles löschen', () => b.leeren(), 'rund werk w-leeren');
      const rand = h('div', { className: 'rand' }, h('div', { className: 'marke' }, icon('auftrag')));
      const leisteUnten = h('div', { className: 'werkzeug' }, ...wahl.map(x => x[1]), zurueck, weg);
      k.append(rand, platz, leisteUnten);
      function werkzeuge() {
        for (const [n, x] of wahl) x.setAttribute('aria-pressed', b.wahl === n);
        zurueck.disabled = !b.kannZurueck; weg.disabled = !w.d.striche.length;
        leer.hidden = !mitStift() || w.d.striche.length > 0;
      }
      function passend() {
        const e = f.hidden ? t : f;
        if (!platz.clientHeight) return;
        let a = 14, b = Math.min(platz.clientHeight * .6, 260);
        while (b - a > 1) {
          const m = (a + b) / 2; e.style.fontSize = m + 'px';
          if (e.scrollHeight <= platz.clientHeight + 1 && e.scrollWidth <= platz.clientWidth + 1) a = m; else b = m;
        }
        e.style.fontSize = a + 'px';
      }
      function zeige() {
        const s = mitStift();
        k.classList.toggle('mit-stift', s);
        const ort = s ? leisteUnten : rand;                    // nur bei Bedarf umhängen, sonst geht ein laufender Tipp verloren
        if (wechsel.parentNode !== ort) s ? ort.prepend(wechsel) : ort.append(wechsel);
        setzeIcon(wechsel, s ? 'tippen' : 'schreiben');
        wechsel.title = s ? 'Tippen' : 'Mit Stift schreiben'; wechsel.setAttribute('aria-label', wechsel.title);
        t.hidden = s || !f.hidden; b.blatt.hidden = leisteUnten.hidden = !s;
        werkzeuge();
        setzeText(t, (w.d.text || 'S. 84 Nr. 3').replace(/\b(S\.|Nr\.) (?=\d)/g, '$1\u00a0')); t.classList.toggle('leer', !w.d.text);
        if (s) b.malen(); else passend();
      }
      function schreiben() { f.value = w.d.text; f.hidden = false; t.hidden = true; passend(); f.focus(); }
      t.addEventListener('click', schreiben);
      t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); schreiben(); } });
      f.addEventListener('input', () => { w.d.text = f.value; passend(); sichern(); });
      f.addEventListener('blur', () => { f.hidden = true; w.d.text = f.value.trim(); zeige(); passend(); sichern(); });
      f.addEventListener('keydown', e => { if (e.key === 'Escape') f.blur(); });
      new ResizeObserver(passend).observe(platz);
      document.fonts?.ready.then(passend);
      return zeige;
    },
  },

  sozial: {
    name: 'Sozialform', icon: 'gruppe', masse: [.25, .45], neu: () => ({ phase: 'allein' }),
    bau(k, w) {
      const bild = h('span', { className: 'bild' }), wort = h('span', { className: 'stichwort' });
      const b = h('button', { type: 'button', className: 'ganz', title: 'Wechseln', klick: () => dialogPhase(w.d.phase, p => { w.d.phase = p; zeige(); ansage(PHASEN[p]); sichern(); }) }, bild, wort);
      k.append(b);
      function zeige() { const p = PHASEN[w.d.phase] ? w.d.phase : 'allein'; setzeIcon(bild, p); wortSetzen(wort, PHASEN[p]); }
      return zeige;
    },
  },

  ablauf: {
    name: 'Ablauf', masse: [.6, .75], einzig: true, neu: () => ablaufDaten(ABLAEUFE[0]),
    oeffnen: w => dialogAblauf(w),
    bau(k, w) {
      const d = w.d, r = ring();
      const bild = document.createElementNS(NS, 'svg');
      for (const [a, v] of Object.entries({ x: 23, y: 23, width: 54, height: 54, viewBox: '0 0 24 24', class: 'icon' })) bild.setAttribute(a, v);
      r.mitte.append(bild);
      const wort = h('div', { className: 'stichwort' }), zeit = h('div', { className: 'zeit' });
      const kette = h('ol', { className: 'kette' });
      const lauf = ik('start', 'Start', () => { laeuft(d.uhr) ? anhalten(d.uhr) : starten(d.uhr); zeige(); sichern(); }, 'rund haupt');
      const rueck = ik('rueck', 'Phase zurück', () => springe(d.nr - 1)), vor = ik('vor', 'Nächste Phase', () => springe(d.nr + 1));
      k.append(kette, h('div', { className: 'buehne' }, r.svg, h('div', { className: 'text' }, wort, zeit)),
        h('div', { className: 'knoepfe' }, rueck, lauf, vor, ik('plus', '1 Minute mehr', () => { mehr(d.uhr, 60); zeige(); sichern(); }),
          ik('regler', 'Ablauf wählen und anpassen', () => dialogAblauf(w), 'rund leise')));
      function springe(n) {
        if (n < 0 || n >= d.phasen.length) return;
        const an = laeuft(d.uhr);
        d.nr = n; d.uhr = uhr(d.phasen[n][2]);
        if (an) starten(d.uhr);
        ansage(d.phasen[n][1]); zeige(); sichern();
      }
      let bildAlt, ketteAlt;
      function zeige() {
        while (laeuft(d.uhr) && rest(d.uhr) <= 0) {
          const ende = d.uhr.bis, spaet = Date.now() - ende > 5000;
          if (d.weiter && d.nr < d.phasen.length - 1) {
            d.nr++; d.uhr = uhr(d.phasen[d.nr][2]); d.uhr.bis = ende + d.uhr.dauer * 1000;
            ansage(d.phasen[d.nr][1]);
          } else { d.uhr.bis = null; d.uhr.rest = 0; ansage('Zeit ist um'); }
          if (!spaet) gong();
          sichern(); wach();
        }
        const [i, name] = d.phasen[d.nr], s = rest(d.uhr), um = !laeuft(d.uhr) && d.uhr.rest <= 0;
        if (bildAlt !== i) { bildAlt = i; bild.innerHTML = ICONS[i]; }
        wortSetzen(wort, name); setzeText(zeit, mmss(s)); r.stand(s / d.uhr.dauer);
        k.classList.toggle('um', um);
        vor.classList.toggle('ruft', um && d.nr < d.phasen.length - 1);
        rueck.disabled = d.nr === 0; vor.disabled = d.nr === d.phasen.length - 1;
        setzeIcon(lauf, laeuft(d.uhr) ? 'halt' : 'start');
        lauf.title = laeuft(d.uhr) ? 'Pause' : 'Start'; lauf.setAttribute('aria-label', lauf.title);
        const bild2 = JSON.stringify([d.nr, d.phasen]);
        if (ketteAlt !== bild2) {
          ketteAlt = bild2;
          kette.replaceChildren(...d.phasen.map(([ic, n, m], j) => h('li', { className: j < d.nr ? 'war' : j === d.nr ? 'ist' : '' },
            h('button', { type: 'button', title: `${n}, ${m} min`, 'aria-label': `${n}, ${m} Minuten`, 'aria-current': j === d.nr ? 'step' : 'false', klick: () => springe(j) }, icon(j < d.nr ? 'haken' : ic)))));
        }
      }
      return zeige;
    },
  },
};
const ablaufDaten = a => ({ methode: a.id, phasen: a.phasen.map(p => [...p]), nr: 0, weiter: false, uhr: uhr(a.phasen[0][2]) });
function wortSetzen(el, t) {
  setzeText(el, t);
  el.style.setProperty('--n', t.length > 14 ? Math.max(6, ...t.split(' ').map(x => x.length)) : Math.max(6, t.length));
  el.classList.toggle('mehrzeilig', t.length > 14);
}
function skala(balken, nadel, m1, m2, a) {
  const von = a.kal.leise - 6, bis = a.kal.laut + 6, p = v => grenze((v - von) / (bis - von), 0, 1) * 100 + '%';
  nadel.style.width = p(a.wert); [m1.style.left, m2.style.left] = a.schwellen.map(p);
}

/* ---------- Freifläche ---------- */
const flaeche = $('#flaeche'), knoten = new Map(), MIN_B = 170, MIN_H = 150, RX = 40, RY = 24;
let aktiv = null, vorschlag = null;
const gestapelt = () => innerWidth < 640;

function bauen() {
  knoten.forEach(k => k.el.remove()); knoten.clear();
  Z.teile.forEach(einhaengen);
  aktivieren(null); oberflaeche();
}
function einhaengen(w) {
  const typ = TYPEN[w.typ], koerper = h('div', { className: 'koerper ' + w.typ });
  const el = h('section', { className: 'teil t-' + w.typ, tabIndex: 0, 'aria-label': typ.name },
    koerper, ik('zu', typ.name + ' entfernen', () => entfernen(w), 'weg'), h('span', { className: 'zug', 'aria-hidden': 'true' }));
  const zeige = typ.bau(koerper, w);
  knoten.set(w.id, { el, zeige, w });
  flaeche.append(el); ziehbar(el, w); lege(w); zeige();
}
function lege(w) {
  const { el } = knoten.get(w.id), W = flaeche.clientWidth, H = flaeche.clientHeight, s = el.style;
  if (gestapelt()) { s.left = s.top = s.width = s.height = ''; s.order = Math.round(w.y * 100) * 100 + Math.round(w.x * 100); return; }
  const b = Math.min(W, Math.max(MIN_B, w.w * W)), ho = Math.min(H, Math.max(MIN_H, w.h * H));
  s.width = b + 'px'; s.height = ho + 'px';
  s.left = grenze(w.x * W, 0, W - b) + 'px'; s.top = grenze(w.y * H, 0, H - ho) + 'px';
}
function oberflaeche() {
  document.body.classList.toggle('fertig', Z.fertig);
  document.body.classList.toggle('leer', !Z.teile.length);
  $('#leiste').hidden = Z.fertig; $('#auf').hidden = !Z.fertig;
  for (const [typ, b] of typKnoepfe) b.setAttribute('aria-pressed', Z.teile.some(w => w.typ === typ));
  vorschlag?.remove(); vorschlag = null;
  if (!Z.teile.length) flaeche.append(vorschlag = h('div', { className: 'anfang' }, vorlagenKarten()));
  Z.teile.forEach(lege);
}
function aktivieren(el) {
  if (aktiv === el) return;
  aktiv?.classList.remove('aktiv'); aktiv = el; el?.classList.add('aktiv');
}
function nachVorn(w) {
  Z.teile = Z.teile.filter(x => x !== w).concat(w);
  Z.teile.forEach((x, i) => { knoten.get(x.id).el.style.zIndex = i + 1; });
}

/* Ziehen mit Maus, Finger und Stift. Auch auf Knöpfen möglich: unter 7 px bleibt es ein Tipp. */
function ziehbar(el, w) {
  let zug = null;
  el.addEventListener('pointerdown', e => {
    if (e.button || handballen(e) || (zug && zug.id !== e.pointerId)) return;
    zug = null; el.classList.remove('zieht');
    aktivieren(el);
    if (Z.fertig || gestapelt() || e.target.closest('textarea, .weg, .blatt, .werkzeug')) return;
    zug = { id: e.pointerId, x: e.clientX, y: e.clientY, groesse: !!e.target.closest('.zug'), los: false,
      a: { x: el.offsetLeft, y: el.offsetTop, b: el.offsetWidth, h: el.offsetHeight } };
  });
  el.addEventListener('pointermove', e => {
    if (!zug || e.pointerId !== zug.id) return;
    if (!e.buttons || handballen(e)) return ende(e);          // Loslassen außerhalb des Fensters verpasst
    const dx = e.clientX - zug.x, dy = e.clientY - zug.y;
    if (!zug.los) {
      if (Math.hypot(dx, dy) < 7) return;
      zug.los = true; el.setPointerCapture(e.pointerId); el.classList.add('zieht'); nachVorn(w);
    }
    const W = flaeche.clientWidth, H = flaeche.clientHeight, a = zug.a;
    const rx = v => Math.round(v / W * RX) / RX, ry = v => Math.round(v / H * RY) / RY;
    if (zug.groesse) {
      w.w = Math.max(rx(a.x + Math.max(MIN_B, a.b + dx)) - w.x, 1 / RX);
      w.h = Math.max(ry(a.y + Math.max(MIN_H, a.h + dy)) - w.y, 1 / RY);
      w.w = Math.min(w.w, 1 - w.x); w.h = Math.min(w.h, 1 - w.y);
    } else {
      w.w = a.b / W; w.h = a.h / H;
      w.x = grenze(rx(a.x + dx), 0, 1 - w.w); w.y = grenze(ry(a.y + dy), 0, 1 - w.h);
    }
    lege(w);
  });
  const ende = e => {
    if (!zug || e.pointerId !== zug.id) return;
    if (zug.los) { el.classList.remove('zieht'); el.dataset.gezogen = Date.now(); sichern(); }
    zug = null;
  };
  el.addEventListener('pointerup', ende); el.addEventListener('pointercancel', ende); 
  // nur eigenes Ereignis: beim Übernehmen verliert erst der angetippte Knopf den Finger, das steigt hierher auf
  el.addEventListener('lostpointercapture', e => { if (e.target === el) ende(e); });
  el.addEventListener('click', e => { if (Date.now() - (el.dataset.gezogen || 0) < 80) { e.stopPropagation(); e.preventDefault(); } }, true);
  el.addEventListener('dragstart', e => e.preventDefault());
  el.addEventListener('focusin', () => aktivieren(el));
  el.addEventListener('keydown', e => {
    if (e.target !== el || Z.fertig) return;
    if (e.key === 'Delete') return entfernen(w);
    const r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!r || gestapelt()) return;
    e.preventDefault();
    if (e.shiftKey) { w.w = grenze(w.w + r[0] / RX, 4 / RX, 1 - w.x); w.h = grenze(w.h + r[1] / RY, 4 / RY, 1 - w.y); }
    else { w.x = grenze(w.x + r[0] / RX, 0, 1 - w.w); w.y = grenze(w.y + r[1] / RY, 0, 1 - w.h); }
    lege(w); sichern();
  });
}
flaeche.addEventListener('pointerdown', e => { if (e.target === flaeche && !handballen(e)) { aktivieren(null); document.activeElement?.blur(); } });
new ResizeObserver(() => Z.teile.forEach(w => knoten.has(w.id) && lege(w))).observe(flaeche);

/* freie Stelle suchen, notfalls kleiner, sonst versetzt obenauf */
function platzFuer([b, ho]) {
  const frei = (x, y, bb, hh) => Z.teile.every(t => x >= t.x + t.w - .001 || t.x >= x + bb - .001 || y >= t.y + t.h - .001 || t.y >= y + hh - .001);
  for (const f of [1, .8, .6]) {
    const bb = Math.round(b * f * RX) / RX, hh = Math.round(ho * f * RY) / RY;
    for (let i = 1; i / RY + hh <= 1; i++) for (let j = 1; j / RX + bb <= 1; j++) if (frei(j / RX, i / RY, bb, hh)) return { x: j / RX, y: i / RY, w: bb, h: hh };
  }
  const n = Z.teile.length % 5;
  return { x: (8 + n) / RX, y: (3 + n) / RY, w: b * .8, h: ho * .8 };
}
const neuesTeil = (typ, lage, d) => ({ id: Math.random().toString(36).slice(2, 10), typ, ...lage, d: d || TYPEN[typ].neu() });
function hinzu(typ) {
  const da = TYPEN[typ].einzig && Z.teile.find(w => w.typ === typ);
  if (da) {
    const { el } = knoten.get(da.id);
    nachVorn(da); aktivieren(el); el.scrollIntoView({ block: 'nearest' });
    el.classList.remove('hier'); void el.offsetWidth; el.classList.add('hier');
    return;
  }
  const w = neuesTeil(typ, platzFuer(TYPEN[typ].masse));
  Z.teile.push(w); einhaengen(w); nachVorn(w); oberflaeche(); sichern();
  const el = knoten.get(w.id).el;
  aktivieren(el); el.scrollIntoView({ block: 'nearest' });
  TYPEN[typ].oeffnen?.(w);
}
function entfernen(w) {
  const vorher = Z.teile;
  if (w.typ === 'ampel') mikroAus();
  Z.teile = Z.teile.filter(x => x !== w);
  knoten.get(w.id).el.remove(); knoten.delete(w.id);
  aktivieren(null); oberflaeche(); sichern(); wach();
  melden(TYPEN[w.typ].name + ' entfernt', () => { Z.teile = vorher; });
}
function vorlageSetzen(v) {
  const vorher = Z.teile;
  mikroAus();
  Z.teile = v.teile.map(([typ, x, y, b, ho, d]) => neuesTeil(typ, { x, y, w: b, h: ho }, d && structuredClone(d))).filter(gueltig);
  bauen(); sichern(); wach();
  if (vorher.length) melden('Ersetzt', () => { Z.teile = vorher; });
  const a = Z.teile.find(w => w.typ === 'ablauf');
  if (a && !v.eigen) dialogAblauf(a);
}

let meldTakt;
function melden(text, zurueck) {
  const m = $('#meldung'), b = m.querySelector('button');
  m.querySelector('span').textContent = text; m.hidden = false;
  b.onclick = () => { zurueck(); m.hidden = true; bauen(); sichern(); wach(); };
  clearTimeout(meldTakt); meldTakt = setTimeout(() => { m.hidden = true; }, 6000);
}
function ansage(t) { $('#ansage').textContent = t; }

/* ---------- Dialoge ---------- */
let dialogNeu = null, dialogZu = null;
/* Aufräumen sofort, denn das close-Ereignis kommt verspätet und träfe schon den nächsten Dialog */
function schliessen() {
  const zu = dialogZu;
  dialogNeu = dialogZu = null;
  if ($('#dialog').open) $('#dialog').close();
  zu?.();
}
function dialog(titel, inhalt, zu) {
  const d = $('#dialog');
  schliessen();
  const zeichne = () => d.replaceChildren(h('header', {}, h('h2', {}, titel), ik('zu', 'Schließen', schliessen)), ...[inhalt()].flat());
  dialogNeu = zeichne; zeichne();
  dialogZu = zu || null;
  d.showModal();
  return zeichne;
}
$('#dialog').addEventListener('click', e => { if (e.target === e.currentTarget) schliessen(); });
$('#dialog').addEventListener('close', e => { if (!e.target.open && dialogNeu) schliessen(); });   // Esc

function dialogPhase(jetzt, fertig, zurueck) {
  let gewaehlt = null;
  dialog('Phase', () => h('div', { className: 'gitter' }, ...Object.entries(PHASEN).map(([i, t]) =>
    h('button', { type: 'button', 'aria-pressed': i === jetzt, klick() { gewaehlt = i; schliessen(); } }, icon(i), t))),
  () => { if (gewaehlt) fertig(gewaehlt); zurueck?.(); });
}

function dialogAblauf(w) {
  const d = w.d;
  const geaendert = () => { knoten.get(w.id)?.zeige(); sichern(); neu(); };
  const zeitNeu = j => { if (j === d.nr && !laeuft(d.uhr)) d.uhr = uhr(d.phasen[j][2]); };
  const neu = dialog('Ablauf', () => {
    const summe = d.phasen.reduce((s, p) => s + p[2], 0);
    return [
      h('div', { className: 'chips' }, ...ABLAEUFE.map(a => h('button', { type: 'button', 'aria-pressed': a.id === d.methode, klick() {
        Object.assign(d, { ...ablaufDaten(a), weiter: d.weiter }); wach(); geaendert();
      } }, a.name))),
      h('ol', { className: 'phasen' }, ...d.phasen.map((p, j) => h('li', {},
        ik(p[0], p[1] + ' ändern', () => dialogPhase(p[0], i => { p[0] = i; p[1] = PHASEN[i]; }, () => { knoten.get(w.id)?.zeige(); sichern(); dialogAblauf(w); }), 'bildknopf'),
        h('span', { className: 'name' }, p[1]),
        ik('minus', 'kürzer', () => { p[2] = Math.max(1, p[2] - 1); zeitNeu(j); geaendert(); }),
        h('span', { className: 'min' }, String(p[2]), h('small', {}, ' min')),
        ik('plus', 'länger', () => { p[2] = Math.min(99, p[2] + 1); zeitNeu(j); geaendert(); }),
        d.phasen.length > 1 && ik('zu', 'Phase entfernen', () => {
          d.phasen.splice(j, 1);
          if (j < d.nr) d.nr--; else if (j === d.nr) { d.nr = Math.min(d.nr, d.phasen.length - 1); d.uhr = uhr(d.phasen[d.nr][2]); wach(); }
          geaendert();
        }, 'rund leise')))),
      h('footer', {},
        d.phasen.length < 9 && h('button', { type: 'button', className: 'pille', klick: () => dialogPhase(null, i => d.phasen.push([i, PHASEN[i], 5]), () => { knoten.get(w.id)?.zeige(); sichern(); dialogAblauf(w); }) }, icon('plus'), 'Phase'),
        h('label', { className: 'schalter' }, h('input', { type: 'checkbox', checked: d.weiter, onchange() { d.weiter = this.checked; sichern(); } }), 'von selbst weiter'),
        h('span', { className: 'summe' }, summe + ' min'),
        h('button', { type: 'button', className: 'pille voll', klick: schliessen }, icon('haken'), 'Fertig')),
    ];
  });
}

/* Kalibrieren: einmal leise, einmal zu laut */
function dialogMessen() {
  let schritt = Z.kal ? 'fertig' : 'leise', proben = null, leise = [], fehler = '', takt;
  const DAUER = 4;
  const nadel = h('i'), m1 = h('b'), m2 = h('b'), balken = h('div', { className: 'pegel gross' }, nadel, m1, m2);
  const knopf = h('button', { type: 'button', className: 'messknopf' });
  horcher = db => {
    if (proben) proben.push(db);
    if (schritt === 'fertig') { auswertung.messen(db, .06); skala(balken, nadel, m1, m2, auswertung); balken.dataset.stufe = auswertung.stufe; ampelnZeigen(); }
    else nadel.style.width = grenze((db + 80) / 70, 0, 1) * 100 + '%';
  };
  if (Z.kal) auswertung = new Auswertung(Z.kal);
  function messen() {
    if (proben || mikro.zustand !== 'an') return;
    proben = []; fehler = '';
    let n = DAUER;
    const bild = () => knopf.replaceChildren(h('strong', {}, String(n)));
    knopf.disabled = true; bild();
    takt = setInterval(() => {
      if (--n > 0) return bild();
      clearInterval(takt); knopf.disabled = false;
      const p = proben; proben = null;
      if (schritt === 'leise') { leise = p; schritt = 'laut'; if (p.length < 5) { schritt = 'leise'; fehler = 'Kein Signal'; } }
      else {
        const kal = Auswertung.kalibrieren(leise, p);
        if (kal) { Z.kal = kal; auswertung = new Auswertung(kal); schritt = 'fertig'; sichern(); }
        else { schritt = 'leise'; fehler = 'Zu wenig Unterschied, noch einmal'; }
      }
      neu();
    }, 1000);
  }
  knopf.addEventListener('click', messen);
  const neu = dialog('Lautstärke', () => {
    if (mikro.zustand !== 'an' && !proben) return [h('p', { className: 'gross' }, 'Mikrofon aus'), h('footer', {}, h('button', { type: 'button', className: 'pille voll', klick: mikroAn }, icon('mikro'), 'Mikrofon an'))];
    if (schritt === 'fertig') {
      const r = Z.kal.regler;
      const stelle = x => { Z.kal.regler = grenze(Z.kal.regler + x, -3, 3); sichern(); neu(); };
      return [balken, h('div', { className: 'strenge' }, ik('minus', 'lockerer', () => stelle(-1)),
        h('span', { className: 'punkte', role: 'img', 'aria-label': 'Strenge ' + (r + 4) + ' von 7' }, ...[-3, -2, -1, 0, 1, 2, 3].map(x => h('i', { className: x === r ? 'an' : '' }))),
        ik('plus', 'strenger', () => stelle(1))), h('div', { className: 'enden' }, h('span', {}, 'lockerer'), h('span', {}, 'strenger')),
      h('footer', {}, h('button', { type: 'button', className: 'pille', klick() { schritt = 'leise'; neu(); } }, icon('zurueck'), 'Neu messen'),
        h('button', { type: 'button', className: 'pille voll', klick: schliessen }, icon('haken'), 'Fertig'))];
    }
    if (!proben) knopf.replaceChildren(icon('mikro'));
    m1.style.left = m2.style.left = '-9px';
    return [h('div', { className: 'schritte' }, ...[['leise', 'haken', 'Leise'], ['laut', 'laut', 'Zu laut']].map(([s, i, t], n) =>
      h('div', { className: s === schritt ? 'ist' : '' }, h('small', {}, String(n + 1)), icon(i), t))),
    knopf, balken, h('p', { className: 'hinweis' + (fehler ? ' warnt' : '') }, fehler || 'Nur Pegel, keine Aufnahme')];
  }, () => { clearInterval(takt); horcher = null; proben = null; if (!Z.kal && mikro.zustand === 'an') mikroAus(); ampelnZeigen(); });
}

function vorlagenKarten() {
  const skizze = v => {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 160 96'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = v.teile.map(([typ, x, y, b, ho]) => {
      const X = x * 160, Y = y * 96, B = b * 160, H = ho * 96, g = Math.min(B, H) * .6;
      return `<rect x="${X}" y="${Y}" width="${B}" height="${H}" rx="5"/><svg class="icon" x="${X + (B - g) / 2}" y="${Y + (H - g) / 2}" width="${g}" height="${g}" viewBox="0 0 24 24">${ICONS[TYPEN[typ]?.icon || typ] || ''}</svg>`;
    }).join('');
    return s;
  };
  const karte = (v, i) => h('div', { className: 'karte' },
    h('button', { type: 'button', klick() { schliessen(); vorlageSetzen(v); } }, skizze(v), v.name),
    v.eigen && ik('zu', v.name + ' löschen', () => { Z.eigene.splice(i, 1); sichern(); if (dialogNeu) dialogNeu(); else oberflaeche(); }, 'weg'));
  return h('div', { className: 'karten' }, ...VORLAGEN.map(karte), ...Z.eigene.filter(v => v && Array.isArray(v.teile)).map(karte));
}
function dialogVorlagen() {
  const neu = dialog('Vorlagen', () => [vorlagenKarten(), Z.teile.length > 0 && Z.eigene.length < 8 && h('footer', {}, h('button', { type: 'button', className: 'pille', klick() {
    let n = 1; while (Z.eigene.some(v => v.name === 'Eigene ' + n)) n++;
    Z.eigene.push({ name: 'Eigene ' + n, eigen: true, teile: Z.teile.map(w => {
      const d = structuredClone(w.d);                          // Uhren in der Vorlage stehen auf Anfang
      if (w.typ === 'ablauf') { d.nr = 0; d.uhr = uhr(d.phasen[0][2]); } else if (d.uhr) d.uhr = uhr(d.uhr.dauer / 60);
      return [w.typ, w.x, w.y, w.w, w.h, d];
    }) });
    sichern(); neu();
  } }, icon('plus'), 'Diese merken'))].filter(Boolean));
}
function dialogZeit(setzen) {
  dialog('Minuten', () => h('div', { className: 'zeiten' }, ...ZEITEN.map(m => h('button', { type: 'button', 'aria-label': m + ' Minuten', klick() { schliessen(); setzen(m); } }, String(m)))));
}
function dialogHilfe() {
  const z = (i, t) => h('li', {}, icon(i), t);
  dialog('Hilfe', () => h('ul', { className: 'hilfe' },
    z('plus', 'Unten antippen: Baustein dazu'), z('wechseln', 'Ziehen: verschieben'), z('vollbild', 'Ecke ziehen: Größe'),
    z('schreiben', 'Im Auftrag: von Hand schreiben'), z('fertig', 'Fixieren: nichts verrutscht'), z('mikro', 'Ton wird nie aufgenommen oder gesendet'), z('vorlagen', 'Alles bleibt auf diesem Gerät')));
}

/* ---------- Leiste ---------- */
const typKnoepfe = new Map();
function leiste() {
  const kn = (i, t, klick, titel) => h('button', { type: 'button', title: titel || t, klick }, icon(i), h('span', {}, t));
  for (const [typ, t] of Object.entries(TYPEN)) typKnoepfe.set(typ, kn(t.icon || typ, t.name, () => hinzu(typ), t.name + ' hinzufügen'));
  const voll = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
  $('#leiste').append(...typKnoepfe.values(), h('hr'), kn('vorlagen', 'Vorlagen', dialogVorlagen), kn('hell', 'Hell/Dunkel', themaWechseln));
  if (voll) $('#leiste').append(kn('vollbild', 'Vollbild', () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else voll.call(document.documentElement)?.catch?.(() => {});
  }));
  $('#leiste').append(kn('hilfe', 'Hilfe', dialogHilfe), kn('fertig', 'Fixieren', () => fixieren(true)));
  const auf = $('#auf'); auf.append(icon('oeffnen')); auf.title = 'Bearbeiten'; auf.setAttribute('aria-label', 'Bearbeiten');
  auf.addEventListener('click', () => fixieren(false));
}
function fixieren(an) { Z.fertig = an; aktivieren(null); oberflaeche(); sichern(); }
const dunkelSystem = matchMedia('(prefers-color-scheme: dark)');
function thema() { document.documentElement.dataset.thema = Z.thema || (dunkelSystem.matches ? 'dunkel' : 'hell'); }
function themaWechseln() { Z.thema = document.documentElement.dataset.thema === 'dunkel' ? 'hell' : 'dunkel'; thema(); neuZeigen(); sichern(); }
const neuZeigen = () => knoten.forEach(k => k.zeige());      // Stiftfarben passen sich an
dunkelSystem.addEventListener('change', () => { thema(); neuZeigen(); });

/* ---------- Start ---------- */
laden(); thema(); leiste(); bauen();
Z.teile.forEach((x, i) => { knoten.get(x.id).el.style.zIndex = i + 1; });
setInterval(() => { for (const { w, zeige } of knoten.values()) if (w.d.uhr) zeige(); }, 200);
