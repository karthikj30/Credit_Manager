import { describe, expect, it } from 'vitest'
import { measure } from '../scripts/bench_audit'
import { cleanPair, MISTAKES } from '../scripts/reports'
import { rng } from '../src/engine/formulas'
import { makeContext } from '../src/engine/planner'
import { drawFormulas } from '../src/engine/formulas'
import { audit, stillThere, toCases } from '../src/report/audit'
import { calendar, clock, letter, type Claim } from '../src/report/claims'
import { assign, editDistance, lenderKey, matchAccounts } from '../src/report/match'
import { toProfile } from '../src/report/profile'
import type { Account, Report } from '../src/report/types'
import { addReport } from '../src/ui/useReports'

const account = (a: Partial<Account> = {}): Account => ({ id: 'a0', lender: 'Nilgiri Bank', number: 'XXXX1234', type: 'Personal Loan', opened: '2024-01-10', reported: '2026-11-10', lastPayment: '2026-11-05', balance: 50_000, overdue: 0, sanctioned: 100_000, history: [{ month: '2026-11', code: '000' }, { month: '2026-10', code: '000' }], ...a })
const report = (accounts: Account[], r: Partial<Report> = {}): Report => ({ id: 'r1', bureau: 'CIBIL', date: '2026-11-20', score: 640, accounts, enquiries: [], ...r })
const kinds = (...r: Report[]) => audit(r).map((f) => f.kind)
const old = { lastPayment: '2025-01-05', reported: '2025-01-31', closed: '2025-01-10', balance: 0, history: [] }

describe('matching', () => {
  it('counts edits', () => { expect(editDistance('kitten', 'sitting')).toBe(3); expect(editDistance('', 'abc')).toBe(3); expect(editDistance('same', 'same')).toBe(0) })
  it('sees through different spellings of one lender', () => { expect(lenderKey('HDFC BANK LTD')).toBe(lenderKey('Hdfc Bank')); expect(lenderKey('State Bank of India')).toBe(lenderKey('SBI')) })
  it('finds the cheapest pairing, checked against every permutation', () => {
    const r = rng(5)
    const best = (c: number[][], i = 0, used = 0): number => (i === c.length ? 0 : Math.min(...c[i].map((v, j) => (used & (1 << j) ? Infinity : v + best(c, i + 1, used | (1 << j))))))
    for (let t = 0; t < 200; t++) {
      const n = 1 + Math.floor(r() * 6), m = n + Math.floor(r() * 2)
      const cost = Array.from({ length: n }, () => Array.from({ length: m }, () => r()))
      const got = assign(cost)
      expect(new Set(got).size).toBe(n)
      expect(got.reduce((s, j, i) => s + cost[i][j], 0)).toBeCloseTo(best(cost), 9)
    }
  })
  it('does not treat "NOT DISCLOSED" as an account number', () => {
    expect(matchAccounts([account({ number: 'NOT DISCLOSED' })], [account()]).pairs).toHaveLength(1)
    expect(matchAccounts([account({ number: 'XXXX9999', opened: '2020-01-01' })], [account()]).pairs).toHaveLength(0)
  })
})

describe('rules', () => {
  it('says nothing about a clean account', () => { expect(kinds(report([account()]))).toEqual([]) })
  it.each([
    ['closed-owing', { ...old, balance: 900 }], ['open-paid', { balance: 0 }], ['date-order', { lastPayment: '2023-01-01' }],
    ['late-nothing-due', { history: [{ month: '2026-11', code: '030' }] }], ['due-not-late', { overdue: 500 }],
    ['late-after-close', { ...old, history: [{ month: '2025-03', code: '060' }] }], ['before-open', { history: [{ month: '2023-05', code: '030' }] }],
    ['jump', { overdue: 9, history: [{ month: '2026-11', code: '180' }, { month: '2026-10', code: '000' }] }],
    ['overdue-over-balance', { balance: 100, overdue: 500, history: [] }], ['stale', { reported: '2026-07-31', lastPayment: '2026-07-05', history: [] }],
    ['settled', { ...old, status: 'Settled' }], ['written-off', { ...old, status: 'Written-off' }],
    ['no-limit', { type: 'Credit Card' }], ['not-mine', { notMine: true }],
  ] as const)('finds %s', (kind, change) => { expect(kinds(report([account(change as Partial<Account>)]))).toContain(kind) })
  it('leaves a true write-off and a real late payment alone', () => {
    expect(kinds(report([account({ status: 'Written-off', balance: 9000 })]))).toEqual([])
    expect(kinds(report([account({ overdue: 3000, history: [{ month: '2026-11', code: '025' }, { month: '2026-10', code: '000' }] })]))).toEqual([])
  })
  it('uses one bureau as proof against another', () => {
    const other = (a: Partial<Account>) => report([account(a)], { id: 'r2', bureau: 'Experian' })
    expect(kinds(report([account()]), other(old))).toContain('split-closed')
    expect(kinds(report([account({ history: [{ month: '2026-10', code: '030' }] })]), other({}))).toContain('split-late')
    expect(kinds(report([account({ type: 'Credit Card', limit: 40_000 })]), other({ type: 'Credit Card', limit: 90_000 }))).toContain('split-limit')
    expect(kinds(report([]), other({}))).toEqual(['missing'])
    expect(kinds(report([]), other({ overdue: 500, history: [] }))).toEqual(['only-here'])
  })
  it('asks when two bureaus hold different birth dates, and writes to the bureau alone', () => {
    const [a, b] = [report([account()], { born: '1986-08-14' }), report([account()], { id: 'r2', bureau: 'Experian', born: '1996-08-14' })]
    expect(audit([a, b]).map((f) => [f.kind, f.level])).toEqual([['birth', 'ask'], ['birth', 'ask']])
    expect(kinds(a, { ...b, born: a.born })).toEqual([])
    const wrong = { ...a, bornWrong: true }
    expect(audit([wrong, b]).map((f) => [f.kind, f.level, f.bureau])).toEqual([['birth', 'clash', 'CIBIL']])
    const text = letter('complain', claimOn(wrong), new Date(2026, 11, 1))
    expect(text.subject + text.body).not.toMatch(/nodal officer|Lender:|Personal details/)
    expect(stillThere(audit([wrong])[0], wrong, { ...a, born: '1996-08-14' })).toBe(false)
    expect(stillThere(audit([wrong])[0], wrong, a)).toBe(true)
  })
  it('raises no false alarm on clean reports, and catches planted mistakes', () => {
    const m = measure(150)
    expect([m.false1, m.false2]).toEqual([0, 0])
    for (const row of m.rows) if (!row.name.startsWith('Balance')) expect(row.two, row.name).toBeGreaterThan(0.9)
  }, 30_000)
})

const claimOn = (r: Report, extra: Partial<Claim> = {}): Claim => {
  const c = toCases(audit([r]))[0]
  return { id: c.id, findings: c.findings, account: 'XXXX1234', report: { id: r.id, date: r.date, number: '77' }, filed: '2026-11-01', status: 'open', ...extra }
}
describe('complaints', () => {
  const bad = report([account({ ...old, balance: 900 })])
  it('owes nothing on day 30 and ₹100 on day 31', () => {
    expect(clock(claimOn(bad), new Date(2026, 11, 1))).toMatchObject({ day: 30, late: 0, owed: 0 })
    expect(clock(claimOn(bad), new Date(2026, 11, 2))).toMatchObject({ day: 31, late: 1, owed: 100 })
  })
  it('stops counting when the fix arrives', () => { expect(clock(claimOn(bad, { status: 'fixed', ended: '2026-12-06' }), new Date(2027, 5, 1)).owed).toBe(500) })
  it('writes letters with the account, the proof and the amount', () => {
    const today = new Date(2026, 11, 11)
    expect(letter('complain', claimOn(bad), today).body).toMatch(/XXXX1234[\s\S]*Balance: ₹900[\s\S]*balance and overdue amount as zero/)
    expect(letter('claim', claimOn(bad), today).body).toContain('10 days × ₹100 = ₹1,000')
    expect(letter('ombudsman', claimOn(bad), today).body).toContain('First complaint sent: 1 Nov 2026')
  })
  it('puts day 21 and day 31 in the calendar', () => { expect(calendar(claimOn(bad))).toMatch(/20261122[\s\S]*20261202/) })
  it('knows from the next report whether each kind of mistake was fixed', () => {
    for (const m of MISTAKES.filter((x) => !x.name.startsWith('Balance'))) for (let s = 0; s < 40; s++) {
      const [good, other] = cleanPair(s)
      const spoiled = structuredClone(good)
      const where = m.plant(spoiled, (n) => s % n)
      if (!where) continue
      for (const f of audit([spoiled, other]).filter((x) => x.reportId === spoiled.id && where.split('|').includes(x.accountId ?? ''))) {
        expect(stillThere(f, spoiled, structuredClone(spoiled)), `${m.name} ${f.kind} unchanged`).toBe(true)
        expect(stillThere(f, spoiled, good), `${m.name} ${f.kind} corrected`).toBe(false)
      }
    }
  })
  it('settles complaints when a newer report is added, and ignores an older one', () => {
    const s = { reports: [bad], answers: {}, claims: [claimOn(bad)], money: null, news: null, demo: false }
    const next = report([account(old)], { id: 'r9', date: '2026-12-20', score: 690 })
    expect(addReport(s, next)).toMatchObject({ reports: [{ id: 'r9' }], claims: [{ status: 'fixed', ended: '2026-12-20' }], news: { change: { score: [640, 690] } } })
    expect(addReport(s, { ...next, date: '2026-01-01' })).toBe(s)
    expect(addReport(s, { ...next, accounts: bad.accounts }).claims[0]).toMatchObject({ status: 'open', seen: '2026-12-20' })
  })
})

describe('from report to plan', () => {
  const money = { cash: 30_000, salary: 60_000, salaryDay: 1, living: 12_000, rent: 14_000 }
  it('keeps real debts, drops wrong ones, and counts a loan at two bureaus once', () => {
    const card = account({ id: 'c', lender: 'Deccan Bank', number: 'XXXX7777', type: 'Credit Card', limit: 80_000, balance: 40_000 })
    const alien = account({ id: 'x', lender: 'Quickrupee', number: 'XXXX3306', notMine: true })
    const one = report([account(), card, alien])
    const two = report([account({ lender: 'NILGIRI BANK LTD' }), account({ id: 'g', lender: 'Cauvery Gold', number: 'XXXX4444', opened: '2025-05-05' })], { id: 'r2', bureau: 'Experian', date: '2026-11-18' })
    const p = toProfile([one, two], toCases(audit([one, two])).filter((c) => c.level === 'clash'), new Set(), money)
    expect(p.cards.map((c) => [c.limit, c.balance])).toEqual([[80_000, 40_000]])
    expect(p.loans).toHaveLength(2)
    expect(p.errors).toMatchObject([{ kind: 'account' }])
  })
  it('always gives the planner something it can use', () => {
    const formulas = drawFormulas(20)
    for (let s = 0; s < 60; s++) {
      const pair = cleanPair(s)
      const p = toProfile(pair, toCases(audit(pair)), new Set(), money)
      expect(JSON.stringify(p)).not.toMatch(/null/)
      expect(() => makeContext(p, { blocked: [], caps: {} }, formulas, new Date(2026, 11, 23))).not.toThrow()
    }
  })
})
