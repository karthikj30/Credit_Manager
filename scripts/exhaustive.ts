import { averageUseCurve, sample } from '../src/engine/formulas.ts'
import { advance, monthView, rankPath, startState, taskChoices, type Context, type Decision, type State } from '../src/engine/planner.ts'
import { options, overLimitGuard, pourLeftover } from '../src/engine/split.ts'

/** Tries every combination of choices. Only feasible for a few cards and months. */
export function exhaustive(ctx: Context): { best: number; paths: number } {
  const { profile: p, tasks } = ctx
  const curve = averageUseCurve(sample(ctx.formulas, ctx.anchor, 48).formulas)
  let best = -Infinity
  let paths = 0
  const walk = (s: State, sofar: Decision[]) => {
    if (s.month === p.months) { paths++; best = Math.max(best, rankPath(ctx, 'fast', sofar)); return }
    const { minimums, budget } = monthView(ctx, s)
    for (const choice of taskChoices(ctx, s, budget)) {
      const left = p.cards.map((c, i) => s.balances[i] - (choice.tasks.some((t) => tasks[t].id === `arrears:${c.id}`) ? c.overdue : 0))
      const mins = minimums.map((x, i) => Math.min(x, left[i]))
      const spare = choice.onlyArrears ? 0 : budget - choice.cost
      let guards = p.cards.map((c, i) => overLimitGuard(c, left[i], mins[i]))
      if (guards.reduce((a, b) => a + b, 0) > spare) guards = guards.map(() => 0)
      let combos: number[][] = [[]]
      p.cards.forEach((c, i) => {
        combos = combos.flatMap((x) => options(c, left[i], mins[i], curve, guards[i]).map((o) => [...x, o.cost]))
      })
      const seen = new Set<string>()
      for (const extra of combos) {
        const cost = extra.reduce((a, b) => a + b, 0)
        if (cost > spare) continue
        for (const e of [extra, pourLeftover(p.cards, left, mins, extra, spare - cost)]) {
          if (seen.has(String(e))) continue
          seen.add(String(e))
          const d = { extra: e, tasks: choice.tasks }
          walk(advance(ctx, s, minimums, d), [...sofar, d])
        }
      }
    }
  }
  walk(startState(p, tasks), [])
  return { best, paths }
}
