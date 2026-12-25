/* Stunden-Cockpit – Schreiben mit Stift, Finger oder Maus.
   Gespeichert werden Striche, keine Bilder:
   d.striche = [{ f: Farbe 0–2, p: [x, y, Druck, x, y, Druck, …] }], d.feld = [Breite, Höhe] der beschriebenen Fläche in denselben Einheiten. */
'use strict';

/* ---------- Handballen: Finger zählt nicht, solange der Stift schreibt ---------- */
const stift = { da: false, unten: false, zeit: 0 };
for (const typ of ['pointerover', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(typ, e => {
  if (e.pointerType !== 'pen') return;
  stift.da = true; stift.zeit = Date.now();
  stift.unten = typ === 'pointerdown' || (typ === 'pointermove' && e.buttons > 0);
}, true);
const handballen = e => e.pointerType === 'touch' && Date.now() - stift.zeit < (stift.unten ? 3000 : 500);
let ballenTipp = false;
addEventListener('pointerdown', e => { ballenTipp = handballen(e); }, true);
addEventListener('click', e => { if (e.detail && (ballenTipp || handballen(e))) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------- Striche ---------- */
const DICKE = 5.5, RADIUS = 11;
const strichOk = s => s && Array.isArray(s.p) && s.p.length >= 3 && s.p.length % 3 === 0 && s.p.every(Number.isFinite);
const breite = druck => DICKE * (.45 + 1.1 * druck);          // Finger und Maus: Druck 0,5
function punkt(c, p) { c.beginPath(); c.arc(p[0], p[1], breite(p[2]) / 2, 0, 7); c.fill(); }
/* Teilstück n: glatte Kurve von Mitte zu Mitte der Messpunkte */
function stueck(c, p, n) {
  const i = n * 3, a = i - 3, v = Math.max(0, i - 6);
  c.lineWidth = breite((p[a + 2] + p[i + 2]) / 2);
  c.beginPath(); c.moveTo((p[v] + p[a]) / 2, (p[v + 1] + p[a + 1]) / 2);
  c.quadraticCurveTo(p[a], p[a + 1], (p[a] + p[i]) / 2, (p[a + 1] + p[i + 1]) / 2); c.stroke();
}
function schluss(c, p) {
  const i = p.length - 3;
  if (!i) return;
  c.lineWidth = breite(p[i + 2]);
  c.beginPath(); c.moveTo((p[i - 3] + p[i]) / 2, (p[i - 2] + p[i + 1]) / 2); c.lineTo(p[i], p[i + 1]); c.stroke();
}
function trifft(p, x, y) {
  for (let i = 0; i < p.length; i += 3) {
    const j = Math.min(i + 3, p.length - 3), dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], q = dx * dx + dy * dy;
    const t = q ? Math.max(0, Math.min(1, ((x - p[i]) * dx + (y - p[i + 1]) * dy) / q)) : 0;
    if (Math.hypot(x - p[i] - t * dx, y - p[i + 1] - t * dy) <= RADIUS) return true;
  }
  return false;
}

/* Schreibblatt für einen Baustein; geaendert() nach jeder Änderung */
function schreibblatt(d, geaendert) {
  const blatt = h('canvas', { className: 'blatt', role: 'img', 'aria-label': 'Geschriebener Auftrag' }), c = blatt.getContext('2d');
  const verlauf = [];
  let farbe = 0, radiert = false, akt = null, mass = 1, farben = [], fingerZeit = 0;
  d.striche = Array.isArray(d.striche) ? d.striche.filter(strichOk) : [];
  if (!Array.isArray(d.feld) || !(d.feld[0] > 0 && d.feld[1] > 0)) d.feld = null;

  const merken = () => { verlauf.push([d.striche, d.feld]); if (verlauf.length > 60) verlauf.shift(); };
  const farbig = s => { c.strokeStyle = c.fillStyle = farben[s.f] || farben[0]; };

  function malen() {
    const w = blatt.clientWidth, ho = blatt.clientHeight;
    if (!w || !ho) return;
    const dpr = Math.min(devicePixelRatio || 1, 3), B = Math.round(w * dpr), H = Math.round(ho * dpr);
    if (blatt.width !== B || blatt.height !== H) { blatt.width = B; blatt.height = H; }
    mass = d.feld ? Math.min(w / d.feld[0], ho / d.feld[1]) : 1;
    const stil = getComputedStyle(blatt);
    farben = [0, 1, 2].map(n => stil.getPropertyValue('--stift-' + n).trim());
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, B, H);
    c.setTransform(dpr * mass, 0, 0, dpr * mass, 0, 0); c.lineCap = c.lineJoin = 'round';
    for (const s of d.striche) {
      farbig(s); punkt(c, s.p);
      for (let n = 1; n < s.p.length / 3; n++) stueck(c, s.p, n);
      if (akt?.s !== s) schluss(c, s.p);
    }
  }

  function ort(e) {
    const r = blatt.getBoundingClientRect();
    return [grenze(e.clientX - r.left, 0, r.width) / mass, grenze(e.clientY - r.top, 0, r.height) / mass];
  }
  function dazu(e) {
    const [x, y] = ort(e), p = akt.s.p, n = p.length;
    if (n && Math.hypot(x - p[n - 3], y - p[n - 2]) * mass < 1.6) return;
    let druck = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : .5;
    if (n) druck = p[n - 1] * .6 + druck * .4;
    p.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(druck * 100) / 100);
    d.feld = [Math.max(d.feld[0], x), Math.max(d.feld[1], y)];  // nie größer als sichtbar, daher springt der Maßstab nicht
    farbig(akt.s);
    if (n) stueck(c, p, n / 3); else punkt(c, p);
  }
  function radieren(e) {
    const [x, y] = ort(e), [vx, vy] = akt.ort || [x, y], n = Math.ceil(Math.hypot(x - vx, y - vy) / 6) || 1;
    akt.ort = [x, y];
    const bleibt = d.striche.filter(s => { for (let i = 1; i <= n; i++) if (trifft(s.p, vx + (x - vx) * i / n, vy + (y - vy) * i / n)) return false; return true; });
    if (bleibt.length === d.striche.length) return;
    if (!akt.gemerkt) { merken(); akt.gemerkt = true; }
    d.striche = bleibt; malen();
  }
  function verwerfen() { akt = null; zurueck(); }

  blatt.addEventListener('pointerdown', e => {
    const finger = e.pointerType === 'touch', stiftRadierer = e.button === 5;
    if ((e.button && !stiftRadierer) || (finger && stift.da)) return;
    if (akt) {
      if (e.pointerType !== 'pen' || akt.typ !== 'touch') return;
      if (akt.s) verwerfen(); else akt = null;                // war der Handballen
    } else if (e.pointerType === 'pen' && Date.now() - fingerZeit < 500) zurueck();
    e.preventDefault();
    if (document.activeElement?.tagName === 'TEXTAREA') document.activeElement.blur();
    try { blatt.setPointerCapture(e.pointerId); } catch { /* schon wieder oben */ }
    akt = { id: e.pointerId, typ: e.pointerType, wach: !!blatt.closest('.aktiv') };
    if (radiert || stiftRadierer) return radieren(e);
    merken();
    if (!d.striche.length) { d.feld = [blatt.clientWidth, blatt.clientHeight]; malen(); }
    akt.s = { f: farbe, p: [] };
    d.striche = [...d.striche, akt.s];
    dazu(e); geaendert();
  });
  blatt.addEventListener('pointermove', e => {
    if (!akt || e.pointerId !== akt.id) return;
    if (!e.buttons) return ende(e);
    const alle = e.getCoalescedEvents?.() || [];
    for (const x of alle.length ? alle : [e]) akt.s ? dazu(x) : radieren(x);
  });
  const ende = e => {
    if (!akt || e.pointerId !== akt.id) return;
    // Antippen eines ruhenden Bausteins zeigt nur die Werkzeuge; abgebrochene Fingerstriche waren keine
    if (akt.s && ((akt.s.p.length === 3 && !akt.wach) || (e.type === 'pointercancel' && akt.typ === 'touch'))) { verwerfen(); return; }
    if (akt.s) { schluss(c, akt.s.p); if (akt.typ === 'touch') fingerZeit = Date.now(); }
    akt = null; geaendert();
  };
  for (const typ of ['pointerup', 'pointercancel', 'lostpointercapture']) blatt.addEventListener(typ, ende);
  // Safari: sonst scrollt die Seite oder die Handschrifterkennung greift ein
  for (const typ of ['touchstart', 'touchmove']) blatt.addEventListener(typ, e => e.preventDefault(), { passive: false });

  function zurueck() {
    if (verlauf.length) [d.striche, d.feld] = verlauf.pop();
    else d.striche = d.striche.slice(0, -1);                  // nach dem Neuladen gibt es keinen Verlauf mehr
    malen(); geaendert();
  }
  new ResizeObserver(malen).observe(blatt);
  return { blatt, malen, zurueck,
    leeren() { if (d.striche.length) { merken(); d.striche = []; malen(); geaendert(); } },
    waehle(n) { radiert = n === 'radierer'; if (!radiert) farbe = n; geaendert(); },
    get wahl() { return radiert ? 'radierer' : farbe; },
    get kannZurueck() { return !!(verlauf.length || d.striche.length); } };
}
