// Anmeldeseite: einmal das Passwort der Runde eingeben.
// Es wird bei Google geprüft und danach auf dem Handy gemerkt.

import { useState, type FormEvent } from 'react'
import { anfrage, KeinNetz } from '../api'

export function Anmelden({ hinweis, onAngemeldet }: { hinweis: string | null; onAngemeldet: (pw: string) => void }) {
  const [pw, setPw] = useState('')
  const [fehler, setFehler] = useState<string | null>(hinweis)
  const [prueft, setPrueft] = useState(false)

  async function absenden(e: FormEvent) {
    e.preventDefault()
    if (!pw) return
    setPrueft(true)
    setFehler(null)
    try {
      await anfrage(pw, 'pruefen')
      onAngemeldet(pw)
    } catch (err) {
      setFehler(err instanceof KeinNetz ? 'Keine Verbindung. Für die Anmeldung braucht das Handy einmal Internet.' : (err as Error).message)
      setPrueft(false)
    }
  }

  return (
    <div className="anmelden">
      <img src="icon.svg" alt="" width="88" height="88" />
      <h1>Skat</h1>
      <form onSubmit={absenden}>
        <label htmlFor="pw">Passwort der Runde</label>
        <input id="pw" type="password" autoComplete="current-password" value={pw}
          onChange={e => setPw(e.target.value)} autoFocus />
        {fehler && <div className="fehlertext">{fehler}</div>}
        <button className="knopf" disabled={prueft || !pw}>{prueft ? 'Prüfe …' : 'Anmelden'}</button>
      </form>
    </div>
  )
}
