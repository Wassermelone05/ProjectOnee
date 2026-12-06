// =============================================================
//  Sprechmelodie: Wie hoch oder tief ist die Stimme – und
//  bewegt sie sich (lebendig) oder bleibt sie gleich (monoton)?
// =============================================================

// Unsere Stimme schwingt beim Sprechen meist zwischen 70 und 400 Mal pro Sekunde.
// Diese "Schwingungen pro Sekunde" nennt man Hertz (Hz) – das ist die Tonhöhe.
const MIN_HZ = 70;
const MAX_HZ = 400;

// Grenzen für die Bewertung in Halbtönen (wie Tasten auf dem Klavier)
const MONOTON_GRENZE = 3;   // weniger Bewegung: eher monoton
const SEHR_BEWEGT_GRENZE = 12; // mehr Bewegung: sehr stark schwankend

// -------------------------------------------------------------
// 1. Tonhöhe in einem kurzen Ton-Stück finden ("Autokorrelation")
//    Idee: Eine Stimme wiederholt ihr Schwingungsmuster immer wieder.
//    Wir verschieben das Stück gegen sich selbst und suchen den Abstand,
//    bei dem es am besten mit sich selbst übereinstimmt.
//    Dieser Abstand = Länge einer Schwingung → daraus folgt die Tonhöhe.
// -------------------------------------------------------------
function findeTonhoehe(werte, abtastrate) {
  const fenster = 1024; // so viele Werte vergleichen wir
  const minAbstand = Math.floor(abtastrate / MAX_HZ);
  const maxAbstand = Math.floor(abtastrate / MIN_HZ);
  if (werte.length < fenster + maxAbstand + 1) return null;

  // Für jeden möglichen Abstand messen, wie gut das Muster passt.
  // Wir teilen durch die Stärke BEIDER Stücke – so stört es nicht,
  // wenn die Stimme gerade lauter oder leiser wird (z. B. am Silbenanfang).
  const passt = new Float32Array(maxAbstand + 2);
  let besterWert = 0;
  for (let abstand = minAbstand; abstand <= maxAbstand + 1; abstand++) {
    let summe = 0, staerke = 0;
    for (let i = 0; i < fenster; i++) {
      const a = werte[i], b = werte[i + abstand];
      summe += a * b;
      staerke += a * a + b * b;
    }
    passt[abstand] = staerke > 0 ? (2 * summe) / staerke : 0; // 1 = passt perfekt
    if (passt[abstand] > besterWert) besterWert = passt[abstand];
  }

  // Zu undeutlich (z. B. Rauschen, "sch", "s")? Dann keine Tonhöhe.
  if (besterWert < 0.5) return null;

  // Den ERSTEN Gipfel nehmen, der fast so gut ist wie der beste.
  // (Sonst landen wir oft bei der doppelten Schwingungslänge = eine Oktave zu tief.)
  for (let abstand = minAbstand + 1; abstand < maxAbstand; abstand++) {
    const istGipfel = passt[abstand] > passt[abstand - 1] && passt[abstand] >= passt[abstand + 1];
    if (istGipfel && passt[abstand] > 0.9 * besterWert) {
      // Feinjustierung: Der echte Gipfel liegt oft zwischen zwei Messpunkten
      const l = passt[abstand - 1], m = passt[abstand], r = passt[abstand + 1];
      const nenner = l - 2 * m + r;
      const genau = nenner !== 0 ? abstand + (l - r) / (2 * nenner) : abstand;
      return abtastrate / genau;
    }
  }
  return null;
}

// -------------------------------------------------------------
// Hilfsfunktionen
// -------------------------------------------------------------
function median(liste) {
  const sortiert = [...liste].sort((a, b) => a - b);
  return sortiert[Math.floor(sortiert.length / 2)];
}

// Wert, unter dem ein bestimmter Anteil der Liste liegt (z. B. 0.1 = unterste 10 %)
function anteilWert(liste, anteil) {
  const sortiert = [...liste].sort((a, b) => a - b);
  return sortiert[Math.floor(anteil * (sortiert.length - 1))];
}

// Hertz in Halbtöne umrechnen – bezogen auf deine mittlere Stimmlage.
// +12 Halbtöne = eine Oktave höher, -12 = eine Oktave tiefer.
function inHalbtoene(hz, mitte) {
  return 12 * Math.log2(hz / mitte);
}

// Für das Neuzeichnen beim Aufklappen der Karte
let letzterMelodieVerlauf = [];

// -------------------------------------------------------------
// 2. Auswertung nach der Aufnahme
// -------------------------------------------------------------
function zeigeMelodie(tonhoehen) {
  const karte     = document.getElementById('melodie-karte');
  const bewertung = document.getElementById('melodie-bewertung');
  const tipp      = document.getElementById('melodie-tipp');
  karte.hidden = false;

  const gefunden = tonhoehen.filter((hz) => hz !== null);

  if (gefunden.length < 30) {
    bewertung.textContent = '🤔 Zu wenig Stimme erkannt.';
    const rat = 'Sprich den ganzen Satz in normaler Lautstärke, dann kann ich deine Melodie messen.';
    tipp.textContent = '💡 ' + rat;
    letzterMelodieVerlauf = [];
    zeichneMelodie([]);
    return { emoji: '🤔', wort: 'nicht messbar', stufe: null, tipp: rat, punkte: null };
  }

  // Deine mittlere Stimmlage
  const mitte = median(gefunden);

  // Alles in Halbtöne umrechnen. Ausreißer (Messfehler, mehr als eine Oktave daneben) weglassen.
  const verlaufHT = tonhoehen.map((hz) => {
    if (hz === null) return null;
    const ht = inHalbtoene(hz, mitte);
    return Math.abs(ht) > 12 ? null : ht;
  });
  const gueltig = verlaufHT.filter((ht) => ht !== null);

  // Wie weit bewegt sich die Stimme? Wir nehmen den Abstand zwischen
  // den tiefsten 10 % und den höchsten 10 % (einzelne Ausreißer zählen so nicht).
  const umfang = anteilWert(gueltig, 0.9) - anteilWert(gueltig, 0.1);
  const umfangText = umfang.toFixed(1).replace('.', ',');

  let text, rat, emoji, wort, stufe;
  if (umfang < MONOTON_GRENZE) {
    emoji = '🟡'; wort = 'monoton'; stufe = 1;
    text = 'Eher monoton';
    rat  = 'Deine Stimme blieb fast auf einer Höhe. Such dir das wichtigste Wort im Satz und hebe es etwas an. Und: Lächle beim Sprechen – das hört man!';
  } else if (umfang > SEHR_BEWEGT_GRENZE) {
    emoji = '🔵'; wort = 'sehr bewegt'; stufe = 1;
    text = 'Sehr bewegt';
    rat  = 'Deine Stimme ist stark auf und ab gegangen. Das wirkt schnell aufgeregt. Versuch es etwas ruhiger – freundlich, aber gelassen.';
  } else {
    emoji = '🟢'; wort = 'lebendig'; stufe = 0;
    text = 'Lebendige Melodie!';
    rat  = 'Schön! Deine Stimme geht natürlich auf und ab. So klingst du freundlich und interessiert.';
  }

  bewertung.textContent = `${emoji} ${text} (${umfangText} Halbtöne Bewegung)`;
  letzterMelodieVerlauf = verlaufHT;
  zeichneMelodie(verlaufHT);
  // Punkte (0–100): lebendig (3–12 Halbtöne) = 100, monoton oder sehr bewegt = weniger
  let punkte;
  if (umfang < MONOTON_GRENZE) punkte = 60 * (umfang / MONOTON_GRENZE);
  else if (umfang <= SEHR_BEWEGT_GRENZE) punkte = 100;
  else punkte = Math.max(40, 100 - (umfang - SEHR_BEWEGT_GRENZE) * 10);
  const ergebnis = { emoji, wort, stufe, tipp: rat, punkte: Math.round(punkte) };
  zeigeTipp(tipp, '💡 ' + rat, uebungenFuer(ergebnis)); // mit Link zur Übung (uebungen.js)
  return ergebnis;
}

// -------------------------------------------------------------
// 3. Diagramm: Tonhöhe als Linie über die Zeit
// -------------------------------------------------------------
function zeichneMelodie(verlaufHT) {
  const canvas = document.getElementById('melodie-diagramm');
  const stift  = canvas.getContext('2d');

  const faktor = window.devicePixelRatio || 1;
  const breite = canvas.clientWidth;
  const hoehe  = canvas.clientHeight;
  canvas.width  = breite * faktor;
  canvas.height = hoehe * faktor;
  stift.scale(faktor, faktor);
  stift.clearRect(0, 0, breite, hoehe);

  // Bereich: 8 Halbtöne über bis 8 Halbtöne unter deiner mittleren Lage
  const BEREICH = 8;
  const yVon = (ht) => {
    const begrenzt = Math.max(-BEREICH, Math.min(BEREICH, ht));
    return hoehe / 2 - (begrenzt / BEREICH) * (hoehe / 2 - 6);
  };

  // Gestrichelte Mittellinie = deine mittlere Stimmlage
  stift.strokeStyle = '#b5c4bf';
  stift.lineWidth = 1;
  stift.setLineDash([5, 5]);
  stift.beginPath();
  stift.moveTo(0, hoehe / 2);
  stift.lineTo(breite, hoehe / 2);
  stift.stroke();
  stift.setLineDash([]);

  if (verlaufHT.length === 0) return;

  // Werte etwas glätten (Durchschnitt mit den Nachbarn), damit die Linie ruhiger wird
  const geglaettet = verlaufHT.map((ht, i) => {
    if (ht === null) return null;
    const nachbarn = verlaufHT.slice(Math.max(0, i - 3), i + 4).filter((w) => w !== null);
    return nachbarn.reduce((a, b) => a + b, 0) / nachbarn.length;
  });

  // Linie zeichnen – bei Pausen (null) wird die Linie unterbrochen
  stift.strokeStyle = '#2a9d8f';
  stift.lineWidth = 3;
  stift.lineJoin = 'round';
  stift.lineCap = 'round';
  stift.beginPath();
  let stiftUnten = false;
  geglaettet.forEach((ht, i) => {
    const x = (i / (geglaettet.length - 1)) * breite;
    if (ht === null) {
      stiftUnten = false;
      return;
    }
    const y = yVon(ht);
    if (stiftUnten) stift.lineTo(x, y);
    else stift.moveTo(x, y);
    stiftUnten = true;
  });
  stift.stroke();
}
