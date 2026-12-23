import { describe, expect, it } from 'vitest'
import { buildCalendar, firstSafeDay, safeToSpend } from '../src/engine/cashflow'
import { addMonths, reporting } from '../src/engine/dates'
import { averageUseCurve, drawFormulas, rng } from '../src/engine/formulas'
import { bestSplits, options } from '../src/engine/split'
import { inOrder, tasksFor } from '../src/engine/tasks'
import { randomProfile } from '../scripts/random'

const today = new Date(2026, 11, 23)
const ymd = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`

describe('RBI reporting dates', () => {
  it.each([
    // Two posting days, then the next of 9/16/23/month end, then 4 days or the 5th.
    [new Date(2027, 0, 1), '2027-1-9', '2027-1-13'],
    [new Date(2027, 0, 7), '2027-1-9', '2027-1-13'],
    [new Date(2027, 0, 8), '2027-1-16', '2027-1-20'],
    [new Date(2027, 0, 22), '2027-1-31', '2027-2-5'],
    [new Date(2027, 1, 26), '2027-2-28', '2027-3-5'],
    [new Date(2026, 11, 30), '2027-1-9', '2027-1-13'],
  ])('%s', (paid, snapshot, bureau) => {
    const r = reporting(paid)
    expect([ymd(r.snapshot), ymd(r.atBureau)]).toEqual([snapshot, bureau])
  })
  it('clamps short months', () => expect(ymd(addMonths(new Date(2027, 0, 31), 1))).toBe('2027-2-28'))
})

describe('safe to spend', () => {
  it('matches checking every later day by hand, and never decreases', () => {
    for (let seed = 0; seed < 40; seed++) {
      const p = randomProfile(seed)
      const cal = buildCalendar(p, today, seed % 6)
      const mins = p.cards.map((c) => c.balance * 0.05)
      const safe = safeToSpend(cal, p.cash, mins, mins, p.buffer)
      const cash = Array.from(cal.net, (net, d) => p.cash + net - cal.dues.reduce((sum, days, i) => sum + mins[i] * days.filter((x) => x <= d).length, 0))
      cash.forEach((_, d) => expect(safe[d]).toBeCloseTo(Math.min(...cash.slice(d)) - p.buffer, 4))
      for (let d = 1; d < safe.length; d++) expect(safe[d]).toBeGreaterThanOrEqual(safe[d - 1])
      for (const amount of [0, 5000, 20_000, 1e9]) {
        expect(firstSafeDay(safe, cal.length, amount)).toBe(Array.from(safe.subarray(0, cal.length)).findIndex((x) => x >= amount))
      }
    }
  })
})

describe('splitting money over cards', () => {
  it('finds the same best value as trying every combination', () => {
    const curve = averageUseCurve(drawFormulas(60))
    const r = rng(5)
    for (let seed = 0; seed < 60; seed++) {
      const { cards } = randomProfile(seed, 3)
      const balances = cards.map((c) => c.balance)
      const mins = balances.map((b) => b * 0.05)
      const budget = 10_000 + r() * 150_000
      const front = bestSplits(cards, balances, mins, budget, curve, Infinity)
      const all = cards.map((c, i) => options(c, balances[i], mins[i], curve))
      let value = 0
      let saved = 0
      for (const a of all[0]) for (const b of all[1]) for (const c of all[2]) {
        if (a.cost + b.cost + c.cost > budget) continue
        value = Math.max(value, a.value + b.value + c.value)
        saved = Math.max(saved, a.saved + b.saved + c.saved)
      }
      expect(Math.max(...front.map((s) => s.value))).toBeCloseTo(value, 6)
      expect(Math.max(...front.map((s) => s.saved))).toBeCloseTo(saved, 4)
      front.forEach((s) => expect(s.cost).toBeLessThanOrEqual(budget))
    }
  })
})

describe('task order', () => {
  it('puts prerequisites first', () => {
    const order = inOrder([{ id: 'c', needs: ['b'] }, { id: 'b', needs: ['a'] }, { id: 'a', needs: [] }])
    expect(order.map((t) => t.id)).toEqual(['a', 'b', 'c'])
  })
  it('rejects circular tasks', () => {
    expect(() => inOrder([{ id: 'a', needs: ['b'] }, { id: 'b', needs: ['a'] }])).toThrow()
  })
  it('drops a settlement when the late payment it depends on is ruled out', () => {
    const p = { ...randomProfile(1, 1), settled: [{ id: 's', name: 'Old', shortfall: 5000 }] }
    p.cards[0].overdue = 1000
    expect(tasksFor(p).map((t) => t.id)).toContain('settled:s')
    expect(tasksFor(p, ['arrears:c0']).map((t) => t.id)).not.toContain('settled:s')
  })
  it('never offers a new secured card to someone already repaying a loan', () => {
    const p = { ...randomProfile(1, 1), onTime: 6, errors: [], settled: [] }
    p.cards[0].overdue = 0
    const loan = { id: 'l', name: 'Loan', emi: 3000, dueDay: 5, monthsLeft: 5, overdue: 0 }
    expect(tasksFor({ ...p, loans: [] }).some((t) => t.kind === 'fdcard')).toBe(true)
    expect(tasksFor({ ...p, loans: [loan] }).some((t) => t.kind === 'fdcard')).toBe(false)
  })
})
