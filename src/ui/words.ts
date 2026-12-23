import type { Step } from '../engine/schedule.ts'
import type { Profile } from '../engine/types.ts'
import { date, percent, points, rupees, shortDate } from './format.ts'

export const ROUTES = {
  fast: { name: 'Fastest', about: 'Reaches your target soonest' },
  cheap: { name: 'Cheapest', about: 'Loses the least to interest and fees' },
  light: { name: 'Fewest steps', about: 'Less to remember, a little slower' },
} as const

/** Plain words for one step: what to do, why it helps, and what to be careful about. */
export function describe(s: Step, p: Profile): { title: string; why: string; note?: string } {
  const gain = points(s.points)
  const worth = s.points < 1 ? 'Mostly saves you interest.' : `Worth ${gain}.`
  switch (s.kind) {
    case 'pay': {
      const over = (s.useAfter ?? 0) > 1
      return s.timing === 'early'
        ? { title: `Pay ${rupees(s.amount)} to ${s.name} early`, why: `This is spending you would pay for next month anyway. Paying before the snapshot means the bureau sees a lower balance. Worth ${gain} at that snapshot.` }
        : { title: `Pay ${rupees(s.amount)} to ${s.name}`, why: `On top of the minimum. Leaves the card ${percent(s.useAfter ?? 0)} full at month end${over ? ', still over its limit' : ''}. ${worth}` }
    }
    case 'arrears':
      return { title: `Clear the late ${rupees(s.amount)} on ${s.name}`, why: `Nothing else helps much while a payment is overdue. Leaving it unpaid would cost you ${gain} by the end of the plan.` }
    case 'dispute': {
      const e = p.errors.find((x) => x.id === s.ref)
      return e?.filed
        ? { title: `Check the correction: ${s.name}`, why: 'Your 30 days are up. If the report is still wrong, you are owed ₹100 for each extra day.' }
        : { title: `Dispute: ${s.name}`, why: `Free. The lender and bureau have 30 days to fix it, then owe you ₹100 a day. Worth ${gain} once corrected.` }
    }
    case 'settled':
      return s.amount === 0
        ? { title: `Check that "${s.name}" now says Closed`, why: 'The lender should have updated the bureau by now.' }
        : { title: `Pay off "${s.name}": ${rupees(s.amount)}`, why: `Turns "Settled" into "Closed" on your report. Worth ${gain}.`, note: 'Get the lender to confirm in writing that they will report it as Closed before you pay.' }
    case 'fdcard':
      return { title: `Open a card against a ${rupees(s.amount)} fixed deposit`, why: `Adds a second account to a short history. The deposit stays yours, but it is locked while the card is open. Worth ${gain}.`, note: 'Use it for one small bill and pay it in full. Skip this if you might need the money.' }
  }
}

export const seenBy = (s: Step) => `In the ${shortDate(s.snapshot)} snapshot, at the bureau by ${shortDate(s.atBureau)}`

export function disputeLetter(s: Step, p: Profile): string {
  const e = p.errors.find((x) => x.id === s.ref)
  const ask = e?.kind === 'inquiry' ? 'I did not apply for this credit and did not authorise the enquiry. Please remove it.'
    : e?.kind === 'late' ? 'This payment was not late. Please correct the payment history for this account.'
    : 'This entry does not reflect my account correctly. Please correct or remove it.'
  const deadline = new Date(s.date.getFullYear(), s.date.getMonth(), s.date.getDate() + 30)
  return `Subject: Request to correct my credit report

Date: ${date(s.date)} ${s.date.getFullYear()}

To the Grievance Officer,

My credit report contains the following incorrect entry:

  ${s.name}
  Lender and account or enquiry number: ____________________
  Report number and date: ____________________

${ask} I have attached the supporting documents.

Under RBI circular RBI/2023-24/72 of 26 October 2023, a complaint like this must be resolved within 30 calendar days of filing, which is ${date(deadline)} ${deadline.getFullYear()}. After that, compensation of ₹100 per calendar day is payable to me.

Please confirm in writing once the correction has been made.

Name: ____________________
Registered mobile number: ____________________`
}

export const BEFORE_PAYING = [
  'The lender agrees in writing that this amount clears the debt.',
  'The letter says they will report the account as Closed, not Settled, to all four bureaus.',
  'You pay the lender directly, by a method that leaves a record.',
  'You get a no dues certificate after paying, and keep it.',
]

export function settledLetter(s: Step, today = new Date()): string {
  return `Subject: Full payment of a settled account, and correction of its status

Date: ${date(today)} ${today.getFullYear()}

To the Nodal Officer,

  Account: ${s.name}
  Account number: ____________________

This account was closed for less than the full amount and is reported as Settled. I want to pay the rest, which I believe is ${rupees(s.amount)}.

Before I pay, please confirm in writing:

  1. The exact amount that clears this account in full, and the date it is valid until.
  2. That nothing more will be due after I pay it.
  3. That you will then report the account as Closed, with no amount due, to CIBIL, Experian, Equifax and CRIF High Mark.
  4. That you will send me a no dues certificate.

I will pay after I receive your confirmation.

Name: ____________________
Registered mobile number: ____________________`
}

/** Asks the user's own lender to match a lower rate, which costs nothing to try. */
export function matchLetter(owed: number, years: number, now: number, offer: number, today = new Date()): string {
  return `Subject: Request to lower the interest rate on my loan

Date: ${date(today)} ${today.getFullYear()}

To the Branch Manager,

  Loan account number: ____________________

I owe about ${rupees(owed)} on this loan, with ${years} ${years === 1 ? 'year' : 'years'} left, at ${now}% a year. Another lender has offered me ${offer}%.

I would like to stay with you. My credit score is ______. Please tell me in writing:

  1. The lowest rate you can give me now, and the date it would start.
  2. Any fee for changing the rate.
  3. My new EMI if the end date of the loan stays the same.

If you cannot come close to ${offer}%, please also send me the exact amount needed to close the loan and the list of my property or other papers you hold.

Name: ____________________
Registered mobile number: ____________________`
}
