import { firstSafeDay } from './cashflow.ts'
import { addDays, reporting } from './dates.ts'
import { forecast } from './formulas.ts'
import { advance, factsOf, type Context, type PlanMonth, type Route } from './planner.ts'
import type { Task } from './types.ts'

export interface Step {
  id: string
  month: number
  /** Day within the plan month. */
  day: number
  date: Date
  kind: Task['kind'] | 'pay'
  /** 'early' means paying this month's spending before the bill arrives. */
  timing?: 'bill' | 'early'
  name: string
  ref: string
  amount: number
  /** Reference date whose file first carries this change. */
  snapshot: Date
  atBureau: Date
  /** Average points lost if this one step is skipped. */
  points: number
  /** For cards: share of the limit used at month end, with this step. */
  useAfter?: number
}

const NEVER = 99

function pointsForTask(ctx: Context, route: Route, t: number): number {
  const end = route.months[route.months.length - 1].closing
  const without = { ...end, doneIn: end.doneIn.map((m, i) => (i === t ? NEVER : m)) }
  return forecast(ctx.formulas, factsOf(ctx, end), ctx.anchor).mean - forecast(ctx.formulas, factsOf(ctx, without), ctx.anchor).mean
}

function pointsForPayment(ctx: Context, m: PlanMonth, card: number): number {
  const extra = m.decision.extra.map((x, i) => (i === card ? 0 : x))
  const without = advance(ctx, m.opening, m.minimums, { ...m.decision, extra })
  return m.forecast.mean - forecast(ctx.formulas, factsOf(ctx, without), ctx.anchor).mean
}

/**
 * Gives every action a date. Each goes on the first day when it AND everything placed
 * before it can be paid without touching the cushion. safe[] only ever rises, so
 * that day is found by binary search.
 */
export function schedule(ctx: Context, route: Route): Step[] {
  const { profile: p, tasks } = ctx
  const steps: Step[] = []
  for (const m of route.months) {
    const { length, start } = m.calendar
    let committed = 0
    const add = (s: Omit<Step, 'month' | 'day' | 'date' | 'snapshot' | 'atBureau'>, earliest = 0) => {
      committed += s.amount
      // The planner's budget guarantees the last day works; rounding is the only reason to fall back to it.
      const found = firstSafeDay(m.safe, length, committed - 0.01)
      const day = Math.max(earliest, found < 0 ? length - 1 : found)
      const date = addDays(start, day)
      const report = reporting(s.kind === 'dispute' ? addDays(date, 30) : date)
      steps.push({ ...s, month: m.index, day, date, ...report })
    }

    const rank = { dispute: 0, arrears: 1, settled: 3, fdcard: 4 }
    const mine = [...m.decision.tasks].sort((a, b) => rank[tasks[a].kind] - rank[tasks[b].kind] || tasks[a].cost - tasks[b].cost)
    const addTask = (t: number) => add({ id: tasks[t].id, kind: tasks[t].kind, name: tasks[t].name, ref: tasks[t].ref, amount: tasks[t].cost, points: pointsForTask(ctx, route, t) })
    mine.filter((t) => rank[tasks[t].kind] < 2).forEach(addTask)

    const early: (() => void)[] = []
    const payments = p.cards.map((c, i) => ({ c, i, extra: m.decision.extra[i], points: m.decision.extra[i] > 0 ? pointsForPayment(ctx, m, i) : 0 }))
      .filter((x) => x.extra > 0)
      .sort((a, b) => b.points / b.extra - a.points / a.extra || b.c.rate - a.c.rate)
    for (const { c, i, extra, points } of payments) {
      const arrears = m.decision.tasks.some((t) => tasks[t].id === `arrears:${c.id}`) ? c.overdue : 0
      const owed = Math.max(0, m.opening.balances[i] - arrears - m.minimums[i])
      const onBill = Math.min(extra, owed)
      const ahead = extra - onBill
      const base = { kind: 'pay' as const, name: c.name, ref: c.id, useAfter: m.closing.balances[i] / Math.max(1, c.limit) }
      if (onBill > 0) add({ ...base, id: `pay:${c.id}:${m.index}`, timing: 'bill', amount: onBill, points: (points * onBill) / extra })
      // You cannot prepay spending that has not happened yet, so this part waits until month end.
      if (ahead > 0) early.push(() => add({ ...base, id: `early:${c.id}:${m.index}`, timing: 'early', amount: ahead, points: (points * ahead) / extra }, length - 1))
    }
    mine.filter((t) => rank[tasks[t].kind] > 2).forEach(addTask)
    early.forEach((f) => f())
  }
  return steps.sort((a, b) => a.month - b.month || a.day - b.day)
}

/** The day everything done in a plan month, even on its last day, is visible at the bureau. */
export const visibleOn = ({ calendar: c }: PlanMonth) => reporting(addDays(c.start, c.length - 1)).atBureau

/** Bank balance at the end of each day of a plan month if the plan is followed. */
export function cashCurve(ctx: Context, m: PlanMonth, steps: Step[]): number[] {
  const { calendar: cal } = m
  const out: number[] = []
  let paid = 0
  for (let d = 0; d < cal.length; d++) {
    ctx.profile.cards.forEach((_, i) => { if (cal.dues[i].includes(d)) paid += m.minimums[i] })
    for (const s of steps) if (s.month === m.index && s.day === d) paid += s.amount
    out.push(m.opening.cash + cal.net[d] - paid)
  }
  return out
}
