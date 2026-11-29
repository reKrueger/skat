// Fenster von unten: Reizhilfe.
// Buben antippen → die App weiß "mit 2" oder "ohne 1".
// Spiel wählen → so weit darfst du reizen, plus die Reizleiter.

import { useState } from 'react'
import {
  BUBEN, berechne, LEERE_ANGABEN, reizwerte, schalten, spitzenAusBuben, SYMBOL, NAME,
  type Angaben, type Art, type Extra,
} from '../skat'

const ARTEN: Art[] = ['karo', 'herz', 'pik', 'kreuz', 'grand', 'null']
const EXTRAS: [Extra, string][] = [
  ['hand', 'Hand'], ['schneider', 'Schneider'], ['schneider_ang', 'Schneider angesagt'],
  ['schwarz', 'Schwarz'], ['schwarz_ang', 'Schwarz angesagt'], ['ouvert', 'Ouvert'],
]
const LEITER = reizwerte()
const LEITER_ANZAHL = 12

export function Reizhilfe({ schliessen }: { schliessen: () => void }) {
  const [buben, setBuben] = useState([false, false, false, false])
  const [weitere, setWeitere] = useState(0)
  const [x, setX] = useState<Angaben>({ ...LEERE_ANGABEN, art: 'kreuz' })

  const { mit, spitzen } = spitzenAusBuben(buben, weitere)
  const vier = spitzen >= 4
  // Beim Grand zählen nur die Buben (höchstens 4)
  const angaben = (art: Art): Angaben => ({ ...x, art, mit, spitzen: art === 'grand' ? Math.min(spitzen, 4) : spitzen, gewonnen: true, reiz: 0 })
  const wert = berechne(angaben(x.art)).wert
  const istNull = x.art === 'null'

  // Reizleiter: immer genau 12 Werte (2 Reihen à 6), damit nichts springt.
  // Ausschnitt so, dass der eigene Wert plus bis zu 3 zu hohe Werte zu sehen sind.
  const bisIndex = LEITER.findIndex(w => w > wert)
  const ende = Math.min(LEITER.length, Math.max(LEITER_ANZAHL, bisIndex < 0 ? LEITER.length : bisIndex + 3))
  const zeigen = LEITER.slice(ende - LEITER_ANZAHL, ende)

  return (
    <>
      <div className="abdunkeln" onClick={schliessen} />
      <div className="fenster fest" role="dialog" aria-label="Reizhilfe">
        <div className="innen">
          <div className="griff" />

          <div className="gruppe"><span>Deine Buben</span>
            <div className="chips">
              {BUBEN.map((farbe, k) => (
                <button key={farbe} className="chip gross bube" aria-pressed={buben[k]} aria-label={NAME[farbe] + '-Bube'}
                  onClick={() => { setBuben(buben.map((b, j) => (j === k ? !b : b))); setWeitere(0) }}>
                  <span className={'farbe f-' + farbe}>{SYMBOL[farbe]}</span>
                </button>
              ))}
            </div>
            <div className="spitzenanzeige">{mit ? 'mit' : 'ohne'} {spitzen}</div>
          </div>

          {vier && (
            <div className="gruppe"><span>Weitere Trümpfe in Folge (A, 10, K …)</span>
              <div className="zaehler">
                <button className="pm" aria-label="weniger" disabled={weitere <= 0} onClick={() => setWeitere(weitere - 1)}>−</button>
                <output>{weitere}</output>
                <button className="pm" aria-label="mehr" disabled={weitere >= 7} onClick={() => setWeitere(weitere + 1)}>+</button>
                <span className="hinweis">{mit ? 'die du hast' : 'die dir fehlen'} · gilt nicht für Grand</span>
              </div>
            </div>
          )}

          <div className="gruppe"><span>Spiel</span>
            <div className="chips">
              {ARTEN.map(art => (
                <button key={art} className="chip gross" aria-pressed={x.art === art}
                  onClick={() => setX({ ...x, art, ...(art === 'null' || x.art === 'null' ? { hand: false, schneider: false, schneider_ang: false, schwarz: false, schwarz_ang: false, ouvert: false } : {}) })}>
                  <span className={'farbe f-' + art}>{SYMBOL[art]}</span>
                  <small>{berechne(angaben(art)).wert}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="gruppe"><span>Extras</span>
            <div className="chips">
              {EXTRAS.map(([e, text]) => (
                <button key={e} className="chip" aria-pressed={x[e]} disabled={istNull && e !== 'hand' && e !== 'ouvert'}
                  onClick={() => setX(schalten(x, e))}>{text}</button>
              ))}
            </div>
          </div>

          <div className="rechnung">
            <div className="formel">
              {NAME[x.art]} {istNull ? '' : `${mit ? 'mit' : 'ohne'} ${x.art === 'grand' ? Math.min(spitzen, 4) : spitzen}`}
              <br />{berechne(angaben(x.art)).formel}
            </div>
            <div className="wert pos"><small>reizen bis</small>{wert}</div>
          </div>

          <div className="gruppe"><span>Reizleiter</span>
            <div className="leiter">
              {zeigen.map(w => <span key={w} className={w <= wert ? 'ja' : 'nein'}>{w}</span>)}
            </div>
            <div className="hinweis">
              Blau: darfst du sagen oder halten. Durchgestrichen: zu hoch für dieses Spiel.
            </div>
          </div>

          <button className="knopf leer" onClick={schliessen}>Schließen</button>
        </div>
      </div>
    </>
  )
}
