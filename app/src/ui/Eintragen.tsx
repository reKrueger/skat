// Fenster von unten: ein Spiel eintragen. Der Wert wird live berechnet.

import { useState } from 'react'
import { neueId } from '../daten'
import {
  aktiveSpieler, artWaehlen, berechne, LEERE_ANGABEN, maxSpitzen, mitVorzeichen, NAME, schalten, SYMBOL,
  type Angaben, type Art, type Extra, type Liste, type Spiel,
} from '../skat'

const ARTEN: Art[] = ['karo', 'herz', 'pik', 'kreuz', 'grand', 'null']
const EXTRAS: [Extra, string][] = [
  ['hand', 'Hand'], ['schneider', 'Schneider'], ['schneider_ang', 'Schneider angesagt'],
  ['schwarz', 'Schwarz'], ['schwarz_ang', 'Schwarz angesagt'], ['ouvert', 'Ouvert'],
]

interface Props {
  liste: Liste
  spielIndex: number   // wie viele Spiele schon in der Liste sind
  naechsteNr: number
  speichern: (s: Spiel) => void
  schliessen: () => void
}

export function Eintragen({ liste: l, spielIndex, naechsteNr, speichern, schliessen }: Props) {
  const [a, setA] = useState<Angaben>(LEERE_ANGABEN)
  const [spieler, setSpieler] = useState<number | null>(null)
  const aktiv = aktiveSpieler(l, spielIndex)
  const istNull = a.art === 'null'
  const r = berechne(a)

  const neuesSpiel = (angaben: Angaben, alleinspieler: string): Spiel => ({
    ...angaben, id: neueId(), liste_id: l.id, nr: naechsteNr, alleinspieler, punkte: berechne(angaben).punkte,
  })

  return (
    <>
      <div className="abdunkeln" onClick={schliessen} />
      <div className="fenster" role="dialog" aria-label="Spiel eintragen">
        <div className="innen">
          <div className="griff" />
          <h2>Spiel {spielIndex + 1}</h2>

          <div className="gruppe"><span>Alleinspieler</span>
            <div className="chips">
              {aktiv.map(k => <button key={k} className="chip" aria-pressed={spieler === k} onClick={() => setSpieler(k)}>{l.spieler[k]}</button>)}
              <button className="chip" onClick={() => speichern(neuesSpiel({ ...LEERE_ANGABEN, art: 'pass' }, ''))}>Eingepasst</button>
            </div>
          </div>

          <div className="gruppe"><span>Spiel</span>
            <div className="chips">
              {ARTEN.map(art => (
                <button key={art} className="chip gross" aria-pressed={a.art === art} onClick={() => setA(artWaehlen(a, art))}>
                  <span className={'farbe f-' + art}>{SYMBOL[art]}</span><small>{NAME[art]}</small>
                </button>
              ))}
            </div>
          </div>

          {!istNull && (
            <div className="gruppe"><span>Spitzen (Buben)</span>
              <div className="zaehler">
                <button className="chip" aria-pressed={a.mit} onClick={() => setA({ ...a, mit: true })}>mit</button>
                <button className="chip" aria-pressed={!a.mit} onClick={() => setA({ ...a, mit: false })}>ohne</button>
                <button className="pm" aria-label="eine Spitze weniger" disabled={a.spitzen <= 1} onClick={() => setA({ ...a, spitzen: a.spitzen - 1 })}>−</button>
                <output>{a.spitzen}</output>
                <button className="pm" aria-label="eine Spitze mehr" disabled={a.spitzen >= maxSpitzen(a.art)} onClick={() => setA({ ...a, spitzen: a.spitzen + 1 })}>+</button>
              </div>
            </div>
          )}

          <div className="gruppe"><span>Extras</span>
            <div className="chips">
              {EXTRAS.filter(([e]) => !istNull || e === 'hand' || e === 'ouvert').map(([e, text]) => (
                <button key={e} className="chip" aria-pressed={a[e]} onClick={() => setA(schalten(a, e))}>{text}</button>
              ))}
            </div>
          </div>

          <div className="gruppe"><span>Ergebnis</span>
            <div className="ergebnis">
              <button className="chip gew" aria-pressed={a.gewonnen} onClick={() => setA({ ...a, gewonnen: true })}>Gewonnen</button>
              <button className="chip verl" aria-pressed={!a.gewonnen} onClick={() => setA({ ...a, gewonnen: false })}>Verloren</button>
            </div>
          </div>

          <div className="gruppe"><span>Gereizt bis (freiwillig)</span>
            <div className="reiz">
              <input id="reiz" inputMode="numeric" placeholder="z. B. 23" value={a.reiz || ''}
                onChange={e => setA({ ...a, reiz: parseInt(e.target.value, 10) || 0 })} />
              <span className="hinweis">prüft, ob überreizt</span>
            </div>
          </div>

          <div className="rechnung">
            <div className="formel">{r.formel}</div>
            <div className={'wert ' + (r.punkte < 0 ? 'neg' : 'pos')}>{mitVorzeichen(r.punkte)}</div>
          </div>

          <button className="knopf" disabled={spieler === null}
            onClick={() => spieler !== null && speichern(neuesSpiel(a, l.spieler[spieler]))}>
            {spieler === null ? 'Erst Alleinspieler wählen' : `Für ${l.spieler[spieler]} eintragen`}
          </button>
        </div>
      </div>
    </>
  )
}
