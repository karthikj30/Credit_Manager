import { matchAccounts, likeness, lenderKey, SAME } from './match.ts'
import { day, daysLate, isCard, isLate, monthsApart, type Account, type Bureau, type Enquiry, type Report } from './types.ts'

/**
 * `clash`: the entry breaks the lenders' own reporting rules or contradicts another bureau.
 * `ask`: it looks odd, but only the borrower knows whether it is wrong.
 */
export type Level = 'clash' | 'ask'
export type FindingKind =
  | 'closed-owing' | 'open-paid' | 'date-order' | 'late-nothing-due' | 'due-not-late' | 'late-after-close' | 'jump' | 'before-open'
  | 'overdue-over-balance' | 'stale' | 'settled' | 'written-off' | 'duplicate' | 'no-limit'
  | 'split-closed' | 'split-late' | 'split-status' | 'split-limit' | 'missing' | 'only-here' | 'not-mine' | 'enquiry' | 'birth'

export interface Finding {
  /** Stays the same across reports, so a later report can show whether it was fixed. */
  key: string
  kind: FindingKind
  level: Level
  bureau: Bureau
  reportId: string
  accountId?: string
  enquiryId?: string
  lender: string
  title: string
  why: string
  /** The exact fields that prove it. */
  proof: [string, string][]
  /** The correction to request. */
  fix: string
  /** Papers that settle it. */
  papers: string
  rule: keyof typeof RULES
  weight: number
}

const UCRF = 'https://www.experian.in/wp-content/uploads/sites/27/2025/05/Uniform-Credit-Reporting-Format-Consumer-Repository.pdf'
const RBI_2025 = 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13154&Mode=0'
export const RULES = {
  closed: { text: 'Lenders’ reporting format: a closing date may be sent only when the balance is zero.', url: UCRF },
  dates: { text: 'Lenders’ reporting format: opened, last paid, closed and reported must come in that order.', url: UCRF },
  late: { text: 'Lenders’ reporting format: on a loan, days late and amount overdue must both be zero or both be above zero.', url: UCRF },
  history: { text: 'Lenders’ reporting format: days late is counted up to the reporting date. So it cannot grow faster than the calendar, or exist before the account opens or after it closes.', url: UCRF },
  overdue: { text: 'CIBIL’s guide to its report: the balance includes the overdue part, so overdue cannot be larger.', url: 'https://www.thewealthwisher.com/wp-content/uploads/docs/CIBIL_CIR.pdf' },
  fresh: { text: 'RBI: lenders must send a full file as of every month end, due by the 5th.', url: RBI_2025 },
  settled: { text: 'RBI: “settled” is only for people who could not repay. Wrong or contested charges must be marked “disputed”.', url: RBI_2025 },
  all: { text: 'RBI: a lender must send its borrowers’ data to all four bureaus.', url: RBI_2025 },
  right: { text: 'Law (CICRA section 21): you may ask for any wrong entry to be corrected, and it must be done within 30 days.', url: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554' },
} as const

const rupees = (n?: number) => (n === undefined ? 'not shown' : `₹${n.toLocaleString('en-IN')}`)
export const showDate = (s?: string) => (s ? day(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'not shown')
export const showMonth = (s: string) => day(`${s}-01`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
const gone = (a: Account) => /written|settle|suit|wil?lful/i.test(a.status ?? '')
const kindOf = (a: Account) => (/loan|card|overdraft|account/i.test(a.type) ? a.type.toLowerCase() : isCard(a) ? 'card' : 'loan')
const daysFrom = (a: string, b: string) => Math.round((day(b).getTime() - day(a).getTime()) / 86_400_000)
const number = (a: Account) => (/\d/.test(a.number ?? '') ? a.number : undefined)
export const keyOf = (kind: string, bureau: string, a: Account) => [kind, bureau, lenderKey(a.lender), number(a)?.slice(-4) ?? '', a.opened ?? ''].join('|')

function checkAccount(r: Report, a: Account): Finding[] {
  const out: Finding[] = []
  const who = `${a.lender} ${kindOf(a)}`
  const add = (kind: FindingKind, level: Level, weight: number, title: string, why: string, proof: [string, string][], fix: string, papers: string, rule: Finding['rule']) =>
    out.push({ key: keyOf(kind, r.bureau, a), kind, level, bureau: r.bureau, reportId: r.id, accountId: a.id, lender: a.lender, title, why, proof, fix, papers, rule, weight })
  if (a.notMine) {
    add('not-mine', 'clash', 10, `${who}: you say this is not yours`, 'A stranger’s loan, or one taken in your name, counts against you until it is removed.',
      [['Account', number(a) ?? 'number not shown'], ['Opened', showDate(a.opened)], ['Balance', rupees(a.balance)]],
      'I did not open this account. Please remove it, and share the application papers the lender holds.', 'ID proof. If someone used your identity, a police or cybercrime complaint.', 'right')
    return out
  }
  const h = a.history
  const owing = Math.max(a.balance ?? 0, a.overdue ?? 0)

  if (a.closed && owing > 0) add('closed-owing', 'clash', 9, `${who} is closed but still shows money owed`, 'Lenders see an unpaid debt on an account that has ended.',
    [['Closed on', showDate(a.closed)], ['Balance', rupees(a.balance)], ['Overdue', rupees(a.overdue)]],
    'This account is closed. Please report the balance and overdue amount as zero.', 'Closure letter or No Dues Certificate.', 'closed')

  if (!a.closed && !isCard(a) && a.balance === 0 && !gone(a)) add('open-paid', 'ask', 8, `${who} has a zero balance but is still marked open`, 'A finished loan should show a closing date. Until it does, lenders may count its EMI against you.',
    [['Balance', rupees(0)], ['Closed on', 'not shown'], ['Last payment', showDate(a.lastPayment)]],
    'I have repaid this loan in full. Please report it as closed, with the closing date.', 'No Dues Certificate, or a loan statement showing a zero balance.', 'closed')

  const order: [string, string | undefined][] = [['Opened', a.opened], ['Last payment', a.lastPayment], ['Closed on', a.closed], ['Reported', a.reported]]
  const known = order.filter((x): x is [string, string] => !!x[1])
  const bad = known.findIndex((x, i) => i > 0 && x[1] < known[i - 1][1])
  if (bad > 0) add('date-order', 'clash', 4, `${who} has dates that cannot all be true`, `“${known[bad][0]}” comes before “${known[bad - 1][0]}”.`,
    known.map(([k, v]) => [k, showDate(v)]), 'These dates contradict each other. Please check them against your records and correct them.', 'Loan statement or closure letter showing the right dates.', 'dates')

  // Only a plain number for the same month as the report date can be set against the overdue amount.
  const newest = h[0]
  const current = newest && a.reported && newest.month === a.reported.slice(0, 7) && !a.closed ? daysLate(newest.code) : null
  if (!isCard(a) && current !== null && a.overdue !== undefined && !gone(a)) {
    if (current > 0 && a.overdue === 0) add('late-nothing-due', 'clash', 8, `${who} is marked ${current} days late with nothing overdue`, 'If nothing is overdue, the payment cannot be late.',
      [[showMonth(newest.month), `${current} days late`], ['Overdue', rupees(0)]], `Nothing is overdue on this loan. Please correct the days-late entry for ${showMonth(newest.month)} to 000.`, 'Bank statement showing the EMI was paid.', 'late')
    if (current === 0 && a.overdue > 0) add('due-not-late', 'clash', 7, `${who} shows money overdue but also says you are on time`, 'Both cannot be right, and the overdue amount hurts you.',
      [[showMonth(newest.month), 'on time'], ['Overdue', rupees(a.overdue)]], 'The payment history says I am on time. Please correct the overdue amount to zero.', 'Bank statement showing the EMI was paid.', 'late')
  }

  if (a.overdue !== undefined && a.balance !== undefined && a.overdue > a.balance && a.balance >= 0 && !a.closed) add('overdue-over-balance', 'clash', 5, `${who} shows more overdue than you owe in total`, 'The overdue amount is part of the balance, so it cannot be bigger.',
    [['Balance', rupees(a.balance)], ['Overdue', rupees(a.overdue)]], 'The overdue amount is larger than the full balance. Please correct both.', 'Latest statement.', 'overdue')

  if (a.closed) {
    const after = h.filter((m) => m.month > a.closed!.slice(0, 7) && isLate(m.code))
    if (after.length) add('late-after-close', 'clash', 8, `${who} has late marks after it was closed`, 'You cannot miss a payment on an account that no longer exists.',
      [['Closed on', showDate(a.closed)], ...after.slice(0, 4).map((m): [string, string] => [showMonth(m.month), m.code])], 'Please remove every entry dated after the closing date.', 'Closure letter or No Dues Certificate.', 'history')
  }
  if (a.opened) {
    const early = h.filter((m) => m.month < a.opened!.slice(0, 7) && isLate(m.code))
    if (early.length) add('before-open', 'clash', 7, `${who} has late marks from before it was opened`, 'These may belong to someone else’s account.',
      [['Opened', showDate(a.opened)], ...early.slice(0, 4).map((m): [string, string] => [showMonth(m.month), m.code])], 'Please remove every entry dated before the opening date.', 'Loan agreement or sanction letter.', 'history')
  }
  // From the first day of one month to the last day of the next is at most 62 days, plus 31 for each month skipped.
  const plain = h.map((m) => ({ ...m, late: daysLate(m.code) })).filter((m) => m.late !== null).reverse()
  for (let i = 1; i < plain.length; i++) {
    const room = 31 * (monthsApart(plain[i - 1].month, plain[i].month) + 1)
    if (plain[i].late! - plain[i - 1].late! > room) {
      add('jump', 'clash', 7, `${who} jumps from ${plain[i - 1].late} to ${plain[i].late} days late too fast`, `There are at most ${room} days between those two entries.`,
        [[showMonth(plain[i - 1].month), `${plain[i - 1].late} days late`], [showMonth(plain[i].month), `${plain[i].late} days late`]],
        `The days-late entry for ${showMonth(plain[i].month)} is not possible given the one before it. Please check it against my repayment record and correct it.`, 'Bank statements for those two months.', 'history')
      break
    }
  }

  if (!a.closed && a.reported && !gone(a) && daysFrom(a.reported, r.date) > 65) add('stale', 'clash', 3 + (a.overdue ? 3 : 0), `${who} was last updated on ${showDate(a.reported)}`, 'Anything you have paid since then is missing from this report.',
    [['Last reported', showDate(a.reported)], ['Report date', showDate(r.date)]], 'Please send up-to-date figures for this account.', 'Latest statement.', 'fresh')

  if (/settle/i.test(a.status ?? '')) add('settled', 'ask', 9, `${who} is marked “${a.status}”`, 'This is right only if the lender let you pay less because you could not afford the full amount.',
    [['Status', a.status!], ['Balance', rupees(a.balance)]], 'I did not settle this account for less because of hardship. Please correct the status.', 'Proof of full payment, or your earlier complaint about the contested charge.', 'settled')
  else if (/written/i.test(a.status ?? '') && !/post|closed/i.test(a.status ?? '') && !a.balance) add('written-off', 'ask', 9, `${who} says “${a.status}” but nothing is owed`, 'If you have since paid it all, the status should say so.',
    [['Status', a.status!], ['Balance', rupees(a.balance)]], 'I have paid this account in full. Please update the written-off status to show it is closed.', 'No Dues Certificate or payment receipt.', 'right')

  if (isCard(a) && !a.closed && a.limit === undefined && a.balance) add('no-limit', 'ask', 3, `${who} shows no credit limit`, 'Without a limit, nobody can see that you use only part of it. Check that it is missing on the report itself.',
    [['Limit', 'not shown'], ['Balance', rupees(a.balance)]], 'Please report the credit limit on this card.', 'Card statement showing the limit.', 'right')
  return out
}

function duplicates(r: Report): Finding[] {
  const out: Finding[] = []
  r.accounts.forEach((a, i) => r.accounts.slice(i + 1).forEach((b) => {
    if (a.notMine || b.notMine || likeness(a, b) < 0.9 || !a.opened || !b.opened) return
    out.push({ key: keyOf('duplicate', r.bureau, b), kind: 'duplicate', level: 'ask', bureau: r.bureau, reportId: r.id, accountId: b.id, lender: b.lender,
      title: `${b.lender} ${kindOf(b)} seems to be listed twice`, why: 'A debt counted twice makes you look twice as borrowed.',
      proof: [['First entry', `${a.lender}, ${number(a) ?? 'no number'}, ${showDate(a.opened)}`], ['Second entry', `${b.lender}, ${number(b) ?? 'no number'}, ${showDate(b.opened)}`]],
      fix: 'This account appears twice. Please keep one entry and remove the other.', papers: 'Loan statement or agreement showing there is only one account.', rule: 'right', weight: 7 })
  }))
  return out
}

const enquiryFinding = (r: Report, e: Enquiry): Finding => ({
  key: ['enquiry', r.bureau, lenderKey(e.lender), e.date ?? ''].join('|'), kind: 'enquiry', level: 'clash', bureau: r.bureau, reportId: r.id, enquiryId: e.id, lender: e.lender,
  title: `${e.lender} checked your report, and you did not apply`, why: 'It counts as an application, and it can be the first sign of someone using your identity.',
  proof: [['Date', showDate(e.date)], ['For', e.purpose ?? 'not shown'], ['Amount', rupees(e.amount)]],
  fix: 'I did not apply for this credit or allow this enquiry. Please remove it, and tell me what consent the lender holds.', papers: 'ID proof.', rule: 'right', weight: 4,
})

/** One wrong birth date can merge two people's files, and wrong loans keep coming back until it is fixed. */
function birth(reports: Report[]): Finding[] {
  const make = (r: Report, level: Level, proof: [string, string][], title: string): Finding => ({
    key: `birth|${r.bureau}|${r.born}`, kind: 'birth', level, bureau: r.bureau, reportId: r.id, lender: 'Personal details', title,
    why: 'A wrong date of birth can mix a stranger’s loans into your file. Fix this first, or removed loans may come back.', proof,
    fix: 'My date of birth is wrong on this report. Please correct it. This field is held by the bureau, not by a lender. Please also check that no other person’s accounts are linked to my file.',
    papers: 'PAN card, Aadhaar or passport showing the right date.', rule: 'right', weight: 11,
  })
  const known = reports.filter((r) => r.born)
  const right = known.filter((r) => !r.bornWrong)
  const differ = new Set(right.map((r) => r.born)).size > 1
  const all = known.map((r): [string, string] => [r.bureau, showDate(r.born)])
  return known.flatMap((r) => (r.bornWrong ? [make(r, 'clash', all, `Your date of birth is wrong at ${r.bureau}`)]
    : differ ? [make(r, 'ask', all, `Is ${showDate(r.born)} your date of birth? ${r.bureau} says so`)] : []))
}

/** What two bureaus say about the same account, where they cannot both be right. */
export function compare(a: Report, b: Report): Finding[] {
  const out: Finding[] = []
  const { pairs, onlyA, onlyB } = matchAccounts(a.accounts.filter((x) => !x.notMine), b.accounts.filter((x) => !x.notMine))
  const add = (kind: FindingKind, level: Level, r: Report, x: Account, other: Bureau, weight: number, title: string, why: string, proof: [string, string][], fix: string, papers: string, rule: Finding['rule']) =>
    out.push({ key: `${keyOf(kind, r.bureau, x)}|${other}`, kind, level, bureau: r.bureau, reportId: r.id, accountId: kind === 'missing' ? undefined : x.id, lender: x.lender, title, why, proof, fix, papers, rule, weight })

  for (const [x, y] of pairs) {
    // Closed at one bureau, open at the other. The other copy only counts if it was updated after the closing date.
    for (const [shut, open, rs, ro] of [[x, y, a, b], [y, x, b, a]] as const) {
      if (shut.closed && !open.closed && (open.reported ?? ro.date) > shut.closed && daysFrom(shut.closed, open.reported ?? ro.date) > 45)
        add('split-closed', 'clash', ro, open, rs.bureau, 10, `${open.lender} ${kindOf(open)}: ${rs.bureau} says closed, ${ro.bureau} says open`, `Your ${rs.bureau} report is written proof that ${ro.bureau} is out of date.`,
          [[rs.bureau, `closed ${showDate(shut.closed)}`], [ro.bureau, `open, balance ${rupees(open.balance)}`]],
          `${rs.bureau} already shows this account as closed on ${showDate(shut.closed)}. Please correct your record to match.`, `Your ${rs.bureau} report, plus the closure letter.`, 'closed')
    }
    // Late at one bureau, on time at the other, in the same month.
    const theirs = new Map(y.history.map((m) => [m.month, m.code]))
    const split = x.history.flatMap((m) => {
      const p = daysLate(m.code), q = daysLate(theirs.get(m.month) ?? '')
      return p !== null && q !== null && (p === 0) !== (q === 0) && Math.max(p, q) >= 5 ? [{ month: m.month, p, q }] : []
    })
    for (const worse of [0, 1] as const) {
      const months = split.filter((s) => (worse ? s.q > 0 : s.p > 0))
      if (!months.length) continue
      const [r, acc, other] = worse ? [b, y, a] : [a, x, b]
      add('split-late', 'clash', r, acc, other.bureau, 9, `${acc.lender} ${kindOf(acc)}: ${r.bureau} says late, ${other.bureau} says on time`, `Both got their data from the same lender for the same ${months.length > 1 ? 'months' : 'month'}.`,
        months.slice(0, 4).map((s) => [showMonth(s.month), `${a.bureau} ${s.p} days, ${b.bureau} ${s.q} days`]),
        `${other.bureau} shows this account as on time in ${months.map((s) => showMonth(s.month)).join(', ')}. Please check the lender’s record and correct yours.`, `Your ${other.bureau} report, plus bank statements for those months.`, 'right')
    }
    for (const [bad, good, rb, rg] of [[x, y, a, b], [y, x, b, a]] as const) {
      if (gone(bad) && !gone(good) && (good.reported ?? '') >= (bad.reported ?? ''))
        add('split-status', 'clash', rb, bad, rg.bureau, 10, `${bad.lender} ${kindOf(bad)}: “${bad.status}” only at ${rb.bureau}`, `${rg.bureau} has newer data from the same lender and shows no such mark.`,
          [[rb.bureau, bad.status!], [rg.bureau, good.status ?? 'no such mark']], `${rg.bureau} shows no “${bad.status}” mark. Please check with the lender and correct the status.`, `Your ${rg.bureau} report, plus a No Dues Certificate if you have one.`, 'right')
    }
    if (x.limit && y.limit && Math.abs(x.limit - y.limit) > 0.05 * Math.max(x.limit, y.limit)) {
      const [low, r, other, high] = x.limit < y.limit ? [x, a, b, y] : [y, b, a, x]
      add('split-limit', 'ask', r, low, other.bureau, 5, `${low.lender} ${kindOf(low)} has a lower limit at ${r.bureau}`, 'A limit that is too low makes the card look fuller than it is.',
        [[r.bureau, rupees(low.limit)], [other.bureau, rupees(high.limit)]], `The correct credit limit is ${rupees(high.limit)}. Please update it.`, 'Card statement showing the limit.', 'right')
    }
  }
  // A clean account missing from one bureau is history the borrower is not getting credit for.
  for (const [list, has, lacks] of [[onlyA, a, b], [onlyB, b, a]] as const) for (const x of list) {
    if (!x.opened || daysFrom(x.opened, lacks.date) < 75 || (x.closed && daysFrom(x.closed, lacks.date) > 365 * 3)) continue
    // A second copy of a listed account is a duplicate, not an account the other bureau lacks.
    if (has.accounts.some((o) => o !== x && likeness(o, x) >= 0.9)) continue
    const clean = !gone(x) && !x.overdue && !x.history.some((m) => isLate(m.code))
    // A troubled account that only one bureau knows may belong to a stranger.
    if (!clean) add('only-here', 'ask', has, x, lacks.bureau, 8, `${x.lender} ${kindOf(x)} is only on your ${has.bureau} report`, `${lacks.bureau} has never heard of it, and it hurts you here. Do you recognise it?`,
      [['Opened', showDate(x.opened)], ['Balance', rupees(x.balance)], [lacks.bureau, 'not listed']], 'I do not recognise this account. Please remove it, or share the application papers the lender holds.', `ID proof, and your ${lacks.bureau} report.`, 'right')
    if (clean) add('missing', 'ask', lacks, x, has.bureau, 5, `${x.lender} ${kindOf(x)} is missing at ${lacks.bureau}`, 'You pay this on time, and one bureau does not know. Worth fixing if a lender uses that bureau.',
      [[has.bureau, `opened ${showDate(x.opened)}, no late payments`], [lacks.bureau, 'not listed']], `Please ask the lender to report this account to ${lacks.bureau}. ${has.bureau} already lists it.`, `Your ${has.bureau} report.`, 'all')
  }
  return out
}

/** Everything that looks wrong, most harmful first. One pass per account, then one comparison per pair of bureaus. */
export function audit(reports: Report[]): Finding[] {
  const out = reports.flatMap((r) => [
    ...r.accounts.flatMap((a) => checkAccount(r, a)), ...duplicates(r), ...r.enquiries.filter((e) => e.notMine).map((e) => enquiryFinding(r, e)),
  ])
  reports.forEach((a, i) => reports.slice(i + 1).forEach((b) => { if (a.bureau !== b.bureau) out.push(...compare(a, b)) }))
  out.push(...birth(reports))
  // If another bureau proves the loan is closed, the weaker "zero balance but open" question adds nothing.
  const proven = new Set(out.filter((f) => f.kind === 'split-closed').map((f) => `${f.reportId}|${f.accountId}`))
  const seen = new Set<string>()
  return out
    .filter((f) => !(f.kind === 'open-paid' && proven.has(`${f.reportId}|${f.accountId}`)))
    .sort((p, q) => (p.level === q.level ? q.weight - p.weight : p.level === 'clash' ? -1 : 1))
    .filter((f) => !seen.has(f.key) && seen.add(f.key))
}

export interface Change { score?: [number, number]; newAccounts: Account[]; newEnquiries: Enquiry[] }
/** What is new since the last report from the same bureau. */
export function changes(old: Report, now: Report): Change {
  const { onlyB } = matchAccounts(old.accounts, now.accounts)
  const seen = new Set(old.enquiries.map((e) => `${lenderKey(e.lender)}|${e.date}`))
  return {
    score: old.score && now.score ? [old.score, now.score] : undefined, newAccounts: onlyB,
    newEnquiries: now.enquiries.filter((e) => !seen.has(`${lenderKey(e.lender)}|${e.date}`)),
  }
}
/** Is the problem behind a complaint still on a newer report? Compares the claim's account, not its position. */
export function stillThere(f: Finding, old: Report, now: Report): boolean {
  const list = checkAll(now)
  if (f.kind === 'birth') return now.born === old.born
  if (f.enquiryId) return now.enquiries.some((e) => lenderKey(e.lender) === lenderKey(f.lender) && f.key.endsWith(`|${e.date}`))
  const was = old.accounts.find((a) => a.id === f.accountId)
  if (f.kind === 'missing') return !now.accounts.some((a) => sameish(a, f))
  if (!was) return false
  const alike = now.accounts.map((a) => ({ a, like: likeness(was, a) })).filter((x) => x.like >= SAME).sort((x, y) => y.like - x.like)
  if (!alike.length) return false
  const is = alike[0].a
  switch (f.kind) {
    case 'not-mine': case 'only-here': return true
    case 'duplicate': return alike.filter((x) => x.like >= 0.9).length > 1
    case 'split-closed': return !is.closed
    case 'split-status': case 'settled': case 'written-off': return gone(is) && is.status === was.status
    case 'split-limit': return is.limit === was.limit
    case 'split-late': case 'jump': {
      const before = new Map(was.history.map((m) => [m.month, m.code]))
      return is.history.some((m) => isLate(m.code) && before.get(m.month) === m.code)
    }
    default: return list.some((x) => x.kind === f.kind && x.accountId === is.id)
  }
}
const checkAll = (r: Report) => [...r.accounts.flatMap((a) => checkAccount(r, a)), ...duplicates(r)]
const sameish = (a: Account, f: Finding) => lenderKey(a.lender) === lenderKey(f.lender)

/** Everything wrong with one account, or one enquiry. One case is one complaint. */
export interface Case { id: string; findings: Finding[]; level: Level }
export function toCases(findings: Finding[]): Case[] {
  const groups = new Map<string, Finding[]>()
  for (const f of findings) {
    const id = `${f.reportId}|${f.accountId ?? f.key}`
    groups.set(id, [...(groups.get(id) ?? []), f])
  }
  return [...groups].map(([id, list]) => ({ id, findings: list, level: list[0].level }))
}
