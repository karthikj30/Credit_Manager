import { addDays, addMonths, dayDiff, fallsOn } from './dates.ts'
import type { Profile } from './types.ts'

/** Smallest payment that keeps a card in good standing. Indian issuers commonly ask for about 5%. */
export const minimumDue = (balance: number) => Math.min(balance, Math.max(200, Math.ceil(balance * 0.05)))

/** Money in and out on each day of a plan month, before any card payment. */
export interface Calendar {
  start: Date
  /** Days that belong to this plan month. Later days are a look-ahead to the end of the plan. */
  length: number
  /** net[d] = running total of money in minus money out up to and including day d. */
  net: Float64Array
  /** For each card, the days its minimum falls due. */
  dues: number[][]
}

/**
 * A plan month runs from today's date to the same date next month, so it always
 * contains every salary day and bill day exactly once.
 * We also look ahead to a month past the deadline: money that is free today may be
 * needed for rent before the next salary, or in a later month when income falls short.
 */
export function buildCalendar(p: Profile, today: Date, month: number): Calendar {
  const start = addMonths(today, month)
  const length = dayDiff(start, addMonths(today, month + 1))
  const starts = [0]
  for (let m = month + 1; m <= p.months + 1; m++) starts.push(dayDiff(start, addMonths(today, m)))
  const total = starts[starts.length - 1]
  const net = new Float64Array(total)
  const dues: number[][] = p.cards.map(() => [])
  let sum = 0
  let planMonth = month
  for (let d = 0; d < total; d++) {
    const date = addDays(start, d)
    if (d === starts[planMonth - month + 1]) planMonth++
    if (fallsOn(date, p.salaryDay)) sum += p.salary
    for (const b of p.bills) if (fallsOn(date, b.day)) sum -= b.amount
    for (const l of p.loans) if (planMonth < l.monthsLeft && fallsOn(date, l.dueDay)) sum -= l.emi
    p.cards.forEach((c, i) => { if (fallsOn(date, c.dueDay)) dues[i].push(d) })
    sum -= (p.living * 12) / 365
    net[d] = sum
  }
  return { start, length, net, dues }
}

/**
 * safe[d] = the most you can spend on day d without dipping below your cushion
 * on ANY later day. That is a suffix minimum, so one backwards pass is enough: O(days).
 * safe[] never decreases, which is what lets the scheduler binary-search it.
 */
export function safeToSpend(cal: Calendar, openingCash: number, minimums: number[], nextMinimums: number[], buffer: number): Float64Array {
  const n = cal.net.length
  const cash = new Float64Array(n)
  const drop = new Float64Array(n)
  cal.dues.forEach((days, i) => { for (const d of days) drop[d] += (d < cal.length ? minimums : nextMinimums)[i] })
  let paid = 0
  for (let d = 0; d < n; d++) {
    paid += drop[d]
    cash[d] = openingCash + cal.net[d] - paid
  }
  let low = Infinity
  for (let d = n - 1; d >= 0; d--) {
    low = Math.min(low, cash[d])
    cash[d] = low - buffer
  }
  return cash
}

/** First day on which `amount` can safely be spent, or -1. Binary search: O(log days). */
export function firstSafeDay(safe: Float64Array, length: number, amount: number): number {
  let lo = 0
  let hi = length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (safe[mid] >= amount) hi = mid
    else lo = mid + 1
  }
  return lo < length ? lo : -1
}
