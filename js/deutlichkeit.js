// =============================================================
//  Deutlichkeit: Wurden die Wörter verstanden? Und wie schnell
//  wurde gesprochen?
//  Für die Wörter nutzen wir die eingebaute Spracherkennung des
//  Browsers (dieselbe wie beim Diktieren auf dem Handy).
// =============================================================

// Die Spracherkennung heißt je nach Browser etwas anders
const Spracherkennung = window.SpeechRecognition || window.webkitSpeechRecognition;

// Grenzen für das Sprechtempo (Silben pro Sekunde)
const TEMPO_LANGSAM = 2.5; // darunter: sehr langsam
const TEMPO_SCHNELL = 5.5; // darüber: zu schnell, wird leicht undeutlich

let erkenner = null;          // die laufende Spracherkennung
let sollErkennen = false;     // true, solange aufgenommen wird
let fertigerText = '';        // Text aus früheren Erkennungs-Runden
let aktuellerText = '';       // Text der aktuellen Runde
let erkennungsFehler = null;  // z. B. 'not-allowed', 'network'
let beiEnde = null;           // wird aufgerufen, wenn die Erkennung endet

// -------------------------------------------------------------
// 1. Spracherkennung starten (beim Start der Aufnahme)
// -------------------------------------------------------------
function starteErkennung() {
  fertigerText = '';
  aktuellerText = '';
  erkennungsFehler = null;

  if (!Spracherkennung) {
    erkennungsFehler = 'nicht-unterstuetzt';
    return;
  }
  sollErkennen = true;
  neueErkennungsRunde();
}

function neueErkennungsRunde() {
  erkenner = new Spracherkennung();
  erkenner.lang = 'de-DE';
  erkenner.continuous = true;      // nicht nach dem ersten Wort aufhören
  erkenner.interimResults = true;  // auch "vorläufige" Ergebnisse liefern

  // Jedes Mal, wenn die Erkennung etwas Neues verstanden hat
  erkenner.onresult = (ereignis) => {
    let text = '';
    for (const ergebnis of ereignis.results) text += ergebnis[0].transcript + ' ';
    aktuellerText = text.trim();
  };

  erkenner.onerror = (ereignis) => {
    // "no-speech" und "aborted" sind harmlos – alles andere merken wir uns
    if (ereignis.error !== 'no-speech' && ereignis.error !== 'aborted') {
      erkennungsFehler = ereignis.error;
    }
  };

  // Manche Browser beenden die Erkennung nach einer Sprechpause von selbst.
  // Läuft die Aufnahme noch, starten wir einfach eine neue Runde.
  erkenner.onend = () => {
    fertigerText = (fertigerText + ' ' + aktuellerText).trim();
    aktuellerText = '';
    if (sollErkennen && !erkennungsFehler) {
      try { neueErkennungsRunde(); return; } catch (f) { /* dann eben nicht */ }
    }
    erkenner = null;
    if (beiEnde) beiEnde();
  };

  try {
    erkenner.start();
  } catch (fehler) {
    erkennungsFehler = fehler.message;
    erkenner = null;
  }
}

// -------------------------------------------------------------
// 2. Spracherkennung stoppen und auf das Endergebnis warten
//    (gibt den erkannten Text zurück)
// -------------------------------------------------------------
function stoppeErkennung() {
  sollErkennen = false;
  return new Promise((fertig) => {
    const abschliessen = () => {
      clearTimeout(notbremse);
      beiEnde = null;
      fertig((fertigerText + ' ' + aktuellerText).trim());
    };
    // Falls die Erkennung nicht antwortet: nach 4 Sekunden trotzdem weitermachen
    const notbremse = setTimeout(abschliessen, 4000);

    if (!erkenner) return abschliessen();
    beiEnde = abschliessen;
    try { erkenner.stop(); } catch (f) { abschliessen(); }
  });
}

// -------------------------------------------------------------
// 3. Text vergleichen
// -------------------------------------------------------------

// Text in eine Liste einfacher Wörter verwandeln:
// "Guten Morgen, schön!" → ["guten", "morgen", "schön"]
// Zahlen, die die Spracherkennung als Ziffern schreibt ("8 alte Ameisen")
const ZAHLWOERTER = {
  2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 7: 'sieben',
  8: 'acht', 9: 'neun', 10: 'zehn', 11: 'elf', 12: 'zwölf',
};

function inWoerter(text) {
  return text
    .toLowerCase()
    .replace(/ß/g, 'ss')                  // "daß" und "dass" gleich behandeln
    .replace(/[^a-zäöü0-9\s]/g, '')      // Satzzeichen entfernen
    .split(/\s+/)
    .filter((wort) => wort.length > 0)
    .map((wort) => ZAHLWOERTER[wort] || wort); // "8" → "acht"
}

// Die Spracherkennung trennt lange Wörter manchmal: "Blau Kraut" statt "Blaukraut".
// Ergeben zwei (oder drei) erkannte Wörter zusammen ein Wort aus dem Satz, kleben wir sie zusammen.
function klebeGetrennteWoerter(erkannt, soll) {
  const gesucht = new Set(soll);
  const ergebnis = [];
  for (let i = 0; i < erkannt.length; i++) {
    const zwei = erkannt[i] + (erkannt[i + 1] || '');
    const drei = zwei + (erkannt[i + 2] || '');
    if (!gesucht.has(erkannt[i]) && i + 2 < erkannt.length && gesucht.has(drei)) { ergebnis.push(drei); i += 2; }
    else if (!gesucht.has(erkannt[i]) && i + 1 < erkannt.length && gesucht.has(zwei)) { ergebnis.push(zwei); i += 1; }
    else ergebnis.push(erkannt[i]);
  }
  return ergebnis;
}

// Welche Wörter des Satzes wurden (in der richtigen Reihenfolge) erkannt?
// Liefert eine Liste mit true/false – eins pro Wort im Satz.
// Verfahren: "längste gemeinsame Teilfolge" – so stören zusätzliche
// oder doppelt erkannte Wörter nicht.
function vergleicheWoerter(soll, erkannt) {
  const n = soll.length;
  const m = erkannt.length;
  // tabelle[i][j] = wie viele Wörter ab Position i (Satz) und j (erkannt) maximal zusammenpassen
  const tabelle = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      tabelle[i][j] = soll[i] === erkannt[j]
        ? tabelle[i + 1][j + 1] + 1
        : Math.max(tabelle[i + 1][j], tabelle[i][j + 1]);
    }
  }
  // Den besten Weg durch die Tabelle gehen und Treffer markieren
  const getroffen = new Array(n).fill(false);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (soll[i] === erkannt[j]) { getroffen[i] = true; i++; j++; }
    else if (tabelle[i + 1][j] >= tabelle[i][j + 1]) i++;
    else j++;
  }
  return getroffen;
}

// Silben grob zählen: jede Gruppe von Vokalen ist eine Silbe
// ("heute" → "eu" + "e" = 2 Silben)
function zaehleSilben(text) {
  return inWoerter(text).reduce((summe, wort) => {
    const vokalGruppen = wort.match(/[aeiouyäöü]+/g) || [];
    return summe + Math.max(1, vokalGruppen.length);
  }, 0);
}

// -------------------------------------------------------------
// 4. Sprechtempo berechnen: Silben pro Sekunde
// -------------------------------------------------------------
// Wie lange wurde gesprochen? Vom ersten bis zum letzten Laut, in Sekunden.
// (Wird auch für die Zungenbrecher-Zeit benutzt.)
function sprechDauer(verlauf, zeiten) {
  const erster = verlauf.findIndex((w) => w > STILLE_GRENZE);
  let letzter = -1;
  for (let i = verlauf.length - 1; i >= 0; i--) {
    if (verlauf[i] > STILLE_GRENZE) { letzter = i; break; }
  }
  if (erster < 0 || letzter <= erster) return null;
  return zeiten[letzter] - zeiten[erster];
}

function berechneTempo(satz, verlauf, zeiten) {
  const dauer = sprechDauer(verlauf, zeiten);
  if (dauer === null || dauer < 0.5) return null;
  return zaehleSilben(satz) / dauer;
}

// -------------------------------------------------------------
// 5. Anzeige
// -------------------------------------------------------------
function zeigeDeutlichkeitWartet() {
  document.getElementById('deutlich-karte').hidden = false;
  document.getElementById('deutlich-bewertung').textContent = '⏳ Wird ausgewertet …';
  document.getElementById('satz-markiert').textContent = '';
  document.getElementById('erkannt').textContent = '';
  document.getElementById('tempo').textContent = '';
  document.getElementById('deutlich-tipp').textContent = '';
}

function zeigeDeutlichkeit(satz, erkannterText, verlauf, zeiten) {
  const bewertung = document.getElementById('deutlich-bewertung');
  const markiert  = document.getElementById('satz-markiert');
  const erkannt   = document.getElementById('erkannt');
  const tempoText = document.getElementById('tempo');
  const tipp      = document.getElementById('deutlich-tipp');

  // --- a) Tempo (funktioniert auch ohne Spracherkennung) ---
  const tempo = berechneTempo(satz, verlauf, zeiten);
  let tempoRat = '';
  if (tempo !== null) {
    let urteil;
    if (tempo > TEMPO_SCHNELL) {
      urteil = '🔴 recht schnell';
      tempoRat = ' Außerdem hast du recht schnell gesprochen – etwas langsamer wird es sofort deutlicher.';
    } else if (tempo < TEMPO_LANGSAM) {
      urteil = '🔵 sehr ruhig';
    } else {
      urteil = '🟢 angenehm';
    }
    tempoText.textContent = `Tempo: ${tempo.toFixed(1).replace('.', ',')} Silben pro Sekunde – ${urteil}`;
  }

  // --- b) Wörter: Kein Ergebnis von der Spracherkennung? ---
  if (!erkannterText) {
    markiert.textContent = '';
    erkannt.textContent = '';
    bewertung.textContent = '🤔 Keine Wörter erkannt';
    const rat = fehlerHinweis(erkennungsFehler) + tempoRat;
    const ergebnis = { emoji: '🤔', wort: 'nichts erkannt', stufe: null, tipp: rat, punkte: null, zuSchnell: Boolean(tempoRat) };
    zeigeTipp(tipp, '💡 ' + rat, uebungenFuer(ergebnis));
    return ergebnis;
  }

  // --- c) Wörter vergleichen ---
  // Satz so wie angezeigt (mit Satzzeichen) – reine Zeichen wie „–“ zählen nicht als Wort
  const teile = satz.split(/\s+/).filter((teil) => inWoerter(teil).length > 0);
  const soll = teile.map((teil) => inWoerter(teil).join(''));
  const getroffen = vergleicheWoerter(soll, klebeGetrennteWoerter(inWoerter(erkannterText), soll));
  const anzahlGetroffen = getroffen.filter(Boolean).length;
  const prozent = Math.round((anzahlGetroffen / soll.length) * 100);

  // Satz mit farbig markierten Wörtern anzeigen
  markiert.textContent = '';
  teile.forEach((teil, i) => {
    const wort = document.createElement('span');
    wort.className = 'wort ' + (getroffen[i] ? 'ok' : 'fehlt');
    wort.textContent = teil;
    markiert.append(wort, ' ');
  });
  erkannt.textContent = `Verstanden wurde: „${erkannterText}“`;

  // Nicht verstandene Wörter für den Tipp sammeln
  const fehlende = teile.filter((_, i) => !getroffen[i]).map((t) => '„' + inWoerter(t).join('') + '“');

  let text, rat, emoji, wort, stufe;
  if (prozent >= 90) {
    emoji = '🟢'; wort = 'sehr deutlich'; stufe = 0;
    text = 'Sehr deutlich!';
    rat  = 'Alle Wörter wurden verstanden. Super Aussprache!';
  } else if (prozent >= 70) {
    emoji = '🟢'; wort = 'gut verständlich'; stufe = 0.5;
    text = 'Gut verständlich';
    rat  = `Fast alles kam an. Schwierig war: ${fehlende.join(', ')}. Sprich diese Wörter bewusst etwas langsamer und öffne dabei den Mund weiter.`;
  } else if (prozent >= 40) {
    emoji = '🟡'; wort = 'teils undeutlich'; stufe = 2;
    text = 'Teilweise undeutlich';
    rat  = `Nicht verstanden wurde: ${fehlende.join(', ')}. Sprich langsamer und sprich die Wortenden mit (z. B. das „-en“ in „Morgen“).`;
  } else {
    emoji = '🔴'; wort = 'schwer verständlich'; stufe = 2.5;
    text = 'Schwer zu verstehen';
    rat  = 'Mach kleine Pausen zwischen den Satzteilen, öffne den Mund weiter und sprich etwas lauter.';
  }

  // Zu schnell gesprochen? Dann ist der Tipp mindestens "verbessern" wert
  if (tempoRat && stufe < 1) stufe = 1;

  bewertung.textContent = `${emoji} ${text} (${prozent} % der Wörter erkannt)`;
  // Punkte (0–100): Anteil der verstandenen Wörter
  const ergebnis = { emoji, wort, stufe, tipp: rat + tempoRat, punkte: prozent, zuSchnell: Boolean(tempoRat) };
  zeigeTipp(tipp, '💡 ' + rat + tempoRat, uebungenFuer(ergebnis)); // mit Link zur Übung (uebungen.js)
  return ergebnis;
}

// Verständliche Erklärung, warum keine Wörter erkannt wurden
function fehlerHinweis(fehler) {
  switch (fehler) {
    case 'nicht-unterstuetzt':
      return 'Dein Browser kann keine Sprache erkennen. Probiere Safari (iPhone/iPad) oder Chrome.';
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Die Spracherkennung wurde nicht erlaubt. Auf iPhone/iPad muss dafür die Diktierfunktion eingeschaltet sein (Einstellungen → Allgemein → Tastatur → Diktierfunktion).';
    case 'network':
      return 'Die Spracherkennung braucht eine Internetverbindung. Prüfe dein WLAN und versuch es nochmal.';
    case 'audio-capture':
      return 'Die Spracherkennung konnte das Mikrofon nicht nutzen. Versuch es nochmal.';
    case null:
      return 'Sprich den ganzen Satz deutlich und in normaler Lautstärke, dann versuch es nochmal.';
    default:
      return `Die Spracherkennung hat nicht geklappt (${fehler}). Versuch es nochmal.`;
  }
}
