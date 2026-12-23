/** `npm run bench:shock`: how often plans survive surprise bills, before and after the cushion the app suggests. */
import { drawFormulas } from '../src/engine/formulas.ts'
import { makePlan } from '../src/engine/plan.ts'
import { shockTest } from '../src/engine/shock.ts'
import { SAMPLES } from '../tests/people.ts'

const formulas = drawFormulas()
const rows = SAMPLES.flatMap((s) => {
  const plan = makePlan({ profile: s.profile, limits: { blocked: [], caps: {} }, formulas, today: new Date(2026, 11, 23) })
  return [1, 2, 4].map((perYear) => {
    const r = shockTest(s.profile, plan.routes[0], { perYear, size: Math.round((s.profile.salary * 0.15) / 1000) * 1000, lateSalary: 0 })
    return { person: s.name, surprises: perYear, 'every step, no matter what': r.rigid, 'pausing extras': r.safe, 'cushion for 90%': r.cushion, 'extras still paid': +r.paidThen.toFixed(2) }
  })
})
console.table(rows)
