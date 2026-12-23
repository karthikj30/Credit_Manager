import { describe, expect, it } from 'vitest'
import { BANKS, enough, isOld, ladder, offers, rateAt, type Kind, type Loan } from '../src/engine/banks'

const loans: Loan[] = (['home', 'car', 'personal'] as Kind[]).flatMap((kind) => [true, false].flatMap((salaried) => [2_000_000, 5_000_000].map((amount) => ({ kind, salaried, amount, months: 240 }))))
const home = loans.find((l) => l.kind === 'home' && l.salaried && l.amount === 5_000_000)!
const bank = (id: string) => BANKS.find((b) => b.id === id)!

describe('bank rates', () => {
  it('reads the right row on both sides of a cut-off', () => {
    expect(rateAt(bank('union'), 679, home)).toBe(9.6); expect(rateAt(bank('union'), 680, home)).toBe(8.75)
    expect(rateAt(bank('uco'), 849, home)).toBe(8); expect(rateAt(bank('uco'), 850, home)).toBe(7.9)
    expect(rateAt(bank('icici'), 749, home)).toBeNull(); expect(rateAt(bank('union'), 599, home)).toBeNull()
  })
  it('gives the lowest PNB rate only above ₹30 lakh', () => {
    expect(rateAt(bank('pnb'), 820, home)).toBe(7.95); expect(rateAt(bank('pnb'), 820, { ...home, amount: 3_000_000 })).toBe(8)
  })
  it('does not invent a rate for people UCO lists none for', () => {
    expect(rateAt(bank('uco'), 660, { ...home, kind: 'personal', salaried: false })).toBeNull()
  })
  it('keeps every table in order, and never charges a better score more', () => {
    for (const b of BANKS) for (const r of Object.values(b.rates)) for (let i = 1; i < r.bands.length; i++) {
      expect(r.bands[i].min).toBeGreaterThan(r.bands[i - 1].min)
      for (const k of ['salaried', 'other'] as const) if (!Number.isNaN(r.bands[i - 1][k])) expect(r.bands[i][k]).toBeLessThanOrEqual(r.bands[i - 1][k])
    }
  })
  it('finds the same cheapest rate as asking every bank at every score', () => {
    for (const l of loans) {
      const rungs = ladder(l)
      for (let s = 300; s <= 900; s++) {
        const asked = Math.min(...BANKS.map((b) => rateAt(b, s, l) ?? Infinity))
        expect(rungs.findLast((r) => r.from <= s)?.rate ?? Infinity, `${l.kind} ${s}`).toBe(asked)
        expect(offers(s, l)[0].rate ?? Infinity).toBe(asked)
      }
    }
  })
  it('says where most of the saving is done', () => {
    for (const l of loans) {
      const r = ladder(l), g = enough(r), all = r[0].rate - r.at(-1)!.rate
      expect(g.rate - r.at(-1)!.rate).toBeLessThanOrEqual(all * 0.1 + 1e-9)
      const before = r[r.indexOf(g) - 1]
      if (before) expect(before.rate - r.at(-1)!.rate).toBeGreaterThan(all * 0.1)
    }
    expect(enough(ladder(home)).from).toBe(750)
  })
  it('warns when a rate card has ended', () => {
    expect(isOld(new Date(2026, 11, 31, 12), '2026-12-31')).toBe(false); expect(isOld(new Date(2027, 0, 1), '2026-12-31')).toBe(true)
    expect(isOld(new Date(2027, 0, 20))).toBe(false); expect(isOld(new Date(2027, 2, 1))).toBe(true)
  })
})
