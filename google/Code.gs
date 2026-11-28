// =====================================================================
//  Skat – Datenbank-Script für Google Sheets
//
//  Dieses Script hängt an deiner (privaten) Google-Tabelle und ist der
//  "Türsteher": Die Skat-App schickt ihm Anfragen (z. B. "trag dieses
//  Spiel ein"), das Script prüft das Passwort und schreibt erst dann in
//  die Tabelle.
//
//  Das Passwort steht NICHT hier im Code, sondern in den
//  Skripteigenschaften (Projekteinstellungen → Skripteigenschaften,
//  Name: PASSWORT). So kannst du den Code zeigen, ohne es zu verraten.
// =====================================================================

// Namen der beiden Tabellenblätter und ihrer Spalten (Reihenfolge = Spalten A, B, C, ...)
const BLATT_LISTEN = 'Listen';
const BLATT_SPIELE = 'Spiele';
const SPALTEN_LISTEN = ['id', 'name', 'datum', 'spieler', 'geber_start', 'erstellt'];
const SPALTEN_SPIELE = ['id', 'liste_id', 'nr', 'alleinspieler', 'art', 'spitzen', 'mit',
  'hand', 'schneider', 'schneider_ang', 'schwarz', 'schwarz_ang', 'ouvert', 'gewonnen',
  'reiz', 'punkte', 'erstellt'];
// Spalten mit Ja/Nein-Werten (werden in der Tabelle als Häkchen angezeigt)
const JA_NEIN = ['mit', 'hand', 'schneider', 'schneider_ang', 'schwarz', 'schwarz_ang', 'ouvert', 'gewonnen'];
// Spalten, die als reiner Text gespeichert werden (sonst macht Google z. B. aus "2026-11-28" ein Datum)
const TEXT = ['id', 'liste_id', 'name', 'datum', 'spieler', 'alleinspieler', 'art'];

// Schutz gegen Passwort-Raten: nach so vielen Fehlversuchen ...
const MAX_FEHLVERSUCHE = 10;
// ... ist für so viele Minuten gesperrt
const SPERRE_MINUTEN = 15;


// ---------------------------------------------------------------------
//  EINMAL VON HAND AUSFÜHREN: legt die Blätter mit Überschriften an.
//  Kann ohne Schaden mehrmals ausgeführt werden.
// ---------------------------------------------------------------------
function einrichten() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  [[BLATT_LISTEN, SPALTEN_LISTEN], [BLATT_SPIELE, SPALTEN_SPIELE]].forEach(([name, spalten]) => {
    const b = ss.getSheetByName(name) || ss.insertSheet(name);
    b.getRange(1, 1, 1, spalten.length).setValues([spalten]).setFontWeight('bold');
    b.setFrozenRows(1); // Überschrift bleibt beim Scrollen stehen
    spalten.forEach((s, i) => {
      const spalte = b.getRange(2, i + 1, b.getMaxRows() - 1, 1);
      if (TEXT.includes(s)) spalte.setNumberFormat('@');
      if (JA_NEIN.includes(s)) spalte.setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
    });
  });
  // Das leere Standard-Blatt ("Tabelle1") entfernen, falls es noch da ist
  ['Tabelle1', 'Sheet1'].forEach(n => {
    const leer = ss.getSheetByName(n);
    if (leer && leer.getLastRow() === 0) ss.deleteSheet(leer);
  });
  if (!PropertiesService.getScriptProperties().getProperty('PASSWORT')) {
    Logger.log('ACHTUNG: Es ist noch kein PASSWORT in den Skripteigenschaften eingetragen!');
  } else {
    Logger.log('Fertig eingerichtet.');
  }
}


// ---------------------------------------------------------------------
//  Wenn man die Adresse im Browser öffnet: nur ein Lebenszeichen
// ---------------------------------------------------------------------
function doGet() {
  return ContentService.createTextOutput('Skat-Datenbank läuft.');
}


// ---------------------------------------------------------------------
//  Hier kommen alle Anfragen der App an.
//  Die App schickt: { passwort: "...", aktion: "...", daten: {...} }
//  Das Script antwortet: { ok: true, daten: ... } oder { ok: false, fehler: "..." }
// ---------------------------------------------------------------------
function doPost(e) {
  let antwort;
  try {
    const anfrage = JSON.parse(e.postData.contents);
    pruefePasswort(anfrage.passwort);
    antwort = { ok: true, daten: ausfuehren(anfrage.aktion, anfrage.daten || {}) };
  } catch (fehler) {
    antwort = { ok: false, fehler: String(fehler && fehler.message ? fehler.message : fehler) };
  }
  return ContentService.createTextOutput(JSON.stringify(antwort))
    .setMimeType(ContentService.MimeType.JSON);
}


// Welche Aktionen die App ausführen darf
function ausfuehren(aktion, d) {
  switch (aktion) {
    case 'pruefen':          // nur Passwort testen (beim Anmelden in der App)
      return 'Passwort stimmt.';
    case 'laden':            // alles holen: alle Listen und alle Spiele
      return {
        listen: zeilenLesen(BLATT_LISTEN, SPALTEN_LISTEN).map(l => {
          l.spieler = String(l.spieler).split(',').map(s => s.trim()).filter(Boolean);
          return l;
        }),
        spiele: zeilenLesen(BLATT_SPIELE, SPALTEN_SPIELE)
      };
    case 'liste_anlegen':
      if (Array.isArray(d.spieler)) d.spieler = d.spieler.join(', ');
      return zeileAnhaengen(BLATT_LISTEN, SPALTEN_LISTEN, d);
    case 'spiel_eintragen':
      return zeileAnhaengen(BLATT_SPIELE, SPALTEN_SPIELE, d);
    case 'spiel_loeschen':
      return zeileLoeschen(BLATT_SPIELE, d.id);
    default:
      throw new Error('Unbekannte Aktion: ' + aktion);
  }
}


// ---------------------------------------------------------------------
//  Passwort prüfen, mit Sperre nach zu vielen Fehlversuchen
// ---------------------------------------------------------------------
function pruefePasswort(passwort) {
  const props = PropertiesService.getScriptProperties();
  const richtig = props.getProperty('PASSWORT');
  if (!richtig) throw new Error('Im Script ist noch kein Passwort eingetragen.');

  // Sperre, damit zwei gleichzeitige Anfragen den Zähler nicht durcheinanderbringen
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const gesperrtBis = Number(props.getProperty('GESPERRT_BIS') || 0);
    if (Date.now() < gesperrtBis) {
      const min = Math.ceil((gesperrtBis - Date.now()) / 60000);
      throw new Error('Zu viele falsche Versuche. Bitte ' + min + ' Minuten warten.');
    }
    if (passwort === richtig) {
      if (props.getProperty('FEHLVERSUCHE')) props.deleteProperty('FEHLVERSUCHE');
      return; // alles gut
    }
    const fehl = Number(props.getProperty('FEHLVERSUCHE') || 0) + 1;
    if (fehl >= MAX_FEHLVERSUCHE) {
      props.setProperty('GESPERRT_BIS', String(Date.now() + SPERRE_MINUTEN * 60000));
      props.deleteProperty('FEHLVERSUCHE');
    } else {
      props.setProperty('FEHLVERSUCHE', String(fehl));
    }
    throw new Error('Falsches Passwort.');
  } finally {
    lock.releaseLock();
  }
}


// ---------------------------------------------------------------------
//  Hilfsfunktionen für die Tabelle
// ---------------------------------------------------------------------
function blatt(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let b = ss.getSheetByName(name);
  if (!b) { einrichten(); b = ss.getSheetByName(name); } // Blatt fehlt → automatisch anlegen
  if (!b) throw new Error('Blatt "' + name + '" fehlt in der Tabelle.');
  return b;
}

// Liest alle Zeilen eines Blatts und macht daraus Objekte wie { id: ..., name: ... }
function zeilenLesen(name, spalten) {
  const werte = blatt(name).getDataRange().getValues();
  werte.shift(); // Überschrift weg
  const zone = Session.getScriptTimeZone();
  return werte
    .filter(z => z[0] !== '') // leere Zeilen überspringen
    .map(z => {
      const o = {};
      spalten.forEach((s, i) => {
        let v = z[i];
        if (v instanceof Date) v = Utilities.formatDate(v, zone, s === 'datum' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm');
        if (JA_NEIN.includes(s)) v = v === true || String(v).toLowerCase() === 'true';
        o[s] = v;
      });
      return o;
    });
}

// Hängt eine neue Zeile an. Gibt es die id schon (z. B. weil die App wegen
// schlechtem Netz zweimal geschickt hat), passiert nichts – kein doppeltes Spiel.
function zeileAnhaengen(name, spalten, d) {
  if (!d.id) throw new Error('Es fehlt die id.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000); // mehrere Handys gleichzeitig → schön nacheinander
  try {
    const b = blatt(name);
    const ids = b.getRange(1, 1, Math.max(b.getLastRow(), 1), 1).getValues().map(z => String(z[0]));
    if (ids.includes(String(d.id))) return 'schon vorhanden';
    b.appendRow(spalten.map(s => {
      if (s === 'erstellt') return new Date();
      const v = d[s];
      return v === undefined || v === null ? '' : v;
    }));
    return 'gespeichert';
  } finally {
    lock.releaseLock();
  }
}

// Löscht die Zeile mit dieser id
function zeileLoeschen(name, id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const b = blatt(name);
    const ids = b.getRange(1, 1, Math.max(b.getLastRow(), 1), 1).getValues().map(z => String(z[0]));
    const i = ids.indexOf(String(id));
    if (i < 1) return 'nicht gefunden';
    b.deleteRow(i + 1);
    return 'gelöscht';
  } finally {
    lock.releaseLock();
  }
}
