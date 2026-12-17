// =============================================================
// Schritt 11: Begrüßung beim ersten Besuch
// -------------------------------------------------------------
// Beim allerersten Besuch öffnet sich ein kleines Fenster mit einer
// Kurzanleitung. Danach merken wir uns im Browser, dass es schon
// gezeigt wurde. Über "❓ So funktioniert's" kann man es jederzeit
// wieder öffnen.
// =============================================================

const WILLKOMMEN_SPEICHER = 'sprechtrainer-willkommen-gesehen';

const willkommenFenster = document.getElementById('willkommen');
const willkommenLos = document.getElementById('willkommen-los');
const hilfeKnopf = document.getElementById('hilfe-knopf');

// Öffnet das Fenster. showModal() legt es über die Seite und dunkelt den Rest ab.
// Ältere Browser kennen das noch nicht – dann zeigen wir es einfach normal an.
function oeffneWillkommen() {
  if (willkommenFenster.open) return;
  if (typeof willkommenFenster.showModal === 'function') {
    willkommenFenster.showModal();
  } else {
    willkommenFenster.setAttribute('open', '');
  }
  // Fokus auf die Überschrift, damit das Fenster oben beginnt (nicht beim Knopf unten)
  document.getElementById('willkommen-titel').focus();
}

function schliesseWillkommen() {
  merkeWillkommenGesehen();
  if (typeof willkommenFenster.close === 'function') {
    willkommenFenster.close();
  } else {
    willkommenFenster.removeAttribute('open');
  }
}

// Wenn das Fenster zugeht (Knopf, Escape-Taste oder Tipp daneben):
// merken, dass die Begrüßung gesehen wurde.
function merkeWillkommenGesehen() {
  try {
    localStorage.setItem(WILLKOMMEN_SPEICHER, 'ja');
  } catch (fehler) {
    // Speicher gesperrt (z. B. privates Surfen) – dann kommt die Begrüßung eben nochmal.
  }
}

function willkommenSchonGesehen() {
  try {
    return localStorage.getItem(WILLKOMMEN_SPEICHER) === 'ja';
  } catch (fehler) {
    return false;
  }
}

willkommenLos.addEventListener('click', schliesseWillkommen);
willkommenFenster.addEventListener('close', merkeWillkommenGesehen);
hilfeKnopf.addEventListener('click', oeffneWillkommen);

// Tipp auf den abgedunkelten Bereich neben dem Fenster schließt es auch.
// (Der Inhalt liegt in einem eigenen Kasten – ein Tipp darauf zählt also nicht.)
willkommenFenster.addEventListener('click', (ereignis) => {
  if (ereignis.target === willkommenFenster) schliesseWillkommen();
});

// Beim ersten Besuch automatisch öffnen
if (!willkommenSchonGesehen()) {
  oeffneWillkommen();
}
