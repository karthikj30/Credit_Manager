import type { Formulas } from './formulas.ts'
import { addDays } from './dates.ts'
import { findRoutes, makeContext, type Context, type Route } from './planner.ts'
import { cashCurve, schedule, type Step } from './schedule.ts'
import { RULES, runRule } from './strategies.ts'
import type { Limits, Profile } from './types.ts'

export interface PlanInput { profile: Profile; limits: Limits; formulas: Formulas; today: Date }
export interface PlannedRoute { route: Route; steps: Step[]; cash: number[][] }
export interface Plan {
  ctx: Context
  routes: PlannedRoute[]
  rules: { id: string; name: string; route: Route }[]
  /** First day the bank balance goes below zero, and how bad it gets. */
  shortfall: Shortfall | null
}
export interface Shortfall { on: Date; amount: number }

/** Can this person cover their bills at all, even with nothing optional left to cut? */
export function findShortfall({ route, cash }: Pick<PlannedRoute, 'route' | 'cash'>): Shortfall | null {
  let found: Shortfall | null = null
  route.months.forEach((m, i) => cash[i].forEach((c, d) => {
    if (c < -1) found = { on: found?.on ?? addDays(m.calendar.start, d), amount: Math.max(found?.amount ?? 0, -c) }
  }))
  return found
}

/** Everything the screen needs, in one call. */
export function makePlan({ profile, limits, formulas, today }: PlanInput): Plan {
  const ctx = makeContext(profile, limits, formulas, today)
  const routes = findRoutes(ctx).map((route) => {
    const steps = schedule(ctx, route)
    return { route, steps, cash: route.months.map((m) => cashCurve(ctx, m, steps)) }
  })
  return {
    ctx, routes, shortfall: findShortfall(routes[0]),
    rules: RULES.map((r) => ({ id: r.id, name: r.name, route: runRule(ctx, r.id, routes[0].route) })),
  }
}
