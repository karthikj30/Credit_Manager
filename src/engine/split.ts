import { useValue } from './formulas.ts'
import type { Card } from './types.ts'

/** One way of spreading extra money over the cards. */
export interface Split {
  cost: number
  /** Extra payment per card, on top of the minimums. */
  extra: number[]
  /** How much the formulas like the resulting card balances, summed over cards. */
  value: number
  /** Interest avoided this month. */
  saved: number
}

const roundUp = (x: number) => Math.ceil(x / 100) * 100

/** Balance after a month: pay `paid`, spend as usual, and pay interest on whatever was carried. */
export const nextBalance = (c: Card, balance: number, paid: number) =>
  Math.max(0, balance + c.spend - paid + c.rate * Math.max(0, balance - paid))

/** Payment needed to end the month at `goal`. */
function paymentFor(c: Card, balance: number, goal: number): number {
  const noInterest = balance + c.spend - goal
  return noInterest >= balance ? noInterest : (balance * (1 + c.rate) + c.spend - goal) / (1 + c.rate)
}

/** Payment sizes worth considering for one card: reach 75/50/30/10/0% used, or clear the bill. */
export function options(c: Card, balance: number, minimum: number, curve: Float64Array, atLeast = 0): Split[] {
  const max = Math.max(0, balance + c.spend - minimum)
  const sizes = new Set([0, Math.max(0, balance - minimum), max])
  for (const share of [0.75, 0.5, 0.3, 0.1]) sizes.add(Math.min(max, Math.max(0, roundUp(paymentFor(c, balance, share * c.limit) - minimum))))
  sizes.add(Math.min(max, atLeast))
  return [...sizes].filter((x) => x >= Math.min(max, atLeast)).sort((a, b) => a - b).map((extra) => ({
    cost: extra,
    extra: [extra],
    value: useValue(curve, nextBalance(c, balance, minimum + extra), c),
    saved: c.rate * (Math.max(0, balance - minimum) - Math.max(0, balance - minimum - extra)),
  }))
}

/** Extra needed to keep the month's spending from pushing the card over its limit. */
export const overLimitGuard = (c: Card, balance: number, minimum: number) =>
  Math.max(0, roundUp(paymentFor(c, balance, c.limit) - minimum))

/** Drop every split that costs at least as much as another and is no better on value or interest. */
export function prune(splits: Split[]): Split[] {
  splits.sort((a, b) => a.cost - b.cost || b.value - a.value || b.saved - a.saved)
  const kept: Split[] = []
  for (const s of splits) if (!kept.some((k) => k.value >= s.value - 1e-9 && k.saved >= s.saved - 1e-9)) kept.push(s)
  return kept
}

/**
 * Which cards should the spare money go to? This is a multiple-choice knapsack: pick one
 * payment size per card within a budget. We solve it with the Nemhauser-Ullmann method:
 * add one card at a time and keep only the splits nobody beats (the Pareto front).
 * Checking every combination would take 7^cards steps; the front stays small.
 */
export function bestSplits(cards: Card[], balances: number[], minimums: number[], budget: number, curve: Float64Array, keep = 40): Split[] {
  let front: Split[] = [{ cost: 0, extra: [], value: 0, saved: 0 }]
  let guards = cards.map((c, i) => overLimitGuard(c, balances[i], minimums[i]))
  if (guards.reduce((a, b) => a + b, 0) > budget) guards = cards.map(() => 0)
  cards.forEach((c, i) => {
    const choices = options(c, balances[i], minimums[i], curve, guards[i])
    const next: Split[] = []
    for (const a of front) for (const b of choices) {
      if (a.cost + b.cost > budget) break
      next.push({ cost: a.cost + b.cost, extra: [...a.extra, b.cost], value: a.value + b.value, saved: a.saved + b.saved })
    }
    front = prune(next)
    // With many cards, thin the front evenly. This is the one place we give up exactness for speed.
    if (front.length > keep) front = Array.from({ length: keep }, (_, k) => front[Math.round((k * (front.length - 1)) / (keep - 1))])
  })
  return front
}

/** Put money a split left over on the card charging the most interest, then the next. */
export function pourLeftover(cards: Card[], balances: number[], minimums: number[], extra: number[], leftover: number): number[] {
  const out = [...extra]
  const byRate = cards.map((_, i) => i).sort((a, b) => cards[b].rate - cards[a].rate)
  for (const i of byRate) {
    const room = Math.max(0, balances[i] - minimums[i] - out[i])
    const add = Math.min(room, Math.floor(leftover / 100) * 100)
    out[i] += add
    leftover -= add
  }
  return out
}
