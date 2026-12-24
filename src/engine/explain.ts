import { addDays, dayDiff, POSTING_DAYS, reporting } from './dates.ts'
import { FACTORS, forecast, type Facts } from './formulas.ts'
import type { PlannedRoute } from './plan.ts'
import type { Context, Route } from './planner.ts'
import { schedule, type Step } from './schedule.ts'
import { factsNow } from './whatif.ts'

/** Which facts belong to which factor, in the order of FACTORS. */
const GROUPS: (keyof Facts)[][] = [['overdue', 'lateCount', 'monthsSinceLate', 'onTime'], ['cardUse', 'totalUse'], ['oldestMonths'], ['inquiries'], ['marks']]

export interface Share { name: string; points: number }

/**
 * Splits the points a route gains over the five factors with Shapley values: a factor's share is what it adds on
 * average over every order in which the five could change. The shares always add up to the whole gain.
 */
export function whereFrom(ctx: Context, route: Route): Share[] {
  const from = factsNow(ctx), to = route.months[route.months.length - 1].facts, n = GROUPS.length
  // One bit per factor: is it already at its end-of-plan value?
  const worth = Array.from({ length: 1 << n }, (_, set) => {
    const x: Facts = { ...from }
    GROUPS.forEach((keys, k) => { if (set >> k & 1) for (const key of keys) (x[key] as unknown) = to[key] })
    return forecast(ctx.formulas, x, ctx.anchor).mean
  })
  const fact = [1, 1, 2, 6, 24, 120]
  const size = (set: number) => { let c = 0; for (let s = set; s; s &= s - 1) c++; return c }
  return FACTORS.map((name, k) => {
    let points = 0
    for (let set = 0; set < 1 << n; set++) if (!(set >> k & 1)) points += (fact[size(set)] * fact[n - size(set) - 1] / fact[n]) * (worth[set | 1 << k] - worth[set])
    return { name, points }
  })
}

export interface Look { date: Date; /** Share of all card limits the bureau will see used. */ use: number; /** The same if only minimums were paid. */ lazy: number }

/** Share of all limits in use at the end of every day of the plan. */
function useByDay(ctx: Context, route: Route, steps: Step[]): { start: Date; use: number[] } {
  const { cards } = ctx.profile
  const limit = Math.max(1, cards.reduce((a, c) => a + c.limit, 0))
  const use: number[] = []
  for (const m of route.months) {
    const { length, dues } = m.calendar
    const day = Array<number>(length).fill(0)
    cards.forEach((c, i) => {
      const paid = Array<number>(length).fill(0)
      for (const d of dues[i]) if (d < length) paid[d] += m.minimums[i]
      for (const s of steps) if (s.month === m.index && s.ref === c.id && (s.kind === 'pay' || s.kind === 'arrears')) paid[s.day] += s.amount
      const total = paid.reduce((a, b) => a + b, 0)
      // What is left over at month end is the interest, and it joins the balance on the last day.
      const interest = m.closing.balances[i] - (m.opening.balances[i] - total + c.spend)
      let out = 0
      for (let d = 0; d < length; d++) {
        out += paid[d]
        day[d] += Math.max(0, m.opening.balances[i] - out + (c.spend * (d + 1)) / length + (d === length - 1 ? interest : 0))
      }
    })
    use.push(...day.map((x) => x / limit))
  }
  return { start: route.months[0].calendar.start, use }
}

/** What every bureau snapshot in the plan will see. A payment needs two days to post before it counts. */
export function bureauLooks(ctx: Context, current: PlannedRoute, lazy: Route): Look[] {
  if (!ctx.profile.cards.length) return []
  const mine = useByDay(ctx, current.route, current.steps), other = useByDay(ctx, lazy, schedule(ctx, lazy))
  const looks: Look[] = []
  for (let d = 0; d < mine.use.length;) {
    const { snapshot } = reporting(addDays(mine.start, d))
    const last = dayDiff(mine.start, snapshot) - POSTING_DAYS
    if (last >= mine.use.length) break
    looks.push({ date: snapshot, use: mine.use[last], lazy: other.use[last] })
    d = last + 1
  }
  return looks
}
