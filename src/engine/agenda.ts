import { addDays, dayDiff, fallsOn } from './dates.ts'
import type { PlannedRoute } from './plan.ts'
import type { Step } from './schedule.ts'
import type { Profile } from './types.ts'

export type EventKind = 'in' | 'bill' | 'step' | 'seen'
/** What a payment is for, to add up where the money goes. */
export type Part = 'home' | 'emi' | 'minimum' | 'extra'
export interface AgendaEvent { kind: EventKind; name: string; amount: number; part?: Part; step?: Step }
export interface AgendaDay { date: Date; /** In the bank at the end of the day. */ cash: number; events: AgendaEvent[] }

/** Lenders report balances as of these days. */
export const isSnapshot = (d: Date) => [9, 16, 23].includes(d.getDate()) || addDays(d, 1).getDate() === 1

/** Every day of the plan with what happens on it, in one pass. */
export function agenda(p: Profile, { route, steps, cash }: PlannedRoute): AgendaDay[] {
  const byDay = new Map<string, Step[]>()
  for (const s of steps) { const k = `${s.month}:${s.day}`; byDay.set(k, [...(byDay.get(k) ?? []), s]) }
  return route.months.flatMap((m) => cash[m.index].map((left, d) => {
    const date = addDays(m.calendar.start, d)
    const events: AgendaEvent[] = []
    const add = (kind: EventKind, name: string, amount: number, part?: Part, step?: Step) => events.push({ kind, name, amount, part, step })
    if (p.salary > 0 && fallsOn(date, p.salaryDay)) add('in', 'Salary', p.salary)
    for (const b of p.bills) if (b.amount > 0 && fallsOn(date, b.day)) add('bill', b.name, b.amount, 'home')
    for (const l of p.loans) if (m.index < l.monthsLeft && fallsOn(date, l.dueDay)) add('bill', `${l.name} EMI`, l.emi, 'emi')
    p.cards.forEach((c, i) => { if (m.minimums[i] >= 1 && m.calendar.dues[i].includes(d)) add('bill', `${c.name} minimum`, m.minimums[i], 'minimum') })
    for (const s of byDay.get(`${m.index}:${d}`) ?? []) add('step', s.name, s.amount, 'extra', s)
    if (isSnapshot(date)) add('seen', 'Lenders send your balance to the bureaus', 0)
    return { date, cash: left, events }
  }))
}

export interface MonthPage { year: number; month: number; /** Empty cells before the 1st, Monday first. */ lead: number; days: (AgendaDay | null)[] }

/** The same days laid out as calendar months. Days outside the plan are null. */
export function pages(days: AgendaDay[]): MonthPage[] {
  const first = days[0].date
  const out: MonthPage[] = []
  for (let y = first.getFullYear(), m = first.getMonth(); new Date(y, m, 1) <= days[days.length - 1].date; m === 11 ? (y++, m = 0) : m++) {
    const count = new Date(y, m + 1, 0).getDate()
    out.push({ year: y, month: m, lead: (new Date(y, m, 1).getDay() + 6) % 7, days: Array.from({ length: count }, (_, d) => days[dayDiff(first, new Date(y, m, d + 1))] ?? null) })
  }
  return out
}

const PARTS = [{ id: 'home', name: 'Rent and bills' }, { id: 'emi', name: 'EMIs' }, { id: 'minimum', name: 'Card minimums' }, { id: 'extra', name: 'Extra from your plan' }, { id: 'living', name: 'Everyday spending' }] as const

/** Where the money of the first month goes. `place` keeps every part in its own colour, whatever else is there. */
export function spending(p: Profile, current: PlannedRoute) {
  const all = agenda(p, current), first = all[0].date
  const events = all.filter((d) => d.date < new Date(first.getFullYear(), first.getMonth() + 1, first.getDate())).flatMap((d) => d.events)
  return PARTS.map((x, place) => ({ ...x, place, value: x.id === 'living' ? p.living : events.reduce((a, e) => a + (e.part === x.id ? e.amount : 0), 0) })).filter((r) => r.value >= 1)
}
