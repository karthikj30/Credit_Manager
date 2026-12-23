import type { Step } from '../engine/schedule'
import type { Profile } from '../engine/types'
import { date, percent, points, rupees, shortDate } from './format'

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
