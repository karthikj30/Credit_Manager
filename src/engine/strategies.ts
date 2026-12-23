import { advance, monthView, replay, startState, type Context, type Decision, type Route } from './planner.ts'
import type { Card } from './types.ts'

/** Common rules of thumb, to check the planner is actually worth having. */
export const RULES = [
  { id: 'minimum', name: 'Pay only the minimums' },
  { id: 'even', name: 'Split by balance, as most people do' },
  { id: 'small', name: 'Smallest balance first' },
  { id: 'rate', name: 'Highest interest first' },
] as const
export type RuleId = (typeof RULES)[number]['id']

function splitBy(rule: RuleId, cards: Card[], owed: number[], money: number): number[] {
  const out = cards.map(() => 0)
  if (rule === 'minimum') return out
  if (rule === 'even') {
    const total = owed.reduce((a, b) => a + b, 0)
    return owed.map((x) => (total ? Math.min(x, (money * x) / total) : 0))
  }
  const order = cards.map((_, i) => i).sort((a, b) => (rule === 'rate' ? cards[b].rate - cards[a].rate : owed[a] - owed[b]))
  for (const i of order) { out[i] = Math.min(owed[i], money); money -= out[i] }
  return out
}

/**
 * Same income, same bills, same one-off fixes as `like`. Only the rule for splitting
 * the spare money differs, so any gap in the result comes from the split.
 */
export function runRule(ctx: Context, rule: RuleId, like: Route): Route {
  let s = startState(ctx.profile, ctx.tasks)
  const waiting: number[] = []
  const decisions = like.months.map((m): Decision => {
    const { minimums, budget } = monthView(ctx, s)
    waiting.push(...m.decision.tasks)
    let money = budget
    const tasks: number[] = []
    for (const t of [...waiting]) if (ctx.tasks[t].cost <= money) {
      tasks.push(t)
      money -= ctx.tasks[t].cost
      waiting.splice(waiting.indexOf(t), 1)
    }
    money = Math.min(money, ctx.limits.caps[m.index] ?? Infinity)
    const owed = ctx.profile.cards.map((c, i) => {
      const arrears = tasks.some((t) => ctx.tasks[t].id === `arrears:${c.id}`) ? c.overdue : 0
      return Math.max(0, s.balances[i] - minimums[i] - arrears)
    })
    const late = waiting.some((t) => ctx.tasks[t].kind === 'arrears')
    const decision = { tasks, extra: splitBy(rule, ctx.profile.cards, owed, late ? 0 : money) }
    s = advance(ctx, s, minimums, decision)
    return decision
  })
  return replay(ctx, like.id, decisions)
}
