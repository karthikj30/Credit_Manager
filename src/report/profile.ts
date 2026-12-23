import type { Card, Loan, Profile } from '../engine/types.ts'
import type { Case } from './audit.ts'
import { matchAccounts } from './match.ts'
import { isCard, isLate, monthsApart, type Account, type Report } from './types.ts'

/** What a credit report cannot know. */
export interface Money { cash: number; salary: number; salaryDay: number; living: number; rent: number }

const PAID_ELSEWHERE = new Set(['split-closed', 'closed-owing', 'open-paid', 'not-mine', 'only-here'])
const LATE = new Set(['split-late', 'late-nothing-due', 'late-after-close', 'jump', 'before-open', 'due-not-late'])

/** Turns the reports, minus everything the person says is wrong, into the planner's input. */
export function toProfile(reports: Report[], cases: Case[], sent: Set<string>, money: Money): Profile {
  const wrong = cases.flatMap((c) => c.findings)
  const main = [...reports].sort((a, b) => (a.date < b.date ? 1 : -1))[0]
  // Accounts missing from the main report still have to be paid.
  const accounts: { a: Account; r: Report }[] = main.accounts.map((a) => ({ a, r: main }))
  for (const r of reports) if (r !== main) for (const a of matchAccounts(accounts.map((x) => x.a), r.accounts).onlyB) accounts.push({ a, r })
  const off = new Set(wrong.filter((f) => PAID_ELSEWHERE.has(f.kind)).map((f) => `${f.reportId}|${f.accountId}`))
  const notDue = new Set(wrong.filter((f) => f.kind === 'due-not-late').map((f) => `${f.reportId}|${f.accountId}`))
  const real = accounts.filter(({ a, r }) => !a.notMine && !off.has(`${r.id}|${a.id}`))
  const open = real.filter(({ a }) => !a.closed && (a.balance ?? 0) > 0 && !/settle|written/i.test(a.status ?? ''))
  const due = ({ a, r }: { a: Account; r: Report }) => (notDue.has(`${r.id}|${a.id}`) ? 0 : a.overdue ?? 0)

  const cards = real.filter(({ a }) => isCard(a) && !a.closed && !/settle|written/i.test(a.status ?? '')).map((x, i): Card => {
    const balance = x.a.balance ?? 0
    return { id: `c${i}`, name: x.a.lender.match(/card/i) ? x.a.lender : `${x.a.lender} card`, limit: x.a.limit ?? Math.max(x.a.sanctioned ?? 0, balance), balance, spend: 0, rate: 0.035, dueDay: 15, overdue: Math.min(balance, due(x)) }
  })
  const loans = open.filter(({ a }) => !isCard(a)).map((x, i): Loan => {
    const emi = x.a.emi ?? Math.round((x.a.sanctioned ?? x.a.balance!) * 0.03)
    return { id: `l${i}`, name: `${x.a.lender} ${x.a.type.toLowerCase()}`, emi, dueDay: 5, monthsLeft: Math.max(1, Math.ceil(x.a.balance! / Math.max(1, emi))), overdue: due(x) }
  })
  const wrongStatus = new Set(wrong.filter((f) => ['split-status', 'settled', 'written-off'].includes(f.kind)).map((f) => `${f.reportId}|${f.accountId}`))
  const settled = real.filter(({ a, r }) => /settle|written/i.test(a.status ?? '') && !wrongStatus.has(`${r.id}|${a.id}`))
    .map(({ a }, i) => ({ id: `s${i}`, name: `${a.lender} ${a.type.toLowerCase()} (${a.status})`, shortfall: a.balance ?? 0 })).filter((s) => s.shortfall > 0)

  // One entry per complaint. A stale date or missing limit does not cost points by itself.
  const HARMLESS = new Set(['stale', 'missing', 'no-limit', 'split-limit', 'date-order', 'birth'])
  const errors = cases.flatMap((c): Profile['errors'] => {
    const bad = c.findings.filter((f) => f.reportId === main.id && !HARMLESS.has(f.kind))
    if (!bad.length) return []
    const kind = bad[0].kind === 'enquiry' ? 'inquiry' : bad.every((f) => LATE.has(f.kind)) ? 'late' : 'account'
    return [{ id: `e${c.id}`, name: bad[0].title, kind, filed: sent.has(c.id) }]
  })
  const marks = main.accounts.flatMap((a) => a.history)
  // Late marks in dispute count once per account, and go away when the dispute is won.
  const disputed = new Set(cases.filter((c) => c.findings.some((f) => LATE.has(f.kind) || PAID_ELSEWHERE.has(f.kind))).map((c) => c.id))
  const recent = (a: Account) => a.history.filter((m) => isLate(m.code) && monthsApart(m.month, main.date) < 24)
  const late = main.accounts.filter((a) => !a.notMine && !disputed.has(`${main.id}|${a.id}`)).flatMap(recent)
  const inDispute = errors.filter((e) => e.kind === 'late').length
  const since = [...late, ...main.accounts.filter((a) => errors.some((e) => e.kind === 'late' && e.id === `e${main.id}|${a.id}`)).flatMap(recent)]
  const opened = main.accounts.filter((a) => !a.notMine).map((a) => a.opened).filter((x): x is string => !!x).sort()[0]
  const score = main.score ?? 650
  return {
    score, target: Math.min(900, Math.max(750, Math.ceil((score + 20) / 10) * 10)), months: 6,
    cash: money.cash, buffer: Math.min(10_000, Math.round(money.cash / 4 / 500) * 500), salary: money.salary, salaryDay: money.salaryDay, living: money.living,
    bills: money.rent ? [{ id: 'rent', name: 'Rent', amount: money.rent, day: 5 }] : [], cards, loans, settled,
    errors,
    inquiries: main.enquiries.filter((e) => e.date).map((e) => Math.max(0, monthsApart(e.date!, main.date))).filter((m) => m < 24),
    lateCount: late.length + inDispute, monthsSinceLate: since.length ? Math.max(0, Math.min(...since.map((m) => monthsApart(m.month, main.date)))) : 24,
    oldestMonths: opened ? monthsApart(opened, main.date) : 0, onTime: marks.filter((m) => /^(000|STD)$/.test(m.code)).length,
  }
}
