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

// Zungenbrecher für die Challenge (Stufe 1 = kurz, 3 = lang und knifflig)
const ZUNGENBRECHER = [
  { thema: 'Zungenbrecher', stufe: 1, text: 'Fischers Fritz fischt frische Fische.' },
  { thema: 'Zungenbrecher', stufe: 1, text: 'Blaukraut bleibt Blaukraut und Brautkleid bleibt Brautkleid.' },
  { thema: 'Zungenbrecher', stufe: 1, text: 'Esel essen Nesseln nicht, Nesseln essen Esel nicht.' },
  { thema: 'Zungenbrecher', stufe: 2, text: 'Acht alte Ameisen aßen am Abend Ananas.' },
  { thema: 'Zungenbrecher', stufe: 2, text: 'Klitzekleine Kinder können keinen Kirschkern knacken.' },
  { thema: 'Zungenbrecher', stufe: 2, text: 'Wenn Fliegen hinter Fliegen fliegen, fliegen Fliegen Fliegen nach.' },
  { thema: 'Zungenbrecher', stufe: 2, text: 'Zwischen zwei Zwetschgenzweigen zwitschern zwei Schwalben.' },
  { thema: 'Zungenbrecher', stufe: 3, text: 'Fischers Fritz fischt frische Fische, frische Fische fischt Fischers Fritz.' },
  { thema: 'Zungenbrecher', stufe: 3, text: 'Bürsten mit schwarzen Borsten bürsten besser als Bürsten mit weißen Borsten.' },
  { thema: 'Zungenbrecher', stufe: 3, text: 'Der dicke Dachdecker deckt dir dein Dach, drum dank dem dicken Dachdecker, dass der dicke Dachdecker dir dein Dach deckte.' },
];

let modus = 'saetze'; // 'saetze' oder 'zungenbrecher'
let satzNummer = 0;   // welcher Satz gerade gezeigt wird (0 = der erste)

// Die Liste, die gerade dran ist
function aktuelleListe() {
  return modus === 'zungenbrecher' ? ZUNGENBRECHER : SAETZE;
}

const satzAnzeige  = document.getElementById('satz');
const satzThema    = document.getElementById('satz-thema');
const satzZaehler  = document.getElementById('satz-zaehler');
const zurueckKnopf = document.getElementById('satz-zurueck');
const weiterKnopf  = document.getElementById('satz-weiter');

// Den aktuellen Satz auf der Seite anzeigen
function zeigeSatz() {
  const liste = aktuelleListe();
  const satz = liste[satzNummer];
  satzAnzeige.textContent = satz.text;
  satzThema.textContent = `${satz.thema} · Stufe ${satz.stufe}`;
  satzZaehler.textContent = `${satzNummer + 1} / ${liste.length}`;
  // Rekord anzeigen (nur im Zungenbrecher-Modus, Code in challenge.js)
  if (typeof zeigeRekordInfo === 'function') zeigeRekordInfo();
}

// Zu einem anderen Satz wechseln (+1 = weiter, -1 = zurück)
function wechsleSatz(richtung) {
  // Am Ende geht es wieder von vorne los (und umgekehrt)
  const anzahl = aktuelleListe().length;
  satzNummer = (satzNummer + richtung + anzahl) % anzahl;
  zeigeSatz();

  // Alte Ergebnisse ausblenden – sie gehören zum vorigen Satz
  for (const id of ['challenge', 'zusammenfassung', 'auswertung', 'melodie-karte', 'deutlich-karte', 'ergebnis']) {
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
  modusSaetze.disabled = gesperrt;
  modusZungenbrecher.disabled = gesperrt;
}

// Umschalten zwischen Übungssätzen und Zungenbrechern
const modusSaetze = document.getElementById('modus-saetze');
const modusZungenbrecher = document.getElementById('modus-zb');

function wechsleModus(neuerModus) {
  modus = neuerModus;
  satzNummer = 0;
  modusSaetze.setAttribute('aria-pressed', String(modus === 'saetze'));
  modusZungenbrecher.setAttribute('aria-pressed', String(modus === 'zungenbrecher'));
  wechsleSatz(0); // zeigt den ersten Satz und blendet alte Ergebnisse aus
}
modusSaetze.addEventListener('click', () => wechsleModus('saetze'));
modusZungenbrecher.addEventListener('click', () => wechsleModus('zungenbrecher'));

// Kommt man über einen Link (z. B. "index.html?satz=3" oder "?modus=zungenbrecher&satz=2"),
// startet man gleich mit diesem Satz
const linkAngaben = new URLSearchParams(window.location.search);
if (linkAngaben.get('modus') === 'zungenbrecher') {
  modus = 'zungenbrecher';
  modusSaetze.setAttribute('aria-pressed', 'false');
  modusZungenbrecher.setAttribute('aria-pressed', 'true');
}
const gewuenschterSatz = Number(linkAngaben.get('satz'));
if (gewuenschterSatz >= 1 && gewuenschterSatz <= aktuelleListe().length) satzNummer = gewuenschterSatz - 1;

zurueckKnopf.addEventListener('click', () => wechsleSatz(-1));
weiterKnopf.addEventListener('click', () => wechsleSatz(+1));
zeigeSatz();
