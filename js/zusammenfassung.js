// =============================================================
//  Zusammenfassung: drei Ampeln und nur der wichtigste Tipp
// =============================================================

// Die drei Bereiche – in dieser Reihenfolge werden sie angezeigt.
// Bei gleich wichtigen Tipps gewinnt der weiter oben stehende.
const BEREICHE = [
  { schluessel: 'lautstaerke',  name: 'Lautstärke',   karte: 'auswertung' },
  { schluessel: 'deutlichkeit', name: 'Deutlichkeit', karte: 'deutlich-karte' },
  { schluessel: 'melodie',      name: 'Melodie',      karte: 'melodie-karte' },
];

// ergebnisse = { lautstaerke: {...}, melodie: {...}, deutlichkeit: {...} | 'wartet' | null }
function zeigeZusammenfassung(ergebnisse) {
  document.getElementById('zusammenfassung').hidden = false;
  document.getElementById('zf-punkte').hidden = true; // Punkte kommen erst nach dem Speichern

  // --- 1. Die drei Ampeln bauen ---
  const ampeln = document.getElementById('ampeln');
  ampeln.textContent = '';
  for (const bereich of BEREICHE) {
    const ergebnis = ergebnisse[bereich.schluessel];
    let emoji, wort;
    if (ergebnis === 'wartet') { emoji = '⏳'; wort = 'prüfe …'; }
    else if (!ergebnis)        { emoji = '⚪'; wort = 'aus'; }
    else                       { emoji = ergebnis.emoji; wort = ergebnis.wort; }

    // Jede Ampel ist ein Knopf: Antippen klappt die passende Detail-Karte auf
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'ampel';
    const symbol = document.createElement('span');
    symbol.className = 'ampel-symbol';
    symbol.textContent = emoji;
    const name = document.createElement('span');
    name.className = 'ampel-name';
    name.textContent = bereich.name;
    const urteil = document.createElement('span');
    urteil.className = 'ampel-wort';
    urteil.textContent = wort;
    knopf.append(symbol, name, urteil);

    knopf.addEventListener('click', () => {
      const karte = document.getElementById(bereich.karte);
      if (karte.hidden) return;
      karte.open = true;
      karte.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    ampeln.append(knopf);
  }

  // --- 2. Den wichtigsten Tipp finden: der mit der höchsten Stufe ---
  let wichtigster = null;
  for (const bereich of BEREICHE) {
    const ergebnis = ergebnisse[bereich.schluessel];
    if (!ergebnis || ergebnis === 'wartet' || ergebnis.stufe === null) continue;
    if (wichtigster === null || ergebnis.stufe > wichtigster.stufe) wichtigster = ergebnis;
  }

  const tipp = document.getElementById('wichtigster-tipp');
  if (wichtigster === null) {
    tipp.textContent = '💡 Nimm den Satz noch einmal auf – diesmal etwas näher am Gerät.';
  } else if (wichtigster.stufe === 0) {
    tipp.textContent = '🎉 Alles im grünen Bereich! Super gemacht – probier gleich den nächsten Satz.';
  } else {
    zeigeTipp(tipp, '💡 Das Wichtigste: ' + wichtigster.tipp, uebungenFuer(wichtigster));
  }
}

// "Nächster Satz" in der Zusammenfassung: Satz wechseln und nach oben scrollen
document.getElementById('zf-weiter').addEventListener('click', () => {
  wechsleSatz(+1);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Diagramme neu zeichnen, wenn eine Karte aufgeklappt wird
// (eingeklappt hat die Zeichenfläche keine Breite)
document.getElementById('auswertung').addEventListener('toggle', (e) => {
  if (e.target.open) zeichneDiagramm(letzterVerlauf);
});
document.getElementById('melodie-karte').addEventListener('toggle', (e) => {
  if (e.target.open) zeichneMelodie(letzterMelodieVerlauf);
});
