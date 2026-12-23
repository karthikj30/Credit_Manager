/**
 * npm run bench: is the planner better than simple rules, and how close is it to perfect?
 * The three questions are independent, so each runs in its own process at the same time.
 */
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chanceOf, drawFormulas, forecast, type Formulas } from '../src/engine/formulas.ts'
import { findRoutes, makeContext, rankPath, replay, type Route } from '../src/engine/planner.ts'
import { RULES, runRule } from '../src/engine/strategies.ts'
import { exhaustive } from './exhaustive.ts'
import { randomProfile } from './random.ts'

const today = new Date(2026, 11, 23)
const free = { blocked: [], caps: {} }
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const formulas = drawFormulas()
const PEOPLE = 200

function againstRules() {
  const rows = new Map<string, { score: number[]; mid: number[]; hit: number[]; interest: number[] }>()
  const put = (name: string, r: Route, target: number, months: number) => {
    const row = rows.get(name) ?? { score: [], mid: [], hit: [], interest: [] }
    rows.set(name, row)
    row.score.push(r.months.at(-1)!.forecast.mean)
    row.mid.push(r.months[1].forecast.mean)
    const hit = r.months.findIndex((m) => chanceOf(formulas, m.forecast, target) >= 0.7)
    row.hit.push(hit < 0 ? months + 1 : hit + 1)
    row.interest.push(r.interest)
  }
  const times: number[] = []
  let tight = 0
  const gains: number[] = []
  for (let i = 0; i < PEOPLE; i++) {
    const p = randomProfile(i)
    const ctx = makeContext(p, free, formulas, today)
    const t = performance.now()
    const [fast, cheap, light] = findRoutes(ctx)
    times.push(performance.now() - t)
    put('CreditManager: fastest', fast, p.target, p.months)
    put('CreditManager: cheapest', cheap, p.target, p.months)
    put('CreditManager: fewest steps', light, p.target, p.months)
    let bestRule = -Infinity
    for (const rule of RULES) {
      const r = runRule(ctx, rule.id, fast)
      put(`Rule: ${rule.name}`, r, p.target, p.months)
      bestRule = Math.max(bestRule, r.months[1].forecast.mean)
    }
    gains.push(fast.months[1].forecast.mean - bestRule)
    if (gains.at(-1)! > 0.5) tight++
  }
  console.log(`${PEOPLE} random borrowers`)
  console.log('strategy'.padEnd(46), 'score@2mo', 'final', 'months to target*', 'interest')
  for (const [name, r] of rows) console.log(name.padEnd(46), mean(r.mid).toFixed(1).padStart(8), mean(r.score).toFixed(1).padStart(6), mean(r.hit).toFixed(2).padStart(12), Math.round(mean(r.interest)).toString().padStart(14))
  console.log('* first month with a 70% chance; "never" counts as deadline + 1')
  console.log(`After 2 months, fastest beats the best rule for ${tight}/${PEOPLE} people; average gap ${mean(gains).toFixed(1)}, largest ${Math.max(...gains).toFixed(0)}`)
  times.sort((a, b) => a - b)
  console.log(`Planning time: median ${times[PEOPLE / 2].toFixed(0)} ms, slowest 5% over ${times[Math.floor(PEOPLE * 0.95)].toFixed(0)} ms`)
}

function againstBruteForce() {
  let exact = 0
  let paths = 0
  const gaps: number[] = []
  const N = 25
  for (let i = 0; i < N; i++) {
    const ctx = makeContext(randomProfile(1000 + i, 2, 2), free, formulas, today)
    const [fast] = findRoutes(ctx)
    const mine = rankPath(ctx, 'fast', fast.months.map((m) => m.decision))
    const full = exhaustive(ctx)
    paths += full.paths
    gaps.push(full.best - mine)
    if (full.best - mine < 0.01) exact++
  }
  console.log(`Against brute force (2 cards, 2 months, ${paths} paths tried): identical in ${exact}/${N}, worst gap ${Math.max(...gaps).toFixed(2)} rank points`)
}

/** Does planning for many formulas beat trusting one? Plan with one formula, judge with all. */
function againstOneFormula() {
  const low: number[] = []
  for (let i = 0; i < 40; i++) {
    const p = randomProfile(i)
    const all = makeContext(p, free, formulas, today)
    const many = findRoutes(all)[0]
    for (const seed of [11, 12, 13]) {
      const one: Formulas = drawFormulas(1, seed)
      const plan = findRoutes(makeContext(p, free, one, today))[0]
      const judged = replay(all, 'fast', plan.months.map((m) => m.decision))
      const at = (r: Route) => mean(r.months.map((m) => forecast(formulas, m.facts, all.anchor).low))
      low.push(at(many) - at(judged))
    }
  }
  low.sort((a, b) => a - b)
  console.log(`Planning for all formulas vs trusting one: pessimistic (10th percentile) score is ${mean(low).toFixed(1)} points higher on average, up to ${low.at(-1)!.toFixed(0)}; worse in ${low.filter((x) => x < -0.5).length}/${low.length}`)
}

const parts: Record<string, () => void> = { rules: againstRules, exact: againstBruteForce, formulas: againstOneFormula }
const part = process.argv[2]
if (part) parts[part]()
else for (const name of Object.keys(parts)) {
  let text = ''
  const child = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), name])
  child.stdout.on('data', (d) => { text += d })
  child.stderr.pipe(process.stderr)
  child.on('close', (code) => { console.log(text); if (code) process.exitCode = code })
}
