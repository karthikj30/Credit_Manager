import { describe, expect, it } from 'vitest'
import { clean, rollForward } from '../src/engine/checkin'
import { addMonths } from '../src/engine/dates'
import { drawFormulas } from '../src/engine/formulas'
import { factsOf, findRoutes, makeContext, startState } from '../src/engine/planner'
import { SAMPLES } from '../src/engine/samples'

const today = new Date(2026, 11, 23)
const formulas = drawFormulas(60)
const free = { blocked: [], caps: {} }

describe('monthly check-in', () => {
  it('carries the same facts forward, so nothing is lost or counted twice', () => {
    for (const { profile } of SAMPLES) {
      let p = profile
      // Three check-ins in a row: disputes get filed, then corrected; settlements get paid, then shown.
      for (let k = 0; k < 3; k++) {
        const ctx = makeContext(p, free, formulas, addMonths(today, k))
        const month = findRoutes(ctx, 10)[0].months[0]
        const next = rollForward(ctx, month, p.score + 10)
        const nextCtx = makeContext(next, free, formulas, addMonths(today, k + 1))
        const now = factsOf(nextCtx, startState(next, nextCtx.tasks))
        expect(now.overdue).toBe(month.facts.overdue)
        expect(now.lateCount).toBe(month.facts.lateCount)
        expect(now.monthsSinceLate).toBe(month.facts.monthsSinceLate)
        expect([...now.inquiries].sort()).toEqual([...month.facts.inquiries].sort())
        expect(now.totalUse).toBeCloseTo(month.facts.totalUse, 1)
        p = next
      }
      expect(p.errors).toHaveLength(0)
    }
  })
  it('makes odd input safe to plan with', () => {
    const p = SAMPLES[0].profile
    const messy = clean({ ...p, score: NaN, months: 99, salaryDay: 0, cards: [{ ...p.cards[0], limit: 0, balance: 5000, overdue: 9000 }] })
    expect(messy).toMatchObject({ score: 300, months: 12, salaryDay: 1 })
    expect(messy.cards[0]).toMatchObject({ limit: 1000, overdue: 5000 })
    expect(() => findRoutes(makeContext(messy, free, formulas, today), 5)).not.toThrow()
  })
  it('plans for someone with no cards, loans or income', () => {
    const p = { ...SAMPLES[2].profile, cards: [], salary: 0, cash: 0 }
    expect(findRoutes(makeContext(p, free, formulas, today), 5)[0].months).toHaveLength(9)
  })
})
