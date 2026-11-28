# Skatliste – Bauplan (Entwurf)

Stand: 2026-11-27 · Status: **Entwurf, noch nichts entschieden**

## 1. Idee in einem Satz
Eine Web-App, mit der man am Skattisch auf dem Handy die Skatliste führt:
Spiel eintragen, die App rechnet den Spielwert aus, die Liste führt die Summen,
und alte Abende plus Statistik bleiben in einer Datenbank gespeichert.

## 2. Klickbarer Entwurf
`~/skat/entwurf/index.html` – reine Ansicht zum Ausprobieren (Daten nur im Browser).
Zeigt die geplanten Bildschirme:

1. **Listen** – alle Skatabende (Name, Datum, Spieler, wer vorne liegt), „+ Neue Liste“
2. **Liste** – Kopfzeile mit Spielern + Gesamtpunkten (bleibt beim Scrollen oben),
   darunter jedes Spiel; beim Alleinspieler steht neuer Stand + Spiel (z. B. `♣ m2 +36`).
   Bei 4 Spielern steht beim Geber „gibt“ (er setzt aus).
3. **Spiel eintragen** (Fenster von unten) – Alleinspieler, Spielart, Spitzen mit/ohne,
   Hand/Schneider/Schwarz/angesagt/Ouvert, gewonnen/verloren, optional Reizwert.
   Unten live: `3 × 12 = 36`.
4. **Statistik** – pro Spieler: Spiele, Gewinnquote, bestes Spiel.

## 3. Technik (wie beim gtoTrainer)
| Teil | Wahl | Warum |
|---|---|---|
| Oberfläche | React + TypeScript + Vite | kennst du schon aus gtoTrainer / Harrington |
| Handy | PWA (App-Symbol auf dem Homescreen, geht offline) | wie gtoTrainer |
| Hosting | GitHub Pages, Repo z. B. `reKrueger/skatliste` | kostenlos, gleicher Ablauf (`deploy.sh` → push) |
| Datenbank | **offen, siehe 4.** | |

## 4. Die große Frage: welche Datenbank?
GitHub Pages liefert nur fertige Dateien aus – es gibt dort keinen Server.
Deshalb gibt es zwei Wege:

**A) Datenbank im Handy (IndexedDB, mit der Bibliothek Dexie)**
- + kein Konto, keine Kosten, funktioniert ohne Internet
- − Daten liegen nur auf *einem* Handy; die Mitspieler sehen die Liste nicht
- Backup nur per Export-Datei

**B) Datenbank in der Cloud (Supabase = kostenlose Postgres-Datenbank)**
- + alle Mitspieler sehen die Liste live auf ihrem eigenen Handy
- + Statistik über alle Abende und alle Geräte
- − Konto bei Supabase nötig, Login für die Spieler (z. B. per E-Mail-Link)
- − kostenloser Tarif pausiert das Projekt nach 1 Woche ohne Nutzung (wacht per Klick wieder auf)

**Vorschlag:** Beides kombinieren – erst A bauen (schnell fertig, läuft am Tisch auch ohne Netz),
danach B als Abgleich dazu. Die Rechenlogik bleibt dieselbe.

## 5. Datenmodell (gilt für beide Wege)
```
spieler      id, name
listen       id, name, datum, wertung ('standard' | 'seeger'), geber_start
listen_spieler  liste_id, spieler_id, platz (0–3)
spiele       id, liste_id, nr, alleinspieler_id (leer = eingepasst),
             art (karo|herz|pik|kreuz|grand|null), spitzen, mit,
             hand, schneider, schneider_ang, schwarz, schwarz_ang, ouvert,
             gewonnen, reizwert, punkte (berechnet), erstellt_am
```
Spieler sind eigene Einträge, damit die Statistik über viele Abende pro Person funktioniert.

## 6. Rechenregeln (im Entwurf schon umgesetzt)
- Grundwerte: Karo 9, Herz 10, Pik 11, Kreuz 12, Grand 24
- Stufen: Spitzen + Spiel + Hand + Schneider + angesagt + Schwarz + angesagt + Ouvert
- Null 23, Null Hand 35, Null ouvert 46, Null ouvert Hand 59
- Verloren = doppelt minus
- Überreizt = verloren, gewertet mit dem nächsten Vielfachen des Grundwerts ≥ Reizwert

## 7. Offene Fragen (gehen wir als Nächstes durch)
1. Datenbank: A, B oder A→B?
2. Wertung: nur Standard oder auch **Seeger-Fabian** (+50 gewonnen / −50 verloren, Gegner +40 bzw. +30 bei 4 Spielern)?
3. Geld-Abrechnung am Ende (z. B. 1 Cent pro Punkt)? Bierlachs / Ramsch / Bock-Runden?
4. Wer darf eintragen: nur ein Handy oder alle?
5. Name der App und des GitHub-Repos.

## 8. Logbuch
- 2026-11-27: Idee, klickbarer Entwurf, dieser Bauplan.
- 2026-11-28: Entschieden: GitHub Pages, Repo öffentlich, ein gemeinsames einfaches Passwort
  für die Runde, das gleichzeitig der Zugang zur Datenbank ist (Passwort steht nie im Code,
  wird einmal auf dem Handy eingegeben). CSV im Repo verworfen (öffentlich, nicht beschreibbar).
  Offen: Google Sheets + Apps Script oder Supabase.
- 2026-11-28: Entschieden: **Google Sheets + Apps Script** (schläft nicht ein, Daten als Tabelle).
  Name/Repo: **skat** (`reKrueger/skat`). Nur normale Wertung (kein Seeger-Fabian).
  Geld am Ende: kommt, Regeln klärt rk noch. Script: `google/Code.gs`, Anleitung: `google/ANLEITUNG.md`.
- 2026-11-28: Script eingerichtet und getestet (Web-App-URL in `app/src/api.ts`).
  App v1 gebaut (`app/`): Anmelden mit Passwort, Abende-Übersicht, neue Liste (3/4 Spieler,
  Sitzreihenfolge, wer gibt zuerst), Liste mit Geber/Aussetzen, Spiel eintragen mit Live-Wert,
  letztes Spiel löschen, Statistik pro Abend und über alle Abende.
  Speichern: sofort auf dem Handy + "Postausgang" zur Tabelle (funktioniert auch offline),
  alle 15 s neuer Stand von der Tabelle.
- 2026-11-28: Online: Repo `reKrueger/skat` (öffentlich, ganzer Quellcode). GitHub Actions baut
  bei jedem Push auf main und veröffentlicht auf https://rekrueger.github.io/skat/.
  Lokal testen: `./start.sh`.
  Noch offen: Geld-Abrechnung (Regeln klärt rk), Spiel nachträglich bearbeiten (bis dahin in der Tabelle).
