// Eine Skatliste: Punktestand oben, darunter alle Spiele, Knopf zum Eintragen

import { useState, type CSSProperties } from 'react'
import { auswerten, kurztext, mitVorzeichen, statistik, SYMBOL, type Liste } from '../skat'
import { Eintragen } from './Eintragen'
import { Reizhilfe } from './Reizhilfe'
import { Fehlerleiste, gehe, plusMinus, Speicherstand, type DatenHook } from './Gemeinsam'
import { SpielerKarte } from './SpielerKarte'

export function ListeSeite({ liste: l, tab, d }: { liste: Liste; tab: 'liste' | 'statistik'; d: DatenHook }) {
  const [eintragen, setEintragen] = useState(false)
  const [reizen, setReizen] = useState(false)
  const [loeschenFragen, setLoeschenFragen] = useState(false)
  const { stand, zeilen } = auswerten(l, d.daten.spiele)
  const n = l.spieler.length
  const naechsterGeber = (l.geber_start + zeilen.length) % n
  const letzte = zeilen[zeilen.length - 1]

  const kopf = (
    <div className="zeile kopf" style={{ '--n': n } as CSSProperties}>
      <div className="nr">#</div>
      {l.spieler.map((p, k) => (
        <div key={k}>
          <div className="name">{p}</div>
          <div className={'summe ' + plusMinus(stand[k])}>{stand[k]}</div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="app">
      <header className="leiste">
        <button className="zurueck" onClick={() => gehe('/')} aria-label="Zurück zur Übersicht">‹</button>
        <h1>{l.name}</h1>
        <Speicherstand d={d} />
      </header>
      <Fehlerleiste d={d} />
      <main>
        <div className="kopfbereich"><div className="tabelle">{kopf}</div></div>

        {tab === 'liste' ? (
          <>
            <div className="hinweis">Neuestes Spiel oben. Als Nächstes gibt <strong>{l.spieler[naechsterGeber]}</strong>.</div>
            <div className="tabelle">
              {zeilen.length === 0 && <div className="leer">Noch kein Spiel. Tippe auf „Spiel eintragen“.</div>}
              {[...zeilen].reverse().map(z => z.spielerIndex < 0 && z.spiel.art === 'pass' ? (
                <div key={z.spiel.id} className="zeile pass" style={{ '--n': n } as CSSProperties}>
                  <div className="nr">{z.index + 1}</div>
                  <div className="ueber">eingepasst · Geber {l.spieler[z.geber]}</div>
                </div>
              ) : (
                <div key={z.spiel.id} className="zeile" style={{ '--n': n } as CSSProperties}>
                  <div className="nr">{z.index + 1}</div>
                  {l.spieler.map((_, k) => {
                    if (k === z.spielerIndex) return (
                      <div key={k}>
                        <div className={'stand ' + plusMinus(z.stand[k])}>{z.stand[k]}</div>
                        <div className="spiel">
                          <span className={'farbe f-' + z.spiel.art}>{SYMBOL[z.spiel.art]}</span> {kurztext(z.spiel)}{' '}
                          <span className={'wert ' + plusMinus(z.ergebnis.punkte)}>{mitVorzeichen(z.ergebnis.punkte)}</span>
                        </div>
                      </div>
                    )
                    if (n === 4 && k === z.geber) return <div key={k} className="gibt">gibt</div>
                    return <div key={k} className="punkt">·</div>
                  })}
                </div>
              ))}
            </div>
            {letzte && (loeschenFragen ? (
              <div className="nachfrage">
                <span>Spiel {zeilen.length} wirklich löschen?</span>
                <button className="knopf leer" onClick={() => setLoeschenFragen(false)}>Nein</button>
                <button className="knopf rot" onClick={() => {
                  d.auftrag({ aktion: 'spiel_loeschen', daten: { id: letzte.spiel.id } })
                  setLoeschenFragen(false)
                }}>Löschen</button>
              </div>
            ) : (
              <button className="link" onClick={() => setLoeschenFragen(true)}>Letztes Spiel löschen</button>
            ))}
          </>
        ) : (
          <>
            {statistik([l], d.daten.spiele).map(s => <SpielerKarte key={s.name} s={s} />)}
            <div className="hinweis">{zeilen.filter(z => z.spiel.art === 'pass').length}× eingepasst.</div>
          </>
        )}
      </main>

      {tab === 'liste' && !eintragen && !reizen && <>
        <button className="fab links" onClick={() => setReizen(true)}>Reizhilfe</button>
        <button className="fab rund" onClick={() => setEintragen(true)} aria-label="Spiel eintragen">+</button>
      </>}

      <nav className="tabs">
        <div className="innen">
          <button onClick={() => gehe('/')}><span className="ic">☰</span>Abende</button>
          <button aria-current={tab === 'liste'} onClick={() => gehe('/liste/' + l.id)}><span className="ic">♣</span>Liste</button>
          <button aria-current={tab === 'statistik'} onClick={() => gehe('/liste/' + l.id + '/statistik')}><span className="ic">▤</span>Statistik</button>
        </div>
      </nav>

      {eintragen && <Eintragen liste={l} spielIndex={zeilen.length}
        naechsteNr={Math.max(0, ...zeilen.map(z => z.spiel.nr)) + 1}
        speichern={spiel => { d.auftrag({ aktion: 'spiel_eintragen', daten: spiel }); setEintragen(false) }}
        schliessen={() => setEintragen(false)} />}

      {reizen && <Reizhilfe schliessen={() => setReizen(false)} />}
    </div>
  )
}
