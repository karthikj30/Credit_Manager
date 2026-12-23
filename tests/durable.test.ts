import { describe, expect, it } from 'vitest'
import { durable, slip, SLIPS, weightedQuantile } from '../src/engine/durable'
import { chanceOf, drawFormulas, forecast } from '../src/engine/formulas'
import { makePlan } from '../src/engine/plan'
import { niceTicks, shortRupees, smooth } from '../src/ui/Charts'
import { SAMPLES } from './people'

const F = drawFormulas(), today = new Date(2026, 11, 23), none = { blocked: [], caps: {} }

describe('room above the target', () => {
  for (const s of SAMPLES) it(`never makes a slip look good for ${s.name}`, () => {
    const plan = makePlan({ profile: s.profile, limits: none, formulas: F, today }), route = plan.routes[0].route
    const d = durable(plan.ctx, route, s.profile.target)
    for (const x of d.drops) expect(x.drop, x.id).toBeGreaterThanOrEqual(-1e-9)
    for (const m of d.months) expect(m.slipped).toBeLessThanOrEqual(m.clean + 1e-9)
    const by = Object.fromEntries(d.drops.map((x) => [x.id, x.drop]))
    expect(by.both).toBeGreaterThanOrEqual(Math.max(by.apply, by.busy) - 1e-9)
    expect(d.aim).toBe(Math.min(900, s.profile.target + d.room))
  })
  it('covers both slips in 8 of 10 formulas, and one point less does not', () => {
    const p = SAMPLES[0].profile, plan = makePlan({ profile: p, limits: none, formulas: F, today }), route = plan.routes[0].route
    const d = durable(plan.ctx, route, p.target), end = route.months.at(-1)!
    const after = forecast(F, slip(end.facts, 'both'), plan.ctx.anchor)
    const covered = (room: number) => end.forecast.each.reduce((sum, v, i) => sum + (v - after.each[i] <= room ? F.belief[i] : 0), 0)
    expect(covered(d.room)).toBeGreaterThanOrEqual(0.8 - 1e-9)
    expect(covered(d.room - 1)).toBeLessThan(0.8)
    expect(d.months.at(-1)!.clean).toBeCloseTo(chanceOf(F, end.forecast, p.target), 12)
  })
  it('works without cards and keeps shares within the limit', () => {
    const x = { overdue: false, lateCount: 0, monthsSinceLate: 24, onTime: 10, cardUse: [0.95, 1.1, 0], totalUse: 0.9, oldestMonths: 20, inquiries: [], marks: 0 }
    expect(slip(x, 'busy').cardUse).toEqual([1, 1.1, 0.2]); expect(slip(x, 'busy').totalUse).toBe(1)
    expect(slip({ ...x, cardUse: [], totalUse: 0 }, 'busy').totalUse).toBe(0)
    for (const s of SLIPS) expect(slip(x, s.id)).not.toBe(s.id === 'busy' ? null : x)
  })
  it('finds a weighted quantile', () => {
    expect(weightedQuantile([5, 1, 3], [0.2, 0.5, 0.3], 0.5)).toBe(1)
    expect(weightedQuantile([5, 1, 3], [0.2, 0.5, 0.3], 0.8)).toBe(3)
    expect(weightedQuantile([5, 1, 3], [0.2, 0.5, 0.3], 0.81)).toBe(5)
  })
})

describe('chart helpers', () => {
  it('marks axes with round numbers inside the range', () => {
    expect(niceTicks(0, 68_000, 3)).toEqual([0, 25_000, 50_000]); expect(niceTicks(652, 830)).toEqual([700, 750, 800])
    for (const [a, b] of [[0, 1], [-4_200, 31_000], [0, 2_561_234], [0.1, 0.42]]) for (const t of niceTicks(a, b)) { expect(t).toBeGreaterThanOrEqual(a - 1e-9); expect(t).toBeLessThanOrEqual(b + 1e-6) }
  })
  it('writes short rupees', () => expect([0, 850, 2_500, 25_000, 220_000, -4_000].map(shortRupees)).toEqual(['₹0', '₹850', '₹2.5K', '₹25K', '₹2.2L', '−₹4K']))
  it('draws a smooth line that stays between its points', () => {
    const pts: [number, number][] = [[0, 0], [10, 0], [20, 50], [30, 50], [40, 10]]
    const n = smooth(pts).match(/-?[\d.]+/g)!.map(Number), ys = n.filter((_, i) => i % 2 === 1)
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0); expect(Math.max(...ys)).toBeLessThanOrEqual(50)
    expect(smooth([[0, 1], [5, 2]])).toBe('M0.0 1.0L5.0 2.0')
  })
})
