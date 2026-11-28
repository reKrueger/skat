// ═════════════════════════════════════════════════════════════
//  Verbindung zur Google-Tabelle (über das Apps Script).
//  Die Adresse ist nicht geheim: Ohne das richtige Passwort
//  liefert das Script keine Daten und schreibt nichts.
// ═════════════════════════════════════════════════════════════

export const SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwEh00yHuo-_9DMWskpEf6IWuFW4COScgVNolqANqcD_tz68I5DJD1VuQvrVZJezkPf/exec'

/** Kein Internet oder Google nicht erreichbar → später nochmal versuchen */
export class KeinNetz extends Error {}
/** Passwort falsch (oder wegen zu vieler Versuche gesperrt) → neu anmelden */
export class FalschesPasswort extends Error {}

export async function anfrage<T>(passwort: string, aktion: string, daten?: unknown): Promise<T> {
  let antwort: Response
  try {
    antwort = await fetch(SCRIPT_URL, {
      method: 'POST',
      // "text/plain" ist Absicht: So erlaubt Google die Anfrage von einer fremden Website
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ passwort, aktion, daten }),
    })
  } catch {
    throw new KeinNetz('Keine Verbindung')
  }
  if (!antwort.ok) throw new KeinNetz('Google antwortet nicht (' + antwort.status + ')')

  let json: { ok: boolean; daten?: T; fehler?: string }
  try {
    json = await antwort.json()
  } catch {
    throw new KeinNetz('Unerwartete Antwort von Google')
  }
  if (!json.ok) {
    const text = json.fehler ?? 'Unbekannter Fehler'
    if (/passwort|versuche/i.test(text)) throw new FalschesPasswort(text)
    throw new Error(text)
  }
  return json.daten as T
}
