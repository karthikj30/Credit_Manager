import { describe, expect, it } from 'vitest'
import { agenda, pages } from '../src/engine/agenda'
import { ladder, type Loan } from '../src/engine/banks'
import { dayDiff } from '../src/engine/dates'
import { drawFormulas } from '../src/engine/formulas'
import { makePlan } from '../src/engine/plan'
import { visibleOn } from '../src/engine/schedule'
import { shockTest } from '../src/engine/shock'
import { emi } from '../src/engine/whatif'
import { applyWhen, owedAfter, rungAt } from '../src/engine/when'
import { SAMPLES } from './people'

const formulas = drawFormulas()
const today = new Date(2026, 11, 23)
const plans = SAMPLES.map((s) => makePlan({ profile: s.profile, limits: { blocked: [], caps: {} }, formulas, today }))
const home: Loan = { kind: 'home', salaried: true, amount: 3_500_000, months: 240 }

describe('calendar', () => {
  it('has every day once, and ends each day with the planner’s own balance', () => {
    for (const plan of plans) for (const r of plan.routes) {
      const days = agenda(plan.ctx.profile, r)
      days.forEach((d, i) => expect(dayDiff(days[0].date, d.date)).toBe(i))
      expect(days.map((d) => d.cash)).toEqual(r.route.months.flatMap((m) => [...r.cash[m.index]]))
      const laid = pages(days)
      expect(laid.flatMap((p) => p.days).filter(Boolean)).toEqual(days)
      for (const p of laid) expect(new Date(p.year, p.month, 1 - p.lead).getDay()).toBe(1)
    }
  })
  it('shows every step of the plan', () => {
    for (const plan of plans) for (const r of plan.routes) expect(agenda(plan.ctx.profile, r).flatMap((d) => d.events).filter((e) => e.kind === 'step')).toHaveLength(r.steps.length)
  })
})

describe('shock test', () => {
  const run = (i: number, shocks = { perYear: 2, size: 14_000, lateSalary: 0 }, buffer?: number) => shockTest(buffer === undefined ? plans[i].ctx.profile : { ...plans[i].ctx.profile, buffer }, plans[i].routes[0], shocks)
  it('is certain when nothing goes wrong, because the plan itself never misses a bill', () => {
    for (const i of plans.keys()) { const r = run(i, { perYear: 0, size: 0, lateSalary: 0 }); expect(r.safe).toBe(1); expect(r.rigid).toBe(1) }
  })
  it('never gets less safe as the cushion grows, and pausing extras never hurts', () => {
    for (const i of plans.keys()) for (const lateSalary of [0, 0.1]) {
      const r = run(i, { perYear: 4, size: 12_000, lateSalary })
      for (let k = 1; k < r.curve.length; k++) expect(r.curve[k].safe).toBeGreaterThanOrEqual(r.curve[k - 1].safe)
      expect(r.safe).toBeGreaterThanOrEqual(r.rigid); expect(r.best).toBeGreaterThanOrEqual(r.safe)
    }
  })
  it('finds the smallest cushion that is enough, checked against trying them', () => {
    const r = run(0)
    expect(r.cushion).not.toBeNull()
    expect(run(0, undefined, r.cushion!).safe).toBeGreaterThanOrEqual(0.9)
    for (let c = 0; c < r.cushion!; c += 2_500) expect(run(0, undefined, c).safe, String(c)).toBeLessThan(0.9)
    expect(run(0, undefined, r.cushion! - 500).safe).toBeLessThan(0.9)
  })
  it('gives the same answer every time', () => { expect(run(1)).toEqual(run(1)) })
})

describe('apply now, or wait', () => {
  const plan = plans[0], rungs = ladder(home)
  const later = plan.routes[0].route.months.map((m) => ({ wait: dayDiff(today, visibleOn(m)) / 30.4, forecast: m.forecast }))
  const costs = { amount: home.amount, months: home.months, waiting: 24_000, moving: 20_000 }
  it('finds the rung a score stands on', () => {
    for (let s = 300; s <= 900; s++) expect(rungAt(rungs, s)).toBe(rungs.findLast((r) => r.from <= s)?.rate ?? null)
  })
  it('knows what is owed after some instalments, checked month by month', () => {
    const pay = emi(1_000_000, 120, 9)
    let owed = 1_000_000
    for (let m = 1; m <= 120; m++) { owed = owed * (1 + 9 / 1200) - pay; expect(owedAfter(1_000_000, 120, 9, m)).toBeCloseTo(Math.max(0, owed), 2) }
  })
  it('adds up waiting the slow way too', () => {
    const last = later.at(-1)!
    const got = applyWhen(668, later, formulas, rungs, costs).find((c) => c.kind === 'wait' && c.at === last.wait)!
    let total = 0
    last.forecast.each.forEach((s, i) => { total += formulas.belief[i] * (emi(costs.amount, costs.months, rungs.findLast((r) => r.from <= s)?.rate ?? rungs[0].rate) * costs.months + last.wait * costs.waiting) })
    expect(got.total).toBeCloseTo(total, 2)
  })
  it('puts the cheapest first, and changes its mind when costs change', () => {
    const all = applyWhen(668, later, formulas, rungs, costs)
    for (let i = 1; i < all.length; i++) expect(all[i].total).toBeGreaterThanOrEqual(all[i - 1].total)
    expect(all[0].kind).toBe('move')
    expect(applyWhen(668, later, formulas, rungs, { ...costs, waiting: 0 })[0].kind).toBe('wait')
    expect(applyWhen(668, later, formulas, rungs, { ...costs, waiting: 9e6, moving: 9e9 })[0].kind).toBe('now')
    for (const c of applyWhen(668, later, formulas, rungs, { ...costs, moving: 9e9 }).filter((x) => x.kind === 'move')) expect(c.gain).toBeCloseTo(0, 3)
  })
  it('stays silent where no bank publishes a rate', () => { expect(applyWhen(500, later, formulas, rungs.filter((r) => r.from >= 600), costs)).toEqual([]) })
})
