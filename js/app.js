// ===== 1. Elemente aus dem HTML holen =====
const knopf       = document.getElementById('aufnahme-knopf');
const symbol      = knopf.querySelector('.mikro-symbol');
const statusText  = document.getElementById('status');
const balken      = document.getElementById('pegel-balken');
const zeitAnzeige = document.getElementById('zeit');
const ergebnis    = document.getElementById('ergebnis');
const wiedergabe  = document.getElementById('wiedergabe');

const MAX_SEKUNDEN = 15; // Aufnahme stoppt spätestens nach 15 Sekunden
const auswertungsKarte = document.getElementById('auswertung');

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
    // Wichtig: Die automatische Lautstärke-Anpassung des Handys ausschalten.
    // Sonst macht das Handy leise Stimmen selbst lauter – und wir könnten nichts messen.
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { autoGainControl: false, noiseSuppression: false, echoCancellation: false }
    });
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

  // c) Oberfläche umschalten
  startZeit = performance.now();
  knopf.classList.add('nimmt-auf');
  knopf.setAttribute('aria-label', 'Aufnahme stoppen');
  symbol.textContent = '⏹';
  ergebnis.hidden = true;
  auswertungsKarte.hidden = true;
  document.getElementById('melodie-karte').hidden = true;
  zeigeStatus('Aufnahme läuft … sprich jetzt den Satz. Tippe zum Beenden.');

  // d) Messung starten: läuft ca. 60-mal pro Sekunde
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
  const db = 20 * Math.log10(rms || 0.00001);   // ca. -60 (Stille) bis 0 (sehr laut)
  const prozent = Math.max(0, Math.min(100, ((db + 60) / 60) * 100));

  verlauf.push(prozent); // für die Auswertung merken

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
function stoppeAufnahme() {
  cancelAnimationFrame(animationId);
  rekorder.stop();                               // löst danach zeigeAufnahme aus
  stream.getTracks().forEach((spur) => spur.stop()); // Mikrofon wieder freigeben
  audioKontext.close();

  knopf.classList.remove('nimmt-auf');
  knopf.setAttribute('aria-label', 'Aufnahme starten');
  symbol.textContent = '🎤';
  balken.style.width = '0%';
  angezeigt = 0;
  zeigeStatus('Fertig! Schau dir die Auswertung an – oder tippe, um es nochmal zu versuchen.');

  // Die gesammelten Messwerte auswerten (Code dazu steht in auswertung.js)
  zeigeAuswertung(verlauf);
  zeigeMelodie(tonhoehen);
}

// ===== 8. Aufnahme zum Anhören bereitstellen =====
function zeigeAufnahme() {
  const blob = new Blob(audioTeile, { type: rekorder.mimeType });
  if (wiedergabe.src) URL.revokeObjectURL(wiedergabe.src); // alte Aufnahme aufräumen
  wiedergabe.src = URL.createObjectURL(blob);
  ergebnis.hidden = false;
}
