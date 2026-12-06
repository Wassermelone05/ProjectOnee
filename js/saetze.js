// =============================================================
//  Übungssätze: die Liste aller Sätze und das Blättern
// =============================================================

// Jeder Satz hat ein Thema und eine Stufe (1 = kurz und leicht, 3 = länger)
// Neue Sätze kannst du einfach hier unten in die Liste schreiben.
const SAETZE = [
  { thema: 'Begrüßen',     stufe: 1, text: 'Guten Morgen, schön, dass Sie heute da sind!' },
  { thema: 'Danken',       stufe: 1, text: 'Vielen Dank für Ihre Hilfe!' },
  { thema: 'Begrüßen',     stufe: 1, text: 'Hallo, wie geht es Ihnen heute?' },
  { thema: 'Bitten',       stufe: 2, text: 'Könnten Sie mir bitte kurz helfen?' },
  { thema: 'Im Laden',     stufe: 2, text: 'Entschuldigung, wo finde ich die frischen Brötchen?' },
  { thema: 'Kennenlernen', stufe: 2, text: 'Ich freue mich sehr, Sie kennenzulernen.' },
  { thema: 'Am Telefon',   stufe: 2, text: 'Guten Tag, ich rufe wegen meines Termins am Montag an.' },
  { thema: 'Im Team',      stufe: 3, text: 'Ich habe eine Idee, die ich Ihnen gerne kurz vorstellen möchte.' },
  { thema: 'Entschuldigen', stufe: 3, text: 'Es tut mir leid, dass ich zu spät bin. Danke für Ihre Geduld!' },
  { thema: 'Vortrag',      stufe: 3, text: 'Herzlich willkommen, ich freue mich, dass Sie alle gekommen sind!' },
  { thema: 'Verabschieden', stufe: 3, text: 'Vielen Dank für das schöne Gespräch und noch einen wunderbaren Tag!' },
];

let satzNummer = 0; // welcher Satz gerade gezeigt wird (0 = der erste)

const satzAnzeige  = document.getElementById('satz');
const satzThema    = document.getElementById('satz-thema');
const satzZaehler  = document.getElementById('satz-zaehler');
const zurueckKnopf = document.getElementById('satz-zurueck');
const weiterKnopf  = document.getElementById('satz-weiter');

// Den aktuellen Satz auf der Seite anzeigen
function zeigeSatz() {
  const satz = SAETZE[satzNummer];
  satzAnzeige.textContent = satz.text;
  satzThema.textContent = `${satz.thema} · Stufe ${satz.stufe}`;
  satzZaehler.textContent = `${satzNummer + 1} / ${SAETZE.length}`;
}

// Zu einem anderen Satz wechseln (+1 = weiter, -1 = zurück)
function wechsleSatz(richtung) {
  // Am Ende geht es wieder von vorne los (und umgekehrt)
  satzNummer = (satzNummer + richtung + SAETZE.length) % SAETZE.length;
  zeigeSatz();

  // Alte Ergebnisse ausblenden – sie gehören zum vorigen Satz
  for (const id of ['zusammenfassung', 'auswertung', 'melodie-karte', 'deutlich-karte', 'ergebnis']) {
    document.getElementById(id).hidden = true;
  }
  document.getElementById('status').textContent = 'Tippe auf den Knopf und sprich den Satz nach.';
  document.getElementById('status').classList.remove('fehler');
}

// Während einer Aufnahme darf man den Satz nicht wechseln
function sperreSatzWahl(gesperrt) {
  zurueckKnopf.disabled = gesperrt;
  weiterKnopf.disabled = gesperrt;
  document.getElementById('zf-weiter').disabled = gesperrt;
}

// Kommt man aus dem Lernbereich (z. B. "index.html?satz=3"), startet man mit diesem Satz
const gewuenschterSatz = Number(new URLSearchParams(window.location.search).get('satz'));
if (gewuenschterSatz >= 1 && gewuenschterSatz <= SAETZE.length) satzNummer = gewuenschterSatz - 1;

zurueckKnopf.addEventListener('click', () => wechsleSatz(-1));
weiterKnopf.addEventListener('click', () => wechsleSatz(+1));
zeigeSatz();
