import { buildCalendar, minimumDue, safeToSpend, type Calendar } from './cashflow.ts'
import { anchorTo, averageUseCurve, fit, fixedPart, forecast, sample, usePart, type Anchor, type Facts, type Forecast, type Formulas } from './formulas.ts'
import { bestSplits, nextBalance, pourLeftover } from './split.ts'
import { FD_LIMIT, tasksFor } from './tasks.ts'
import type { Limits, Profile, RouteId, Task } from './types.ts'

const NOT_DONE = 99
/** The search uses a representative handful of formulas; results are shown for all of them. */
const SEARCH_FORMULAS = 48

/** Where the user stands at the start of a plan month. A node in the search graph. */
export interface State {
  month: number
  cash: number
  balances: number[]
  /** Plan month in which each task was done. */
  doneIn: number[]
  interest: number
  fees: number
  /** Payments and tasks so far. The "fewest steps" route keeps this low. */
  steps: number
}

/** What the user does in one month. An edge in the search graph. */
export interface Decision { extra: number[]; tasks: number[] }

export interface PlanMonth {
  index: number
  calendar: Calendar
  opening: State
  minimums: number[]
  decision: Decision
  /** Safe-to-spend by day, before any optional payment. */
  safe: Float64Array
  closing: State
  facts: Facts
  forecast: Forecast
}

export interface Route {
  id: RouteId
  months: PlanMonth[]
  interest: number
  fees: number
  steps: number
}

export interface Context {
  profile: Profile
  limits: Limits
  tasks: Task[]
  calendars: Calendar[]
  formulas: Formulas
  anchor: Anchor
}

export const startState = (p: Profile, tasks: Task[]): State =>
  ({ month: 0, cash: p.cash, balances: p.cards.map((c) => c.balance), doneIn: tasks.map(() => NOT_DONE), interest: 0, fees: 0, steps: 0 })

export function makeContext(profile: Profile, limits: Limits, formulas: Formulas, today: Date): Context {
  const tasks = tasksFor(profile, limits.blocked)
  const ctx: Context = {
    profile, limits, tasks, formulas,
    calendars: Array.from({ length: profile.months }, (_, m) => buildCalendar(profile, today, m)),
    anchor: { score: profile.score, raw: new Float64Array() },
  }
  ctx.anchor = anchorTo(formulas, factsOf(ctx, startState(profile, tasks)), profile.score)
  return ctx
}

/** Turns a state into the facts a bureau would see. */
export function factsOf(ctx: Context, s: State): Facts {
  const { profile: p, tasks } = ctx
  const visible = (kind: Task['kind'], ref: string) => {
    const i = tasks.findIndex((t) => t.kind === kind && t.ref === ref)
    return i >= 0 && s.doneIn[i] + tasks[i].lag < s.month
  }
  let clearedAt = -1
  let overdue = false
  for (const a of [...p.cards, ...p.loans]) {
    if (a.overdue <= 0) continue
    const i = tasks.findIndex((t) => t.id === `arrears:${a.id}`)
    if (i < 0 || s.doneIn[i] >= s.month) overdue = true
    else clearedAt = Math.max(clearedAt, s.doneIn[i])
  }
  const fixed = (kind: 'late' | 'inquiry' | 'account') => p.errors.filter((e) => e.kind === kind && visible('dispute', e.id)).length
  const fd = visible('fdcard', 'new')
  const fdAt = fd ? s.doneIn[tasks.findIndex((t) => t.kind === 'fdcard')] : 0

  const limit = p.cards.reduce((sum, c) => sum + c.limit, 0) + (fd ? FD_LIMIT : 0)
  const inquiries = [...p.inquiries].sort((a, b) => a - b).slice(fixed('inquiry')).map((m) => m + s.month)
  const cardUse = p.cards.map((c, i) => (c.limit > 0 ? s.balances[i] / c.limit : 1))
  if (fd) { inquiries.push(s.month - fdAt - 1); cardUse.push(0.05) }
  const accounts = p.cards.length + p.loans.length
  return {
    overdue,
    lateCount: p.lateCount - fixed('late'),
    monthsSinceLate: clearedAt >= 0 ? s.month - clearedAt - 1 : p.monthsSinceLate + s.month,
    onTime: p.onTime + (overdue ? 0 : accounts * s.month) + (fd ? s.month - fdAt : 0),
    cardUse,
    totalUse: limit > 0 ? s.balances.reduce((a, b) => a + b, 0) / limit : 0,
    oldestMonths: p.oldestMonths + s.month,
    inquiries,
    // Paying the shortfall turns "Settled" into "Closed", but the history does not vanish entirely.
    marks: p.settled.reduce((n, x) => n + (visible('settled', x.id) ? 0.3 : 1), 0) +
      p.errors.filter((e) => e.kind === 'account').length - fixed('account'),
  }
}

/** Minimums, safe-to-spend curve and budget for the month that starts in this state. */
export function monthView(ctx: Context, s: State) {
  const calendar = ctx.calendars[s.month]
  const minimums = s.balances.map(minimumDue)
  // Later bills are not known yet, so reserve as if nothing extra were paid now.
  const nextMinimums = ctx.profile.cards.map((c, i) => minimumDue(nextBalance(c, s.balances[i], minimums[i])))
  const safe = safeToSpend(calendar, s.cash, minimums, nextMinimums, ctx.profile.buffer)
  const budget = Math.max(0, safe[calendar.length - 1])
  return { calendar, minimums, safe, budget }
}

/** Follow one edge: apply a month of decisions. The planner, baselines and tests all use this. */
export function advance(ctx: Context, s: State, minimums: number[], d: Decision): State {
  const { profile: p, tasks } = ctx
  const cal = ctx.calendars[s.month]
  let cash = s.cash + cal.net[cal.length - 1]
  let interest = s.interest
  let fees = s.fees
  let steps = s.steps
  const arrearsPaid = new Map<string, number>()
  const doneIn = [...s.doneIn]
  for (const t of d.tasks) {
    doneIn[t] = s.month
    cash -= tasks[t].cost
    if (tasks[t].kind === 'arrears') arrearsPaid.set(tasks[t].ref, tasks[t].cost)
    if (tasks[t].kind === 'settled') fees += tasks[t].cost
    steps++
  }
  const balances = p.cards.map((c, i) => {
    const dues = cal.dues[i].filter((day) => day < cal.length).length
    const paid = minimums[i] * dues + (arrearsPaid.get(c.id) ?? 0) + d.extra[i]
    cash -= minimums[i] * dues + d.extra[i]
    interest += c.rate * Math.max(0, s.balances[i] - paid)
    // Clearing the bill and prepaying new spending happen on different days, so they are two steps.
    const owed = s.balances[i] - paid + d.extra[i]
    if (d.extra[i] > 0) steps += owed > 0 && d.extra[i] > owed ? 2 : 1
    return nextBalance(c, s.balances[i], paid)
  })
  return { month: s.month + 1, cash, balances, doneIn, interest, fees, steps }
}

/**
 * Which one-off tasks could be done this month? Late payments always come first, and while
 * any remain we suggest nothing optional. Tasks are in prerequisite order, so one pass
 * in that order is enough to respect every dependency.
 */
export function taskChoices(ctx: Context, s: State, budget: number): { tasks: number[]; cost: number; onlyArrears: boolean }[] {
  const { tasks } = ctx
  const open = tasks.map((_, i) => i).filter((i) => s.doneIn[i] === NOT_DONE)
  const free = open.filter((i) => tasks[i].cost === 0)
  let cost = 0
  const must: number[] = []
  const arrears = open.filter((i) => tasks[i].kind === 'arrears').sort((a, b) => tasks[a].cost - tasks[b].cost)
  for (const i of arrears) if (cost + tasks[i].cost <= budget) { must.push(i); cost += tasks[i].cost }
  const base = { tasks: [...must, ...free], cost, onlyArrears: must.length < arrears.length }
  if (base.onlyArrears) return [base]

  let sets = [base]
  for (const i of open) {
    if (tasks[i].cost === 0 || tasks[i].kind === 'arrears') continue
    sets = sets.concat(sets.filter((x) => x.cost + tasks[i].cost <= budget)
      .map((x) => ({ tasks: [...x.tasks, i], cost: x.cost + tasks[i].cost, onlyArrears: false })))
  }
  return sets
}

interface Node { state: State; from: Node | null; decision: Decision | null; safeScore: number; scoreSum: number; hit: number }

/** How good is a node for each route? Higher is better. */
const RANK: Record<RouteId | 'wealth', (n: Node, target: number) => number> = {
  // Reach the target as early as possible, then keep climbing.
  fast: (n) => (NOT_DONE - n.hit) * 1000 + n.safeScore + (0.2 * n.scoreSum) / Math.max(1, n.state.month),
  // Lose the least money to interest and fees. Score only breaks ties.
  cheap: (n) => -(n.state.interest + n.state.fees) + n.safeScore * 0.5,
  // Reach the target with few things to do. Interest counts too, or "do nothing" would win.
  light: (n, target) => Math.min(n.safeScore, target) - 3 * n.state.steps - (n.state.interest + n.state.fees) / 100 + 0.05 * n.safeScore,
  // Not a route. Keeps promising low-debt states alive that do not look best yet.
  wealth: (n) => n.state.cash - n.state.balances.reduce((a, b) => a + b, 0) - n.state.interest * 0.1,
}

/**
 * The search. Months are layers, states are nodes, decisions are edges, and we look for the best
 * path from today to the deadline. Trying every path explodes, so after each layer we
 *   1. merge near-identical states (hash map), and
 *   2. keep only the leaders on each ranking (beam search).
 * One pass finds all three routes. `width` trades speed for thoroughness.
 */
export function findRoutes(ctx: Context, width = 40): Route[] {
  const { profile: p, limits, tasks } = ctx
  const { formulas: f, anchor } = sample(ctx.formulas, ctx.anchor, SEARCH_FORMULAS)
  const curve = averageUseCurve(f)
  let layer: Node[] = [{ state: startState(p, tasks), from: null, decision: null, safeScore: p.score, scoreSum: 0, hit: NOT_DONE }]

  for (let m = 0; m < p.months; m++) {
    const merged = new Map<string, Node>()
    for (const node of layer) {
      const s = node.state
      const { minimums, budget } = monthView(ctx, s)
      for (const choice of taskChoices(ctx, s, budget)) {
        // Card balances fall when arrears are paid, so extras apply to what is left.
        const left = p.cards.map((c, i) => s.balances[i] - (choice.tasks.some((t) => tasks[t].id === `arrears:${c.id}`) ? c.overdue : 0))
        const mins = minimums.map((x, i) => Math.min(x, left[i]))
        const spare = choice.onlyArrears ? 0 : Math.min(budget - choice.cost, limits.caps[m] ?? Infinity)
        const extras: number[][] = []
        for (const split of bestSplits(p.cards, left, mins, spare, curve)) {
          extras.push(split.extra)
          const full = pourLeftover(p.cards, left, mins, split.extra, spare - split.cost)
          if (full.some((x, i) => x !== split.extra[i])) extras.push(full)
        }
        let fixed: Float64Array | null = null
        for (const extra of extras) {
          const decision = { extra, tasks: choice.tasks }
          const state = advance(ctx, s, minimums, decision)
          const facts = factsOf(ctx, state)
          // Only card use differs between splits, so the rest is worked out once.
          if (!fixed) { fixed = new Float64Array(f.size); for (let i = 0; i < f.size; i++) fixed[i] = fixedPart(f, i, facts) }
          let sum = 0
          let squares = 0
          for (let i = 0; i < f.size; i++) {
            const score = fit(f, i, 300 + 600 * (fixed[i] + usePart(f, i, facts.cardUse, facts.totalUse)), anchor)
            sum += score
            squares += score * score
          }
          const mean = sum / f.size
          // Plan for a bit worse than average, so a plan that only works under some formulas loses.
          const safeScore = mean - 0.5 * Math.sqrt(Math.max(0, squares / f.size - mean * mean))
          const next: Node = {
            state, from: node, decision, safeScore, scoreSum: node.scoreSum + safeScore,
            hit: node.hit < NOT_DONE ? node.hit : safeScore >= p.target ? m : NOT_DONE,
          }
          const key = `${state.doneIn}|${state.steps}|${state.balances.map((b) => Math.round(b / 500))}|${Math.round(state.cash / 500)}`
          const twin = merged.get(key)
          if (!twin || RANK.fast(next, p.target) > RANK.fast(twin, p.target)) merged.set(key, next)
        }
      }
    }
    const all = [...merged.values()]
    if (all.length > width * 4) {
      const keep = new Set<Node>()
      for (const rank of Object.values(RANK)) {
        const scored = all.map((n) => [rank(n, p.target), n] as const).sort((a, b) => b[0] - a[0])
        for (let i = 0; i < width; i++) keep.add(scored[i][1])
      }
      layer = [...keep]
    } else layer = all
  }

  return (['fast', 'cheap', 'light'] as const).map((id) => {
    let best = layer[0]
    for (const n of layer) if (RANK[id](n, p.target) > RANK[id](best, p.target)) best = n
    const decisions: Decision[] = []
    for (let n: Node | null = best; n?.decision; n = n.from) decisions.unshift(n.decision)
    return replay(ctx, id, decisions)
  })
}

/** Rank of a finished path under the same formulas the search uses. For benchmarks and tests. */
export function rankPath(ctx: Context, id: RouteId, decisions: Decision[]): number {
  const small = sample(ctx.formulas, ctx.anchor, SEARCH_FORMULAS)
  let state = startState(ctx.profile, ctx.tasks)
  let node: Node = { state, from: null, decision: null, safeScore: 0, scoreSum: 0, hit: NOT_DONE }
  decisions.forEach((d, m) => {
    state = advance(ctx, state, monthView(ctx, state).minimums, d)
    const { each, mean } = forecast(small.formulas, factsOf(ctx, state), small.anchor)
    const safeScore = mean - 0.5 * Math.sqrt(each.reduce((sum, x) => sum + (x - mean) ** 2, 0) / each.length)
    node = { state, from: node, decision: d, safeScore, scoreSum: node.scoreSum + safeScore, hit: node.hit < NOT_DONE ? node.hit : safeScore >= ctx.profile.target ? m : NOT_DONE }
  })
  return RANK[id](node, ctx.profile.target)
}

/** Rebuild a route month by month with the full set of formulas. */
export function replay(ctx: Context, id: RouteId, decisions: Decision[]): Route {
  let s = startState(ctx.profile, ctx.tasks)
  const months = decisions.map((decision, index) => {
    const { calendar, minimums, safe } = monthView(ctx, s)
    const closing = advance(ctx, s, minimums, decision)
    const facts = factsOf(ctx, closing)
    const month: PlanMonth = { index, calendar, opening: s, minimums, decision, safe, closing, facts, forecast: forecast(ctx.formulas, facts, ctx.anchor) }
    s = closing
    return month
  })
  return { id, months, interest: s.interest, fees: s.fees, steps: s.steps }
}
