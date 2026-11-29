// ═════════════════════════════════════════════════════════════
//  Die Skat-Regeln: Spielwert berechnen, Geber bestimmen, Summen bilden.
//  Diese Datei kennt weder React noch die Datenbank – nur Skat.
//  Deshalb lässt sie sich gut testen (siehe skat.test.ts).
// ═════════════════════════════════════════════════════════════

export type Farbspiel = 'karo' | 'herz' | 'pik' | 'kreuz'
export type Art = Farbspiel | 'grand' | 'null' | 'pass' // pass = eingepasst

/** Ein Skatabend (eine Zeile im Blatt "Listen") */
export interface Liste {
  id: string
  name: string
  datum: string          // "2026-11-28"
  spieler: string[]      // in Sitzreihenfolge
  geber_start: number    // wer beim 1. Spiel gibt (Platz 0–3)
}

/** Ein Spiel (eine Zeile im Blatt "Spiele") – Spaltennamen wie in der Tabelle */
export interface Spiel {
  id: string
  liste_id: string
  nr: number
  alleinspieler: string  // Name, leer bei "eingepasst"
  art: Art
  spitzen: number        // mit/ohne wie viele
  mit: boolean
  hand: boolean
  schneider: boolean
  schneider_ang: boolean
  schwarz: boolean
  schwarz_ang: boolean
  ouvert: boolean
  gewonnen: boolean
  reiz: number           // 0 = nicht angegeben
  punkte: number         // wird beim Eintragen berechnet (für die Tabelle)
}

/** Nur das, was man beim Eintragen auswählt */
export type Angaben = Pick<Spiel, 'art' | 'spitzen' | 'mit' | 'hand' | 'schneider' | 'schneider_ang'
  | 'schwarz' | 'schwarz_ang' | 'ouvert' | 'gewonnen' | 'reiz'>

export type Extra = 'hand' | 'schneider' | 'schneider_ang' | 'schwarz' | 'schwarz_ang' | 'ouvert'

export const GRUNDWERT: Record<Farbspiel | 'grand', number> = { karo: 9, herz: 10, pik: 11, kreuz: 12, grand: 24 }
const NULLWERTE = [23, 35, 46, 59] // Null, Null Hand, Null ouvert, Null ouvert Hand

export const SYMBOL: Record<Art, string> = { karo: '♦', herz: '♥', pik: '♠', kreuz: '♣', grand: 'G', null: 'N', pass: '–' }
export const NAME: Record<Art, string> = { karo: 'Karo', herz: 'Herz', pik: 'Pik', kreuz: 'Kreuz', grand: 'Grand', null: 'Null', pass: 'eingepasst' }

/** Höchstzahl Spitzen: Grand nur Buben (4), Farbspiel Buben + 7 Farbkarten (11) */
export const maxSpitzen = (art: Art) => (art === 'grand' ? 4 : 11)

export const LEERE_ANGABEN: Angaben = {
  art: 'kreuz', spitzen: 1, mit: true, hand: false, schneider: false, schneider_ang: false,
  schwarz: false, schwarz_ang: false, ouvert: false, gewonnen: true, reiz: 0,
}

export interface Ergebnis {
  wert: number        // Spielwert
  punkte: number      // was in die Liste kommt (verloren = doppelt minus)
  formel: string      // z. B. "3 × 12 = 36"
  ueberreizt: boolean
}

export function berechne(a: Angaben): Ergebnis {
  if (a.art === 'pass') return { wert: 0, punkte: 0, formel: 'eingepasst', ueberreizt: false }

  let wert: number
  let formel: string
  if (a.art === 'null') {
    wert = a.ouvert ? (a.hand ? 59 : 46) : (a.hand ? 35 : 23)
    formel = ['Null', a.ouvert && 'ouvert', a.hand && 'Hand'].filter(Boolean).join(' ') + ' = ' + wert
  } else {
    // Stufen: Spitzen + 1 fürs Spiel + je 1 für jedes Extra
    const extras = [a.hand, a.schneider, a.schneider_ang, a.schwarz, a.schwarz_ang, a.ouvert].filter(Boolean).length
    const stufen = a.spitzen + 1 + extras
    wert = stufen * GRUNDWERT[a.art]
    formel = `${stufen} × ${GRUNDWERT[a.art]} = ${wert}`
  }

  // Überreizt: Reizwert höher als der Spielwert → verloren,
  // gewertet mit dem kleinsten passenden Wert, der den Reizwert erreicht
  let ueberreizt = false
  if (a.reiz > wert) {
    ueberreizt = true
    if (a.art === 'null') wert = NULLWERTE.find(v => v >= a.reiz) ?? a.reiz
    else {
      const g = GRUNDWERT[a.art]
      wert = Math.ceil(a.reiz / g) * g
    }
    formel += ` → überreizt (${a.reiz}), gewertet ${wert}`
  }

  const punkte = a.gewonnen && !ueberreizt ? wert : -2 * wert
  return { wert, punkte, formel, ueberreizt }
}

/**
 * Ein Extra an- oder ausschalten und dabei die Skatregeln einhalten:
 * - Schneider angesagt geht nur aus der Hand
 * - Schwarz schließt Schneider ein, Schwarz angesagt auch Schneider angesagt
 * - Ouvert (bei Farbe/Grand) = Schwarz angesagt
 * Beim Ausschalten fällt alles weg, was darauf aufbaut.
 */
export function schalten(a: Angaben, extra: Extra): Angaben {
  const n = { ...a, [extra]: !a[extra] }
  if (a.art === 'null') return n // bei Null sind Hand und Ouvert unabhängig

  const an = n[extra]
  if (an) {
    if (extra === 'schneider_ang') Object.assign(n, { hand: true, schneider: true })
    if (extra === 'schwarz') Object.assign(n, { schneider: true })
    if (extra === 'schwarz_ang') Object.assign(n, { hand: true, schneider: true, schneider_ang: true, schwarz: true })
    if (extra === 'ouvert') Object.assign(n, { hand: true, schneider: true, schneider_ang: true, schwarz: true, schwarz_ang: true })
  } else {
    if (extra === 'hand') Object.assign(n, { schneider_ang: false, schwarz_ang: false, ouvert: false })
    if (extra === 'schneider') Object.assign(n, { schneider_ang: false, schwarz: false, schwarz_ang: false, ouvert: false })
    if (extra === 'schneider_ang') Object.assign(n, { schwarz_ang: false, ouvert: false })
    if (extra === 'schwarz') Object.assign(n, { schwarz_ang: false, ouvert: false })
    if (extra === 'schwarz_ang') Object.assign(n, { ouvert: false })
  }
  return n
}

/** Spielart wechseln, ohne ungültige Kombinationen übrig zu lassen */
export function artWaehlen(a: Angaben, art: Art): Angaben {
  const n = { ...a, art, spitzen: Math.min(a.spitzen, maxSpitzen(art)) }
  if (art === 'null') Object.assign(n, { schneider: false, schneider_ang: false, schwarz: false, schwarz_ang: false, ouvert: false })
  if (a.art === 'null' && art !== 'null') n.ouvert = false
  return n
}

/** Kurztext für die Liste, z. B. "m2 H S" */
export function kurztext(s: Angaben): string {
  if (s.art === 'pass') return 'eingepasst'
  if (s.art === 'null') return 'Null' + (s.ouvert ? ' ouv.' : '') + (s.hand ? ' H' : '')
  return (s.mit ? 'm' : 'o') + s.spitzen
    + (s.hand ? ' H' : '') + (s.schneider ? ' S' : '') + (s.schwarz ? ' Sw' : '') + (s.ouvert ? ' O' : '')
    + (s.reiz && s.reiz > berechne({ ...s, reiz: 0 }).wert ? ' überr.' : '')
}

// ───────── Geber und Sitzordnung ─────────

/** Wer gibt beim Spiel mit dem Index i (0 = erstes Spiel)? Eingepasst zählt mit. */
export const geber = (l: Liste, i: number) => (l.geber_start + i) % l.spieler.length

/** Wer spielt mit? Bei 4 Spielern setzt der Geber aus. */
export function aktiveSpieler(l: Liste, i: number): number[] {
  const g = geber(l, i)
  return l.spieler.map((_, k) => k).filter(k => l.spieler.length !== 4 || k !== g)
}

// ───────── Liste auswerten ─────────

export interface Zeile {
  spiel: Spiel
  index: number          // 0, 1, 2, ...
  geber: number
  spielerIndex: number   // -1 bei eingepasst
  ergebnis: Ergebnis
  stand: number[]        // Punktestand aller Spieler nach diesem Spiel
}

export function spieleDerListe(l: Liste, spiele: Spiel[]): Spiel[] {
  return spiele.filter(s => s.liste_id === l.id).sort((a, b) => a.nr - b.nr || a.id.localeCompare(b.id))
}

export function auswerten(l: Liste, spiele: Spiel[]) {
  const stand = l.spieler.map(() => 0)
  const zeilen: Zeile[] = spieleDerListe(l, spiele).map((spiel, index) => {
    const ergebnis = berechne(spiel)
    const spielerIndex = spiel.art === 'pass' ? -1 : l.spieler.indexOf(spiel.alleinspieler)
    if (spielerIndex >= 0) stand[spielerIndex] += ergebnis.punkte
    return { spiel, index, geber: geber(l, index), spielerIndex, ergebnis, stand: stand.slice() }
  })
  return { stand, zeilen }
}

// ───────── Statistik ─────────

export interface SpielerStat {
  name: string
  abende: number
  spiele: number       // als Alleinspieler
  gewonnen: number
  punkte: number
  bestes: number
}

/** Statistik pro Spielername über die übergebenen Listen */
export function statistik(listen: Liste[], spiele: Spiel[]): SpielerStat[] {
  const map = new Map<string, SpielerStat>()
  const hol = (name: string) => {
    let s = map.get(name)
    if (!s) { s = { name, abende: 0, spiele: 0, gewonnen: 0, punkte: 0, bestes: 0 }; map.set(name, s) }
    return s
  }
  for (const l of listen) {
    const { stand, zeilen } = auswerten(l, spiele)
    l.spieler.forEach((name, k) => { const s = hol(name); s.abende++; s.punkte += stand[k] })
    for (const z of zeilen) {
      if (z.spielerIndex < 0) continue
      const s = hol(l.spieler[z.spielerIndex])
      s.spiele++
      if (z.ergebnis.punkte > 0) s.gewonnen++
      s.bestes = Math.max(s.bestes, z.ergebnis.punkte)
    }
  }
  return [...map.values()].sort((a, b) => b.punkte - a.punkte)
}

/** Zahl mit Vorzeichen, z. B. +36 / −72 */
export const mitVorzeichen = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n)

// ───────── Reizen ─────────

/** Alle möglichen Reizwerte, aufsteigend: 18, 20, 22, 23, 24, 27, 30, ... */
export function reizwerte(): number[] {
  const werte = new Set<number>(NULLWERTE)
  for (const [art, g] of Object.entries(GRUNDWERT)) {
    const maxStufen = art === 'grand' ? 11 : 18 // mit/ohne 4 bzw. 11 + Spiel + 6 Extras
    for (let st = 2; st <= maxStufen; st++) werte.add(st * g)
  }
  return [...werte].filter(w => w >= 18).sort((a, b) => a - b)
}

/** Buben in der Reihenfolge ♣ ♠ ♥ ♦ */
export const BUBEN = ['kreuz', 'pik', 'herz', 'karo'] as const

/**
 * Aus den Buben auf der Hand "mit"/"ohne" bestimmen.
 * buben[0] = Kreuz-Bube auf der Hand? usw.
 * weitere = zusätzliche Trümpfe in Folge (A, 10, K ...), zählt nur bei mit/ohne 4
 */
export function spitzenAusBuben(buben: boolean[], weitere = 0): { mit: boolean; spitzen: number } {
  const mit = buben[0]
  let spitzen = 0
  while (spitzen < 4 && buben[spitzen] === mit) spitzen++
  if (spitzen === 4) spitzen += weitere
  return { mit, spitzen }
}
