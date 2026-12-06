// =============================================================
//  Auswertung: Was sagen die gemessenen Lautstärken aus?
//  Jeder Messwert ist eine Zahl von 0 (Stille) bis 100 (sehr laut).
// =============================================================

// Messbereich in Dezibel: DB_LEISESTE wird zu 0 %, DB_LAUTESTE zu 100 %.
// Eingestellt mit echten Messungen am iPad: normale Stimme ≈ -37 dB → ca. 50 %.
const DB_LEISESTE = -70;
const DB_LAUTESTE = -5;

// Grenzen in Prozent – hier kannst du sie bei Bedarf anpassen
const STILLE_GRENZE = 25; // darunter zählt es als Pause (nicht gesprochen)
const LEISE_GRENZE  = 40; // darunter: zu leise
const LAUT_GRENZE   = 85; // darüber: sehr laut

// Die letzten Messwerte merken – damit wir das Diagramm neu zeichnen können,
// wenn die Karte aufgeklappt wird
let letzterVerlauf = [];

// Jede Auswertung gibt ein kleines Ergebnis zurück, das die Zusammenfassung nutzt:
//   emoji: Ampelfarbe, wort: kurzes Urteil, tipp: der Rat,
//   stufe: wie wichtig der Tipp ist (0 = alles gut, 1 = verbessern, 2 = Problem, 3 = sehr wichtig)

// Hilfsfunktion: Durchschnitt einer Liste von Zahlen
function durchschnitt(liste) {
  if (liste.length === 0) return 0;
  return liste.reduce((summe, wert) => summe + wert, 0) / liste.length;
}

// Hauptfunktion: wird nach jeder Aufnahme aufgerufen
function zeigeAuswertung(verlauf) {
  const karte     = document.getElementById('auswertung');
  const bewertung = document.getElementById('bewertung');
  const tipp      = document.getElementById('tipp');

  // 1. Nur die Momente nehmen, in denen gesprochen wurde (Pausen ignorieren)
  const sprache = verlauf.filter((wert) => wert > STILLE_GRENZE);

  karte.hidden = false;
  letzterVerlauf = verlauf;
  zeichneDiagramm(verlauf);

  // Kaum etwas gehört? (weniger als ca. eine halbe Sekunde Sprache)
  if (sprache.length < 30) {
    bewertung.textContent = '🤔 Ich habe kaum etwas gehört.';
    const rat = 'Halte das Handy etwa eine Armlänge vor dich, schau darauf und sprich den ganzen Satz laut vor.';
    tipp.textContent = '💡 ' + rat;
    return { emoji: '🤔', wort: 'kaum gehört', stufe: 3, tipp: rat, punkte: null };
  }

  // 2. Kennzahlen berechnen
  const mittel   = durchschnitt(sprache);
  const imGruenen = sprache.filter((w) => w >= LEISE_GRENZE && w <= LAUT_GRENZE).length;
  const anteilGut = Math.round((imGruenen / sprache.length) * 100);

  // Anfang und Ende des Satzes vergleichen (erstes und letztes Drittel)
  const drittel = Math.floor(sprache.length / 3);
  const anfang  = durchschnitt(sprache.slice(0, drittel));
  const ende    = durchschnitt(sprache.slice(-drittel));
  const wirdLeiser = anfang - ende > 12;

  // 3. Bewertung und passenden Tipp auswählen
  let text, rat, emoji, wort, stufe;
  if (mittel < LEISE_GRENZE) {
    emoji = '🟡'; wort = 'zu leise'; stufe = 2;
    text = 'Etwas zu leise';
    rat  = 'Stell dir vor, die Person steht drei Meter entfernt. Atme vorher ruhig ein und sprich mit Kraft aus dem Bauch – nicht aus dem Hals.';
  } else if (mittel > LAUT_GRENZE) {
    emoji = '🔴'; wort = 'sehr laut'; stufe = 1;
    text = 'Sehr laut';
    rat  = 'Das war kräftig! Für ein freundliches Gespräch reicht etwas weniger. Sprich ruhig und entspannt, als ob du jemanden begrüßt.';
  } else if (wirdLeiser) {
    emoji = '🟡'; wort = 'am Ende leiser'; stufe = 1;
    text = 'Gute Lautstärke – aber am Ende leiser';
    rat  = 'Viele werden zum Satzende hin leiser. Halte die Kraft bis zum letzten Wort – gerade das Ende soll man gut verstehen.';
  } else {
    emoji = '🟢'; wort = 'gut'; stufe = 0;
    text = 'Gute Lautstärke!';
    rat  = 'Prima, deine Stimme war gut hörbar und gleichmäßig. Versuch, das bei jedem Satz zu halten.';
  }

  bewertung.textContent = `${emoji} ${text} (${anteilGut} % im grünen Bereich)`;
  // Punkte (0–100): wie viel Prozent der Sprechzeit im grünen Bereich lag
  const ergebnis = { emoji, wort, stufe, tipp: rat, punkte: anteilGut };
  zeigeTipp(tipp, '💡 ' + rat, uebungenFuer(ergebnis)); // mit Link zur Übung (uebungen.js)
  return ergebnis;
}

// Diagramm: Lautstärke über die Zeit als Säulen zeichnen
function zeichneDiagramm(verlauf) {
  const canvas = document.getElementById('diagramm');
  const stift  = canvas.getContext('2d');

  // Für scharfe Darstellung auf Handys mit hochauflösendem Bildschirm
  const faktor = window.devicePixelRatio || 1;
  const breite = canvas.clientWidth;
  const hoehe  = canvas.clientHeight;
  canvas.width  = breite * faktor;
  canvas.height = hoehe * faktor;
  stift.scale(faktor, faktor);
  stift.clearRect(0, 0, breite, hoehe);

  // Umrechnung: Prozent (0–100) → Höhe im Bild (unten = 0)
  const yVon = (prozent) => hoehe - (prozent / 100) * hoehe;

  // Grüner Hintergrund-Streifen = Zielbereich
  stift.fillStyle = 'rgba(42, 157, 143, 0.12)';
  stift.fillRect(0, yVon(LAUT_GRENZE), breite, yVon(LEISE_GRENZE) - yVon(LAUT_GRENZE));

  if (verlauf.length === 0) return;

  // Viele Messwerte zu höchstens 60 Säulen zusammenfassen
  const anzahl = Math.min(60, verlauf.length);
  const proSaeule = verlauf.length / anzahl;
  const saeulenBreite = breite / anzahl;

  for (let i = 0; i < anzahl; i++) {
    const stueck = verlauf.slice(Math.floor(i * proSaeule), Math.floor((i + 1) * proSaeule));
    const wert = durchschnitt(stueck);

    // Farbe je nach Bereich
    if (wert <= STILLE_GRENZE)    stift.fillStyle = '#d5dedb'; // Pause: hellgrau
    else if (wert < LEISE_GRENZE) stift.fillStyle = '#e9c46a'; // gelb
    else if (wert > LAUT_GRENZE)  stift.fillStyle = '#e07a5f'; // rot
    else                          stift.fillStyle = '#2a9d8f'; // grün

    const x = i * saeulenBreite;
    const y = yVon(Math.max(wert, 2)); // mindestens ein kleiner Strich
    stift.fillRect(x + 1, y, saeulenBreite - 2, hoehe - y);
  }
}
