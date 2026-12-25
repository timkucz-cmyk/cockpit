/* Stunden-Cockpit – Lautstärke.
   Auswertung: Rechenteil ohne Browser, mit Node testbar.
   Mikro: Zugriff auf das Mikrofon. Es wird nur der Pegel berechnet, nichts aufgenommen. */
'use strict';

class Auswertung {
  constructor(kal) { this.kal = kal; this.reset(); }
  reset() { this.wert = null; this.stufe = 0; this.kandidat = 0; this.seit = 0; }

  /* Schwellen aus der Kalibrierung: gelb auf halbem Weg, rot kurz unter „zu laut“.
     regler −3 … +3: positiv = strenger */
  get schwellen() {
    const { leise, laut, regler = 0 } = this.kal, d = laut - leise;
    return [leise + d * (.5 - regler * .08), leise + d * (.85 - regler * .08)];
  }

  /* db: gemessener Pegel, dt: Sekunden seit der letzten Messung → Stufe 0 | 1 | 2 */
  messen(db, dt) {
    if (this.wert === null) this.wert = db;
    const tau = db > this.wert ? .9 : 1.8;                    // schneller rauf als runter
    this.wert += (db - this.wert) * (1 - Math.exp(-dt / tau));
    const [gelb, rot] = this.schwellen, h = Math.min(2, (rot - gelb) / 3);
    const s = this.stufe;                                     // Hysterese: runter erst h dB tiefer
    const ziel = this.wert >= rot - (s === 2 ? h : 0) ? 2 : this.wert >= gelb - (s >= 1 ? h : 0) ? 1 : 0;
    if (ziel === s) { this.kandidat = s; this.seit = 0; return s; }
    if (ziel !== this.kandidat) { this.kandidat = ziel; this.seit = 0; }
    this.seit += dt;
    if (this.seit >= (ziel > s ? .6 : 1.5)) { this.stufe = ziel; this.seit = 0; }
    return this.stufe;
  }

  static dbAus(puffer) {
    let q = 0;
    for (const v of puffer) q += v * v;
    return q === 0 ? -Infinity : 10 * Math.log10(q / puffer.length);
  }
  static quantil(werte, p) {
    const s = [...werte].sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(p * s.length))];
  }
  /* Messreihen → Kalibrierung, null bei zu wenig Unterschied */
  static kalibrieren(leise, laut) {
    if (leise.length < 5 || laut.length < 5) return null;
    const a = Auswertung.quantil(leise, .6), b = Auswertung.quantil(laut, .5);
    return b - a < 8 ? null : { leise: a, laut: b, regler: 0 };
  }
}

/* zustand: aus | fragt | an | tippen | verweigert | fehlt | unsicher | stumm */
class Mikro {
  constructor(beiPegel, beiZustand) {
    this.beiPegel = beiPegel; this.beiZustand = beiZustand;
    this.zustand = 'aus'; this.lauf = 0; this.einfach = false; this.pauseBis = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.gewollt) this.pruefen();
    });
  }
  setze(z) { if (z !== this.zustand) { this.zustand = z; this.beiZustand(z); } }

  async start() {
    this.gewollt = true;
    this.abbauen();
    const lauf = this.lauf;
    if (!window.isSecureContext) return this.setze('unsicher');
    if (!navigator.mediaDevices?.getUserMedia) return this.setze('fehlt');
    this.setze('fragt');
    // Kontext noch im Tipp erzeugen, sonst bleibt er in Safari angehalten
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume().catch(() => {});
    let strom;
    try {
      // ohne „exact“: Safari wirft sonst OverconstrainedError
      strom = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: this.einfach ? true : { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch (e) {
      if (lauf !== this.lauf) return;
      this.abbauen();
      return this.setze(e.name === 'NotAllowedError' ? 'verweigert' : 'fehlt');
    }
    if (lauf !== this.lauf) return strom.getTracks().forEach(t => t.stop());
    this.strom = strom;
    const spur = strom.getAudioTracks()[0];
    spur.addEventListener('ended', () => { if (lauf === this.lauf) this.setze('tippen'); });
    const quelle = ctx.createMediaStreamSource(strom);
    const hochpass = ctx.createBiquadFilter(); hochpass.type = 'highpass'; hochpass.frequency.value = 120;
    const analyse = ctx.createAnalyser(); analyse.fftSize = 2048;
    const stumm = ctx.createGain(); stumm.gain.value = 0;     // hält den Graphen am Laufen, nichts ist zu hören
    quelle.connect(hochpass).connect(analyse).connect(stumm).connect(ctx.destination);
    const puffer = new Float32Array(analyse.fftSize);
    let zuletzt = performance.now(), nullSeit = 0;
    this.takt = setInterval(() => {
      const jetzt = performance.now(), dt = Math.min(.5, (jetzt - zuletzt) / 1000);
      zuletzt = jetzt;
      if (ctx.state !== 'running') return this.setze('tippen');
      analyse.getFloatTimeDomainData(puffer);
      const db = Auswertung.dbAus(puffer);
      if (spur.muted || db < -140) {                          // echte Stille gibt es nicht: Signal fehlt
        nullSeit += dt;
        if (nullSeit > 2) {
          if (!this.einfach && !spur.muted) { this.einfach = true; this.start(); }
          else this.setze('stumm');
        }
        return;
      }
      nullSeit = 0;
      this.setze('an');
      if (jetzt >= this.pauseBis) this.beiPegel(Math.max(db, -100), dt);
    }, 60);
  }

  /* nach Bildschirmsperre, Anruf oder App-Wechsel */
  async pruefen() {
    const spur = this.strom?.getAudioTracks()[0];
    if (this.ctx && this.ctx.state !== 'running') {
      // resume() kann in Safari hängen bleiben
      await Promise.race([this.ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 800))]);
    }
    if (!this.gewollt || this.zustand === 'fragt') return;
    if (!spur || spur.readyState === 'ended' || spur.muted || this.ctx?.state !== 'running') this.start();
  }
  abbauen() {
    this.lauf++;
    clearInterval(this.takt);
    this.strom?.getTracks().forEach(t => t.stop());
    this.ctx?.close().catch(() => {});
    this.strom = this.ctx = null;
  }
  stopp() { this.gewollt = false; this.einfach = false; this.abbauen(); this.setze('aus'); }
  ueberhoeren(sek) { this.pauseBis = performance.now() + sek * 1000; }   // eigener Gong
}

if (typeof module !== 'undefined') module.exports = { Auswertung };
