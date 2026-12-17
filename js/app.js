// ===== 1. Elemente aus dem HTML holen =====
const knopf       = document.getElementById('aufnahme-knopf');
const symbol      = knopf.querySelector('.mikro-symbol');
const statusText  = document.getElementById('status');
const balken      = document.getElementById('pegel-balken');
const zeitAnzeige = document.getElementById('zeit');
const ergebnis    = document.getElementById('ergebnis');
const wiedergabe  = document.getElementById('wiedergabe');

const VERSION = 14;       // bei jeder Änderung hochzählen – so sieht man, ob die neue Version geladen ist
const MAX_SEKUNDEN = 15; // Aufnahme stoppt spätestens nach 15 Sekunden
const auswertungsKarte = document.getElementById('auswertung');
const deutlichkeitSchalter = document.getElementById('deutlichkeit-an');
const satzText = document.getElementById('satz');
const verstaerkungSchalter = document.getElementById('verstaerkung-an');
const dbAnzeige = document.getElementById('db-wert');

// ===== 2. Variablen, in denen wir uns Dinge merken =====
let stream = null;       // der Ton vom Mikrofon
let rekorder = null;     // nimmt den Ton auf (MediaRecorder)
let audioTeile = [];     // hier sammeln wir die aufgenommenen Stückchen
let audioKontext = null; // "Werkstatt" des Browsers für Ton-Analyse
let analysator = null;   // misst, wie laut es gerade ist
let startZeit = 0;
let animationId = null;
let angezeigt = 0;       // der Wert, den der Balken gerade zeigt (geglättet)
let verlauf = [];        // alle gemessenen Lautstärken dieser Aufnahme (für die Auswertung)
let tonhoehen = [];      // alle gemessenen Tonhöhen in Hertz (oder null, wenn keine Stimme)
let zeiten = [];         // zu jedem Messwert: wie viele Sekunden seit dem Start
let pruefeDeutlichkeit = false; // war der Schalter beim Start an?
let dbVerlauf = [];      // die rohen Messwerte in Dezibel (für die Technik-Werte)
let spurEinstellungen = {}; // was das Mikrofon tatsächlich eingestellt hat
let mikrofonModus = '';  // welche Mikrofon-Einstellung wir gewählt haben (für die Technik-Werte)

// ===== 3. Hilfsfunktion: Text unter dem Knopf anzeigen =====
function zeigeStatus(text, istFehler = false) {
  statusText.textContent = text;
  statusText.classList.toggle('fehler', istFehler);
}

// ===== 4. Knopf: einmal tippen = Start, nochmal tippen = Stopp =====
knopf.addEventListener('click', () => {
  if (rekorder && rekorder.state === 'recording') {
    stoppeAufnahme();
  } else {
    starteAufnahme();
  }
});

// ===== 5. Aufnahme starten =====
async function starteAufnahme() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    zeigeStatus('Dein Browser erlaubt hier keinen Mikrofon-Zugriff. Öffne die Seite über https.', true);
    return;
  }

  try {
    // Mikrofon anfragen (der Browser merkt sich meist deine Erlaubnis)
    // Kann dieser Browser die automatische Verstärkung überhaupt abschalten?
    // Chrome kann es, Safari (iPhone/iPad) nicht. Dort führt der Versuch sogar dazu,
    // dass zusammen mit der Spracherkennung nur Stille ankommt (getestet am iPad!).
    const unterstuetzt = navigator.mediaDevices.getSupportedConstraints
      ? navigator.mediaDevices.getSupportedConstraints()
      : {};
    const kannVerstaerkungAbschalten = Boolean(unterstuetzt.autoGainControl);

    // Wenn möglich, schalten wir die Verstärkung aus – sonst macht das Gerät leise
    // Stimmen selbst lauter und die Messung wäre nicht ehrlich.
    // Sonst (oder wenn der Schalter in den Technik-Werten an ist): Standard-Einstellungen.
    const mitVerstaerkung = verstaerkungSchalter.checked || !kannVerstaerkungAbschalten;
    mikrofonModus = mitVerstaerkung
      ? (kannVerstaerkungAbschalten ? 'Standard (Schalter an)' : 'Standard (Gerät erlaubt kein Abschalten)')
      : 'ohne Verstärkung';
    stream = await navigator.mediaDevices.getUserMedia({
      audio: mitVerstaerkung
        ? true
        : { autoGainControl: false, noiseSuppression: false, echoCancellation: true }
    });
    // Nachschauen, was das Gerät wirklich eingestellt hat (nicht jedes Gerät hält sich an unsere Wünsche)
    const spur = stream.getAudioTracks()[0];
    spurEinstellungen = spur.getSettings ? spur.getSettings() : {};
  } catch (fehler) {
    if (fehler.name === 'NotAllowedError') {
      zeigeStatus('Du hast den Mikrofon-Zugriff abgelehnt. Erlaube ihn in den Browser-Einstellungen.', true);
    } else if (fehler.name === 'NotFoundError') {
      zeigeStatus('Es wurde kein Mikrofon gefunden.', true);
    } else {
      zeigeStatus('Etwas ist schiefgelaufen: ' + fehler.message, true);
    }
    return;
  }

  // a) Den Rekorder vorbereiten: er liefert Ton-Stückchen, die wir sammeln
  audioTeile = [];
  verlauf = [];
  tonhoehen = [];
  zeiten = [];
  dbVerlauf = [];
  rekorder = new MediaRecorder(stream);
  rekorder.addEventListener('dataavailable', (e) => audioTeile.push(e.data));
  rekorder.addEventListener('stop', zeigeAufnahme);
  rekorder.start();

  // b) Die Lautstärke-Messung vorbereiten
  audioKontext = new AudioContext();
  const quelle = audioKontext.createMediaStreamSource(stream);
  analysator = audioKontext.createAnalyser();
  analysator.fftSize = 2048;
  // Manche Handys (z. B. iPhone) starten die Werkstatt "pausiert" – also anschalten
  if (audioKontext.state === 'suspended') await audioKontext.resume();
  quelle.connect(analysator);

  // c) Spracherkennung für die Deutlichkeit starten (Code dazu in deutlichkeit.js)
  pruefeDeutlichkeit = deutlichkeitSchalter.checked;
  if (pruefeDeutlichkeit) starteErkennung();

  // d) Oberfläche umschalten
  startZeit = performance.now();
  knopf.classList.add('nimmt-auf');
  knopf.setAttribute('aria-label', 'Aufnahme stoppen');
  symbol.textContent = '⏹';
  ergebnis.hidden = true;
  auswertungsKarte.hidden = true;
  document.getElementById('melodie-karte').hidden = true;
  document.getElementById('deutlich-karte').hidden = true;
  document.getElementById('zusammenfassung').hidden = true;
  document.getElementById('challenge').hidden = true;
  deutlichkeitSchalter.disabled = true; // während der Aufnahme nicht umschaltbar
  sperreSatzWahl(true);                 // Satz wechseln erst nach der Auswertung (saetze.js)
  verstaerkungSchalter.disabled = true;
  zeigeStatus('Aufnahme läuft … sprich jetzt den Satz. Tippe zum Beenden.');

  // e) Messung starten: läuft ca. 60-mal pro Sekunde
  messeLautstaerke();
}

// ===== 6. Lautstärke messen und Balken bewegen =====
function messeLautstaerke() {
  // Die aktuellen Ton-Werte holen (Zahlen zwischen -1 und 1)
  const werte = new Float32Array(analysator.fftSize);
  analysator.getFloatTimeDomainData(werte);

  // "RMS" berechnen = durchschnittliche Stärke des Tons
  let summe = 0;
  for (const w of werte) summe += w * w;
  const rms = Math.sqrt(summe / werte.length);

  // In Dezibel umrechnen (so hört auch unser Ohr) und auf 0–100 % abbilden
  const db = 20 * Math.log10(rms || 0.00001);   // ca. -80 (Stille) bis 0 (extrem laut)
  // Auf 0–100 % umrechnen (Messbereich DB_LEISESTE bis DB_LAUTESTE, steht in auswertung.js)
  const anteil = (db - DB_LEISESTE) / (DB_LAUTESTE - DB_LEISESTE);
  const prozent = Math.max(0, Math.min(100, anteil * 100));

  verlauf.push(prozent); // für die Auswertung merken
  dbVerlauf.push(db);
  dbAnzeige.textContent = Math.round(db) + ' dB ·';
  zeiten.push((performance.now() - startZeit) / 1000);

  // Tonhöhe nur messen, wenn gerade gesprochen wird (Code dazu in melodie.js)
  const hz = prozent > STILLE_GRENZE ? findeTonhoehe(werte, audioKontext.sampleRate) : null;
  tonhoehen.push(hz);

  // Glätten: hoch geht es sofort, runter langsam – sonst zappelt der Balken
  angezeigt = Math.max(prozent, angezeigt - 1.5);

  balken.style.width = angezeigt + '%';
  balken.classList.toggle('zu-leise', angezeigt < LEISE_GRENZE);
  balken.classList.toggle('zu-laut', angezeigt > LAUT_GRENZE);

  // Zeit anzeigen
  const sekunden = (performance.now() - startZeit) / 1000;
  zeitAnzeige.textContent = sekunden.toFixed(1).replace('.', ',') + ' s';

  if (sekunden >= MAX_SEKUNDEN) {
    stoppeAufnahme();
    return;
  }
  // Beim nächsten Bild noch einmal messen
  animationId = requestAnimationFrame(messeLautstaerke);
}

// ===== 7. Aufnahme stoppen =====
async function stoppeAufnahme() {
  cancelAnimationFrame(animationId);
  // Zuerst die Spracherkennung bitten aufzuhören – sie braucht kurz für das Endergebnis
  const erkennungFertig = pruefeDeutlichkeit ? stoppeErkennung() : null;

  rekorder.stop();                               // löst danach zeigeAufnahme aus
  stream.getTracks().forEach((spur) => spur.stop()); // Mikrofon wieder freigeben
  audioKontext.close();

  knopf.classList.remove('nimmt-auf');
  knopf.setAttribute('aria-label', 'Aufnahme starten');
  symbol.textContent = '🎤';
  balken.style.width = '0%';
  angezeigt = 0;

  // Die gesammelten Messwerte auswerten (Code dazu in auswertung.js und melodie.js)
  zeigeTechnikWerte();
  // Jede Auswertung liefert ein kleines Ergebnis für die Zusammenfassung
  const ergebnisse = {
    lautstaerke:  zeigeAuswertung(verlauf),
    melodie:      zeigeMelodie(tonhoehen),
    deutlichkeit: erkennungFertig ? 'wartet' : null,
  };
  zeigeZusammenfassung(ergebnisse);

  if (erkennungFertig) {
    // Während wir auf die Spracherkennung warten, ist der Knopf gesperrt
    knopf.disabled = true;
    zeigeStatus('Einen Moment – ich prüfe noch die Deutlichkeit …');
    zeigeDeutlichkeitWartet();
    const erkannterText = await erkennungFertig;
    ergebnisse.deutlichkeit = zeigeDeutlichkeit(satzText.textContent, erkannterText, verlauf, zeiten);
    zeigeZusammenfassung(ergebnisse); // jetzt mit Deutlichkeit
    knopf.disabled = false;
  }

  // Übung speichern und Fortschritt aktualisieren (Code in fortschritt.js)
  const gespeichert = speichereUebung(satzText.textContent, ergebnisse);
  zeigePunkte(gespeichert);
  zeigeFortschritt();

  // Bei Zungenbrechern: Zeit messen und Rekord prüfen (Code in challenge.js)
  if (modus === 'zungenbrecher') zeigeChallenge(ergebnisse.deutlichkeit, verlauf, zeiten);

  deutlichkeitSchalter.disabled = false;
  sperreSatzWahl(false);
  verstaerkungSchalter.disabled = false;

  // Sicherheitsnetz: Kam vom Mikrofon nur völlige Stille? (-100 dB = exakt null)
  if (Math.max(...dbVerlauf) <= -95) {
    zeigeStatus('Das Mikrofon hat nur Stille geliefert. Sind Kopfhörer eingesteckt? Dann zieh sie ab – das Gerät nimmt sonst über deren Mikrofon auf. Hilft das nicht: Schalte „Deutlichkeit prüfen“ aus und versuch es nochmal.', true);
    return;
  }
  zeigeStatus('Fertig! Schau dir die Auswertung an – oder tippe, um es nochmal zu versuchen.');
}

// ===== 8. Aufnahme zum Anhören bereitstellen =====
function zeigeAufnahme() {
  const blob = new Blob(audioTeile, { type: rekorder.mimeType });
  if (wiedergabe.src) URL.revokeObjectURL(wiedergabe.src); // alte Aufnahme aufräumen
  wiedergabe.src = URL.createObjectURL(blob);
  ergebnis.hidden = false;
}

// ===== 9. Technik-Werte anzeigen (zum Einstellen der Messung) =====
function zeigeTechnikWerte() {
  const liste = document.getElementById('technik-werte');
  if (dbVerlauf.length === 0) return;

  const sortiert = [...dbVerlauf].sort((a, b) => a - b);
  const ruhe = sortiert[Math.floor(sortiert.length * 0.1)]; // die leisesten 10 % = Hintergrund
  const lautester = sortiert[sortiert.length - 1];
  // Als "Sprache" zählt alles, was mindestens 10 dB lauter ist als der Hintergrund
  let sprache = dbVerlauf.filter((d) => d > ruhe + 10);
  // Keine richtige Pause in der Aufnahme? Dann nehmen wir die lautere Hälfte.
  if (sprache.length === 0) sprache = sortiert.slice(Math.floor(sortiert.length / 2));
  const schnitt = sprache.length ? sprache.reduce((a, b) => a + b, 0) / sprache.length : null;

  const runde = (d) => Math.round(d) + ' dB';
  const anAus = (wert) => (wert === undefined ? 'unbekannt' : wert ? 'an' : 'aus');
  const e = spurEinstellungen;

  const zeilen = [
    `Hintergrund (Ruhe): ${runde(ruhe)}`,
    `Sprache im Schnitt: ${schnitt === null ? '–' : runde(schnitt)}`,
    `Lautester Moment: ${runde(lautester)}`,
    `Geräte-Verstärkung: ${anAus(e.autoGainControl)} · Echo-Filter: ${anAus(e.echoCancellation)} · Rausch-Filter: ${anAus(e.noiseSuppression)}`,
    `Mikrofon-Modus: ${mikrofonModus}`,
    `Deutlichkeit-Prüfung: ${pruefeDeutlichkeit ? 'an' : 'aus'}`,
    `Version: ${VERSION}`,
  ];
  liste.textContent = '';
  for (const zeile of zeilen) {
    const punkt = document.createElement('li');
    punkt.textContent = zeile;
    liste.append(punkt);
  }
}
