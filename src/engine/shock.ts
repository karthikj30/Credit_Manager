import { addDays, fallsOn } from './dates.ts'
import { rng } from './formulas.ts'
import type { PlannedRoute } from './plan.ts'
import type { Profile } from './types.ts'

/** What can go wrong. The user sets these; they are assumptions, not data. */
export interface Shocks {
  /** Surprise bills in an average year. */
  perYear: number
  /** Usual size of one. Half are smaller, and a few are much bigger. */
  size: number
  /** Chance in any month that the salary comes 1 to 10 days late. */
  lateSalary: number
}

/** A plan as plain daily money: what moves no matter what, and what you can hold back. */
interface Flows { opening: number; fixed: Float64Array; optional: number[][]; salary: Float64Array; /** Money today that the known bills ahead will use up before income covers them. */ need: Float64Array }

function flowsOf(p: Profile, { route, steps, cash }: PlannedRoute): Flows {
  const line = cash.flat()
  const optional: number[][] = line.map(() => [])
  const starts: number[] = []
  let at = 0
  for (const m of cash) { starts.push(at); at += m.length }
  // Clearing a late bill is not optional. Everything else can wait a month.
  for (const s of steps) if (s.kind !== 'arrears' && s.amount > 0) optional[starts[s.month] + s.day].push(s.amount)
  const opening = route.months[0].opening.cash
  const from = route.months[0].calendar.start
  const fixed = Float64Array.from(line, (c, d) => c - (d ? line[d - 1] : opening) + optional[d].reduce((a, b) => a + b, 0))
  // The deepest dip still to come, in one backwards pass.
  const need = new Float64Array(fixed.length)
  for (let d = fixed.length - 2; d >= 0; d--) need[d] = Math.max(0, need[d + 1] - fixed[d + 1])
  return {
    opening, optional, fixed, need,
    salary: Float64Array.from(line, (_, d) => (fallsOn(addDays(from, d), p.salaryDay) ? p.salary : 0)),
  }
}

/**
 * Draws the futures once, as the change each makes to every day. Every cushion is then tried on the same futures,
 * so any difference between two cushions comes from the cushion and not from luck.
 */
export function drawFutures(f: Flows, s: Shocks, count: number, seed = 11): Float32Array[] {
  const r = rng(seed)
  const n = f.fixed.length
  return Array.from({ length: count }, () => {
    const hit = new Float32Array(n)
    for (let d = 0; d < n; d++) {
      if (r() < s.perYear / 365) hit[d] -= s.size * Math.exp(0.7 * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()))
      if (f.salary[d] > 0 && r() < s.lateSalary) {
        hit[d] -= f.salary[d]
        const later = d + 1 + Math.floor(r() * 10)
        if (later < n) hit[later] += f.salary[d]
      }
    }
    return hit
  })
}

/**
 * Lives through one future with a rule: pay extra only from money that the coming bills and the cushion do not need.
 * Paying min(amount, money to spare) keeps the day's cash non-decreasing in both cash and cushion, so a bigger cushion
 * can never cause a missed payment. That is what makes the binary search below valid.
 */
function live(f: Flows, hit: Float32Array, cushion: number, out?: Float64Array): { low: number; paid: number } {
  let c = f.opening, low = Infinity, paid = 0
  for (let d = 0; d < hit.length; d++) {
    c += f.fixed[d] + hit[d]
    for (const x of f.optional[d]) { const pay = Math.min(x, Math.max(0, c - f.need[d] - cushion)); c -= pay; paid += pay }
    if (c < low) low = c
    if (out) out[d] = c
  }
  return { low, paid }
}

export interface ShockTest {
  futures: number
  /** Share of futures with every bill, EMI and minimum covered, keeping the current cushion. */
  safe: number
  /** The same if you pay every step on its date whatever happens. */
  rigid: number
  /** Smallest cushion that reaches the goal, or null when no cushion can. */
  cushion: number | null
  /** The best any cushion can do. */
  best: number
  /** Share of the plan's extra payments that still gets made on average, now and with the bigger cushion. */
  paid: number
  paidThen: number
  /** Money in the bank by day: bad (1 in 10), middle and good futures. */
  fan: { low: number[]; mid: number[]; high: number[] }
  /** Safety at a spread of cushions, for the chart. */
  curve: { cushion: number; safe: number }[]
}

const STEP = 500

export function shockTest(p: Profile, route: PlannedRoute, s: Shocks, goal = 0.9, count = 1000): ShockTest {
  const f = flowsOf(p, route)
  const futures = drawFutures(f, s, count)
  const n = f.fixed.length
  const planned = f.optional.flat().reduce((a, b) => a + b, 0)
  const safeAt = (cushion: number) => futures.reduce((k, hit) => k + (live(f, hit, cushion).low >= -0.5 ? 1 : 0), 0) / count
  const paidAt = (cushion: number) => (planned ? futures.reduce((k, hit) => k + live(f, hit, cushion).paid, 0) / count / planned : 1)
  const best = safeAt(Infinity)

  // First cushion that reaches the goal. Everything above it does too, so halve the range each time.
  const top = Math.ceil(Math.max(p.buffer, f.opening + f.fixed.reduce((a, x) => a + Math.max(0, x), 0)) / STEP)
  let cushion: number | null = null
  if (best >= goal) {
    let lo = 0, hi = top
    while (lo < hi) { const mid = (lo + hi) >> 1; if (safeAt(mid * STEP) >= goal) hi = mid; else lo = mid + 1 }
    cushion = lo * STEP
  }

  const paths = futures.map((hit) => { const out = new Float64Array(n); live(f, hit, p.buffer, out); return out })
  const fan = { low: [] as number[], mid: [] as number[], high: [] as number[] }
  const day = new Float64Array(count)
  for (let d = 0; d < n; d++) {
    for (let i = 0; i < count; i++) day[i] = paths[i][d]
    day.sort()
    fan.low.push(day[Math.floor(count * 0.1)]); fan.mid.push(day[count >> 1]); fan.high.push(day[Math.floor(count * 0.9)])
  }
  const reach = Math.max(p.buffer * 2, (cushion ?? 0) * 1.5, 20_000)
  return {
    futures: count, safe: safeAt(p.buffer), rigid: safeAt(-Infinity), cushion, best, fan,
    paid: paidAt(p.buffer), paidThen: paidAt(cushion ?? p.buffer),
    curve: Array.from({ length: 13 }, (_, i) => { const c = Math.round((reach * i) / 12 / STEP) * STEP; return { cushion: c, safe: safeAt(c) } }),
  }
}
