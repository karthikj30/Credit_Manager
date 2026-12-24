import data from './future.json' with { type: 'json' }
import type { Profile } from './types.ts'

/** The facts on a credit file that age in a way we can work out exactly. */
export interface Credit {
  /** Applications by how many months ago they were made: [this month, last month, ...], 12 long. */
  asked: number[]
  /** Months since the first account was opened. */
  age: number
  /** Late on any payment in the last three years. */
  late: boolean
}
export interface Typical { low: number; mid: number; high: number }

export const FUTURE = data
const [A, B, C] = data.size
const { ages } = data
const cap = (n: number, size: number) => Math.min(n, size - 1)

export function toCredit(p: Profile): Credit {
  const asked = Array<number>(12).fill(0)
  for (const m of p.inquiries) if (m < 12) asked[Math.max(0, Math.floor(m))]++
  return { asked, age: p.oldestMonths, late: p.lateCount > 0 }
}

/** Applications 0-2, 3-5 and 6-11 months old. */
function windows(asked: number[]): [number, number, number] {
  const w: [number, number, number] = [0, 0, 0]
  asked.forEach((n, m) => { w[m < 3 ? 0 : m < 6 ? 1 : 2] += n })
  return w
}

function read(a: number, b: number, c: number, age: number, late: boolean): Typical {
  const base = ((((late ? 1 : 0) * A + cap(a, A)) * B + cap(b, B)) * C + cap(c, C)) * ages.length
  // Binary search for the last measured age at or below this one.
  let lo = 0, hi = ages.length - 1
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (ages[m] <= age) lo = m; else hi = m - 1 }
  const next = Math.min(lo + 1, ages.length - 1)
  const part = next > lo ? Math.max(0, age - ages[lo]) / (ages[next] - ages[lo]) : 0
  const at = (t: number[], scale: number) => (t[base + lo] + part * (t[base + next] - t[base + lo])) / scale
  return { low: at(data.low, 1), mid: at(data.mid, 10), high: at(data.high, 1) }
}

/** What real people with this file score: the middle one, and the range that holds 8 in 10 of them. */
export const typical = (f: Credit): Typical => read(...windows(f.asked), f.age, f.late)

/** How many real people were in the same group, or 0 when there were fewer than 20. */
export function peopleLike(f: Credit): number {
  const [a, b] = windows(f.asked)
  const band = data.bands.findLastIndex((x) => x <= f.age)
  return data.counts[(((f.late ? 1 : 0) * A + cap(a, A)) * B + cap(b, B)) * data.bands.length + Math.max(0, band)]
}

/** The same file `months` later, with new applications made in the given months from now. */
export function later(f: Credit, months: number, applied: number[] = []): Credit {
  const asked = Array.from({ length: 12 }, (_, m) => (m >= months ? f.asked[m - months] ?? 0 : 0))
  // An application in month t is on the file from the next month's reading on.
  for (const t of applied) if (t < months && months - t < 12) asked[months - t]++
  // A late payment never earns points back here. In the data, people late 2 to 3 years ago score lower than people
  // late last month, which says who is left in the data, not that being late recently helps.
  return { asked, age: f.age + months, late: f.late }
}

export interface Schedule {
  /** Months from now to apply for each smaller thing. */
  at: number[]
  /** Typical score when applying for each one. */
  scores: number[]
  /** Typical score when applying for the main loan. */
  main: number
}

export function scoreSchedule(f: Credit, at: number[], loanMonth: number): Schedule {
  return { at, scores: at.map((t) => typical(later(f, t, at)).mid), main: typical(later(f, loanMonth, at)).mid }
}

/** Points we let the main loan give up so the smaller applications go in stronger. */
export const GIVE = 1

/**
 * When to apply for `count` smaller things before a main loan in month `loanMonth`, at most one a month.
 * First keep the main loan within GIVE points of the best it could be, then make the weakest smaller application
 * as strong as possible, then finish as early as possible.
 *
 * Dynamic programming over (month, how many are done, which of the last 11 months had an application). The last part
 * is a 12-bit number: one shift ages every application at once. The "weakest as strong as possible" part is a binary
 * search: a higher bar only ever removes schedules, so the main loan's best score can only fall as the bar rises.
 */
export function planApplications(f: Credit, count: number, loanMonth: number): Schedule {
  const n = Math.max(0, Math.min(count, loanMonth))
  if (!n) return scoreSchedule(f, [], loanMonth)
  const FULL = (1 << 12) - 1
  const known = new Map<number, number>()
  const score = (month: number, mask: number) => {
    const key = month * (FULL + 1) + mask
    let s = known.get(key)
    if (s === undefined) {
      const { asked, age, late } = later(f, month)
      for (let i = 0; i < 12; i++) if (mask >> i & 1) asked[i]++
      known.set(key, s = typical({ asked, age, late }).mid)
    }
    return s
  }

  /** Best main-loan score when every smaller application must be made at `bar` or above. */
  const solve = (bar: number) => {
    const memo = new Map<number, number>()
    const best = (month: number, left: number, mask: number): number => {
      if (month === loanMonth) return left ? -Infinity : score(month, mask)
      if (left > loanMonth - month) return -Infinity
      const key = (month * (n + 1) + left) * (FULL + 1) + mask
      let v = memo.get(key)
      if (v === undefined) {
        v = best(month + 1, left, (mask << 1) & FULL)
        if (left && score(month, mask) >= bar) v = Math.max(v, best(month + 1, left - 1, ((mask | 1) << 1) & FULL))
        memo.set(key, v)
      }
      return v
    }
    return best
  }

  const need = solve(-Infinity)(0, n, 0) - GIVE
  // The bar only matters at scores an application could really have.
  const bars = [...new Set(known.values())].sort((a, b) => a - b)
  let lo = 0, hi = bars.length - 1
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (solve(bars[m])(0, n, 0) >= need) lo = m; else hi = m - 1 }

  const bar = bars[lo], best = solve(bar), at: number[] = []
  for (let month = 0, mask = 0; month < loanMonth; month++) {
    const left = n - at.length
    const now = left > 0 && score(month, mask) >= bar && best(month + 1, left - 1, ((mask | 1) << 1) & FULL) >= need
    if (now) at.push(month)
    mask = ((now ? mask | 1 : mask) << 1) & FULL
  }
  return scoreSchedule(f, at, loanMonth)
}

/**
 * The four groups one Indian bank sorted these borrowers into, and the lowest score of groups 3, 2 and 1.
 * In the data the cut-offs are exact, with one exception: some people at the top still went to group 3.
 */
export const groupOf = (score: number): 1 | 2 | 3 | 4 => (score >= data.groups.from[2] ? 1 : score >= data.groups.from[1] ? 2 : score >= data.groups.from[0] ? 3 : 4)
/** Points to the next group up, or 0 at the top. */
export const toNextGroup = (score: number) => { const next = data.groups.from.find((x) => x > score); return next === undefined ? 0 : next - score }

export interface Cell { months: number; asks: number; mid: number; /** Points against today. */ change: number; /** Real people in this group, 0 if fewer than 20. */ people: number }
/** Every mix of "apply this many times now" and "then wait this long", read from real people. */
export function futureMap(f: Credit, months: number[], asks: number[]): Cell[][] {
  const now = typical(f).mid
  return asks.map((k) => months.map((m) => {
    const then = later(f, m, Array<number>(k).fill(0)), { mid } = typical(then)
    return { months: m, asks: k, mid, change: mid - now, people: peopleLike(then) }
  }))
}
/** What people usually do, to compare with. */
export function habits(f: Credit, count: number, loanMonth: number): { name: string; schedule: Schedule }[] {
  const n = Math.min(count, loanMonth)
  const make = (at: (i: number) => number) => scoreSchedule(f, Array.from({ length: n }, (_, i) => at(i)), loanMonth)
  return [
    { name: 'One a month from today', schedule: make((i) => i) },
    { name: 'One every 3 months', schedule: make((i) => Math.min(i * 3, loanMonth - n + i)) },
    { name: 'All just before the main loan', schedule: make((i) => loanMonth - n + i) },
  ]
}
