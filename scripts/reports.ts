import { rng } from '../src/engine/formulas.ts'
import type { Piece } from '../src/report/parse.ts'
import { iso, isCard, type Account, type Bureau, type Mark, type Report } from '../src/report/types.ts'

/** Lender names as different bureaus print them. All invented. */
const LENDERS = [['Nilgiri Bank', 'NILGIRI BANK LTD'], ['Konkan Finance', 'Konkan Finance Limited'], ['Aravali Bank', 'ARAVALI BANK LIMITED'], ['Malabar Auto Credit', 'Malabar Auto'],
  ['Deccan Bank', 'DECCAN BANK'], ['Sahyadri Finance', 'Sahyadri Finance Ltd'], ['Cauvery Gold Loans', 'CAUVERY GOLD LOANS PVT LTD'], ['Satpura Housing', 'Satpura Housing Finance'], ['Chilika Bank', 'Chilika Bank Ltd'], ['Vindhya Capital', 'Vindhya Capital Services']]
const LOANS = ['Personal Loan', 'Housing Loan', 'Consumer Loan', 'Two-wheeler Loan', 'Gold Loan']
const back = (from: string, days: number) => { const d = new Date(`${from}T12:00:00`); d.setDate(d.getDate() - days); return iso(d) }
const monthBack = (from: string, n: number) => { const d = new Date(+from.slice(0, 4), +from.slice(5, 7) - 1 - n, 1); return iso(d).slice(0, 7) }

/** One made-up person, as two bureaus would show them when nobody has made a mistake. They still differ in ordinary ways. */
export function cleanPair(seed: number): [Report, Report] {
  const r = rng(seed * 104_729 + 7)
  const pick = (a: number, b: number) => a + Math.floor(r() * (b - a))
  const date = '2026-11-20'
  const order = LENDERS.map((l) => ({ l, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.l)
  const people = Array.from({ length: pick(3, 9) }, (_, i) => {
    const card = r() < 0.4
    const opened = back(date, pick(200, 2500))
    const closed = !card && r() < 0.35 ? back(date, pick(60, 190)) : undefined
    const size = pick(20, 500) * 1000
    // A few honest late payments, the same at both bureaus.
    const slip = r() < 0.25 ? pick(1, 10) : -1
    return { names: order[i % order.length], card, opened, closed, size, balance: closed ? 0 : Math.round(size * (0.1 + r() * 0.7)), tail: String(pick(1000, 9999)), type: LOANS[pick(0, LOANS.length)], slip, by: pick(5, 40) }
  })
  const view = (bureau: Bureau, side: 0 | 1): Report => ({
    id: bureau, bureau, date, number: `${bureau}-${seed}`, score: pick(560, 790), enquiries: [],
    accounts: people.map((p, i): Account => {
      const reported = p.closed ? back(p.closed, -pick(1, 20)) : back(date, pick(4, 45))
      const last = reported.slice(0, 7)
      const start = p.opened.slice(0, 7)
      const history: Mark[] = Array.from({ length: 24 }, (_, k) => ({ month: monthBack(last, k), code: '000' }))
      const slipMonth = p.slip > 0 ? monthBack('2026-05', p.slip) : ''
      const kept = history.filter((m) => m.month >= start).map((m) => (m.month === slipMonth ? { ...m, code: String(p.by).padStart(3, '0') } : m))
      return {
        id: `a${i}`, lender: p.names[side], number: r() < 0.85 ? `XXXXXX${p.tail}` : 'NOT DISCLOSED', type: p.card ? 'Credit Card' : p.type, ownership: 'Individual',
        opened: r() < 0.9 ? p.opened : back(p.opened, -pick(1, 5)), closed: p.closed, reported, lastPayment: p.closed ? p.closed : back(reported, pick(1, 25)),
        // Balances differ because the two bureaus were updated on different days.
        balance: p.closed ? 0 : Math.round(p.balance * (0.97 + r() * 0.06)), overdue: 0, sanctioned: p.card ? Math.round(p.size * 0.9) : p.size, limit: p.card ? p.size : undefined, emi: p.card ? undefined : Math.round(p.size * 0.03), history: kept,
      }
    }),
  })
  return [view('CIBIL', 0), view('Experian', 1)]
}

export interface Planted { name: string; plant: (r: Report, pick: (n: number) => number) => string | null }
const choose = (r: Report, ok: (a: Account) => boolean, pick: (n: number) => number) => { const list = r.accounts.filter(ok); return list.length ? list[pick(list.length)] : null }
/** Mistakes people really complain about, each made on one report only. `plant` returns the account it spoiled. */
export const MISTAKES: Planted[] = [
  { name: 'Paid-off loan still open, with a balance', plant: (r, pick) => { const a = choose(r, (x) => !!x.closed, pick); if (!a) return null; a.closed = undefined; a.reported = '2026-11-01'; a.balance = Math.round(a.sanctioned! * 0.1); return a.id } },
  { name: 'Paid-off loan still open, zero balance', plant: (r, pick) => { const a = choose(r, (x) => !!x.closed, pick); if (!a) return null; a.closed = undefined; a.reported = '2026-11-01'; return a.id } },
  { name: 'One false late mark', plant: (r, pick) => { const a = choose(r, (x) => x.history.length > 3 && !x.history.some((m) => m.code !== '000'), pick); if (!a) return null; a.history[pick(Math.min(12, a.history.length))].code = '030'; return a.id } },
  { name: 'A stranger’s unpaid loan', plant: (r) => { r.accounts.push({ id: 'alien', lender: 'Quickrupee Finance', number: 'XXXXXX3306', type: 'Personal Loan', opened: '2026-03-02', reported: '2026-10-31', balance: 17_900, overdue: 6200, sanctioned: 20_000, history: [{ month: '2026-10', code: '061' }, { month: '2026-09', code: '030' }] }); return 'alien' } },
  { name: 'Marked “Settled” though fully paid', plant: (r, pick) => { const a = choose(r, (x) => !!x.closed, pick); if (!a) return null; a.status = 'Settled'; return a.id } },
  { name: 'Card limit too low', plant: (r, pick) => { const a = choose(r, isCard, pick); if (!a) return null; a.limit = Math.round(a.limit! * 0.5); return a.id } },
  { name: 'Same loan listed twice', plant: (r, pick) => { const a = choose(r, (x) => !isCard(x) && !x.closed, pick); if (!a) return null; r.accounts.push({ ...structuredClone(a), id: 'twin' }); return 'twin|' + a.id } },
  { name: 'Not updated for three months', plant: (r, pick) => { const a = choose(r, (x) => !x.closed && x.opened! < '2026-06', pick); if (!a) return null; a.reported = '2026-08-15'; a.lastPayment = '2026-08-05'; a.history = a.history.filter((m) => m.month <= '2026-08'); return a.id } },
  { name: 'Balance too high by 20%', plant: (r, pick) => { const a = choose(r, (x) => !x.closed, pick); if (!a) return null; a.balance = Math.round(a.balance! * 1.2); return a.id } },
]

/** Prints a report the way a bureau would, as text at positions. `style` picks one of two layouts. */
export function print(r: Report, style: 'columns' | 'pairs', order: 'dmy' | 'words' = 'dmy'): Piece[] {
  const out: Piece[] = []
  let y = 20
  const put = (x: number, text: string, size = 9) => out.push({ text, x, w: text.length * size * 0.5, y, size })
  const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const d = (s?: string) => (!s ? '-' : order === 'dmy' ? `${s.slice(8, 10)}-${s.slice(5, 7)}-${s.slice(0, 4)}` : `${s.slice(8, 10)} ${M[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`)
  const n = (v?: number) => (v === undefined ? '-' : v.toLocaleString('en-IN'))
  const name = { CIBIL: 'CIBIL', Experian: 'Experian', Equifax: 'Equifax', CRIF: 'CRIF High Mark' }[r.bureau]
  put(20, `${name} Consumer Credit Report`, 16); y += 24
  put(20, `Report Date: ${d(r.date)}`); y += 14
  put(20, `${name} Score`); y += 26; put(20, String(r.score), 28); y += 30
  for (const a of r.accounts) {
    const facts: [string, string][] = [
      [style === 'pairs' ? 'Institution' : 'Member Name', a.lender], ['Account Number', a.number ?? '-'], [style === 'pairs' ? 'Type' : 'Account Type', a.type], ['Ownership Type', a.ownership ?? '-'],
      ['Date Opened', d(a.opened)], ['Last Payment Date', d(a.lastPayment)], ['Date Closed', d(a.closed)], ['Date Reported', d(a.reported)],
      [isCard(a) ? 'High Credit' : 'Sanctioned Amount', n(a.sanctioned)], ['Credit Limit', n(a.limit)], ['Current Balance', n(a.balance)], ['Overdue Amount', n(a.overdue)], ['Installment Amount', n(a.emi)], ['Account Status', a.status ?? '-'],
    ]
    if (style === 'pairs') for (let i = 0; i < facts.length; i += 2) { facts.slice(i, i + 2).forEach(([k, v], j) => { put(20 + j * 270, `${k}:`); put(130 + j * 270, v) }); y += 13 }
    // Headings on one line, values below them.
    else for (let i = 0; i < facts.length; i += 4) { facts.slice(i, i + 4).forEach(([k], j) => put(20 + j * 140, k, 7)); y += 11; facts.slice(i, i + 4).forEach(([, v], j) => put(20 + j * 140, v)); y += 15 }
    y += 6
    if (style === 'columns') for (let i = 0; i < a.history.length; i += 12) {
      const part = a.history.slice(i, i + 12)
      part.forEach((m, j) => put(20 + j * 42, m.code)); y += 11; part.forEach((m, j) => put(20 + j * 42, `${m.month.slice(5)}-${m.month.slice(2, 4)}`)); y += 15
    } else if (a.history.length) {
      M.forEach((m, j) => put(70 + j * 38, m)); y += 12
      for (const year of [...new Set(a.history.map((m) => m.month.slice(0, 4)))]) { put(20, year); for (const m of a.history) if (m.month.startsWith(year)) put(70 + (+m.month.slice(5) - 1) * 38, m.code); y += 12 }
    }
    y += 16
  }
  return out
}
