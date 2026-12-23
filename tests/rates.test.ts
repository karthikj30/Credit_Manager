import { afterEach, describe, expect, it } from 'vitest'
import { believable, READERS, rowsOf, scoreOf } from '../api/rates.js'
import { applyLive, BANKS, rateAt, type Loan } from '../src/engine/banks'

const table = (rows: (string | number)[][]) => `<table>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`
const home: Loan = { kind: 'home', salaried: true, amount: 3_500_000, months: 240 }
const bank = (id: string) => BANKS.find((b) => b.id === id)!
afterEach(() => applyLive(null))

describe('reading bank pages', () => {
  it('understands how banks write score groups', () => {
    expect(['750-799', '>= 800', '700 & above', '650 to 699', 'Below 650'].map(scoreOf)).toEqual([750, 800, 700, 650, 300])
    expect(['-1 & 1 to 5', '0-1'].map(scoreOf)).toEqual(['none', 'none'])
    expect(scoreOf('Processing fee')).toBeNull()
  })
  it('reads cells, not markup', () => { expect(rowsOf('<tr><td><b>750&nbsp;</b>&ndash; 799</td><td> 8.10 %</td></tr>')[0]).toEqual(['750 – 799', '8.10 %']) })
  it('reads a table whatever order its rows are in', () => {
    const html = table([['Housing Loan Scheme'], ['800 & above', 'x', '7.95', 'x', '8.05'], ['750-799', 'x', '8.10', 'x', '8.20'], ['700-749', 'x', '8.60', 'x', '8.70'], ['Fees apply']])
    expect(READERS.iob(html).home).toEqual({ bands: [{ min: 700, salaried: 8.6, other: 8.7 }, { min: 750, salaried: 8.1, other: 8.2 }, { min: 800, salaried: 7.95, other: 8.05 }] })
  })
  it('refuses a table that cannot be right', () => {
    const b = (min: number, r: number) => ({ min, salaried: r, other: r })
    expect(believable({ bands: [b(700, 9), b(750, 8)] })).toBe(true)
    expect(believable({ bands: [b(700, 8), b(750, 9)] })).toBe(false)
    expect(believable({ bands: [b(700, 90), b(750, 8)] })).toBe(false)
    expect(believable({ bands: [b(700, 9)] })).toBe(false)
    expect(believable(READERS.iob('<p>The site is under maintenance</p>').home)).toBe(false)
  })
})

describe('using live rates', () => {
  const live = (salaried: number) => ({ read: '2026-12-24T00:00:00Z', banks: { union: { home: { bands: [{ min: 650, salaried: 9, other: 9 }, { min: 750, salaried, other: salaried }] } } } })
  it('takes a new table over the saved one, and goes back to it', () => {
    const before = rateAt(bank('union'), 760, home)
    applyLive(live(7.5)); expect(rateAt(bank('union'), 760, home)).toBe(7.5); expect(bank('union').rates.home!.live).toBe(true)
    expect(bank('pnb').rates.home!.live).toBeFalsy()
    applyLive(null); expect(rateAt(bank('union'), 760, home)).toBe(before)
  })
  it('keeps the saved table when the new one makes no sense', () => {
    const before = rateAt(bank('union'), 760, home)
    for (const bad of [12, 900, -1, NaN]) { applyLive(live(bad)); expect(rateAt(bank('union'), 760, home)).toBe(before) }
    applyLive({ read: 'x', banks: { nobody: { home: { bands: [] } } } } as never); expect(rateAt(bank('union'), 760, home)).toBe(before)
  })
})
