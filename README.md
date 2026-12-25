# Stunden-Cockpit

Freifläche mit Bausteinen für Beamer und iPad: Timer, Lautstärke-Ampel, Auftrag, Sozialform, Ablauf.
Statische Seite ohne Build und ohne Server, keine externen Bibliotheken.

- Online: https://timkucz-cmyk.github.io/cockpit/
- Lokal: `index.html` doppelklicken. Automatische Ampel auf dem iPad: nur über https.
- Browser: Safari/iPadOS ab 16, aktuelles Chrome, Edge, Firefox. Bildschirm bleibt an ab iOS 16.4.
- Alles bleibt im Browser des Geräts (`localStorage`, Schlüssel `lmg-cockpit-1`).

| Datei | Inhalt |
|---|---|
| `daten.js` | Icons, Phasen, Abläufe, Vorlagen: hier ergänzen |
| `pegel.js` | Auswertung (Glättung, Schwellen) und Mikrofonzugriff |
| `stift.js` | Schreiben im Auftrag: Striche, Radierer, Handballen |
| `app.js` | Freifläche, Bausteine, Dialoge |

## Timer
- Schnellwahl 1 bis 20 min, 45, 60, 90. In kleinen Bausteinen: auf die Zahl tippen.
- Rechnet gegen die Uhrzeit: stimmt auch nach Neuladen und Bildschirmsperre. Läuft er während der Sperre ab, gibt es keinen verspäteten Gong, der Baustein ist dann rot.

## Auftrag: tippen oder schreiben
- Umschalten unten links im Baustein, beides bleibt erhalten.
- Stift in drei Farben, Radierer (ganzer Strich), letzter Schritt zurück, alles löschen. Werkzeuge nur am gewählten Baustein.
- Sobald ein Stift erkannt ist, schreibt der Finger bis zum Neuladen nicht mehr. Während des Schreibens lösen Handballen auch sonst nichts aus.
- Verschieben: am Rand oder am roten Symbol ziehen.
- Gespeichert als Striche (`d.striche`), der getippte Text daneben (`d.text`). Ältere Anordnungen laufen unverändert.

## Lautstärke-Ampel
- Kalibrieren: 4 s leise, 4 s zu laut. Gelb auf halbem Weg, Rot bei 85 %, Regler „strenger/lockerer“.
- Gegen Flackern: Glättung (0,9 s rauf, 1,8 s runter), Hysterese, Haltezeit. Der eigene Gong zählt 3 s nicht mit.
- Kein Ton wird aufgenommen, gespeichert oder gesendet. Die Seite sperrt Verbindungen zusätzlich per CSP (`connect-src 'none'`).
- Relative Anzeige, keine geeichten Dezibel.

Safari auf iPhone/iPad (Stand der Recherche 25.12.2026):
- Mikrofon nur über https und nach Freigabe. Die App fragt erst nach einem Tipp.
- `echoCancellation: false` wirkt und schaltet laut WebKit auch die automatische Verstärkung ab ([179411](https://bugs.webkit.org/show_bug.cgi?id=179411)). `exact` wird nicht verwendet, weil Safari damit Fehler werfen kann.
- Teils liefert Safari ohne Verarbeitung nur einen Kanal ([281978](https://bugs.webkit.org/show_bug.cgi?id=281978)). Die Kalibrierung gleicht das aus. Kommt gar kein Signal, versucht es die App einmal ohne Vorgaben.
- Gesperrter Bildschirm oder App-Wechsel: Das Mikrofon kann stumm oder beendet sein ([204681](https://bugs.webkit.org/show_bug.cgi?id=204681)), nach einem Anruf auch dauerhaft ([208209](https://bugs.webkit.org/show_bug.cgi?id=208209), dann Tab schließen). Die App hält den Bildschirm wach und verbindet bei Rückkehr neu.
- Bildschirm wach halten: ab [Safari 16.4](https://webkit.org/blog/13966/webkit-features-in-safari-16-4/), als App auf dem Home-Bildschirm ab iOS 18.4 ([254545](https://bugs.webkit.org/show_bug.cgi?id=254545)).

## Abläufe und Quellen der Zeiten

| Ablauf | Minuten | Herkunft |
|---|---|---|
| Think-Pair-Share | 5, 5, 10 | [Methodenkartei Oldenburg](https://methodenkartei.uni-oldenburg.de/methode/think-pair-share/): 1–5, 5–10, 5–10; [bpb](https://www.bpb.de/lernen/grafstat/partizipation-vor-ort/155251/think-pair-share): 5–10, 5–10, 10–20 |
| 1, 2, 4, alle | 5, 5, 10, 5 | „Wachsende Gruppe“, [H. Buck, Mikromethoden](https://www.lehrerfortbildung-bw.de/u_matnatech/mathematik/gym/bp2004/fb1/modul6/mikro/anhang/mikromethoden_beispielen.pdf): 5, 5, 10; Plenum eigene Setzung |
| Placemat | 5, 5, 8, 5 | Phasen: [Methodenkartei](https://methodenkartei.uni-oldenburg.de/methode/placemat/), [bpb](https://www.bpb.de/lernen/grafstat/partizipation-vor-ort/155248/placemat); gesamt mindestens 20–25: [UZH](https://teachingtools.uzh.ch/asset/61e4697b38188a029566b557/download); Aufteilung eigene Setzung |
| Kugellager | 5, 3, 2, 1, 3, 2 | Phasen nach [bpb](https://www.bpb.de/lernen/grafstat/partizipation-vor-ort/155245/kugellagermethode); keine Zeiten in der Quelle, eigene Setzung |
| Partnerpuzzle | 15, 1, 6, 6, 7 | Phasen und „1–2 Schulstunden“: [Lehrerfortbildung BW](https://www.lehrerfortbildung-bw.de/st_if/bs/if/unterrichtsgestaltung/methodenblaetter/partnerpuzzle.pdf); Aufteilung eigene Setzung |
| Gruppenpuzzle | 15, 10, 10, 10 | [Uni Bremen](https://www.uni-bremen.de/fileadmin/user_upload/sites/studierwerkstatt/Gruppenpuzzle.pdf): 30, 20, 20, 20 bei 90 min, halbiert |
| Warmup | 4, 3 | eigene Routine |

Bewusst weggelassen: Lerntempoduett. Dort arbeitet jeder im eigenen Tempo, eine gemeinsame Phasenanzeige passt nicht
([Methodenblatt](https://www.lehrerfortbildung-bw.de/st_if/bs/if/unterrichtsgestaltung/methodenblaetter/lerntempoduett.pdf)).

Schrift: Source Sans 3 (Adobe), [SIL Open Font License 1.1](https://openfontlicense.org/).
