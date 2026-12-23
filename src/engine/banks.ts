import { emi } from './whatif.ts'

export type Kind = 'home' | 'car' | 'personal'
/** A published row: from this score up, until the next row. `over` limits it to loans above that amount. */
export interface Band { min: number; salaried: number; other: number; over?: number }
export interface Rates { bands: Band[]; /** Rate for someone with no credit history, if published. */ none?: [salaried: number, other: number]; note?: string; /** Last day the bank says these rates hold. */ until?: string; /** Just read from the bank's page. */ live?: boolean }
export interface Bank { id: string; name: string; url: string; from?: string; rates: Partial<Record<Kind, Rates>> }
/** What `api/rates.js` sends: the tables it could read from the banks' pages, and when. */
export interface Live { read: string; banks: Record<string, Partial<Record<Kind, { bands: { min: number; salaried: number | null; other: number | null; over?: number }[]; none?: [number, number] }>>> }

const same = (...rows: [min: number, rate: number][]): Band[] => rows.map(([min, r]) => ({ min, salaried: r, other: r }))
const both = (...rows: [min: number, salaried: number, other: number][]): Band[] => rows.map(([min, salaried, other]) => ({ min, salaried, other }))

/** The day every number below was copied from the bank's own page. The app shows these until, or unless, it can read the page again. */
export const CHECKED = '2026-12-23'

/** Yearly rates that depend on the credit score, exactly as each bank publishes them. Lowest score first. */
const SAVED: Bank[] = [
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
  {
    id: 'psb', name: 'Punjab & Sind Bank', url: 'https://punjabandsind.bank.in/content/prlr', from: '2026-12-05',
    rates: {
      home: { bands: same([300, 12], [650, 10.35], [700, 9.05], [725, 8.7], [750, 8.35], [791, 8.2], [825, 8.1]), none: [8.6, 8.6], note: 'The Apna Ghar loan. The page marks the two lowest groups with extra conditions.' },
      car: { bands: same([300, 15.3], [650, 10.65], [700, 9.35], [725, 9], [750, 8.75], [791, 8.65], [825, 8.35]), none: [8.7, 8.7], note: 'New cars.' },
      personal: { bands: same([300, 15.4], [650, 14.3], [700, 13.4], [725, 12.6], [750, 12.15], [791, 11.8], [825, 10.6]).map((b) => ({ ...b, other: NaN })), none: [13.35, NaN], note: 'For private employees whose salary account is with this bank.' },
    },
  },
  {
    id: 'iob', name: 'Indian Overseas Bank', url: 'https://www.iob.bank.in/en/lending-interest-rates',
    rates: {
      home: { bands: both([680, 8.95, 9.05], [700, 8.7, 8.8], [725, 8.6, 8.7], [750, 8.3, 8.4], [775, 8, 8.1], [800, 7.95, 8.05]), none: [8.6, 8.7] },
      car: { bands: same([680, 9.35], [700, 8.6], [725, 8.5], [750, 8.45], [775, 8.4], [800, 8.35]), none: [8.5, 8.5], note: 'New cars. Electric cars cost 0.05% less.' },
      personal: { bands: same([680, 14.4], [700, 13.5], [725, 13], [750, 12.1], [775, 11.95], [800, 11.85]), none: [13, 13], note: 'Its dearest group, category C. Categories A and B pay less.' },
    },
  },
  {
    id: 'sbi', name: 'State Bank of India', url: 'https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/auto-loans',
    rates: { car: { bands: same([650, 9.5], [700, 9.4], [721, 9.15], [757, 8.9], [775, 8.8], [800, 8.65]), note: 'New cars, for 3 to 5 years. Longer loans cost 0.10% more.' } },
  },
]

/** The tables in use: the saved copy, with any live table on top. */
export let BANKS: Bank[] = SAVED

/** Puts live tables over the saved ones. A note that quotes old rates is dropped once the bank's table has changed. */
export function applyLive(live: Live | null): void {
  BANKS = !live ? SAVED : SAVED.map((bank) => {
    const rates = { ...bank.rates }
    let moved = false
    for (const [kind, table] of Object.entries(live.banks[bank.id] ?? {}) as [Kind, NonNullable<Live['banks'][string][Kind]>][]) {
      const old = rates[kind]
      const bands = table.bands.map((b) => ({ ...b, salaried: b.salaried ?? NaN, other: b.other ?? NaN }))
      if (!old || !sane(bands)) continue
      const changed = JSON.stringify(bands.map((b) => [b.min, b.salaried, b.other])) !== JSON.stringify(old.bands.map((b) => [b.min, b.salaried, b.other]))
      moved ||= changed
      rates[kind] = { bands, none: table.none ?? old.none, live: true, ...(changed ? {} : { note: old.note, until: old.until }) }
    }
    return { ...bank, from: moved ? undefined : bank.from, rates }
  })
}

/** A table is believable when scores rise, rates never rise with them, and every rate is one a bank could charge. */
export function sane(bands: Band[]): boolean {
  if (bands.length < 2) return false
  return bands.every((b, i) => {
    const prev = bands[i - 1]
    return b.min >= 300 && b.min <= 900 && (!prev || b.min > prev.min) && (['salaried', 'other'] as const).every((k) => Number.isNaN(b[k]) || (b[k] >= 5 && b[k] <= 25 && !(prev && b[k] > prev[k] + 1e-9)))
      && !(Number.isNaN(b.salaried) && Number.isNaN(b.other))
  })
}

/** Lenders whose pages do not tie one home loan rate to one score. Read on the day above. */
export const VAGUE = [
  { name: 'State Bank of India', url: 'https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/home-loans-interest-rates-current', says: '8.00% to 9.30% from 15 December 2026, “based on CIBIL score”. The groups are not on the rate card.' },
  { name: 'HDFC Bank', url: 'https://www.hdfc.bank.in/home-loan', says: '8.60% to 14.05%. The page does not say how much of that is your score.' },
  { name: 'Axis Bank', url: 'https://www.axisbank.com/retail/loans/home-loan/interest-rates-charges', says: '8.40% to 9.80% from a score of 751, and 8.20% to 9.10% at 750 or below. The ranges overlap, so your score alone does not tell you your rate.' },
  { name: 'Canara Bank', url: 'https://www.canarabank.bank.in/rates-of-interest-for-retail-lending-schemes-linked-to-rllr', says: '7.90% to 10.75%, by its own grades from CS:1 to CS:6. The page does not say which score gets which grade.' },
  { name: 'Bank of Baroda', url: 'https://bankofbaroda.bank.in/personal-banking/loans/home-loan/baroda-home-loan', says: '7.40% to 9.15%, with no date. Above ₹1 crore your score decides how much it lends: 75% of the price up to 730, 85% up to 770, and 90% above that.' },
  { name: 'LIC Housing Finance', url: 'https://cdn.lichousing.com/2026/10/Interest-Rate-Range-for-Contracted-loans-for-Q2FY27.pdf', says: 'Its main home loan went out at 7.53% on average from July to September 2026, before the December rise. Not split by score.' },
  { name: 'Central Bank of India', url: 'https://www.centralbank.bank.in/en/retail-scheme-interest', says: '7.75% to 9.50%, depending on the scheme and your score. It gives no table of groups.' },
  { name: 'IDBI Bank', url: 'https://www.idbi.bank.in/interest-rates.aspx', says: '8.00% to 9.65% for salaried people and 8.20% to 10.40% for others, from 12 December 2026.' },
  { name: 'Kotak Mahindra Bank', url: 'https://www.kotak.bank.in/en/personal-banking/loans/home-loan/interest-rates.html', says: '“From 8.25%”, with no upper end.' },
  { name: 'Tamilnad Mercantile Bank', url: 'https://www.tmb.bank.in/', says: '9.55% to 10.05%, or 8.65% to 9.20% for its Elite loan, from 5 December 2026.' },
  { name: 'Tata Capital', url: 'https://www.tatacapital.com/home-loan/rates-and-charges.html', says: '8.35% to 13% for salaried people and 9.65% to 13% for others. It says 750 or more gets the best rates.' },
  { name: 'Telangana Grameena Bank', url: 'https://tgb.bank.in/index.php/loan-interest-rates', says: 'Has a full table by score, 7.25% to 10.35%. It lends only in Telangana and the table is from August, before the last two repo rate rises, so it is not ranked here.' },
]

/** We looked for these too, but the site would not open for us or blocked automatic readers. */
export const UNREAD = ['Bank of India', 'Bank of Maharashtra', 'Indian Bank', 'Federal Bank', 'Yes Bank', 'Karnataka Bank', 'Karur Vysya Bank', 'City Union Bank', 'South Indian Bank', 'CSB Bank', 'J&K Bank']

export interface Loan { kind: Kind; salaried: boolean; amount: number; months: number }

export const rowsFor = (bank: Bank, l: Loan) => (bank.rates[l.kind]?.bands ?? []).filter((b) => (b.over ?? 0) < l.amount || !b.over)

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
export const isOld = (today: Date, until?: string, live = false) =>
  (until !== undefined && today > new Date(`${until}T23:59`)) || !live && today.getTime() - new Date(`${CHECKED}T00:00`).getTime() > 45 * 86_400_000
