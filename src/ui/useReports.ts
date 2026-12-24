import { useEffect, useMemo, useState } from 'react'
import { audit, changes, stillThere, toCases, type Case, type Change } from '../report/audit'
import type { Claim } from '../report/claims'
import { matchAccounts } from '../report/match'
import type { Money } from '../report/profile'
import { iso, type Report } from '../report/types'
import { shelf } from './box'

export interface News { bureau: string; from: string; to: string; change: Change; fixed: string[]; still: string[] }
interface Saved {
  reports: Report[]
  /** Answers by finding key: is this entry really wrong? */
  answers: Record<string, 'wrong' | 'right'>
  claims: Claim[]
  money: Money | null
  news: News | null
  demo: boolean
}
const KEY = 'creditmanager-report-v1'
const EMPTY: Saved = { reports: [], answers: {}, claims: [], money: null, news: null, demo: false }

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(shelf(KEY)) ?? 'null') as Saved | null
    if (Array.isArray(s?.reports) && Array.isArray(s.claims)) return { ...EMPTY, ...s }
  } catch { /* storage is off or damaged: start fresh */ }
  return EMPTY
}

/** Adds a report. A newer one from the same bureau replaces the old one and settles which complaints worked. */
export function addReport(s: Saved, next: Report): Saved {
  const old = s.reports.find((r) => r.bureau === next.bureau)
  if (!old) return { ...s, reports: [...s.reports, next] }
  if (next.date < old.date) return s
  const now = structuredClone(next)
  for (const [was, is] of matchAccounts(old.accounts, now.accounts).pairs) if (was.notMine) is.notMine = true
  for (const e of old.enquiries) if (e.notMine) for (const x of now.enquiries) if (x.lender === e.lender && x.date === e.date) x.notMine = true
  if (now.born === old.born) now.bornWrong = old.bornWrong
  const reports = s.reports.map((r) => (r === old ? now : r))
  if (now.date === old.date) return { ...s, reports, news: null }

  const fixed: string[] = [], still: string[] = []
  const claims = s.claims.map((c): Claim => {
    if (c.report.id !== old.id || c.status === 'fixed') return c
    const left = c.findings.filter((f) => stillThere(f, old, now))
    ;(left.length ? still : fixed).push(c.findings[0].title)
    return left.length ? { ...c, findings: left, seen: now.date } : { ...c, status: 'fixed', ended: now.date }
  })
  return { ...s, reports, claims, news: { bureau: now.bureau, from: old.date, to: now.date, change: changes(old, now), fixed, still } }
}

export function useReports() {
  const [key] = useState(() => shelf(KEY))
  const [saved, setSaved] = useState(load)
  const change = (f: (s: Saved) => Partial<Saved>) => setSaved((s) => ({ ...s, ...f(s) }))
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(saved)) } catch { /* private mode */ } }, [saved, key])

  const cases = useMemo(() => toCases(audit(saved.reports).filter((f) => saved.answers[f.key] !== 'right')), [saved.reports, saved.answers])
  /** Confirmed by the person, or proved by the report itself. */
  const isWrong = (c: Case) => c.level === 'clash' || c.findings.some((f) => saved.answers[f.key] === 'wrong')
  const claimFor = (c: Case) => saved.claims.find((x) => x.findings.some((f) => c.findings.some((g) => g.key === f.key)))
  const editAccount = (reportId: string, id: string, patch: object) => change((s) => ({
    reports: s.reports.map((r) => (r.id === reportId ? { ...r, accounts: r.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) } : r)),
  }))
  return {
    ...saved, cases, isWrong, claimFor, editAccount,
    add: (r: Report, demo = false) => setSaved((s) => ({ ...addReport(s.demo && !demo ? EMPTY : s, r), demo })),
    /** Demo only: pretend every complaint went out the day the first report was printed. */
    backdate: () => change((s) => ({ claims: s.claims.map((c) => ({ ...c, filed: c.report.date })) })),
    remove: (id: string) => change((s) => ({ reports: s.reports.filter((r) => r.id !== id), news: null })),
    clear: () => setSaved(EMPTY),
    flagBirth: (reportId: string, bornWrong: boolean) => change((s) => ({ reports: s.reports.map((r) => (r.id === reportId ? { ...r, bornWrong } : r)) })),
    flagEnquiry: (reportId: string, id: string, notMine: boolean) => change((s) => ({
      reports: s.reports.map((r) => (r.id === reportId ? { ...r, enquiries: r.enquiries.map((e) => (e.id === id ? { ...e, notMine } : e)) } : r)),
    })),
    answer: (c: Case, a: 'wrong' | 'right') => change((s) => {
      const f = c.findings[0]
      // Saying one birth date is wrong, or right, settles the other bureaus too.
      if (f.kind === 'birth') {
        const born = s.reports.find((r) => r.id === f.reportId)?.born
        return { reports: s.reports.map((r) => ({ ...r, bornWrong: a === 'wrong' ? r.id === f.reportId || r.bornWrong : r.id !== f.reportId && !!r.born && r.born !== born })) }
      }
      return { answers: { ...s.answers, ...Object.fromEntries(c.findings.map((x) => [x.key, a])) } }
    }),
    restore: () => change((s) => ({ answers: Object.fromEntries(Object.entries(s.answers).filter(([, a]) => a !== 'right')) })),
    file: (c: Claim) => change((s) => ({ claims: [...s.claims.filter((x) => x.id !== c.id), c] })),
    updateClaim: (id: string, patch: Partial<Claim>) => change((s) => ({ claims: s.claims.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
    dropClaim: (id: string) => change((s) => ({ claims: s.claims.filter((c) => c.id !== id) })),
    setMoney: (money: Money) => change(() => ({ money })),
    today: iso(new Date()),
  }
}
export type Reports = ReturnType<typeof useReports>
