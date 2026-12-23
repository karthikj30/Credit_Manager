import { chanceOf, forecast, type Facts, type Forecast } from './formulas.ts'
import type { Context, Route } from './planner.ts'

/**
 * Will the score still be good enough on the day it is needed?
 *
 * Research on "durable recourse" makes one point products miss: advice that only just clears a cut-off is
 * fragile, because something small happens before the person applies. So we put small, ordinary slips on top
 * of the plan and see how much room above the target is needed for the target to hold.
 */
export const SLIPS = [
  { id: 'apply', name: 'You apply for one more card or loan' },
  { id: 'busy', name: 'A big month puts every card 20% of its limit higher' },
  { id: 'both', name: 'Both in the same month' },
  { id: 'miss', name: 'You miss one payment' },
] as const
export type SlipId = (typeof SLIPS)[number]['id']

/** How much of each card's limit an unusually big month adds. */
const BIG_MONTH = 0.2

export function slip(x: Facts, id: SlipId): Facts {
  if (id === 'apply') return { ...x, inquiries: [...x.inquiries, 0] }
  if (id === 'miss') return { ...x, overdue: true, lateCount: x.lateCount + 1, monthsSinceLate: 0 }
  if (id === 'both') return slip(slip(x, 'apply'), 'busy')
  // One total for all cards, so adding the same share to each adds that share to the total.
  return x.cardUse.length ? { ...x, cardUse: x.cardUse.map((u) => Math.max(u, Math.min(1, u + BIG_MONTH))), totalUse: Math.max(x.totalUse, Math.min(1, x.totalUse + BIG_MONTH)) } : x
}

export interface Durable {
  /** Chance of being at the target at each month end: if nothing goes wrong, and after both ordinary slips. */
  months: { clean: number; slipped: number }[]
  /** Average points each slip costs at the end of the plan. */
  drops: { id: SlipId; name: string; drop: number }[]
  /** Points to keep above the target so that both ordinary slips still leave it standing. */
  room: number
  /** The target with that room added. */
  aim: number
}

/** Smallest value that is at least as big as a `share` of the weighted values. */
export function weightedQuantile(values: ArrayLike<number>, weights: ArrayLike<number>, share: number): number {
  const order = Array.from({ length: values.length }, (_, i) => i).sort((a, b) => values[a] - values[b])
  let seen = 0
  for (const i of order) if ((seen += weights[i]) >= share - 1e-12) return values[i]
  return values[order[order.length - 1]]
}

export function durable(ctx: Context, route: Route, target: number, sure = 0.8): Durable {
  const f = ctx.formulas
  const after = (x: Facts, id: SlipId): Forecast => forecast(f, slip(x, id), ctx.anchor)
  const end = route.months[route.months.length - 1]
  const lost = SLIPS.map((s) => {
    const { each } = after(end.facts, s.id)
    return end.forecast.each.map((v, i) => v - each[i])
  })
  const room = Math.max(0, Math.ceil(weightedQuantile(lost[SLIPS.findIndex((s) => s.id === 'both')], f.belief, sure) - 1e-9))
  return {
    months: route.months.map((m) => ({ clean: chanceOf(f, m.forecast, target), slipped: chanceOf(f, after(m.facts, 'both'), target) })),
    drops: SLIPS.map((s, k) => ({ ...s, drop: lost[k].reduce((sum, v, i) => sum + v * f.belief[i], 0) })),
    room, aim: Math.min(900, target + room),
  }
}
