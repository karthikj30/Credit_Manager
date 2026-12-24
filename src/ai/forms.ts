import type { Profile } from '../engine/types.ts'
import { check, figures } from './numbers.ts'
import { hide } from './private.ts'
import { send, type Send } from './team.ts'

export interface Filled { profile: Profile; /** Label and value of everything read from the text. */ read: [string, string][]; /** What we had to assume. */ assumed: string[] }
const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`

/** Turns "salary 60k, HDFC card 45,000 of 1 lakh" into a plan. A number that is not in the text is thrown away. */
export async function fill(message: string, ask: Send = send): Promise<Filled | 'blocked' | 'nothing'> {
  const r = await ask('fill', { message: hide(message).slice(0, 2000) })
  return r.blocked ? 'blocked' : toPlan(r, message)
}

export function toPlan(r: Record<string, unknown>, message: string): Filled | 'nothing' {
  const said = figures(message).map((f) => f.value)
  const n = (v: unknown, top = 1e9) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= top && (v === 0 || said.some((x) => Math.abs(x - v) < 1e-6)) ? v : null)
  /** Counts such as "late twice" are often written as words. */
  const few = (v: unknown) => n(v, 24) ?? (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 3 ? v : null)
  const day = (v: unknown) => { const d = n(v, 31); return d && d >= 1 ? d : null }
  const list = (v: unknown) => (Array.isArray(v) ? (v as Record<string, unknown>[]).slice(0, 8) : [])
  const read: Filled['read'] = [], assumed: string[] = []
  const take = <T,>(label: string, v: T | null, show: (v: T) => string, otherwise: T, note?: string): T => { if (v !== null) { read.push([label, show(v)]); return v } if (note) assumed.push(note); return otherwise }
  const plain = (x: number) => `${x}`

  const s = n(r.score, 900)
  const score = take('Score', s !== null && s >= 300 ? s : null, plain, 700, 'a score of 700')
  const salary = take('Take-home pay', n(r.salary), rs, 0, 'no regular pay')
  const cash = take('In the bank', n(r.in_bank), rs, Math.round(salary * 0.2), `${rs(salary * 0.2)} in the bank`)
  const living = take('Everyday spending', n(r.living), rs, Math.round(salary * 0.2), `${rs(salary * 0.2)} a month for everyday spending`)
  const rent = take('Rent', n(r.rent), rs, 0, 'no rent')
  const cards = list(r.cards).flatMap((c, i) => {
    const balance = n(c.balance) ?? 0, limit = n(c.limit), name = String(c.name ?? '').slice(0, 40).trim() || `Card ${i + 1}`
    if (!balance && !limit) return []
    const full = /card/i.test(name) ? name : `${name} card`
    if (limit === null) assumed.push(`the ${full} is full, because you gave no limit`)
    const overdue = Math.min(balance, n(c.overdue) ?? 0), due = day(c.due_day)
    if (!due) assumed.push(`the ${full} bill is due on day 15`)
    read.push([full, `${rs(balance)} of ${rs(limit ?? balance)}${overdue ? `, ${rs(overdue)} late` : ''}`])
    return [{ id: `c${i}`, name: full, limit: limit ?? balance, balance, spend: n(c.monthly_spend) ?? 0, rate: 0.035, dueDay: due ?? 15, overdue }]
  })
  if (cards.length) assumed.push('card interest of 3.5% a month')
  const loans = list(r.loans).flatMap((l, i) => {
    const emi = n(l.emi)
    if (!emi) return []
    const name = String(l.name ?? '').slice(0, 40).trim() || `Loan ${i + 1}`, left = n(l.months_left, 480)
    if (!left) assumed.push(`24 months left on the ${name}`)
    read.push([name, `EMI ${rs(emi)}${left ? `, ${left} months left` : ''}`])
    return [{ id: `l${i}`, name, emi, dueDay: day(l.due_day) ?? 5, monthsLeft: left ?? 24, overdue: n(l.overdue) ?? 0 }]
  })
  const late = take('Late payments', few(r.late_payments), plain, 0, 'no late payments')
  const asked = take('New applications', few(r.recent_applications), plain, 0, 'no recent applications')
  if (!read.length) return 'nothing'
  const wanted = n(r.target, 900)
  const target = take('Target', wanted !== null && wanted >= 300 ? wanted : null, plain, Math.min(900, Math.max(750, Math.ceil((score + 20) / 10) * 10)))
  assumed.push('a first loan or card 3 years ago')
  return {
    read, assumed: [...new Set(assumed)],
    profile: {
      score, target, months: 6, cash, buffer: Math.min(10_000, Math.round(cash / 4 / 500) * 500), salary, salaryDay: day(r.salary_day) ?? 1, living,
      bills: rent ? [{ id: 'rent', name: 'Rent', amount: rent, day: 5 }] : [], cards, loans, settled: [], errors: [],
      inquiries: Array<number>(asked).fill(1), lateCount: Math.max(late, [...cards, ...loans].some((a) => a.overdue > 0) ? 1 : 0), monthsSinceLate: late ? 6 : 24, oldestMonths: 36, onTime: 24,
    },
  }
}

export type ReplyKind = 'fixed' | 'refused' | 'papers' | 'waiting' | 'settle' | 'scam' | 'other'
/** The next step is ours, not the model's: one tested instruction for each kind of reply. */
export const NEXT: Record<ReplyKind, { title: string; next: string }> = {
  fixed: { title: 'Good news: they say it is fixed', next: 'Wait for the next report, then open it in “Fix my report”. CreditManager checks whether the entry really changed.' },
  refused: { title: 'They refused', next: 'Ask for the reason and their papers in writing. If you still disagree, file with the RBI Ombudsman at cms.rbi.org.in. It is free, and “Fix my report” writes the letter.' },
  papers: { title: 'They want papers', next: 'Send copies, never originals, and cover card numbers you were not asked for. Use the address or upload page on the bank’s or bureau’s own website, not a link in the message.' },
  waiting: { title: 'They are looking at it', next: 'Keep the reference number and the date. They have 30 days from your complaint. After that you are owed ₹100 for each extra day.' },
  settle: { title: 'This is a settlement offer', next: 'Be careful. Paying less than you owe usually leaves “Settled” on your report. Ask instead to pay the full amount in parts, and get “Closed” promised in writing first.' },
  scam: { title: 'This looks like a scam', next: 'Do not pay, click, or share an OTP or password. No one can pay to remove a true entry. Report it at cybercrime.gov.in or call 1930.' },
  other: { title: 'No clear next step in this message', next: 'If you expected an answer to a complaint, write back and ask for one in plain words, with a date.' },
}
export interface Reply { kind: ReplyKind; sender: string; meaning: string; asks: string | null; risky: boolean }

/** Signs of a scam we look for ourselves, whatever the model says. */
const SCAM = /\b(?:otp|cvv|upi pin|password)\b.*\b(?:share|send|tell|give)\b|\b(?:share|send|tell|give)\b.*\b(?:otp|cvv|upi pin|password)\b|\b(?:pay|send|transfer|fee)\b[^.]{0,80}\b(?:increase|improve|boost|remove|delete|clean)\b[^.]{0,40}\b(?:score|cibil|entry|record)|(?:increase|improve|boost|remove|delete|clean)\b[^.]{0,60}\b(?:score|cibil|entry|record)\b[^.]{0,80}\b(?:pay|fee|upi|₹|rs\.?)/i
const WARNS = /\b(?:never|do not|don['’]t)\s+(?:share|send|tell|give)\b/i

export async function readReply(message: string, ask: Send = send): Promise<Reply> {
  const words = hide(message).slice(0, 3000)
  const r = await ask('reply', { message: words })
  // Real banks write "never share your OTP", so that alone is no sign of a scam.
  const scam = SCAM.test(message.replace(/\s+/g, ' ')) && !WARNS.test(message)
  const kind = scam ? 'scam' : typeof r.kind === 'string' && Object.hasOwn(NEXT, r.kind) ? (r.kind as ReplyKind) : 'other'
  const safe = (x: unknown) => check(String(x ?? ''), [words]).text
  return { kind, sender: String(r.sender ?? 'unknown'), meaning: safe(r.meaning) || 'Read the message itself: our check removed the summary because a number did not match.', asks: safe(r.asks) || null, risky: !!r.risky }
}
