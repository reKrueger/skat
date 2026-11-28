// Startseite: alle Skatabende, neue Liste anlegen, Gesamtstatistik

import { useMemo, useState } from 'react'
import { neueId } from '../daten'
import { auswerten, statistik, type Liste } from '../skat'
import { datumDE, Fehlerleiste, gehe, plusMinus, Speicherstand, type DatenHook } from './Gemeinsam'
import { SpielerKarte } from './SpielerKarte'

export function Start({ tab, d, abmelden }: { tab: 'abende' | 'spieler'; d: DatenHook; abmelden: () => void }) {
  const [neu, setNeu] = useState(false)
  // Neueste Liste oben
  const listen = useMemo(() => [...d.daten.listen].sort((a, b) => b.datum.localeCompare(a.datum)), [d.daten.listen])

  return (
    <div className="app">
      <header className="leiste">
        <h1>Skat</h1>
        <Speicherstand d={d} />
      </header>
      <Fehlerleiste d={d} />
      <main>
        {tab === 'abende' ? (
          <>
            {neu ? <NeueListe d={d} fertig={() => setNeu(false)} /> : <button className="knopf" onClick={() => setNeu(true)}>+ Neue Liste</button>}
            {!d.geladen && <div className="hinweis">Lade Listen …</div>}
            {d.geladen && !listen.length && !neu && <div className="hinweis">Noch keine Liste. Leg mit „Neue Liste“ den ersten Skatabend an.</div>}
            {listen.map(l => <ListenKarte key={l.id} l={l} d={d} />)}
            <button className="link" onClick={abmelden}>Abmelden</button>
          </>
        ) : (
          <>
            <div className="hinweis">Über alle {listen.length} Abende. Punkte als Alleinspieler, Quote = gewonnene eigene Spiele.</div>
            {statistik(listen, d.daten.spiele).map(s => <SpielerKarte key={s.name} s={s} zeigeAbende />)}
          </>
        )}
      </main>
      <nav className="tabs zwei">
        <div className="innen">
          <button aria-current={tab === 'abende'} onClick={() => gehe('/')}><span className="ic">☰</span>Abende</button>
          <button aria-current={tab === 'spieler'} onClick={() => gehe('/spieler')}><span className="ic">▤</span>Spieler</button>
        </div>
      </nav>
    </div>
  )
}

function ListenKarte({ l, d }: { l: Liste; d: DatenHook }) {
  const { stand, zeilen } = auswerten(l, d.daten.spiele)
  const vorne = stand.indexOf(Math.max(...stand))
  return (
    <button className="listenkarte" onClick={() => gehe('/liste/' + l.id)}>
      <div className="oben"><b>{l.name}</b><span className="marke">{l.spieler.length} Spieler</span></div>
      <div className="meta">{datumDE(l.datum)} · {zeilen.length} Spiele</div>
      <div className="meta">
        {l.spieler.map((n, k) => <span key={k}>{k > 0 && ' · '}{n} <span className={plusMinus(stand[k])}>{stand[k]}</span></span>)}
      </div>
      {zeilen.length > 0 && <div className="meta">Vorne: <strong>{l.spieler[vorne]}</strong></div>}
    </button>
  )
}

function NeueListe({ d, fertig }: { d: DatenHook; fertig: () => void }) {
  const [name, setName] = useState('')
  const [anzahl, setAnzahl] = useState(3)
  const [namen, setNamen] = useState<string[]>(['', '', '', ''])
  const [geberStart, setGeberStart] = useState(0)
  // Bekannte Namen als Vorschläge, damit die Statistik über alle Abende stimmt
  const bekannt = useMemo(() => [...new Set(d.daten.listen.flatMap(l => l.spieler))].sort(), [d.daten.listen])

  const spieler = namen.slice(0, anzahl).map(n => n.trim())
  const doppelt = new Set(spieler.filter(Boolean)).size !== spieler.filter(Boolean).length
  const fertigAusgefuellt = spieler.every(Boolean) && !doppelt

  function anlegen() {
    const liste: Liste = {
      id: neueId(),
      name: name.trim() || 'Skatabend',
      datum: new Date().toLocaleDateString('sv-SE'), // "2026-11-28" in deutscher Zeit
      spieler,
      geber_start: Math.min(geberStart, anzahl - 1),
    }
    d.auftrag({ aktion: 'liste_anlegen', daten: liste })
    fertig()
    gehe('/liste/' + liste.id)
  }

  return (
    <div className="formular">
      <label htmlFor="n-name">Name der Runde</label>
      <input id="n-name" value={name} onChange={e => setName(e.target.value)} placeholder="z. B. Freitagsrunde" />
      <label>Spieler</label>
      <div className="chips">
        {[3, 4].map(n => <button key={n} className="chip" aria-pressed={anzahl === n} onClick={() => setAnzahl(n)}>{n} Spieler</button>)}
      </div>
      <div className="hinweis">In Sitzreihenfolge eintragen (im Uhrzeigersinn).</div>
      <datalist id="bekannte-namen">{bekannt.map(n => <option key={n} value={n} />)}</datalist>
      <div className="zweispaltig">
        {spieler.map((_, k) => (
          <input key={k} id={'n-p' + k} list="bekannte-namen" placeholder={'Spieler ' + (k + 1)} value={namen[k]}
            onChange={e => setNamen(namen.map((x, j) => (j === k ? e.target.value : x)))} />
        ))}
      </div>
      <label>Wer gibt zuerst?</label>
      <div className="chips">
        {spieler.map((n, k) => <button key={k} className="chip" aria-pressed={geberStart === k} onClick={() => setGeberStart(k)}>{n || 'Spieler ' + (k + 1)}</button>)}
      </div>
      {doppelt && <div className="fehlertext">Jeder Name darf nur einmal vorkommen.</div>}
      <div className="zweispaltig">
        <button className="knopf leer" onClick={fertig}>Abbrechen</button>
        <button className="knopf" disabled={!fertigAusgefuellt} onClick={anlegen}>Liste starten</button>
      </div>
    </div>
  )
}
