import type { Context, PlanMonth } from './planner.ts'
import { FD_LIMIT } from './tasks.ts'
import type { Limits, Profile } from './types.ts'

/** The profile one month later, for someone who followed `month`. */
export function rollForward(ctx: Context, month: PlanMonth, realScore: number): Profile {
  const { profile: p, tasks } = ctx
  const { closing, facts } = month
  const did = (id: string) => { const i = tasks.findIndex((t) => t.id === id); return i >= 0 && closing.doneIn[i] <= month.index }
  // A dispute filed at an earlier check-in has had its 30 days by now.
  const corrected = p.errors.filter((e) => e.filed && did(`dispute:${e.id}`))
  const inquiries = [...p.inquiries].sort((a, b) => a - b)
    .slice(corrected.filter((e) => e.kind === 'inquiry').length).map((m) => m + 1)
  const next: Profile = {
    ...p,
    score: realScore,
    months: Math.max(2, p.months - 1),
    cash: Math.round(closing.cash),
    cards: p.cards.map((c, i) => ({ ...c, balance: Math.round(closing.balances[i]), overdue: did(`arrears:${c.id}`) ? 0 : c.overdue })),
    loans: p.loans.map((l) => ({ ...l, monthsLeft: l.monthsLeft - 1, overdue: did(`arrears:${l.id}`) ? 0 : l.overdue })).filter((l) => l.monthsLeft > 0 || l.overdue > 0),
    settled: p.settled.filter((s) => !(s.paid && did(`settled:${s.id}`))).map((s) => (did(`settled:${s.id}`) ? { ...s, paid: true } : s)),
    errors: p.errors.filter((e) => !corrected.includes(e)).map((e) => (did(`dispute:${e.id}`) ? { ...e, filed: true } : e)),
    inquiries,
    lateCount: facts.lateCount,
    monthsSinceLate: facts.monthsSinceLate,
    oldestMonths: facts.oldestMonths,
    onTime: facts.onTime,
  }
  if (did('fdcard:new')) {
    next.cards.push({ id: 'fd', name: 'FD-backed card', limit: FD_LIMIT, balance: Math.round(FD_LIMIT * 0.05), spend: 500, rate: 0.035, dueDay: 5, overdue: 0 })
    next.inquiries.push(0)
  }
  return next
}

/** Monthly caps are numbered from the start of the plan, so they shift with it. */
export const shiftCaps = (limits: Limits): Limits => ({
  ...limits,
  caps: Object.fromEntries(Object.entries(limits.caps).filter(([m]) => +m > 0).map(([m, v]) => [+m - 1, v])),
})

const between = (x: number, lo: number, hi: number) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : lo)
const MAX = 1e8

/** Makes hand-typed details safe to plan with. */
export function clean(p: Profile): Profile {
  const money = (x: number) => between(x, 0, MAX)
  const day = (x: number) => Math.round(between(x, 1, 31))
  return {
    ...p,
    score: Math.round(between(p.score, 300, 900)), target: Math.round(between(p.target, 300, 900)),
    months: Math.round(between(p.months, 2, 12)),
    cash: money(p.cash), buffer: money(p.buffer), salary: money(p.salary), salaryDay: day(p.salaryDay), living: money(p.living),
    bills: p.bills.map((b) => ({ ...b, amount: money(b.amount), day: day(b.day) })),
    cards: p.cards.map((c) => {
      const balance = money(c.balance)
      return { ...c, limit: between(c.limit, 1000, MAX), balance, spend: money(c.spend), rate: between(c.rate, 0, 0.1), dueDay: day(c.dueDay), overdue: Math.min(balance, money(c.overdue)) }
    }),
    loans: p.loans.map((l) => ({ ...l, emi: money(l.emi), dueDay: day(l.dueDay), monthsLeft: Math.round(between(l.monthsLeft, 0, 480)), overdue: money(l.overdue) })),
    settled: p.settled.map((s) => ({ ...s, shortfall: money(s.shortfall) })),
    inquiries: p.inquiries.map((m) => between(m, 0, 60)),
    lateCount: Math.round(between(p.lateCount, 0, 24)), monthsSinceLate: between(p.monthsSinceLate, 0, 120),
    oldestMonths: between(p.oldestMonths, 0, 720), onTime: between(p.onTime, 0, 2000),
  }
}
