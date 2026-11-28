// Bausteine, die auf mehreren Seiten vorkommen

import type { useDaten } from '../daten'

export type DatenHook = ReturnType<typeof useDaten>

/** Kleine Anzeige oben rechts: Ist alles in der Tabelle gespeichert? */
export function Speicherstand({ d }: { d: DatenHook }) {
  let text = '✓ gespeichert'
  let art = 'ok'
  if (d.status === 'fehler') { text = '⚠ Fehler'; art = 'aus' }
  else if (d.status === 'offline') { text = d.wartend ? `offline · ${d.wartend} warten` : 'offline'; art = 'aus' }
  else if (d.status === 'speichert' || d.wartend) { text = 'speichert …'; art = 'laeuft' }
  return <button className={'speicher ' + art} onClick={() => d.abgleichen()} title="Jetzt abgleichen">{text}</button>
}

/** Fehlermeldung oben, mit Schließen-Knopf */
export function Fehlerleiste({ d }: { d: DatenHook }) {
  if (!d.fehler) return null
  return (
    <div className="fehlerleiste" role="alert">
      <span>{d.fehler}</span>
      {d.status === 'fehler' && d.wartend > 0
        ? <button className="verwerfen" onClick={d.verwerfen}>Verwerfen</button>
        : <button onClick={d.fehlerWeg} aria-label="Meldung schließen">×</button>}
    </div>
  )
}

export const plusMinus = (n: number) => (n >= 0 ? 'pos' : 'neg')

export function datumDE(d: string) {
  const t = new Date(d + 'T12:00')
  if (isNaN(t.getTime())) return d
  return t.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })
}

export const gehe = (adresse: string) => { location.hash = adresse }
