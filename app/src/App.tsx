// ═════════════════════════════════════════════════════════════
//  Die App: erst Passwort, dann Listen.
//
//  Welche Seite gerade offen ist, steht hinten in der Adresse
//  ("#/liste/abc"). Dadurch funktioniert die Zurück-Taste am Handy.
// ═════════════════════════════════════════════════════════════

import { useCallback, useEffect, useState } from 'react'
import { useDaten } from './daten'
import { Anmelden } from './ui/Anmelden'
import { Start } from './ui/Start'
import { ListeSeite } from './ui/ListeSeite'
import { Reizhilfe } from './ui/Reizhilfe'
import { Fehlerleiste, gehe, Speicherstand, type DatenHook } from './ui/Gemeinsam'

const KEY_PASSWORT = 'skat-passwort'

export default function App() {
  const [passwort, setPasswort] = useState<string | null>(() => {
    try { return localStorage.getItem(KEY_PASSWORT) } catch { return null }
  })
  const [hinweis, setHinweis] = useState<string | null>(null)

  const abmelden = useCallback((grund?: string) => {
    try { localStorage.removeItem(KEY_PASSWORT) } catch { /* egal */ }
    setPasswort(null)
    setHinweis(grund ?? null)
  }, [])

  const angemeldet = (pw: string) => {
    try { localStorage.setItem(KEY_PASSWORT, pw) } catch { /* dann eben nur bis zum Schließen */ }
    setHinweis(null)
    setPasswort(pw)
  }

  if (!passwort) return <Anmelden hinweis={hinweis} onAngemeldet={angemeldet} />
  return <Hauptteil passwort={passwort} abmelden={abmelden} />
}

/** Liest die Adresse hinter dem # und meldet Änderungen */
function useAdresse() {
  const [hash, setHash] = useState(() => location.hash)
  useEffect(() => {
    const neu = () => setHash(location.hash)
    window.addEventListener('hashchange', neu)
    return () => window.removeEventListener('hashchange', neu)
  }, [])
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}

function Hauptteil({ passwort, abmelden }: { passwort: string; abmelden: (grund?: string) => void }) {
  const d = useDaten(passwort, abmelden)
  const teile = useAdresse()

  // "#/liste/<id>/reizen" = Reizhilfe (eigene Seite, Zurück führt zur Liste)
  if (teile[0] === 'liste' && teile[1] && teile[2] === 'reizen') {
    return <Reizhilfe zurueck={() => gehe('/liste/' + teile[1])} />
  }
  // "#/liste/<id>" oder "#/liste/<id>/statistik"
  if (teile[0] === 'liste' && teile[1]) {
    const liste = d.daten.listen.find(l => l.id === teile[1])
    if (liste) return <ListeSeite liste={liste} tab={teile[2] === 'statistik' ? 'statistik' : 'liste'} d={d} />
    return <ListeFehlt d={d} />
  }
  // "#/spieler" = Gesamtstatistik, sonst Übersicht
  return <Start tab={teile[0] === 'spieler' ? 'spieler' : 'abende'} d={d} abmelden={() => abmelden()} />
}

/** Liste (noch) nicht da: entweder lädt sie noch, oder es gab einen Fehler */
function ListeFehlt({ d }: { d: DatenHook }) {
  return (
    <div className="app">
      <header className="leiste">
        <button className="zurueck" onClick={() => gehe('/')} aria-label="Zurück zur Übersicht">‹</button>
        <h1>Skat</h1>
        <Speicherstand d={d} />
      </header>
      <Fehlerleiste d={d} />
      <main>
        <div className="hinweis">
          {d.fehler ? 'Die Liste konnte nicht geladen werden.' : d.geladen ? 'Diese Liste gibt es nicht (mehr).' : 'Lade Liste …'}
        </div>
        <button className="knopf leer" onClick={() => gehe('/')}>Zur Übersicht</button>
      </main>
    </div>
  )
}
