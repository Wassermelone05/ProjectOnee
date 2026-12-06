// =============================================================
//  Übungen für den Lernbereich
//  Diese Datei nutzen BEIDE Seiten:
//   - lernen.html zeigt daraus die Übungskarten
//   - index.html verlinkt aus den Tipps auf die passende Übung
//  Neue Übungen: einfach einen weiteren Eintrag in die Liste schreiben.
// =============================================================

const UEBUNGEN = [
  {
    id: 'bauch',
    emoji: '🫁',
    titel: 'Aus dem Bauch sprechen',
    hilftBei: 'zu leise',
    warum: 'Wer flach in die Brust atmet, hat wenig Luft und drückt mit dem Hals. Mit der Bauchatmung (Zwerchfell) hast du mehr Luft – die Stimme wird von allein kräftiger, ohne dass der Hals anstrengt.',
    schritte: [
      'Setz dich aufrecht hin oder stell dich hin. Leg eine Hand auf den Bauch, knapp unter den Rippen.',
      'Atme ruhig durch die Nase ein. Der Bauch wölbt sich unter deiner Hand nach vorne – die Schultern bleiben unten.',
      'Atme auf ein langes „sss“ aus, ganz gleichmäßig. Versuch es 10 Sekunden lang. Spür, wie der Bauch langsam zurückgeht.',
      'Jetzt dasselbe mit „Hallo!“: einatmen in den Bauch, dann beim Ausatmen „Hallo!“ sagen. Der Bauch gibt einen kleinen Schubs.',
      'Zum Schluss einen ganzen Satz – vorher einmal in den Bauch einatmen.',
    ],
    achtung: 'Nicht pressen und nicht schreien. Wenn es im Hals kratzt: Pause machen und einen Schluck Wasser trinken.',
    atemBegleiter: true,
    satz: 1,
  },
  {
    id: 'resonanz',
    emoji: '🔔',
    titel: 'Stimme nach vorne – tragen statt schreien',
    hilftBei: 'sehr laut',
    warum: 'Eine Stimme, die „vorne“ im Gesicht klingt, trägt weit – auch ohne Kraft. Das schont die Stimme und klingt angenehmer als lautes Rufen.',
    schritte: [
      'Summe mit geschlossenen Lippen ein bequemes „mmm“, wie bei etwas Leckerem.',
      'Spür nach: Kitzelt es an den Lippen oder an der Nase? Genau dort soll die Stimme sitzen.',
      'Öffne aus dem Summen heraus den Mund: „mmm-ja“, „mmm-mal“, „mmm-Morgen“.',
      'Sag jetzt „Guten Morgen“ und denk dabei an das Kitzeln vorne. Lauter wird es durch mehr Luft, nicht durch mehr Druck im Hals.',
    ],
    achtung: 'Die Lautstärke kommt aus dem Atem, nicht aus dem Hals. Dein Hals soll sich die ganze Zeit locker anfühlen.',
    satz: 3,
  },
  {
    id: 'satzende',
    emoji: '🏁',
    titel: 'Kraft bis zum Satzende',
    hilftBei: 'am Ende leiser',
    warum: 'Viele Menschen werden zum Satzende hin leiser – oft geht einfach die Luft aus. Dabei steckt am Ende eines Satzes oft das Wichtigste.',
    schritte: [
      'Atme vor dem Satz ruhig in den Bauch ein (siehe Übung „Aus dem Bauch sprechen“).',
      'Lies den Satz einmal und such dir das letzte Wort heraus, z. B. „sind“.',
      'Sprich den Satz und klopf beim letzten Wort leicht mit der Hand auf den Tisch.',
      'Bei langen Sätzen: Mach am Komma eine kleine Pause und hol kurz Luft.',
    ],
    achtung: 'Das letzte Wort soll nicht lauter als der Rest werden – nur genauso deutlich.',
    satz: 10,
  },
  {
    id: 'melodie',
    emoji: '🎵',
    titel: 'Lebendige Sprechmelodie',
    hilftBei: 'monoton',
    warum: 'Wenn die Stimme immer auf einer Höhe bleibt, wirkt man schnell gelangweilt oder unfreundlich – auch wenn man es gar nicht ist. Kleine Bewegungen nach oben und unten machen die Stimme freundlich und interessant.',
    schritte: [
      'Lächle beim Sprechen – ehrlich gemeint. Ein Lächeln hebt die Stimme automatisch ein wenig an, und man hört es!',
      'Such dir im Satz das wichtigste Wort aus. Auf diesem Wort geht die Stimme etwas nach oben.',
      'Sprich denselben Satz dreimal und betone jedes Mal ein anderes Wort, z. B.: „SCHÖN, dass Sie da sind“ – „schön, dass SIE da sind“ – „schön, dass Sie HEUTE da sind“.',
      'Hör dir die Aufnahmen an: Welche klingt am freundlichsten?',
    ],
    achtung: 'Nicht übertreiben wie im Theater – kleine Bewegungen reichen schon.',
    satz: 1,
  },
  {
    id: 'deutlich',
    emoji: '👄',
    titel: 'Deutlich sprechen',
    hilftBei: 'undeutlich',
    warum: 'Undeutlich wird es meistens, wenn der Mund sich zu wenig bewegt oder Wortenden „verschluckt“ werden („Morgn“ statt „Morgen“).',
    schritte: [
      'Lockere Lippen und Zunge: Lass die Lippen flattern wie ein Pferd („brrr“) und kreise mit der Zunge hinter den Lippen.',
      'Sprich den Satz einmal ganz übertrieben deutlich, mit großen Mundbewegungen – wie für jemanden, der von den Lippen liest.',
      'Achte auf die Endungen: „Morgen“, „heute“, „sind“ – jeder letzte Laut soll zu hören sein.',
      'Jetzt den Satz normal sprechen. Ein bisschen von der Übertreibung bleibt hängen – genau richtig.',
    ],
    achtung: 'Deutlich heißt nicht langsam und abgehackt. Der Satz soll trotzdem fließen.',
    satz: 5,
  },
  {
    id: 'tempo',
    emoji: '🐢',
    titel: 'Ruhiges Tempo mit Pausen',
    hilftBei: 'zu schnell / sehr bewegt',
    warum: 'Wer aufgeregt ist, spricht oft schnell und mit stark schwankender Stimme. Kleine Pausen geben dir Zeit zum Atmen – und den Zuhörern Zeit zum Verstehen.',
    schritte: [
      'Lies den Satz und markiere in Gedanken die Kommas und den Punkt.',
      'Sprich bis zum Komma, mach eine kurze Pause (innerlich „eins“ zählen) und atme dabei kurz ein.',
      'Am Satzende geht die Stimme bei einer Aussage etwas nach unten – das wirkt ruhig und sicher.',
      'Ziel auf der Übungsseite: zwischen 2,5 und 5,5 Silben pro Sekunde.',
    ],
    achtung: 'Pausen fühlen sich für dich viel länger an, als sie für andere klingen. Trau dich!',
    satz: 9,
  },
];

// Welche Übung passt zu welchem Ergebnis? (das kurze Urteil "wort" aus der Auswertung)
const UEBUNG_FUER_ERGEBNIS = {
  'zu leise': ['bauch'],
  'sehr laut': ['resonanz'],
  'am Ende leiser': ['satzende'],
  'monoton': ['melodie'],
  'sehr bewegt': ['tempo'],
  'gut verständlich': ['deutlich'],
  'teils undeutlich': ['deutlich'],
  'schwer verständlich': ['deutlich'],
};

function uebungenFuer(ergebnis) {
  const liste = [...(UEBUNG_FUER_ERGEBNIS[ergebnis.wort] || [])];
  if (ergebnis.zuSchnell && !liste.includes('tempo')) liste.push('tempo');
  return liste;
}

// Einen Tipp anzeigen – mit Links zu den passenden Übungen dahinter
function zeigeTipp(element, text, uebungIds) {
  element.textContent = text;
  for (const id of uebungIds) {
    const uebung = UEBUNGEN.find((u) => u.id === id);
    if (!uebung) continue;
    const link = document.createElement('a');
    link.className = 'uebungs-link';
    link.href = 'lernen.html#' + uebung.id;
    link.textContent = `👉 Übung: ${uebung.titel}`;
    element.append(link);
  }
}
