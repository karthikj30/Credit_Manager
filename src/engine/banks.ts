import { emi } from './whatif.ts'

export type Kind = 'home' | 'car' | 'personal'
/** A published row: from this score up, until the next row. `over` limits it to loans above that amount. */
interface Band { min: number; salaried: number; other: number; over?: number }
interface Rates { bands: Band[]; /** Rate for someone with no credit history, if published. */ none?: [salaried: number, other: number]; note?: string; /** Last day the bank says these rates hold. */ until?: string }
export interface Bank { id: string; name: string; url: string; from?: string; rates: Partial<Record<Kind, Rates>> }

const same = (...rows: [min: number, rate: number][]): Band[] => rows.map(([min, r]) => ({ min, salaried: r, other: r }))
const both = (...rows: [min: number, salaried: number, other: number][]): Band[] => rows.map(([min, salaried, other]) => ({ min, salaried, other }))

/** The day every number below was copied from the bank's own page. */
export const CHECKED = '2026-12-23'

/** Yearly rates that depend on the credit score, exactly as each bank publishes them. Lowest score first. */
export const BANKS: Bank[] = [
  {
    id: 'union', name: 'Union Bank of India', url: 'https://www.unionbankofindia.bank.in/pdf/retail_roi.pdf', from: '2026-12-05',
    rates: {
      home: { bands: both([600, 10.1, 10.1], [650, 9.6, 9.6], [680, 8.75, 8.85], [700, 8.5, 8.6], [750, 8.1, 8.15], [800, 7.9, 7.9], [825, 7.85, 7.85]), none: [8.15, 8.25], note: 'Women pay 0.05% less between 680 and 749. Government staff pay 7.85% from 750.' },
      car: { bands: both([300, 10.75, 10.75], [650, 10.25, 10.25], [680, 9.5, 9.5], [700, 8.95, 9], [750, 8.55, 8.6], [776, 8.5, 8.55], [800, 8.35, 8.4], [825, 8.35, 8.35]), none: [8.5, 8.5], note: 'New cars. Electric cars cost 0.10% less.' },
      personal: { bands: both([300, 13.1, 13.4], [650, 11.55, 12], [680, 11.1, 11.15], [700, 10.6, 10.85], [750, 10.1, 10.15], [800, 9.8, 9.85]), none: [10.1, 10.15], note: 'For people who do not work for the government.' },
    },
  },
  {
    id: 'pnb', name: 'Punjab National Bank', url: 'https://pnb.bank.in/Retail-Advances-interst-rate-on-advances-linked-to-mclr.html', from: '2026-12-05',
    rates: {
      home: { bands: [...same([600, 9.75], [700, 8.55], [750, 8]), { min: 800, salaried: 7.95, other: 7.95, over: 3_000_000 }], until: '2026-12-31', note: 'Festival offer, when you borrow up to 80% of the price. Borrowing more costs 0.10% extra.' },
      car: { bands: same([681, 10.45], [700, 9.45], [750, 8.4]), note: 'New cars. Women and government staff pay 8.40% at any score.' },
      personal: { bands: same([700, 13.35], [750, 12.35], [800, 11.35]), none: [13.35, 13.35], note: 'The digital loan for new customers.' },
    },
  },
  {
    id: 'uco', name: 'UCO Bank', url: 'https://www.uco.bank.in/en/web/guest/repo', from: '2026-12-05',
    rates: {
      home: { bands: same([600, 10], [650, 9.6], [700, 8.6], [750, 8.3], [800, 8.1], [825, 8], [850, 7.9]), none: [9.1, 9.1] },
      car: { bands: same([650, 9.8], [700, 9.25], [726, 8.95], [750, 8.5], [800, 8.4], [825, 8.2]), none: [9.25, 9.25], note: 'Between 700 and 749 some groups pay up to 0.20% less. From 600 to 649 you need a salary account there.' },
      personal: { bands: [{ min: 300, salaried: 13.95, other: NaN }, { min: 650, salaried: 12.95, other: NaN }, ...same([700, 12.45], [750, 12.2], [775, 11.95], [800, 11.7])], note: 'For people who do not work for the government.' },
    },
  },
  {
    id: 'icici', name: 'ICICI Bank', url: 'https://www.icicibank.com/personal-banking/loans/home-loan/interest-rates',
    rates: { home: { bands: both([750, 9.25, 9.35], [800, 9.25, 9.25]), until: '2026-12-31', note: 'Below 750 it gives only a range, 9.25% to 10.55%.' } },
  },
]

/** Banks whose pages do not tie one rate to one score. */
export const VAGUE = [
  { name: 'Axis Bank', url: 'https://www.axisbank.com/retail/loans/home-loan/interest-rates-charges', says: '8.40% to 9.80% from a score of 751, and 8.20% to 9.10% at 750 or below. The ranges overlap, so your score alone does not tell you your rate.' },
  { name: 'Canara Bank', url: 'https://www.canarabank.bank.in/rates-of-interest-for-retail-lending-schemes-linked-to-rllr', says: '7.90% to 10.75%, by its own grades from CS:1 to CS:6. The page does not say which score gets which grade.' },
  { name: 'Bank of Baroda', url: 'https://bankofbaroda.bank.in/personal-banking/loans/home-loan/baroda-home-loan', says: '7.40% to 9.15%, with no date. Above ₹1 crore your score decides how much it lends: 75% of the price up to 730, 85% up to 770, and 90% above that.' },
  { name: 'LIC Housing Finance', url: 'https://cdn.lichousing.com/2026/10/Interest-Rate-Range-for-Contracted-loans-for-Q2FY27.pdf', says: 'Its main home loan went out at 7.53% on average from July to September 2026, before the December rise. Not split by score.' },
]

export interface Loan { kind: Kind; salaried: boolean; amount: number; months: number }

const rowsFor = (bank: Bank, l: Loan) => (bank.rates[l.kind]?.bands ?? []).filter((b) => (b.over ?? 0) < l.amount || !b.over)

/** The bank's rate at this score, or null where it publishes none. Binary search for the last row that starts at or below the score. */
export function rateAt(bank: Bank, score: number, l: Loan): number | null {
  const rows = rowsFor(bank, l)
  let lo = 0, hi = rows.length
  while (lo < hi) { const mid = (lo + hi) >> 1; if (rows[mid].min <= score) lo = mid + 1; else hi = mid }
  const rate = lo ? rows[lo - 1][l.salaried ? 'salaried' : 'other'] : NaN
  return Number.isNaN(rate) ? null : rate
}

export interface Offer { bank: Bank; rate: number | null; emi: number }
/** Every bank with a table for this kind of loan, cheapest first. */
export const offers = (score: number, l: Loan): Offer[] =>
  BANKS.filter((b) => b.rates[l.kind]).map((bank) => { const rate = rateAt(bank, score, l); return { bank, rate, emi: rate === null ? Infinity : emi(l.amount, l.months, rate) } })
    .sort((a, b) => a.emi - b.emi)

export interface Rung { from: number; rate: number; bank: Bank }
/**
 * The cheapest published rate at every score. A sweep from low to high scores stops only where some bank's row starts,
 * keeps each bank's current rate, and records a rung when the cheapest one falls.
 */
export function ladder(l: Loan): Rung[] {
  const starts = BANKS.flatMap((bank) => rowsFor(bank, l).map((b) => ({ at: b.min, bank, rate: b[l.salaried ? 'salaried' : 'other'] })))
    .filter((s) => !Number.isNaN(s.rate)).sort((a, b) => a.at - b.at || a.rate - b.rate)
  const rungs: Rung[] = []
  for (const s of starts) if (!rungs.length || s.rate < rungs.at(-1)!.rate - 1e-9) rungs.push({ from: s.at, rate: s.rate, bank: s.bank })
  return rungs
}

/** The lowest score that already earns nine tenths of everything a better score can save. */
export function enough(rungs: Rung[]): Rung {
  const worst = rungs[0].rate, best = rungs.at(-1)!.rate
  return rungs.find((r) => r.rate - best <= (worst - best) * 0.1 + 1e-9)!
}

/** Published rates change. True once a bank's own end date has passed, or 45 days after they were copied. */
export const isOld = (today: Date, until?: string) =>
  (until !== undefined && today > new Date(`${until}T23:59`)) || today.getTime() - new Date(`${CHECKED}T00:00`).getTime() > 45 * 86_400_000
