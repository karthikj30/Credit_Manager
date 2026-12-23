import { describe, expect, it } from 'vitest'
import { drawFormulas, forecast } from '../src/engine/formulas'
import { findRoutes, makeContext, rankPath } from '../src/engine/planner'
import { findShortfall } from '../src/engine/plan'
import { SAMPLES } from '../src/engine/samples'
import { cashCurve, schedule } from '../src/engine/schedule'
import { RULES, runRule } from '../src/engine/strategies'
import { exhaustive } from '../scripts/exhaustive'
import { randomProfile } from '../scripts/random'

const today = new Date(2026, 11, 23)
const free = { blocked: [], caps: {} }
const formulas = drawFormulas()

describe('money comes first', () => {
  it('never makes a coming shortage worse by paying extra early', () => {
    // Income stops covering bills, but there are savings: tempting to spend, wrong to.
    const p = { ...SAMPLES[2].profile, salary: 9000 }
    const ctx = makeContext(p, free, formulas, today)
    const [route] = findRoutes(ctx)
    expect(route.months.every((m) => m.decision.extra.every((x) => x === 0) && m.decision.tasks.length === 0)).toBe(true)
    const cash = route.months.map((m) => cashCurve(ctx, m, schedule(ctx, route)))
    expect(findShortfall({ route, cash })?.amount).toBeGreaterThan(0)
  })
  it('schedules exactly the money the plan decided on', () => {
    for (const { profile } of SAMPLES) {
      const ctx = makeContext(profile, free, formulas, today)
      for (const route of findRoutes(ctx)) {
        const planned = route.months.reduce((sum, m) => sum + m.decision.extra.reduce((a, b) => a + b, 0) + m.decision.tasks.reduce((a, t) => a + ctx.tasks[t].cost, 0), 0)
        expect(schedule(ctx, route).reduce((a, s) => a + s.amount, 0)).toBeCloseTo(planned, 2)
      }
    }
  })
})

describe('the user stays in charge', () => {
  const imran = SAMPLES[1].profile
  it('replans without a ruled-out action', () => {
    const ctx = makeContext(imran, { blocked: ['settled:s1'], caps: {} }, formulas, today)
    for (const r of findRoutes(ctx)) expect(schedule(ctx, r).some((s) => s.kind === 'settled')).toBe(false)
  })
  it('respects a monthly cap', () => {
    const ctx = makeContext(SAMPLES[0].profile, { blocked: [], caps: { 0: 8000 } }, formulas, today)
    for (const r of findRoutes(ctx)) expect(r.months[0].decision.extra.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(8000)
  })
  it('pays what is late before anything else', () => {
    const ctx = makeContext(imran, free, formulas, today)
    const steps = schedule(ctx, findRoutes(ctx)[0]).filter((s) => s.amount > 0)
    expect(steps[0].kind).toBe('arrears')
    expect(steps[1].kind).toBe('arrears')
  })
})

describe('quality of the search', () => {
  it('is within 2 rank points of trying every path', () => {
    for (const seed of [1000, 1003, 1007]) {
      const ctx = makeContext(randomProfile(seed, 2, 2), free, formulas, today)
      const mine = rankPath(ctx, 'fast', findRoutes(ctx)[0].months.map((m) => m.decision))
      expect(exhaustive(ctx).best - mine).toBeLessThan(2)
    }
  })
  it('ends no lower than every rule of thumb for the sample people', () => {
    for (const { profile } of SAMPLES) {
      const ctx = makeContext(profile, free, formulas, today)
      const [fast] = findRoutes(ctx)
      const mine = fast.months.at(-1)!.forecast.mean
      for (const rule of RULES) expect(mine).toBeGreaterThanOrEqual(runRule(ctx, rule.id, fast).months.at(-1)!.forecast.mean - 0.5)
    }
  })
  it('starts from the real score: doing nothing on day one changes nothing', () => {
    const ctx = makeContext(SAMPLES[0].profile, free, formulas, today)
    const same = { ...findRoutes(ctx)[0].months[0].facts, overdue: true }
    expect(forecast(formulas, same, ctx.anchor).mean).toBeLessThan(SAMPLES[0].profile.score)
  })
})
