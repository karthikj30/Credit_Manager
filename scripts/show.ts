/** Prints the plan for each sample person: node --experimental-strip-types scripts/show.ts */
import { drawFormulas, chanceOf } from '../src/engine/formulas.ts'
import { findRoutes, makeContext } from '../src/engine/planner.ts'
import { SAMPLES } from '../src/engine/samples.ts'
import { cashCurve, schedule } from '../src/engine/schedule.ts'
import { RULES, runRule } from '../src/engine/strategies.ts'

const day = (d: Date) => d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
const today = new Date(2026, 11, 23)
for (const { name, profile } of SAMPLES) {
  const ctx = makeContext(profile, { blocked: [], caps: {} }, drawFormulas(), today)
  const t0 = performance.now()
  const routes = findRoutes(ctx)
  console.log(`\n=== ${name}: ${profile.score} -> ${profile.target} (${Math.round(performance.now() - t0)} ms)`)
  for (const r of routes) {
    console.log(`\n[${r.id}] interest ${Math.round(r.interest)} fees ${r.fees} steps ${r.steps}`)
    for (const m of r.months) console.log(`  m${m.index + 1} ${Math.round(m.forecast.low)}-${Math.round(m.forecast.mean)}-${Math.round(m.forecast.high)} chance ${chanceOf(ctx.formulas, m.forecast, profile.target).toFixed(2)} use ${m.facts.cardUse.map((u) => Math.round(u * 100))} cash ${Math.round(m.closing.cash)} minCash ${Math.round(Math.min(...cashCurve(ctx, m, schedule(ctx, r))))}`)
  }
  for (const s of schedule(ctx, routes[0])) console.log(`  ${day(s.date)} ${s.kind}${s.timing ? ':' + s.timing : ''} ${s.name} Rs ${Math.round(s.amount)} -> snapshot ${day(s.snapshot)}, bureau ${day(s.atBureau)}, +${s.points.toFixed(1)}`)
  for (const rule of RULES) {
    const r = runRule(ctx, rule.id, routes[0])
    const f = r.months.at(-1)!.forecast
    console.log(`  rule ${rule.id}: ${Math.round(f.low)}-${Math.round(f.mean)}-${Math.round(f.high)} interest ${Math.round(r.interest)} | by month ${r.months.map((m) => Math.round(m.forecast.mean))}`)
  }
}
