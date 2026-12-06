// =============================================================
//  Lernbereich: baut aus der Liste UEBUNGEN (uebungen.js)
//  die aufklappbaren Übungskarten.
// =============================================================

const liste = document.getElementById('uebungs-liste');

// Hilfsfunktion: ein Element mit Klasse und Text erzeugen
function neu(tag, klasse, text) {
  const element = document.createElement(tag);
  if (klasse) element.className = klasse;
  if (text) element.textContent = text;
  return element;
}

for (const uebung of UEBUNGEN) {
  // Jede Übung ist eine aufklappbare Karte; die id erlaubt Links wie "lernen.html#bauch"
  const karte = neu('details', 'uebungs-karte');
  karte.id = uebung.id;

  const kopf = neu('summary', 'uebungs-kopf');
  kopf.append(
    neu('span', 'uebungs-emoji', uebung.emoji),
    neu('span', 'uebungs-titel', uebung.titel),
    neu('span', 'uebungs-hilft', 'Hilft bei: ' + uebung.hilftBei),
  );
  karte.append(kopf);

  karte.append(neu('p', 'uebungs-warum', uebung.warum));

  const schritte = neu('ol', 'uebungs-schritte');
  for (const schritt of uebung.schritte) schritte.append(neu('li', '', schritt));
  karte.append(schritte);

  if (uebung.atemBegleiter) karte.append(baueAtemBegleiter());

  karte.append(neu('p', 'uebungs-achtung', '⚠️ ' + uebung.achtung));

  const los = neu('a', 'nav-knopf haupt uebungs-los', 'Jetzt mit einem Satz üben →');
  los.href = 'index.html?satz=' + uebung.satz;
  karte.append(los);

  liste.append(karte);
}

// -------------------------------------------------------------
// Atem-Begleiter: ein Kreis, der beim Einatmen wächst und beim
// Ausatmen wieder kleiner wird (4 Sekunden ein, 6 Sekunden aus)
// -------------------------------------------------------------
function baueAtemBegleiter() {
  const box = neu('div', 'atem-box');
  const kreis = neu('div', 'atem-kreis');
  const text = neu('p', 'atem-text', 'Atem-Begleiter: 4 Sekunden ein, 6 Sekunden aus');
  const knopf = neu('button', 'nav-knopf', '▶ Starten');
  knopf.type = 'button';
  box.append(kreis, text, knopf);

  let zeitgeber = null;
  let runde = 0;
  const RUNDEN = 5;

  function einatmen() {
    runde++;
    text.textContent = `Einatmen … (Bauch wird rund)  ${runde}/${RUNDEN}`;
    kreis.className = 'atem-kreis ein';
    zeitgeber = setTimeout(ausatmen, 4000);
  }
  function ausatmen() {
    text.textContent = `Ausatmen auf „sss“ …  ${runde}/${RUNDEN}`;
    kreis.className = 'atem-kreis aus';
    zeitgeber = setTimeout(() => (runde < RUNDEN ? einatmen() : stopp('Super! 🎉 Jetzt probier einen Satz.')), 6000);
  }
  function stopp(meldung) {
    clearTimeout(zeitgeber);
    zeitgeber = null;
    runde = 0;
    kreis.className = 'atem-kreis';
    text.textContent = meldung;
    knopf.textContent = '▶ Nochmal';
  }

  knopf.addEventListener('click', () => {
    if (zeitgeber) { stopp('Angehalten.'); return; }
    knopf.textContent = '⏸ Anhalten';
    einatmen();
  });
  return box;
}

// -------------------------------------------------------------
// Kommt man über einen Link wie "lernen.html#bauch",
// wird diese Übung gleich aufgeklappt
// -------------------------------------------------------------
function oeffneAusLink() {
  const id = decodeURIComponent(window.location.hash.slice(1));
  const karte = id && document.getElementById(id);
  if (karte && karte.tagName === 'DETAILS') {
    karte.open = true;
    karte.scrollIntoView({ block: 'start' });
  }
}
oeffneAusLink();
window.addEventListener('hashchange', oeffneAusLink);
