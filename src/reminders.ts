import { addDays, addMonths, dayDiff, fallsOn } from './engine/dates.ts'
import type { PlannedRoute } from './engine/plan.ts'
import type { Profile } from './engine/types.ts'
import { rupees } from './ui/format.ts'

export interface Reminder { id: string; on: Date; text: string; early?: number }

/** Card minimums and EMIs for every month of the plan. Missing one of these costs more than anything else can win. */
export function dues(p: Profile, route: PlannedRoute['route']): Reminder[] {
  return route.months.flatMap((m, at) => {
    const days = Array.from({ length: m.calendar.length }, (_, d) => addDays(m.calendar.start, d))
    const on = (day: number) => days.filter((d) => fallsOn(d, day))
    return [
      ...p.cards.flatMap((c, i) => (m.minimums[i] >= 1 ? on(c.dueDay).map((d) => ({ id: `due-${c.id}-${at}`, on: d, early: 3, text: `${c.name} bill due: pay at least ${rupees(m.minimums[i])}` })) : [])),
      ...p.loans.flatMap((l) => (l.monthsLeft > at ? on(l.dueDay).map((d) => ({ id: `due-${l.id}-${at}`, on: d, early: 3, text: `${l.name} EMI due: ${rupees(l.emi)}` })) : [])),
    ]
  })
}

export const BUREAUS = ['CIBIL', 'Experian', 'Equifax', 'CRIF High Mark']

/** Each bureau owes you one free full report a year, so taking them in turn gives a free check every 3 months. */
export const freeReports = (from: Date): Reminder[] =>
  BUREAUS.map((b, i) => ({ id: `report-${i}`, on: addMonths(from, i * 3), text: `Get your free ${b} report and open it in CreditManager` }))

/** Lenders now report several times a month, so a report over a month old no longer shows what you owe. */
export const isStale = (reportDate: string, today = new Date()) => dayDiff(new Date(`${reportDate}T00:00`), today) > 31
