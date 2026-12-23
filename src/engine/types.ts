export interface Card {
  id: string
  name: string
  limit: number
  balance: number
  /** What you normally put on this card each month. */
  spend: number
  /** Monthly interest on carried balance, e.g. 0.035 for 3.5%. */
  rate: number
  dueDay: number
  /** Amount already past its due date. It is part of `balance`. */
  overdue: number
}

export interface Loan {
  id: string
  name: string
  emi: number
  dueDay: number
  monthsLeft: number
  /** Missed EMIs still unpaid. */
  overdue: number
}

export interface Bill { id: string; name: string; amount: number; day: number }

/** An old debt the lender closed for less than was owed. */
export interface Settled {
  id: string
  name: string
  shortfall: number
  /** Paid at the last check-in; the bureau has yet to show it. */
  paid?: boolean
}

/** Something on the report the user says is wrong. */
export interface ReportError {
  id: string
  name: string
  kind: 'late' | 'inquiry' | 'account'
  /** Dispute already sent; waiting for the correction. */
  filed?: boolean
}

export interface Profile {
  score: number
  target: number
  months: number
  cash: number
  buffer: number
  salary: number
  salaryDay: number
  /** Everyday cash/UPI spending per month, assumed to be spread evenly. */
  living: number
  bills: Bill[]
  cards: Card[]
  loans: Loan[]
  settled: Settled[]
  errors: ReportError[]
  /** How many months ago each lender enquiry happened. */
  inquiries: number[]
  /** Late payments on the report in the last 24 months, including wrong ones. */
  lateCount: number
  monthsSinceLate: number
  oldestMonths: number
  /** Total on-time payments on the report, across accounts. */
  onTime: number
}

export interface Limits {
  /** One-off actions the user ruled out. */
  blocked: string[]
  /** Most the user will pay beyond the minimums, by plan month. */
  caps: Record<number, number>
}

export type RouteId = 'fast' | 'cheap' | 'light'

/** One-off action, as opposed to a monthly card payment. */
export interface Task {
  id: string
  kind: 'arrears' | 'dispute' | 'settled' | 'fdcard'
  ref: string
  name: string
  cost: number
  /** Months before the bureau can show the result. */
  lag: number
  needs: string[]
}
