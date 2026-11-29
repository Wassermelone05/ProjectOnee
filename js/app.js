// 1. Die Elemente aus dem HTML holen, damit wir sie steuern können
const knopf = document.getElementById('aufnahme-knopf');
const statusText = document.getElementById('status');

// Hier merken wir uns später den Mikrofon-"Datenstrom"
let mikrofonStream = null;

// 2. Kleine Hilfsfunktion: Text unter dem Knopf anzeigen
function zeigeStatus(text, istFehler = false) {
  statusText.textContent = text;
  statusText.classList.toggle('fehler', istFehler);
}

// 3. Mikrofon-Zugriff beim Browser anfragen
async function frageMikrofonAn() {
  // Ältere Browser oder unsichere Seiten (kein https) können das nicht
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    zeigeStatus('Dein Browser erlaubt hier keinen Mikrofon-Zugriff. Öffne die Seite über https oder in einem aktuellen Browser.', true);
    return;
  }

  zeigeStatus('Bitte erlaube den Zugriff auf dein Mikrofon …');

  try {
    // Hier erscheint die Frage des Browsers: "Mikrofon erlauben?"
    mikrofonStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    knopf.classList.add('bereit');
    zeigeStatus('Mikrofon ist bereit! 🎉 (Die Aufnahme bauen wir im nächsten Schritt.)');
  } catch (fehler) {
    // Wenn der Nutzer "Nein" sagt oder kein Mikrofon da ist
    if (fehler.name === 'NotAllowedError') {
      zeigeStatus('Du hast den Mikrofon-Zugriff abgelehnt. Du kannst ihn in den Browser-Einstellungen wieder erlauben.', true);
    } else if (fehler.name === 'NotFoundError') {
      zeigeStatus('Es wurde kein Mikrofon gefunden.', true);
    } else {
      zeigeStatus('Etwas ist schiefgelaufen: ' + fehler.message, true);
    }
  }
}

// 4. Wenn jemand auf den Knopf tippt → Mikrofon anfragen
knopf.addEventListener('click', frageMikrofonAn);
