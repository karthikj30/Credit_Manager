export type Bureau = 'CIBIL' | 'Experian' | 'Equifax' | 'CRIF'

/** One month in an account's payment history. `code` is days late ("000", "045") or a class (STD, SUB, XXX...). */
export interface Mark { month: string; code: string }

/** Dates are "YYYY-MM-DD". A field the report leaves out is undefined, never zero. */
export interface Account {
  id: string
  lender: string
  number?: string
  type: string
  ownership?: string
  opened?: string
  closed?: string
  lastPayment?: string
  reported?: string
  /** Loan amount, or for a card the highest amount ever used. */
  sanctioned?: number
  limit?: number
  balance?: number
  overdue?: number
  emi?: number
  status?: string
  history: Mark[]
  /** The person said this account is not theirs. */
  notMine?: boolean
}

export interface Enquiry { id: string; lender: string; date?: string; purpose?: string; amount?: number; notMine?: boolean }

export interface Report {
  id: string
  bureau: Bureau
  date: string
  number?: string
  score?: number
  /** Date of birth on the report. A wrong one can pull a stranger's loans into the file. */
  born?: string
  bornWrong?: boolean
  accounts: Account[]
  enquiries: Enquiry[]
}

export const isCard = (a: Pick<Account, 'type'>) => /card/i.test(a.type) && !/kisan|loan on/i.test(a.type)
/** Days late as a number, or null when the lender sent a class or nothing for that month. */
export const daysLate = (code: string) => (/^\d+$/.test(code) ? +code : null)
/** Codes that mean trouble: any days late, or a class worse than standard. */
export const isLate = (code: string) => (daysLate(code) ?? 0) > 0 || /^(SMA|SUB|DBT|LSS)/.test(code)
export const day = (s: string) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Months between two "YYYY-MM..." strings. */
export const monthsApart = (a: string, b: string) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7))
