import { addDays, dayDiff } from '../engine/dates.ts'
import { RULES, showDate, type Finding } from './audit.ts'
import { day, iso, type Bureau, type Report } from './types.ts'

/** A complaint about one account or enquiry. `seen` is the newest report that still shows the problem. */
export interface Claim {
  id: string; findings: Finding[]; account?: string; report: Pick<Report, 'number' | 'date' | 'id'>
  filed: string; status: 'open' | 'fixed' | 'refused'; ended?: string; seen?: string
}

export const LENDER_DAYS = 21
export const TOTAL_DAYS = 30
export const PER_DAY = 100

/** Where a complaint stands. RBI circular RBI/2023-24/72: ₹100 for each calendar day after the 30th. */
export function clock(c: Claim, today: Date) {
  const start = day(c.filed)
  const day0 = Math.max(0, dayDiff(start, c.status === 'open' || !c.ended ? today : day(c.ended)))
  const late = Math.max(0, day0 - TOTAL_DAYS)
  return { day: day0, late, owed: late * PER_DAY, lenderBy: addDays(start, LENDER_DAYS), dueBy: addDays(start, TOTAL_DAYS) }
}

export const DESKS: Record<Bureau, { name: string; url: string; how: string }> = {
  CIBIL: { name: 'TransUnion CIBIL Limited', url: 'https://www.cibil.com/', how: 'Log in and open the dispute centre.' },
  Experian: { name: 'Experian Credit Information Company of India Private Limited', url: 'https://www.experian.in/consumer/consumer-services/', how: 'Choose “Raise a dispute”, or call 022-68165681.' },
  Equifax: { name: 'Equifax Credit Information Services Private Limited', url: 'https://www.equifax.co.in/en/support/consumer-grievance-redressal', how: 'Use the online form, or email ecissupport@equifax.com.' },
  CRIF: { name: 'CRIF High Mark Credit Information Services Private Limited', url: 'https://cir.crifhighmark.com/Inquiry/B2C/disputeMain.action', how: 'Use the dispute page with your report number.' },
}
export const OMBUDSMAN = 'https://cms.rbi.org.in'

export type LetterKind = 'complain' | 'claim' | 'ombudsman'
export function letter(kind: LetterKind, c: Claim, today: Date): { subject: string; body: string } {
  const f = c.findings[0]
  const t = clock(c, today)
  /** A wrong birth date is the bureau's own mistake, so no lender is involved. */
  const own = f.kind === 'birth'
  const copy = own ? '' : `Copy to: the nodal officer, ${f.lender}\n`
  const desk = DESKS[f.bureau]
  const each = (line: (x: Finding) => string) => [...new Set(c.findings.map(line))].filter(Boolean)
  const facts = each((x) => x.proof.map(([k, v]) => `  ${k}: ${v}`).join('\n')).join('\n\n')
  const fixes = each((x) => x.fix).join('\n')
  const rules = each((x) => (x.rule === 'right' ? '' : `  ${RULES[x.rule].text}`)).join('\n')
  const about = `Bureau: ${desk.name}\nReport number: ${c.report.number ?? '____________________'} (dated ${showDate(c.report.date)})${own ? '' : `\nLender: ${f.lender}`}${own || f.enquiryId ? '' : `\nAccount number: ${c.account ?? '____________________'}`}`
  const sign = 'Name: ____________________\nMobile number on my credit file: ____________________'
  const bank = 'Bank account or UPI ID for the compensation: ____________________'
  if (kind === 'complain') return {
    subject: `Correction request: ${own ? 'wrong date of birth on my credit report' : `${f.lender}, ${f.enquiryId ? 'enquiry I did not make' : 'wrong entry on my credit report'}`}`,
    body: `To the Grievance Officer, ${desk.name}\n${copy}Date: ${showDate(iso(today))}\n\n${about}\n\nWhat the report says:\n${facts}\n\n${rules && `Rules that apply:\n${rules}\n\n`}What I ask for:\n${fixes}\n\nI attach:\n${each((x) => `  ${x.papers}`).join('\n')}\n\nPlease correct this within 30 calendar days, by ${showDate(iso(addDays(today, TOTAL_DAYS)))}, and send me the corrected report. If you refuse, please give me the reason in writing. After 30 days I am entitled to ₹100 per calendar day under RBI circular RBI/2023-24/72 of 26 October 2023.\n\n${bank}\n\n${sign}`,
  }
  if (kind === 'claim') return {
    subject: `Compensation due: correction request of ${showDate(c.filed)} not resolved`,
    body: `To the Grievance Officer, ${desk.name}\n${copy}Date: ${showDate(iso(today))}\n\n${about}\nComplaint number: ____________________\n\nI asked for this correction on ${showDate(c.filed)}. The 30 days ended on ${showDate(iso(t.dueBy))}, and it is not resolved. Today is day ${t.day}.\n\nCompensation so far: ${t.late} days × ₹100 = ₹${t.owed.toLocaleString('en-IN')}. It grows by ₹100 a day until you send me the corrected report, and must be paid within five working days after that (RBI circular RBI/2023-24/72).\n\n${fixes}\n\n${bank}\n\n${sign}`,
  }
  return {
    subject: `Complaint against ${desk.name}: credit report not corrected`,
    body: `Complaint against: ${desk.name}${own ? '' : `, and ${f.lender}`}\n\n${about}\nFirst complaint sent: ${showDate(c.filed)}\nComplaint number: ____________________\nReply received: ${c.status === 'refused' ? 'refused' : 'none, or not satisfactory'}\n\nWhat is wrong:\n${facts}\n\n${fixes}\n\nWhat I ask for:\n  1. The correction above.\n  2. Compensation of ₹100 for each day after ${showDate(iso(t.dueBy))}${t.owed ? `, ₹${t.owed.toLocaleString('en-IN')} as of today` : ''}.\n\nI have not taken this matter to a court or any other forum.\n\n${sign}`,
  }
}

/** Reminders for day 21 and day 31 as a calendar file. */
export function calendar(c: Claim): string {
  const t = clock(c, day(c.filed))
  const stamp = (d: Date) => iso(d).replaceAll('-', '')
  const event = (id: string, on: Date, text: string) => `BEGIN:VEVENT\r\nUID:${id}-${c.filed}-${c.id.replace(/[^a-z0-9]/gi, '')}@raasta\r\nDTSTAMP:${stamp(day(c.filed))}T000000Z\r\nDTSTART;VALUE=DATE:${stamp(on)}\r\nSUMMARY:${text.replace(/([,;\\])/g, '\\$1')}\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Raasta\r\nTRIGGER:PT9H\r\nEND:VALARM\r\nEND:VEVENT\r\n`
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Raasta//EN\r\n${event('a', t.lenderBy, `${c.findings[0].lender}: lender’s 21 days are up, check for a reply`)}${event('b', addDays(t.dueBy, 1), `${c.findings[0].lender}: ₹100 a day is now owed, send the claim letter`)}END:VCALENDAR\r\n`
}
