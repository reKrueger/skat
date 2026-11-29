// Tests für die Skat-Regeln. Starten mit:  npm test
import { describe, expect, it } from 'vitest'
import { LEERE_ANGABEN, aktiveSpieler, auswerten, berechne, geber, reizwerte, schalten, spitzenAusBuben, statistik, type Angaben, type Liste, type Spiel } from './skat'

const a = (x: Partial<Angaben>): Angaben => ({ ...LEERE_ANGABEN, ...x })

describe('Spielwert', () => {
  it('Kreuz mit 2 = 3 × 12 = 36', () => expect(berechne(a({ art: 'kreuz', spitzen: 2 })).punkte).toBe(36))
  it('Grand mit 1 Hand = 3 × 24 = 72', () => expect(berechne(a({ art: 'grand', spitzen: 1, hand: true })).punkte).toBe(72))
  it('Herz ohne 3 Schneider = 5 × 10 = 50', () => expect(berechne(a({ art: 'herz', spitzen: 3, mit: false, schneider: true })).punkte).toBe(50))
  it('verloren zählt doppelt minus', () => expect(berechne(a({ art: 'pik', spitzen: 1, gewonnen: false })).punkte).toBe(-44))
  it('Null-Werte', () => {
    expect(berechne(a({ art: 'null' })).punkte).toBe(23)
    expect(berechne(a({ art: 'null', hand: true })).punkte).toBe(35)
    expect(berechne(a({ art: 'null', ouvert: true })).punkte).toBe(46)
    expect(berechne(a({ art: 'null', ouvert: true, hand: true, gewonnen: false })).punkte).toBe(-118)
  })
  it('Grand ouvert mit 4 = alle Stufen', () => {
    const g = schalten(a({ art: 'grand', spitzen: 4 }), 'ouvert')
    expect(berechne(g).wert).toBe((4 + 1 + 6) * 24)
  })
  it('überreizt: Karo mit 1 (18) bei Reizwert 23 → −54', () => {
    const r = berechne(a({ art: 'karo', spitzen: 1, reiz: 23 }))
    expect(r.ueberreizt).toBe(true)
    expect(r.punkte).toBe(-54)
  })
  it('Reizwert erreicht → normal gewonnen', () => expect(berechne(a({ art: 'karo', spitzen: 1, reiz: 18 })).punkte).toBe(18))
})

describe('Extras schalten', () => {
  it('Schwarz angesagt setzt Hand, Schneider, Schwarz', () => {
    const n = schalten(LEERE_ANGABEN, 'schwarz_ang')
    expect([n.hand, n.schneider, n.schneider_ang, n.schwarz]).toEqual([true, true, true, true])
  })
  it('Hand aus nimmt Ansagen weg', () => {
    const n = schalten(schalten(LEERE_ANGABEN, 'schneider_ang'), 'hand')
    expect(n.schneider_ang).toBe(false)
    expect(n.schneider).toBe(true)
  })
})

describe('Geber und Liste', () => {
  const vier: Liste = { id: 'L', name: 'T', datum: '2026-11-28', spieler: ['A', 'B', 'C', 'D'], geber_start: 0 }
  const spiel = (nr: number, alleinspieler: string, x: Partial<Angaben> = {}): Spiel =>
    ({ ...a(x), id: 's' + nr, liste_id: 'L', nr, alleinspieler, punkte: 0 })

  it('Geber reihum, bei 4 Spielern setzt er aus', () => {
    expect([0, 1, 2, 3, 4].map(i => geber(vier, i))).toEqual([0, 1, 2, 3, 0])
    expect(aktiveSpieler(vier, 1)).toEqual([0, 2, 3])
  })
  it('Summen und Statistik', () => {
    const spiele = [spiel(1, 'B', { art: 'kreuz', spitzen: 2 }), spiel(2, '', { art: 'pass' }), spiel(3, 'B', { art: 'pik', gewonnen: false })]
    const { stand, zeilen } = auswerten(vier, spiele)
    expect(stand).toEqual([0, 36 - 44, 0, 0])
    expect(zeilen[1].spielerIndex).toBe(-1)
    const b = statistik([vier], spiele).find(s => s.name === 'B')!
    expect([b.spiele, b.gewonnen, b.punkte, b.bestes]).toEqual([2, 1, -8, 36])
  })
})


describe('Reizen', () => {
  it('Reizleiter fängt richtig an', () => expect(reizwerte().slice(0, 12)).toEqual([18, 20, 22, 23, 24, 27, 30, 33, 35, 36, 40, 44]))
  it('höchster Reizwert ist Grand mit 4 ouvert (264)', () => expect(reizwerte().at(-1)).toBe(264))
  it('Buben → mit/ohne', () => {
    expect(spitzenAusBuben([true, true, false, true])).toEqual({ mit: true, spitzen: 2 })
    expect(spitzenAusBuben([false, false, true, false])).toEqual({ mit: false, spitzen: 2 })
    expect(spitzenAusBuben([true, true, true, true], 2)).toEqual({ mit: true, spitzen: 6 })
    expect(spitzenAusBuben([false, false, false, false])).toEqual({ mit: false, spitzen: 4 })
  })
})
