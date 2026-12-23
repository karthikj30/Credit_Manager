/** RBI reference dates since 1 July 2026: the 9th, 16th, 23rd and month end. */
const MID_MONTH_FILES = [9, 16, 23]

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const daysInMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()

/** Same day `n` months later; the 31st becomes the last day of a shorter month. */
export function addMonths(d: Date, n: number): Date {
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1)
  return new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), daysInMonth(first)))
}

/** Does something due on `day` of each month fall on this date? */
export const fallsOn = (date: Date, day: number) => date.getDate() === Math.min(day, daysInMonth(date))

export const dayDiff = (a: Date, b: Date) =>
  Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
    Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000)

/** Card payments can take a day or two to post, so we never count on same-day credit. */
export const POSTING_DAYS = 2

/**
 * Once posted, a payment is in the next file the lender sends.
 * Mid-month files must reach the bureau within 4 days, the month-end file by the 5th.
 */
export function reporting(paidOn: Date): { snapshot: Date; atBureau: Date } {
  const paid = addDays(paidOn, POSTING_DAYS)
  const mid = MID_MONTH_FILES.find((d) => d >= paid.getDate())
  if (mid) {
    const snapshot = new Date(paid.getFullYear(), paid.getMonth(), mid)
    return { snapshot, atBureau: addDays(snapshot, 4) }
  }
  return {
    snapshot: new Date(paid.getFullYear(), paid.getMonth() + 1, 0),
    atBureau: new Date(paid.getFullYear(), paid.getMonth() + 1, 5),
  }
}
