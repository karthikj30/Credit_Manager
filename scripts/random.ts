import { rng } from '../src/engine/formulas.ts'
import type { Profile } from '../src/engine/types.ts'

/** Random but plausible borrowers, for benchmarks and property tests. */
export function randomProfile(seed: number, cardCount?: number, months?: number): Profile {
  const r = rng(seed * 7919 + 1)
  const pick = (a: number, b: number, step = 1) => a + Math.floor((r() * (b - a)) / step) * step
  const salary = pick(30_000, 150_000, 1000)
  const hasLoan = r() < 0.6
  const late = r() < 0.3
  const score = pick(520, 720)
  return {
    score, target: Math.min(800, score + pick(40, 100)), months: months ?? pick(4, 10),
    cash: Math.round(salary * (0.1 + r() * 0.6)), buffer: Math.round(salary * 0.1), salary, salaryDay: pick(1, 31),
    living: Math.round(salary * (0.12 + r() * 0.1)),
    bills: [{ id: 'b', name: 'Rent', amount: Math.round(salary * (0.15 + r() * 0.12)), day: pick(1, 28) }],
    cards: Array.from({ length: cardCount ?? pick(1, 6) }, (_, i) => {
      const limit = pick(20_000, 200_000, 5000)
      const balance = Math.round(limit * (0.2 + r() * 0.75))
      return { id: `c${i}`, name: `Card ${i + 1}`, limit, balance, spend: Math.round(limit * r() * 0.08), rate: 0.025 + r() * 0.0125, dueDay: pick(1, 29), overdue: late && i === 0 ? Math.round(balance * 0.08) : 0 }
    }),
    loans: hasLoan ? [{ id: 'l', name: 'Loan', emi: Math.round(salary * (0.04 + r() * 0.08)), dueDay: pick(1, 28), monthsLeft: pick(3, 30), overdue: 0 }] : [],
    settled: r() < 0.25 ? [{ id: 's', name: 'Old loan', shortfall: pick(5000, 30_000, 500) }] : [],
    errors: r() < 0.3 ? [{ id: 'e', name: 'Wrong entry', kind: 'inquiry' }] : [],
    inquiries: Array.from({ length: pick(0, 5) }, () => pick(0, 12)),
    lateCount: late ? pick(1, 5) : 0, monthsSinceLate: late ? 0 : 24, oldestMonths: pick(6, 120), onTime: pick(4, 100),
  }
}
