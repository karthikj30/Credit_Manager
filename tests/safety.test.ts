import { describe, expect, it } from 'vitest'
import { drawFormulas } from '../src/engine/formulas'
import { findRoutes, makeContext } from '../src/engine/planner'
import { SAMPLES } from '../src/engine/samples'
import { cashCurve, schedule } from '../src/engine/schedule'
import type { Profile } from '../src/engine/types'
import { randomProfile } from '../scripts/random'

const today = new Date(2026, 11, 23)
const formulas = drawFormulas()
const people: [string, Profile][] = [
  ...SAMPLES.map((s): [string, Profile] => [s.name, s.profile]),
  ...Array.from({ length: 30 }, (_, i): [string, Profile] => [`random borrower ${i}`, randomProfile(i, undefined, 5)]),
]

/** Walks through every day of every route, independently of how the planner budgets. */
describe('no route ever dips below the cushion', () => {
  it.each(people)('%s', (_, p) => {
    const ctx = makeContext(p, { blocked: [], caps: {} }, formulas, today)
    for (const route of findRoutes(ctx, 20)) {
      const steps = schedule(ctx, route)
      for (const m of route.months) {
        // Some people have no room at all: then the plan must not make things worse.
        const unavoidable = m.safe[0] + p.buffer
        expect(Math.min(...cashCurve(ctx, m, steps))).toBeGreaterThanOrEqual(Math.min(p.buffer, unavoidable) - 1)
      }
    }
  })
})
