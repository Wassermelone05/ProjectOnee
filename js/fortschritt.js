// =============================================================
//  Fortschritt: Übungen auf dem Gerät speichern und anzeigen
//  Gespeichert wird im "localStorage" – einem kleinen Speicher,
//  den jeder Browser für jede Website bereitstellt. Die Daten
//  bleiben nur auf diesem Gerät, in diesem Browser.
// =============================================================

const SPEICHER_NAME = 'sprechtrainer-verlauf';
const MAX_UEBUNGEN  = 300; // ältere Übungen werden irgendwann gelöscht
const DIAGRAMM_ANZAHL = 20; // so viele Übungen zeigt das Diagramm

// ---------- 1. Lesen und Schreiben ----------
// "try/catch", weil der Speicher z. B. im privaten Modus gesperrt sein kann
function ladeUebungen() {
  try {
    return JSON.parse(localStorage.getItem(SPEICHER_NAME)) || [];
  } catch (fehler) {
    return [];
  }
}

function speichereUebungen(liste) {
  try {
    localStorage.setItem(SPEICHER_NAME, JSON.stringify(liste.slice(-MAX_UEBUNGEN)));
    return true;
  } catch (fehler) {
    return false;
  }
}

// ---------- 2. Eine Übung speichern ----------
// Gesamtpunkte = Durchschnitt der Bereiche, die gemessen werden konnten
function berechneGesamt(ergebnisse) {
  const punkte = [ergebnisse.lautstaerke, ergebnisse.deutlichkeit, ergebnisse.melodie]
    .filter((e) => e && e !== 'wartet' && e.punkte !== null && e.punkte !== undefined)
    .map((e) => e.punkte);
  if (punkte.length === 0) return null;
  return Math.round(punkte.reduce((a, b) => a + b, 0) / punkte.length);
}

function speichereUebung(satz, ergebnisse) {
  // Nichts gehört? Dann gibt es nichts Sinnvolles zu speichern.
  if (!ergebnisse.lautstaerke || ergebnisse.lautstaerke.punkte === null) return null;

  const punkteVon = (e) => (e && e !== 'wartet' ? e.punkte : null);
  const uebung = {
    zeit: Date.now(),
    satz: satz,
    laut: punkteVon(ergebnisse.lautstaerke),
    deutlich: punkteVon(ergebnisse.deutlichkeit),
    melodie: punkteVon(ergebnisse.melodie),
    gesamt: berechneGesamt(ergebnisse),
  };

  const liste = ladeUebungen();
  // Bisheriger Bestwert für genau diesen Satz
  const frueher = liste.filter((u) => u.satz === satz).map((u) => u.gesamt);
  const bisherBest = frueher.length ? Math.max(...frueher) : null;

  liste.push(uebung);
  const geklappt = speichereUebungen(liste);

  return {
    gesamt: uebung.gesamt,
    neuerBestwert: bisherBest !== null && uebung.gesamt > bisherBest,
    ersterVersuch: bisherBest === null,
    gespeichert: geklappt,
  };
}

// Punkte in der Ergebnis-Karte anzeigen
function zeigePunkte(info) {
  const feld = document.getElementById('zf-punkte');
  if (!info) { feld.hidden = true; return; }
  let text = `Gesamt: ${info.gesamt} Punkte`;
  if (info.neuerBestwert) text += ' · 🏆 Neuer Bestwert für diesen Satz!';
  else if (info.ersterVersuch) text += ' · erster Versuch mit diesem Satz';
  if (!info.gespeichert) text += ' (konnte nicht gespeichert werden)';
  feld.textContent = text;
  feld.hidden = false;
}

// ---------- 3. Kennzahlen berechnen ----------
// Datum als Text "2026-12-06" (nach Ortszeit) – damit vergleichen wir Tage
function tagVon(zeit) {
  const d = new Date(zeit);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

// Wie viele Tage hintereinander wurde geübt? (bis heute oder gestern)
function berechneSerie(liste) {
  const tage = new Set(liste.map((u) => tagVon(u.zeit)));
  const tag = new Date();
  if (!tage.has(tagVon(tag))) tag.setDate(tag.getDate() - 1); // heute noch nicht geübt? Serie zählt ab gestern
  let serie = 0;
  while (tage.has(tagVon(tag))) {
    serie++;
    tag.setDate(tag.getDate() - 1);
  }
  return serie;
}

function schnitt(werte) {
  const gueltig = werte.filter((w) => w !== null && w !== undefined);
  if (gueltig.length === 0) return null;
  return Math.round(gueltig.reduce((a, b) => a + b, 0) / gueltig.length);
}

// ---------- 4. Alles anzeigen ----------
function zeigeFortschritt() {
  const liste = ladeUebungen();
  document.getElementById('fs-leer').hidden = liste.length > 0;
  document.getElementById('fs-inhalt').hidden = liste.length === 0;
  if (liste.length === 0) return;

  // Kennzahlen
  document.getElementById('fs-anzahl').textContent = liste.length;
  const serie = berechneSerie(liste);
  document.getElementById('fs-serie').textContent = serie;
  document.getElementById('fs-serie-name').textContent = serie === 1 ? 'Tag in Folge' : 'Tage in Folge';
  document.getElementById('fs-best').textContent = Math.max(...liste.map((u) => u.gesamt));

  // Bereiche: die letzten 5 Übungen im Vergleich zu den 5 davor
  const bereiche = document.getElementById('fs-bereiche');
  bereiche.textContent = '';
  const jetzt = liste.slice(-5);
  const vorher = liste.slice(-10, -5);
  for (const [schluessel, name] of [['laut', 'Lautstärke'], ['deutlich', 'Deutlichkeit'], ['melodie', 'Melodie']]) {
    const neu = schnitt(jetzt.map((u) => u[schluessel]));
    const alt = schnitt(vorher.map((u) => u[schluessel]));
    const zeile = document.createElement('li');
    let text = `${name}: `;
    if (neu === null) text += 'noch keine Werte';
    else if (alt === null) text += `Ø ${neu} Punkte`;
    else {
      const pfeil = neu - alt >= 5 ? '↑ besser' : alt - neu >= 5 ? '↓ schlechter' : '→ gleich';
      text += `Ø ${alt} → ${neu} Punkte (${pfeil})`;
    }
    zeile.textContent = text;
    bereiche.append(zeile);
  }

  // Liste aller Übungen (neueste oben) – die "Tabellen-Ansicht" zum Diagramm
  const ol = document.getElementById('fs-liste');
  ol.textContent = '';
  for (const u of [...liste].reverse().slice(0, 50)) {
    const punkt = document.createElement('li');
    punkt.textContent = `${datumText(u.zeit)}: ${u.gesamt} Punkte – „${u.satz}“`;
    ol.append(punkt);
  }

  zeichneFortschritt(liste.slice(-DIAGRAMM_ANZAHL), null);
}

function datumText(zeit) {
  return new Date(zeit).toLocaleString('de-DE', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

// ---------- 5. Diagramm: Gesamtpunkte als Linie mit Punkten ----------
let fsPunktLagen = []; // wo die Punkte gezeichnet wurden (für das Antippen)

function zeichneFortschritt(uebungen, markiert) {
  const canvas = document.getElementById('fs-diagramm');
  const stift = canvas.getContext('2d');
  const faktor = window.devicePixelRatio || 1;
  const breite = canvas.clientWidth;
  const hoehe = canvas.clientHeight;
  canvas.width = breite * faktor;
  canvas.height = hoehe * faktor;
  stift.scale(faktor, faktor);
  stift.clearRect(0, 0, breite, hoehe);

  const links = 28, rechts = 10, oben = 10, unten = 10; // Ränder
  const xVon = (i) => uebungen.length === 1
    ? (links + breite - rechts) / 2
    : links + (i / (uebungen.length - 1)) * (breite - links - rechts);
  const yVon = (p) => oben + (1 - p / 100) * (hoehe - oben - unten);

  // Zurückhaltende Hilfslinien bei 0, 50 und 100 Punkten
  stift.font = '11px system-ui, sans-serif';
  stift.textAlign = 'right';
  stift.textBaseline = 'middle';
  for (const p of [0, 50, 100]) {
    stift.strokeStyle = '#e3e9e7';
    stift.lineWidth = 1;
    stift.beginPath();
    stift.moveTo(links, yVon(p));
    stift.lineTo(breite - rechts, yVon(p));
    stift.stroke();
    stift.fillStyle = '#6b7c77';
    stift.fillText(String(p), links - 6, yVon(p));
  }

  fsPunktLagen = uebungen.map((u, i) => ({ x: xVon(i), y: yVon(u.gesamt), uebung: u }));

  // Die Linie (2 px)
  stift.strokeStyle = '#2a9d8f';
  stift.lineWidth = 2;
  stift.lineJoin = 'round';
  stift.beginPath();
  fsPunktLagen.forEach((pkt, i) => (i === 0 ? stift.moveTo(pkt.x, pkt.y) : stift.lineTo(pkt.x, pkt.y)));
  stift.stroke();

  // Die Punkte (8 px) mit hellem Ring, der angetippte etwas größer
  fsPunktLagen.forEach((pkt, i) => {
    const radius = i === markiert ? 6 : 4;
    stift.beginPath();
    stift.arc(pkt.x, pkt.y, radius + 2, 0, Math.PI * 2);
    stift.fillStyle = '#ffffff';
    stift.fill();
    stift.beginPath();
    stift.arc(pkt.x, pkt.y, radius, 0, Math.PI * 2);
    stift.fillStyle = i === markiert ? '#1f7a6f' : '#2a9d8f';
    stift.fill();
  });
}

// Antippen / Drüberfahren: nächsten Punkt finden und Details zeigen
function zeigeFsTooltip(ereignis) {
  if (fsPunktLagen.length === 0) return;
  const canvas = document.getElementById('fs-diagramm');
  const rand = canvas.getBoundingClientRect();
  const x = ereignis.clientX - rand.left;
  let naechster = 0;
  fsPunktLagen.forEach((pkt, i) => {
    if (Math.abs(pkt.x - x) < Math.abs(fsPunktLagen[naechster].x - x)) naechster = i;
  });
  const pkt = fsPunktLagen[naechster];
  const u = pkt.uebung;

  const tooltip = document.getElementById('fs-tooltip');
  tooltip.textContent = '';
  const zeile1 = document.createElement('strong');
  zeile1.textContent = `${u.gesamt} Punkte`;
  const zeile2 = document.createElement('span');
  zeile2.textContent = datumText(u.zeit);
  const zeile3 = document.createElement('span');
  const teil = (w) => (w === null || w === undefined ? '–' : w);
  zeile3.textContent = `Laut ${teil(u.laut)} · Deutlich ${teil(u.deutlich)} · Melodie ${teil(u.melodie)}`;
  tooltip.append(zeile1, zeile2, zeile3);
  tooltip.hidden = false;

  // Tooltip über dem Punkt, aber nicht über den Rand hinaus
  const tb = tooltip.offsetWidth;
  tooltip.style.left = Math.min(Math.max(pkt.x - tb / 2, 0), rand.width - tb) + 'px';
  // Oben genug Platz? Dann über den Punkt, sonst darunter (damit er den Punkt nicht verdeckt)
  const obenPlatz = pkt.y - tooltip.offsetHeight - 12;
  tooltip.style.top = (obenPlatz >= 0 ? obenPlatz : pkt.y + 12) + 'px';

  zeichneFortschritt(fsPunktLagen.map((p) => p.uebung), naechster);
}

function versteckeFsTooltip() {
  document.getElementById('fs-tooltip').hidden = true;
  if (fsPunktLagen.length) zeichneFortschritt(fsPunktLagen.map((p) => p.uebung), null);
}

const fsCanvas = document.getElementById('fs-diagramm');
fsCanvas.addEventListener('pointerdown', zeigeFsTooltip);
fsCanvas.addEventListener('pointermove', zeigeFsTooltip);
fsCanvas.addEventListener('pointerleave', versteckeFsTooltip);

// ---------- 6. Verlauf löschen ----------
document.getElementById('fs-loeschen').addEventListener('click', () => {
  if (!confirm('Wirklich alle gespeicherten Übungen löschen? Das kann man nicht rückgängig machen.')) return;
  try { localStorage.removeItem(SPEICHER_NAME); } catch (fehler) { /* nichts zu tun */ }
  zeigeFortschritt();
});

// Beim Öffnen der Seite gleich den bisherigen Fortschritt zeigen
zeigeFortschritt();
