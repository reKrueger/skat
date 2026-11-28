// ═════════════════════════════════════════════════════════════
//  Datenhaltung der App
//
//  Idee: Alles, was man einträgt, landet SOFORT auf dem Handy und
//  wird sofort angezeigt. Gleichzeitig kommt es in einen "Postausgang".
//  Der Postausgang wird im Hintergrund nach und nach an die
//  Google-Tabelle geschickt. Ohne Internet wartet er einfach, bis
//  wieder Netz da ist – am Skattisch geht also nichts verloren.
//
//  Alle 15 Sekunden holt die App außerdem den neuesten Stand aus der
//  Tabelle, damit man Spiele von anderen Handys sieht.
// ═════════════════════════════════════════════════════════════

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { anfrage, FalschesPasswort, KeinNetz } from './api'
import type { Art, Liste, Spiel } from './skat'

export interface Daten { listen: Liste[]; spiele: Spiel[] }

/** Ein Auftrag im Postausgang */
export type Auftrag =
  | { aktion: 'liste_anlegen'; daten: Liste }
  | { aktion: 'spiel_eintragen'; daten: Spiel }
  | { aktion: 'spiel_loeschen'; daten: { id: string } }

/** bereit = alles gespeichert · speichert = wird gerade geschickt · offline = wartet auf Netz
 *  fehler = die Tabelle hat etwas abgelehnt (Meldung steht in "fehler") */
export type Status = 'bereit' | 'speichert' | 'offline' | 'fehler'

const LEER: Daten = { listen: [], spiele: [] }
const KEY_DATEN = 'skat-daten'
const KEY_POSTAUSGANG = 'skat-postausgang'
const ABFRAGE_SEKUNDEN = 15

// localStorage = kleiner Speicher im Browser, bleibt auch nach dem Schließen erhalten
function lesen<T>(key: string, ersatz: T): T {
  try {
    const s = localStorage.getItem(key)
    return s ? (JSON.parse(s) as T) : ersatz
  } catch {
    return ersatz
  }
}
function speichern(key: string, wert: unknown) {
  try { localStorage.setItem(key, JSON.stringify(wert)) } catch { /* Speicher voll oder gesperrt */ }
}

/** Aufträge aus dem Postausgang auf einen Datenstand anwenden */
export function anwenden(d: Daten, auftraege: Auftrag[]): Daten {
  let { listen, spiele } = d
  for (const a of auftraege) {
    if (a.aktion === 'liste_anlegen' && !listen.some(l => l.id === a.daten.id)) listen = [...listen, a.daten]
    if (a.aktion === 'spiel_eintragen' && !spiele.some(s => s.id === a.daten.id)) spiele = [...spiele, a.daten]
    if (a.aktion === 'spiel_loeschen') spiele = spiele.filter(s => s.id !== a.daten.id)
  }
  return { listen, spiele }
}

// Die Tabelle kann leere Zellen oder von Hand eingetippte Werte enthalten.
// Hier wird alles in saubere Typen umgewandelt.
type Roh = Record<string, unknown>
const zahl = (v: unknown) => Number(v) || 0
const text = (v: unknown) => (v === null || v === undefined ? '' : String(v)).trim()
const jaNein = (v: unknown) => v === true || ['true', 'wahr', 'ja', 'x', '1'].includes(text(v).toLowerCase())

export function aufbereiten(roh: { listen?: Roh[]; spiele?: Roh[] }): Daten {
  const listen: Liste[] = (roh.listen ?? []).map(l => ({
    id: text(l.id),
    name: text(l.name),
    datum: text(l.datum),
    spieler: Array.isArray(l.spieler) ? l.spieler.map(text) : text(l.spieler).split(',').map(s => s.trim()).filter(Boolean),
    geber_start: zahl(l.geber_start),
  })).filter(l => l.id && l.spieler.length >= 3)
  const spiele: Spiel[] = (roh.spiele ?? []).map(s => ({
    id: text(s.id),
    liste_id: text(s.liste_id),
    nr: zahl(s.nr),
    alleinspieler: text(s.alleinspieler),
    art: (text(s.art).toLowerCase() || 'pass') as Art,
    spitzen: zahl(s.spitzen),
    mit: jaNein(s.mit),
    hand: jaNein(s.hand),
    schneider: jaNein(s.schneider),
    schneider_ang: jaNein(s.schneider_ang),
    schwarz: jaNein(s.schwarz),
    schwarz_ang: jaNein(s.schwarz_ang),
    ouvert: jaNein(s.ouvert),
    gewonnen: jaNein(s.gewonnen),
    reiz: zahl(s.reiz),
    punkte: zahl(s.punkte),
  })).filter(s => s.id && s.liste_id)
  return { listen, spiele }
}

/** Eindeutige Kennung für neue Listen und Spiele */
export function neueId(): string {
  try { return crypto.randomUUID() } catch { return Date.now().toString(36) + Math.random().toString(36).slice(2) }
}

/**
 * React-Hook: liefert die Daten und Funktionen zum Ändern.
 * "abmelden" wird aufgerufen, wenn das Passwort nicht (mehr) stimmt.
 */
export function useDaten(passwort: string, abmelden: (grund: string) => void) {
  const [server, setServer] = useState<Daten>(() => lesen(KEY_DATEN, LEER))
  const [postausgang, setPostausgang] = useState<Auftrag[]>(() => lesen(KEY_POSTAUSGANG, []))
  const [status, setStatus] = useState<Status>('bereit')
  const [fehler, setFehler] = useState<string | null>(null)
  const [geladen, setGeladen] = useState(false)

  // "Ref" = Wert, den man lesen kann, ohne dass React neu zeichnet.
  // Brauchen wir, damit die Sync-Schleife immer den aktuellen Postausgang sieht.
  const postausgangRef = useRef(postausgang)
  const laeuft = useRef(false)
  const nochmal = useRef(false)

  useEffect(() => speichern(KEY_DATEN, server), [server])
  useEffect(() => speichern(KEY_POSTAUSGANG, postausgang), [postausgang])

  const postausgangSetzen = (neu: Auftrag[]) => {
    postausgangRef.current = neu
    setPostausgang(neu)
  }

  /** Postausgang abschicken, danach neuesten Stand holen */
  const abgleichen = useCallback(async () => {
    if (laeuft.current) { nochmal.current = true; return }
    laeuft.current = true
    try {
      do {
        nochmal.current = false
        // 1. Postausgang leeren, Auftrag für Auftrag
        while (postausgangRef.current.length) {
          setStatus('speichert')
          const auftrag = postausgangRef.current[0]
          try {
            await anfrage(passwort, auftrag.aktion, auftrag.daten)
          } catch (e) {
            if (e instanceof KeinNetz || e instanceof FalschesPasswort) throw e
            // Die Tabelle hat den Auftrag abgelehnt. Er bleibt im Postausgang
            // (nichts geht verloren), die Meldung wird angezeigt.
            throw new Error('Nicht gespeichert: ' + (e as Error).message)
          }
          setServer(s => anwenden(s, [auftrag]))
          postausgangSetzen(postausgangRef.current.slice(1))
        }
        // 2. Neuesten Stand holen
        const roh = await anfrage<{ listen: Roh[]; spiele: Roh[] }>(passwort, 'laden')
        setServer(aufbereiten(roh))
        setGeladen(true)
        setFehler(null)
        setStatus(postausgangRef.current.length ? 'speichert' : 'bereit')
      } while (nochmal.current || postausgangRef.current.length)
    } catch (e) {
      if (e instanceof FalschesPasswort) abmelden(e.message)
      else if (e instanceof KeinNetz) setStatus('offline')
      else { setFehler((e as Error).message); setStatus('fehler') }
    } finally {
      laeuft.current = false
    }
  }, [passwort, abmelden])

  // Beim Start, alle 15 Sekunden, bei wieder vorhandenem Netz und beim Zurückkehren in die App
  useEffect(() => {
    abgleichen()
    const sichtbar = () => document.visibilityState === 'visible'
    const timer = setInterval(() => { if (sichtbar()) abgleichen() }, ABFRAGE_SEKUNDEN * 1000)
    const wiederDa = () => { if (sichtbar()) abgleichen() }
    window.addEventListener('online', wiederDa)
    document.addEventListener('visibilitychange', wiederDa)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', wiederDa)
      document.removeEventListener('visibilitychange', wiederDa)
    }
  }, [abgleichen])

  /** Neuen Auftrag in den Postausgang legen und gleich losschicken */
  const auftrag = useCallback((a: Auftrag) => {
    postausgangSetzen([...postausgangRef.current, a])
    abgleichen()
  }, [abgleichen])

  // Was angezeigt wird: Stand der Tabelle + alles, was noch im Postausgang wartet
  const daten = useMemo(() => anwenden(server, postausgang), [server, postausgang])

  /** Den Auftrag, den die Tabelle ablehnt, wegwerfen (sonst hängt der Postausgang) */
  const verwerfen = useCallback(() => {
    postausgangSetzen(postausgangRef.current.slice(1))
    setFehler(null)
    abgleichen()
  }, [abgleichen])

  return {
    daten,
    verwerfen,
    status,
    wartend: postausgang.length,
    geladen: geladen || server.listen.length > 0,
    fehler,
    fehlerWeg: () => setFehler(null),
    auftrag,
    abgleichen,
  }
}
