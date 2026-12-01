// Eigene Seite: Reizhilfe.
// Buben antippen → die App weiß "mit 2" oder "ohne 1".
// Spiel wählen → so weit darfst du reizen. Unten die ganze Reizleiter.

import { useState } from 'react'
import {
  BUBEN, berechne, GRUNDWERT, LEERE_ANGABEN, reizwerte, schalten, spitzenAusBuben, SYMBOL, NAME,
  type Angaben, type Art, type Extra,
} from '../skat'

const ARTEN: Art[] = ['karo', 'herz', 'pik', 'kreuz', 'grand', 'null']
const EXTRAS: [Extra, string][] = [
  ['hand', 'Hand'], ['schneider', 'Schneider'], ['schneider_ang', 'Schneider angesagt'],
  ['schwarz', 'Schwarz'], ['schwarz_ang', 'Schwarz angesagt'], ['ouvert', 'Ouvert'],
]
const LEITER = reizwerte()
/** Grundwert unter dem Spiel-Knopf (Null: einfacher Null-Wert) */
const grundwert = (art: Art) => (art === 'null' ? 23 : art === 'pass' ? 0 : GRUNDWERT[art])

export function Reizhilfe({ zurueck }: { zurueck: () => void }) {
  const [buben, setBuben] = useState([false, false, false, false])
  const [weitere, setWeitere] = useState(0)
  const [x, setX] = useState<Angaben>({ ...LEERE_ANGABEN, art: 'kreuz' })

  const { mit, spitzen } = spitzenAusBuben(buben, weitere)
  const vier = spitzen >= 4
  // Beim Grand zählen nur die Buben (höchstens 4)
  const spitzenFuer = (art: Art) => (art === 'grand' ? Math.min(spitzen, 4) : spitzen)
  const angaben: Angaben = { ...x, mit, spitzen: spitzenFuer(x.art), gewonnen: true, reiz: 0 }
  const r = berechne(angaben)
  const istNull = x.art === 'null'

  return (
    <div className="app">
      <header className="leiste">
        <button className="zurueck" onClick={zurueck} aria-label="Zurück zur Liste">‹</button>
        <h1>Reizhilfe</h1>
      </header>
      <main>
        <div className="gruppe"><span>Deine Buben</span>
          <div className="chips">
            {BUBEN.map((farbe, k) => (
              <button key={farbe} className="chip gross" aria-pressed={buben[k]}
                onClick={() => { setBuben(buben.map((b, j) => (j === k ? !b : b))); setWeitere(0) }}>
                <span className={'farbe f-' + farbe}>{SYMBOL[farbe]}</span><small>{NAME[farbe]}-B.</small>
              </button>
            ))}
          </div>
          {!istNull && <div className="spitzenanzeige">{mit ? 'mit' : 'ohne'} {spitzenFuer(x.art)}</div>}
        </div>

        {vier && x.art !== 'grand' && !istNull && (
          <div className="gruppe"><span>Weitere Trümpfe in Folge (A, 10, K …)</span>
            <div className="zaehler">
              <button className="pm" aria-label="weniger" disabled={weitere <= 0} onClick={() => setWeitere(weitere - 1)}>−</button>
              <output>{weitere}</output>
              <button className="pm" aria-label="mehr" disabled={weitere >= 7} onClick={() => setWeitere(weitere + 1)}>+</button>
              <span className="hinweis">{mit ? 'die du hast' : 'die dir fehlen'}</span>
            </div>
          </div>
        )}

        <div className="gruppe"><span>Spiel (Grundwert)</span>
          <div className="chips">
            {ARTEN.map(art => (
              <button key={art} className="chip gross" aria-pressed={x.art === art}
                onClick={() => setX({ ...x, art, ...(art === 'null' || x.art === 'null' ? { hand: false, schneider: false, schneider_ang: false, schwarz: false, schwarz_ang: false, ouvert: false } : {}) })}>
                <span className={'farbe f-' + art}>{SYMBOL[art]}</span>
                <small>{grundwert(art)}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="gruppe"><span>Extras</span>
          <div className="chips">
            {EXTRAS.filter(([e]) => !istNull || e === 'hand' || e === 'ouvert').map(([e, text]) => (
              <button key={e} className="chip" aria-pressed={x[e]} onClick={() => setX(schalten(x, e))}>{text}</button>
            ))}
          </div>
        </div>

        <div className="rechnung">
          <div className="formel">
            {NAME[x.art]}{!istNull && ` ${mit ? 'mit' : 'ohne'} ${spitzenFuer(x.art)}`}
            <br />{r.formel}
          </div>
          <div className="wert pos"><small>reizen bis</small>{r.wert}</div>
        </div>

        <div className="gruppe"><span>Reizleiter</span>
          <div className="leiter">
            {LEITER.map(w => <span key={w} className={w === r.wert ? 'ja grenze' : w < r.wert ? 'ja' : 'nein'}>{w}</span>)}
          </div>
          <div className="hinweis">Blau: darfst du sagen oder halten. Der umrandete Wert ist deine Grenze.</div>
        </div>
      </main>
    </div>
  )
}
