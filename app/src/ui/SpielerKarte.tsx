// Eine Karte mit der Statistik eines Spielers

import type { SpielerStat } from '../skat'
import { plusMinus } from './Gemeinsam'

export function SpielerKarte({ s, zeigeAbende }: { s: SpielerStat; zeigeAbende?: boolean }) {
  const quote = s.spiele ? Math.round((s.gewonnen / s.spiele) * 100) : 0
  return (
    <div className="statkarte">
      <b>{s.name}</b>
      <div className={'punkte ' + plusMinus(s.punkte)}>{s.punkte}</div>
      <div className="balken"><i style={{ width: quote + '%' }} /></div>
      <div className="fakten">
        {zeigeAbende && <span>{s.abende} Abende</span>}
        <span>{s.spiele} Spiele</span>
        <span>{s.gewonnen} gewonnen ({quote} %)</span>
        <span>bestes {s.bestes ? '+' + s.bestes : '–'}</span>
      </div>
    </div>
  )
}
