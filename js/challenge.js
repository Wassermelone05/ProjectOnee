// =============================================================
//  Zungenbrecher-Challenge: Zeit messen, Rekorde speichern, teilen
// =============================================================

// Ein Versuch zählt nur, wenn mindestens so viel Prozent der Wörter verstanden wurden.
// So bringt schnelles Nuscheln nichts – es geht um schnell UND deutlich.
const REKORD_MIN_PROZENT = 90;
const REKORD_SPEICHER = 'sprechtrainer-rekorde';

let letzteGueltigeZeit = null; // für den Teilen-Knopf

// ---------- Rekorde lesen und schreiben (auf dem Gerät) ----------
// Gespeichert als { "Fischers Fritz …": 2.8, … } – Sekunden pro Zungenbrecher
function ladeRekorde() {
  try {
    return JSON.parse(localStorage.getItem(REKORD_SPEICHER)) || {};
  } catch (fehler) {
    return {};
  }
}

function speichereRekorde(rekorde) {
  try {
    localStorage.setItem(REKORD_SPEICHER, JSON.stringify(rekorde));
    return true;
  } catch (fehler) {
    return false;
  }
}

function sekundenText(sekunden) {
  return sekunden.toFixed(1).replace('.', ',') + ' s';
}

function aktuellerSatzText() {
  return aktuelleListe()[satzNummer].text;
}

// ---------- Herausforderung aus einem geteilten Link ----------
// Ein Link wie "?modus=zungenbrecher&satz=2&zeit=2.8" bedeutet:
// "Jemand hat Zungenbrecher 2 in 2,8 Sekunden geschafft – schaffst du das auch?"
const linkZeit = parseFloat(new URLSearchParams(window.location.search).get('zeit'));
const herausforderung = modus === 'zungenbrecher' && linkZeit > 0 && linkZeit < 120
  ? { text: aktuellerSatzText(), zeit: linkZeit }
  : null;

// ---------- Rekord unter dem Satz anzeigen ----------
function zeigeRekordInfo() {
  const info = document.getElementById('rekord-info');
  if (modus !== 'zungenbrecher') {
    info.hidden = true;
    return;
  }
  info.hidden = false;

  const rekord = ladeRekorde()[aktuellerSatzText()];
  document.getElementById('rekord-text').textContent = rekord
    ? `🏆 Dein Rekord: ${sekundenText(rekord)}`
    : '🏆 Noch kein Rekord – leg los!';

  const hText = document.getElementById('herausforderung-text');
  const istHerausforderung = herausforderung && herausforderung.text === aktuellerSatzText();
  hText.hidden = !istHerausforderung;
  if (istHerausforderung) {
    hText.textContent = `🎯 Herausforderung: Schaffst du es unter ${sekundenText(herausforderung.zeit)}?`;
  }
}

// ---------- Nach der Aufnahme: Ergebnis der Challenge ----------
// deutlich = Ergebnis der Deutlichkeits-Prüfung (punkte = Prozent verstandener Wörter)
function zeigeChallenge(deutlich, verlauf, zeiten) {
  document.getElementById('challenge').hidden = false;
  document.getElementById('ch-meldung').hidden = true;
  const teilenKnopf = document.getElementById('ch-teilen');
  teilenKnopf.hidden = true;
  letzteGueltigeZeit = null;

  const text = aktuellerSatzText();
  // Gemessene Zeit, auf Zehntelsekunden gerundet – so wie sie auch angezeigt wird
  const gemessen = sprechDauer(verlauf, zeiten); // aus deutlichkeit.js
  const dauer = gemessen ? Math.round(gemessen * 10) / 10 : null;
  const prozent = deutlich && deutlich !== 'wartet' ? deutlich.punkte : null;

  document.getElementById('ch-zeit').textContent = dauer ? sekundenText(dauer) : '–';
  document.getElementById('ch-verstanden').textContent =
    prozent === null || prozent === undefined ? 'Wörter nicht geprüft' : `${prozent} % der Wörter verstanden`;

  let status;
  if (!dauer) {
    status = '🤔 Ich habe nichts gehört. Halte das Gerät näher und versuch es nochmal.';
  } else if (prozent === null || prozent === undefined) {
    status = document.getElementById('deutlichkeit-an').checked
      ? '⚠️ Zählt nicht: Die Spracherkennung hat nichts verstanden. Versuch es nochmal.'
      : '⚠️ Zählt nicht: Schalte „Deutlichkeit prüfen“ ein – sonst kann ich nicht prüfen, ob alle Wörter stimmen.';
  } else if (prozent < REKORD_MIN_PROZENT) {
    status = `❌ Zählt nicht: nur ${prozent} % verstanden – mindestens ${REKORD_MIN_PROZENT} % sind nötig. Lieber etwas langsamer und dafür deutlich!`;
  } else {
    // Gültiger Versuch: Rekord prüfen
    const rekorde = ladeRekorde();
    const alterRekord = rekorde[text];
    if (!alterRekord || dauer < alterRekord) {
      rekorde[text] = dauer;
      const gespeichert = speichereRekorde(rekorde);
      status = alterRekord
        ? `🏆 Neuer Rekord! Vorher: ${sekundenText(alterRekord)}`
        : '🏆 Dein erster Rekord für diesen Zungenbrecher!';
      if (!gespeichert) status += ' (konnte nicht gespeichert werden)';
    } else {
      status = `✅ Gültig! Dein Rekord bleibt ${sekundenText(alterRekord)}.`;
    }

    // Kam man über einen geteilten Link? Dann mit der Herausforderung vergleichen
    if (herausforderung && herausforderung.text === text) {
      status += dauer < herausforderung.zeit
        ? ' 🎉 Herausforderung geschafft!'
        : ` Für die Herausforderung fehlen noch ${sekundenText(Math.max(0.1, dauer - herausforderung.zeit))}.`;
    }

    letzteGueltigeZeit = dauer;
    teilenKnopf.hidden = false;
  }

  document.getElementById('ch-status').textContent = status;
  zeigeRekordInfo();
}

// ---------- Teilen ----------
async function teileErgebnis() {
  if (letzteGueltigeZeit === null) return;
  const text = aktuellerSatzText();
  const link = `${window.location.origin}${window.location.pathname}`
    + `?modus=zungenbrecher&satz=${satzNummer + 1}&zeit=${letzteGueltigeZeit.toFixed(1)}`;
  const nachricht = `Ich habe den Zungenbrecher „${text}“ in ${sekundenText(letzteGueltigeZeit)} deutlich geschafft! 👅 Schaffst du es schneller?`;
  const meldung = document.getElementById('ch-meldung');

  // 1. Möglichkeit: das Teilen-Menü des Handys (WhatsApp, Nachrichten, …)
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Zungenbrecher-Challenge', text: nachricht, url: link });
      return;
    } catch (fehler) {
      if (fehler.name === 'AbortError') return; // selbst abgebrochen – alles gut
    }
  }

  // 2. Möglichkeit: in die Zwischenablage kopieren
  try {
    await navigator.clipboard.writeText(`${nachricht} ${link}`);
    meldung.textContent = '📋 Kopiert! Füge den Text jetzt in WhatsApp oder eine Nachricht ein.';
  } catch (fehler) {
    // 3. Möglichkeit: Text anzeigen, damit man ihn selbst kopieren kann
    meldung.textContent = `Kopiere diesen Text: ${nachricht} ${link}`;
  }
  meldung.hidden = false;
}

document.getElementById('ch-teilen').addEventListener('click', teileErgebnis);

// Beim Laden: Rekord-Zeile für den aktuellen Satz anzeigen
zeigeRekordInfo();
