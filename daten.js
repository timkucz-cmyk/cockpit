/* Stunden-Cockpit – Icons, Phasen, Abläufe, Vorlagen.
   Neue Abläufe hier in ABLAEUFE ergänzen; Quellen der Zeiten stehen in README.md. */
'use strict';

const F = 'fill="currentColor" stroke="none"';
const ICONS = {
  timer: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 2M9.500 2.800h5M12 2.800V6"/>',
  ampel: `<rect x="7" y="2.500" width="10" height="19" rx="4"/><g ${F}><circle cx="12" cy="7" r="1.900"/><circle cx="12" cy="12" r="1.900"/><circle cx="12" cy="17" r="1.900"/></g>`,
  auftrag: '<rect x="4.500" y="4" width="15" height="17" rx="2"/><path d="M9 2.500h6V6H9zM8.500 11h7M8.500 15h5"/>',
  ablauf: `<path d="M5 12h14"/><g ${F}><circle cx="4.500" cy="12" r="2.500"/><circle cx="12" cy="12" r="2.500"/></g><circle cx="19.500" cy="12" r="2.500"/>`,
  vorlagen: '<rect x="3.500" y="3.500" width="10" height="17" rx="1.800"/><rect x="16.500" y="3.500" width="4" height="7" rx="1.300"/><rect x="16.500" y="13.500" width="4" height="7" rx="1.300"/>',
  hell: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>',
  vollbild: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  hilfe: '<circle cx="12" cy="12" r="9"/><path d="M9.300 9.300a2.700 2.700 0 1 1 3.900 2.500c-.8.400-1.200.9-1.200 1.900M12 16.800v.1"/>',
  fertig: '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>',
  oeffnen: '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 7.700-1.500"/>',
  zu: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  start: `<path ${F} d="M8 4.800v14.400a.8.800 0 0 0 1.200.7l11-7.200a.8.800 0 0 0 0-1.400l-11-7.200A.8.800 0 0 0 8 4.800z"/>`,
  halt: `<g ${F}><rect x="6" y="4.500" width="4.200" height="15" rx="1.200"/><rect x="13.800" y="4.500" width="4.200" height="15" rx="1.200"/></g>`,
  zurueck: '<path d="M4 5v5h5M4.600 10a8 8 0 1 1-.4 4.500"/>',
  vor: '<path d="M9 5l7 7-7 7"/>',
  rueck: '<path d="M15 5l-7 7 7 7"/>',
  regler: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  mikro: '<rect x="9" y="2.500" width="6" height="11.500" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3.500"/>',
  hand: '<path d="M8 13V5.500a1.500 1.500 0 0 1 3 0V11M11 10.500v-6a1.500 1.500 0 0 1 3 0v6M14 11V6.500a1.500 1.500 0 0 1 3 0V15c0 4-2.300 6.500-6 6.500-3 0-4.500-1.500-6-4.500l-1.500-3a1.500 1.500 0 0 1 2.600-1.500L8 14.500"/>',
  tippen: '<rect x="2.500" y="6" width="19" height="12.500" rx="2"/><path d="M6 10v.1M9 10v.1M12 10v.1M15 10v.1M18 10v.1M8 14.500h8"/>',
  radierer: '<path d="M8.500 20l-5-5a1.500 1.500 0 0 1 0-2.100l8.900-8.900a1.500 1.500 0 0 1 2.100 0l5.500 5.500a1.500 1.500 0 0 1 0 2.100L11.500 20zM8 8.500l7.500 7.500M8.500 20H21"/>',
  strichweg: '<path d="M8.500 4.500L4 9l4.500 4.500M4.500 9H14a5.500 5.500 0 0 1 0 11H9"/>',
  muell: '<path d="M4 6.500h16M9 6.500V4h6v2.500M6 6.500l1 14h10l1-14M10 10.500v6M14 10.500v6"/>',
  haken: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  leiser: `<path ${F} d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9.500a3.500 3.500 0 0 1 0 5"/>`,
  laut: `<path ${F} d="M2.500 9.500v5H6l4.500 4v-13L6 9.500z"/><path d="M13.500 9.500a3.500 3.500 0 0 1 0 5M16 7a7 7 0 0 1 0 10M18.500 4.500a10.500 10.500 0 0 1 0 15"/>`,

  allein: `<g ${F}><circle cx="12" cy="7" r="4.200"/><path d="M4 21.500a8 8.500 0 0 1 16 0z"/></g>`,
  zweit: `<g ${F}><circle cx="6.500" cy="8.500" r="3.300"/><path d="M.8 20a5.700 6.500 0 0 1 11 0z"/><circle cx="17.500" cy="8.500" r="3.300"/><path d="M12.200 20a5.700 6.500 0 0 1 11 0z"/></g>`,
  gruppe: `<ellipse cx="12" cy="12" rx="4.500" ry="4.500"/><g ${F}><circle cx="4.300" cy="4.300" r="3"/><circle cx="19.700" cy="4.300" r="3"/><circle cx="4.300" cy="19.700" r="3"/><circle cx="19.700" cy="19.700" r="3"/></g>`,
  plenum: `<rect x="3.500" y="2.500" width="17" height="9.500" rx="1.200"/><g ${F}><circle cx="5" cy="16.500" r="2"/><circle cx="12" cy="16.500" r="2"/><circle cx="19" cy="16.500" r="2"/><path d="M1.500 22a3.500 3 0 0 1 7 0zM8.500 22a3.500 3 0 0 1 7 0zM15.500 22a3.500 3 0 0 1 7 0z"/></g>`,
  still: '<path d="M4.500 4h15A1.500 1.500 0 0 1 21 5.500v9a1.500 1.500 0 0 1-1.500 1.500H12l-5 4.500V16H4.500A1.500 1.500 0 0 1 3 14.500v-9A1.500 1.500 0 0 1 4.500 4z"/><path d="M9 7l6 6M15 7l-6 6"/>',
  denken: '<path d="M9 18h6M10 21.300h4M8.500 15c0-1.700-2.500-2.900-2.500-6a6 6 0 0 1 12 0c0 3.100-2.500 4.300-2.500 6z"/>',
  lesen: '<path d="M12 6.500C10 4.800 6.500 4.300 2.500 4.800v13.700c4-.5 7.500 0 9.500 1.700 2-1.700 5.500-2.200 9.500-1.700V4.800c-4-.5-7.500 0-9.500 1.700zM12 6.500v13.700"/>',
  schreiben: '<path d="M4 20l1.200-5L16 4.200a2 2 0 0 1 2.800 0l1 1a2 2 0 0 1 0 2.800L9 18.800zM14 6.200l3.800 3.800"/>',
  vergleichen: '<path d="M3 8h15M14 4l4 4-4 4M21 16H6M10 12l-4 4 4 4"/>',
  erklaeren: `<g ${F}><circle cx="6" cy="12.500" r="3"/><path d="M.8 21.500a5.200 5.500 0 0 1 10.400 0z"/></g><path d="M12 3h8.500A1.500 1.500 0 0 1 22 4.500v6a1.500 1.500 0 0 1-1.500 1.500H16l-3 3v-3h-1a1.500 1.500 0 0 1-1.500-1.500v-6A1.500 1.500 0 0 1 12 3z"/>`,
  wechseln: '<path d="M20 11a8 8 0 0 0-14.500-3.500L4 9.500M4 4.500v5h5M4 13a8 8 0 0 0 14.500 3.500l1.500-2M20 19.500v-5h-5"/>',
  vorstellen: `<g ${F}><circle cx="5" cy="9" r="2.700"/><path d="M.8 21v-4a4.200 4.200 0 0 1 8.400 0v4z"/></g><path d="M9.500 3.500H21a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8.500M12.500 11l3-3 1.500 1.500L19.500 7"/>`,
  experiment: '<path d="M9 3h6M10 3v6.500L4.800 18.300A1.800 1.800 0 0 0 6.400 21h11.200a1.800 1.800 0 0 0 1.600-2.700L14 9.500V3M7.300 14.500h9.400"/>',
  aufraeumen: '<path d="M3.500 13v6.500A1.500 1.500 0 0 0 5 21h14a1.500 1.500 0 0 0 1.500-1.500V13M12 3v12M7.500 10.500L12 15l4.500-4.500"/>',
  pause: '<path d="M4 9h13v6.500a4.500 4.500 0 0 1-4.500 4.500h-4A4.500 4.500 0 0 1 4 15.500zM17 10.500h1.500a2.500 2.500 0 0 1 0 5H17M8 3v2.500M12.500 3v2.500"/>',
};

/* Auswahl für Sozialform und eigene Abläufe: Icon → Stichwort */
const PHASEN = {
  allein: 'Allein', zweit: 'Zu zweit', gruppe: 'Gruppe', plenum: 'Plenum',
  still: 'Still', lesen: 'Lesen', schreiben: 'Schreiben', vergleichen: 'Vergleichen',
  erklaeren: 'Erklären', vorstellen: 'Vorstellen', experiment: 'Experiment', wechseln: 'Wechseln',
  denken: 'Denken', aufraeumen: 'Aufräumen', pause: 'Pause',
};

/* Phase: [Icon, Stichwort, Minuten] */
const ABLAEUFE = [
  { id: 'tps', name: 'Think-Pair-Share', phasen: [['denken', 'Denken', 5], ['zweit', 'Zu zweit', 5], ['plenum', 'Teilen', 10]] },
  { id: 'wachsend', name: '1 | 2 | 4 | alle', phasen: [['allein', 'Allein', 5], ['zweit', 'Zu zweit', 5], ['gruppe', 'Zu viert', 10], ['plenum', 'Plenum', 5]] },
  { id: 'placemat', name: 'Placemat', phasen: [['schreiben', 'Schreiben', 5], ['wechseln', 'Drehen, lesen', 5], ['gruppe', 'Einigen', 8], ['vorstellen', 'Vorstellen', 5]] },
  { id: 'kugellager', name: 'Kugellager', phasen: [['allein', 'Vorbereiten', 5], ['erklaeren', 'Innen erklärt', 3], ['vergleichen', 'Außen fasst zusammen', 2], ['wechseln', 'Weiterrücken', 1], ['erklaeren', 'Außen erklärt', 3], ['vergleichen', 'Innen fasst zusammen', 2]] },
  { id: 'partnerpuzzle', name: 'Partnerpuzzle', phasen: [['zweit', 'Erarbeiten', 15], ['wechseln', 'Neue Paare', 1], ['erklaeren', 'A erklärt', 6], ['erklaeren', 'B erklärt', 6], ['schreiben', 'Sichern', 7]] },
  { id: 'gruppenpuzzle', name: 'Gruppenpuzzle', phasen: [['allein', 'Einarbeiten', 15], ['gruppe', 'Experten', 10], ['erklaeren', 'Stammgruppe', 10], ['plenum', 'Plenum', 10]] },
  { id: 'warmup', name: 'Warmup', phasen: [['still', 'Still', 4], ['vergleichen', 'Vergleichen', 3]] },
  { id: 'eigen', name: 'Eigener', phasen: [['allein', 'Allein', 10], ['plenum', 'Plenum', 5]] },
];

/* Vorlagen: [Typ, x, y, Breite, Höhe] als Anteil der Fläche */
const VORLAGEN = [
  { name: 'Üben', teile: [['auftrag', .025, .042, .575, .5], ['sozial', .025, .583, .275, .375], ['ampel', .325, .583, .275, .375], ['timer', .625, .042, .35, .916]] },
  { name: 'Methode', teile: [['ablauf', .025, .042, .725, .916], ['ampel', .775, .042, .2, .916]] },
  { name: 'Ruhe', teile: [['timer', .025, .042, .575, .916], ['ampel', .625, .042, .35, .916]] },
  { name: 'Timer', teile: [['timer', .15, .042, .7, .916]] },
];
