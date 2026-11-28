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

  // "#/liste/<id>" oder "#/liste/<id>/statistik"
  if (teile[0] === 'liste' && teile[1]) {
    const liste = d.daten.listen.find(l => l.id === teile[1])
    if (liste) return <ListeSeite liste={liste} tab={teile[2] === 'statistik' ? 'statistik' : 'liste'} d={d} />
    if (!d.geladen) return <div className="laden">Lade Liste …</div>
  }
  // "#/spieler" = Gesamtstatistik, sonst Übersicht
  return <Start tab={teile[0] === 'spieler' ? 'spieler' : 'abende'} d={d} abmelden={() => abmelden()} />
}
