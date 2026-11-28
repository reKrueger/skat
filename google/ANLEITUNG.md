# Google-Tabelle als Datenbank einrichten

Dauer: etwa 10 Minuten. Du brauchst nur deinen Browser und dein Google-Konto.

## 1. Tabelle anlegen
1. Öffne **sheets.google.com**.
2. Klicke auf **Leere Tabelle** (das große Plus).
3. Klicke oben links auf „Unbenannte Tabelle“ und nenne sie **Skat**.

## 2. Script einfügen
1. In der Tabelle oben im Menü: **Erweiterungen → Apps Script**. Es öffnet sich ein neuer Tab.
2. Klicke oben links auf „Unbenanntes Projekt“ und nenne es **Skat Datenbank**.
3. Links ist die Datei `Code.gs` schon offen. Markiere dort alles (Strg+A) und lösche es.
4. Öffne auf deinem Rechner die Datei mit dem Script:
   ```
   gnome-text-editor ~/skat/google/Code.gs
   ```
   Alles markieren (Strg+A), kopieren (Strg+C), im Browser einfügen (Strg+V).
5. Speichern mit **Strg+S**.

## 3. Passwort festlegen
1. Links in der schmalen Leiste auf das **Zahnrad** (Projekteinstellungen).
2. Ganz nach unten zu **Skripteigenschaften** → **Skripteigenschaft hinzufügen**.
3. Eigenschaft: `PASSWORT` (genau so, groß geschrieben)
   Wert: dein Passwort für die Runde (mindestens 6 Zeichen ist sinnvoll)
4. **Skripteigenschaften speichern**.

Das Passwort steht damit nicht im Code. Du musst es mir nicht sagen.

## 4. Einmal einrichten (und Google die Erlaubnis geben)
1. Links auf **< >** (Editor), zurück zum Code.
2. Oben neben „Ausführen“ ist eine Auswahl, wähle dort **einrichten**.
3. Klicke **Ausführen**.
4. Google fragt nach Berechtigungen:
   - **Berechtigungen prüfen** → dein Konto wählen
   - Es kommt „Google hat diese App nicht überprüft“. Das ist normal, weil das Script von dir ist.
     Klicke auf **Erweitert** → **Zu Skat Datenbank wechseln (unsicher)**
   - **Zulassen**
5. Unten im Ausführungsprotokoll soll **„Fertig eingerichtet.“** stehen.
   In der Tabelle gibt es jetzt die Blätter **Listen** und **Spiele** mit Überschriften.

## 5. Als Web-App veröffentlichen
1. Oben rechts **Bereitstellen → Neue Bereitstellung**.
2. Beim Zahnrad neben „Typ auswählen“ → **Web-App**.
3. Ausfüllen:
   - Beschreibung: `v1`
   - Ausführen als: **Ich**
   - Zugriff: **Jeder** (keine Sorge: ohne Passwort bekommt niemand Daten)
4. **Bereitstellen**. Eventuell fragt Google noch einmal nach Erlaubnis, wie in Schritt 4.
5. Kopiere die **Web-App-URL**. Sie fängt an mit `https://script.google.com/macros/s/` und endet mit `/exec`.

## 6. Testen
Öffne die URL im Browser. Dort muss stehen: **Skat-Datenbank läuft.**

## 7. Mir die URL schicken
Schick mir die Web-App-URL. Ich baue sie in die App ein.

---

## Später: Script ändern
Wenn ich dir eine neue Version von `Code.gs` gebe:
1. Code wie in Schritt 2 ersetzen und speichern.
2. **Bereitstellen → Bereitstellungen verwalten** → Stift (Bearbeiten)
3. Bei „Version“: **Neue Version** → **Bereitstellen**.

So bleibt die URL gleich. Eine **Neue Bereitstellung** würde eine neue URL erzeugen.

## Passwort ändern
Zahnrad → Skripteigenschaften → Wert von `PASSWORT` ändern → speichern.
Wirkt sofort. Alle Handys müssen danach das neue Passwort eingeben.
