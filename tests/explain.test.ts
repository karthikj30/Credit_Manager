import { describe, expect, it } from 'vitest'
import { spending } from '../src/engine/agenda'
import { bureauLooks, whereFrom } from '../src/engine/explain'
import { drawFormulas, FACTORS, forecast } from '../src/engine/formulas'
import { FUTURE, futureMap, groupOf, toCredit, toNextGroup } from '../src/engine/future'
import { makePlan } from '../src/engine/plan'
import { factsNow } from '../src/engine/whatif'
import { firstName } from '../src/ui/account'
import { SAMPLES } from './people'

const formulas = drawFormulas()
const plans = SAMPLES.map((s) => makePlan({ profile: s.profile, limits: { blocked: [], caps: {} }, formulas, today: new Date(2026, 11, 24) }))

describe('where the points come from', () => {
  it('shares add up to the whole gain, for every person and route', () => {
    for (const { ctx, routes } of plans) for (const { route } of routes) {
      const shares = whereFrom(ctx, route)
      const gain = route.months.at(-1)!.forecast.mean - forecast(formulas, factsNow(ctx), ctx.anchor).mean
      expect(shares.map((s) => s.name)).toEqual([...FACTORS])
      expect(shares.reduce((a, s) => a + s.points, 0)).toBeCloseTo(gain, 6)
    }
  })
  it('gives nothing to a factor that did not change', () => {
    const { ctx, routes } = plans[0], months = routes[0].route.months
    const still = { ...routes[0].route, months: [{ ...months[0], facts: factsNow(ctx) }] }
    for (const s of whereFrom(ctx, still)) expect(s.points).toBeCloseTo(0, 9)
  })
})

describe('what the bureau sees', () => {
  it('uses the four reporting dates, in order, and never falls below zero', () => {
    for (const plan of plans) {
      const looks = bureauLooks(plan.ctx, plan.routes[0], plan.rules[0].route)
      expect(looks.length).toBe(plan.ctx.profile.cards.length ? looks.length : 0)
      looks.forEach((l, i) => {
        expect([9, 16, 23].includes(l.date.getDate()) || new Date(l.date.getFullYear(), l.date.getMonth(), l.date.getDate() + 1).getDate() === 1).toBe(true)
        if (i) expect(+l.date).toBeGreaterThan(+looks[i - 1].date)
        expect(l.use).toBeGreaterThanOrEqual(0); expect(l.lazy).toBeGreaterThanOrEqual(0)
      })
    }
  })
  it('ends lower than paying only minimums when the plan pays cards down', () => {
    const last = bureauLooks(plans[0].ctx, plans[0].routes[0], plans[0].rules[0].route).at(-1)!
    expect(last.use).toBeLessThan(last.lazy)
  })
})

describe('bank groups and the map of futures', () => {
  it('puts scores on the right side of each cut-off', () => {
    expect([658, 659, 668, 669, 700, 701].map(groupOf)).toEqual([4, 3, 3, 2, 2, 1])
    expect([668, 669, 701].map(toNextGroup)).toEqual([1, 32, 0])
    expect(FUTURE.groups.people.reduce((a, b) => a + b, 0)).toBe(51_336)
  })
  it('never rewards more applications, or less waiting', () => {
    const map = futureMap(toCredit(SAMPLES[0].profile), [1, 2, 3, 6, 12, 24], [0, 1, 2, 3, 4])
    map.forEach((row, i) => row.forEach((c, j) => {
      if (i) expect(c.mid).toBeLessThanOrEqual(map[i - 1][j].mid + 1e-9)
      if (j) expect(c.mid).toBeGreaterThanOrEqual(row[j - 1].mid - 1e-9)
    }))
  })
  it('shows an application fading in the real data', () => { const once = FUTURE.fade.gap.map((g) => g[0]); expect(once[0]).toBeGreaterThan(once[1]); expect(once[1]).toBeGreaterThan(once[2]) })
})

it('splits the month into parts that match the bills', () => {
  const p = SAMPLES[0].profile, parts = spending(p, plans[0].routes[0])
  expect(parts.find((x) => x.id === 'home')!.value).toBe(p.bills.reduce((a, b) => a + b.amount, 0))
})
it('tidies names', () => { expect(['KARTHIK', 'karthik j', 'McKay', '', 'asha_99'].map(firstName)).toEqual(['Karthik', 'Karthik', 'McKay', '', 'Asha']) })
