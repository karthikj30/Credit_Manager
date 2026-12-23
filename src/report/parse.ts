import { iso, type Account, type Bureau, type Enquiry, type Mark, type Report } from './types.ts'

/** A run of text on the page. `y` grows downwards across all pages. */
export interface Piece { text: string; x: number; w: number; y: number; size: number }
interface Cell { text: string; x: number; end: number; size: number }
type Row = Cell[]

type Field = 'lender' | 'number' | 'type' | 'ownership' | 'opened' | 'closed' | 'lastPayment' | 'reported' |
  'sanctioned' | 'limit' | 'balance' | 'overdue' | 'emi' | 'status'
type Kind = 'text' | 'date' | 'money'

/**
 * The four bureaus print the same facts under different names and in different places. So we look for
 * labels, not positions: a new layout works as long as it uses one of these names.
 */
const LABELS: [Field, Kind, string][] = [
  ['lender', 'text', 'member name|credit grantor|institution(?: name)?|lender(?: name)?|name of (?:the )?lender|bank name'],
  ['number', 'text', 'account number|account no\\.?|account #|a/c no\\.?|acct no\\.?'],
  ['type', 'text', 'account type|type of account|loan type|type'],
  ['ownership', 'text', 'ownership(?: type| indicator)?|responsibility'],
  ['opened', 'date', 'date opened(?:/ ?disbursed)?|opened(?: on| date)?|open date|disburse?d date|disbursement date|date of opening'],
  ['closed', 'date', 'date closed|closed(?: on| date)?|closing date|date of closure'],
  ['lastPayment', 'date', 'date of last payment|last payment date|last payment(?: made)?|last paid(?: date| on)?'],
  ['reported', 'date', 'date reported and certified|date reported|reported(?: on| date)?|last reported(?: date)?|info\\.? as of|information as of'],
  ['limit', 'money', 'credit limit(?: amount)?|cc limit'],
  ['sanctioned', 'money', 'sanctioned amount|sanction(?:ed)? amt\\.?(?: ?/ ?highest credit)?|sanctioned|high(?:est)? credit(?: amount)?|disbursed (?:amt\\.?(?:/high credit)?|amount)|loan amount'],
  ['balance', 'money', 'current balance|current bal\\.?|outstanding balance|balance amount|balance'],
  ['overdue', 'money', 'amount overdue|overdue amount|overdue amt\\.?|amount past due|past due amount|overdue'],
  ['emi', 'money', 'emi amount|emi|instal?lment amount|instal?lment amt\\.?(?:/freq)?|monthly payment(?: amount)?'],
  ['status', 'text', 'account status|credit facility status|written[- ]off and settled status|suit filed ?/ ?wil?lful default|status'],
]
/** Labels we recognise only so their text is never mistaken for a value. */
const OTHER = 'cash limit|actual payment(?: amount)?|payment frequency|repayment tenure|interest rate|rate of interest|collateral(?: value| type)?|value of collateral|type of collateral|written[- ]?off(?: amt\\.?| amount)?(?: ?\\((?:total|principal)\\))?|settlement amount|payment start date|payment end date|last delinquen\\w+|security (?:type|status)|account remarks|occupation|income|terms|tenure|account|dates|amounts|enquiry|member|principal write[- ]?off amt\\.?|total write[- ]?off amt\\.?|settlement amt\\.?'
const SCAN = new RegExp(`(?<![a-z0-9])(?:${LABELS.map(([, , p], i) => `(?<f${i}>${p})`).join('|')}|(?<other>${OTHER}))(?![a-z0-9])(?<colon>\\s*:)?`, 'gi')

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const pad = (n: number | string) => String(n).padStart(2, '0')
const fullYear = (y: string) => (y.length === 4 ? y : `${+y > 60 ? 19 : 20}${y}`)
const DATE = /(?<!\d)(\d{1,2})[-/. ](\d{1,2}|[a-z]{3,9})[-/., ]+(\d{4}|\d{2})(?!\d)/i

export function parseDate(s: string): string | undefined {
  const m = DATE.exec(s)
  if (!m) return
  const month = /\d/.test(m[2]) ? +m[2] : MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1
  const d = new Date(+fullYear(m[3]), month - 1, +m[1])
  return month >= 1 && d.getMonth() === month - 1 && d.getDate() === +m[1] ? iso(d) : undefined
}
export function parseMoney(s: string): number | undefined {
  const m = /^\s*(?:₹|rs\.?|inr)?\s*(-?\d[\d,]*)(?:\.\d+)?(?:\s*\/-)?(?=$|\s|\/)/i.exec(s)
  return m && !DATE.test(s) ? Math.max(0, +m[1].replaceAll(',', '')) : undefined
}
const blank = (s: string) => !s || /^(-+|n\/?a|nil|not (reported|available|applicable))$/i.test(s)

/** Pieces → rows, top to bottom. Pieces that touch become one cell. */
export function toRows(pieces: Piece[]): Row[] {
  const rows: { y: number; items: Piece[] }[] = []
  for (const p of [...pieces].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const last = rows.at(-1)
    if (last && p.y - last.y <= Math.max(2, p.size * 0.4)) last.items.push(p)
    else rows.push({ y: p.y, items: [p] })
  }
  return rows.map(({ items }) => {
    const row: Row = []
    for (const p of items.sort((a, b) => a.x - b.x)) {
      const last = row.at(-1)
      const gap = last ? p.x - last.end : Infinity
      if (last && gap < p.size * 0.9) {
        last.text += (gap > p.size * 0.12 && !last.text.endsWith(' ') ? ' ' : '') + p.text
        last.end = p.x + p.w
      } else row.push({ text: p.text, x: p.x, end: p.x + p.w, size: p.size })
    }
    // A long run of spaces inside one piece is a column gap too.
    return row.flatMap((c) => {
      const each = (c.end - c.x) / Math.max(1, c.text.length)
      return [...c.text.matchAll(/\S+(?: \S+)*/g)].map((m) => ({ text: m[0], x: c.x + m.index * each, end: c.x + (m.index + m[0].length) * each, size: c.size }))
    })
  })
}

interface Hit { field: Field | null; kind: Kind; x: number; colon: boolean; inline: string; cell: number }
/** Every label in a row, with any text that follows it in the same cell. */
function labelsIn(row: Row): Hit[] {
  const hits: Hit[] = []
  row.forEach((c, cell) => {
    const found = [...c.text.matchAll(SCAN)].filter((m) => m[0].toLowerCase() !== 'na')
    // Without a colon, a label must start its cell. Otherwise "Loan account closed" would match.
    const real = found.filter((m) => m.groups!.colon || (m.index === 0 && /[A-Za-z]/.test(m[0])))
    real.forEach((m, i) => {
      const at = LABELS.findIndex((_, k) => m.groups![`f${k}`] !== undefined)
      const inline = c.text.slice(m.index + m[0].length, real[i + 1]?.index).trim()
      const colon = !!m.groups!.colon
      // "Type of thing" with other words after it is prose, unless what follows reads as a value.
      const kind = at < 0 ? 'text' : LABELS[at][1]
      if (!colon && inline && !(kind === 'date' ? parseDate(inline) : kind === 'money' && parseMoney(inline) !== undefined)) return
      hits.push({ field: at < 0 ? null : LABELS[at][0], kind, x: c.x + (m.index / c.text.length) * (c.end - c.x), colon, inline, cell })
    })
  })
  return hits
}

const valid = (kind: Kind, s: string) => (kind === 'date' ? parseDate(s) !== undefined : kind === 'money' ? parseMoney(s) !== undefined : !blank(s))

/** Finds the value for a label: same cell, then the cell to its right, then the column below. */
function valueOf(rows: Row[], hits: Hit[][], r: number, h: Hit): string | undefined {
  if (h.inline) return valid(h.kind, h.inline) ? h.inline : undefined
  const right = rows[r][h.cell + 1]
  // "Closed" is a label for a date, but next to "Account Status" it is the answer.
  if (h.field === 'status' && right && /^(closed|active|open|settled|written[- ]off)$/i.test(right.text)) return right.text
  if (right && !hits[r].some((o) => o.cell === h.cell + 1)) return valid(h.kind, right.text) ? right.text : undefined
  const edge = hits[r].find((o) => o.x > h.x + 1)?.x ?? Infinity
  const below = rows[r + 1]
  if (!below || hits[r + 1].length > below.length / 2) return
  const c = below.find((b) => b.end > h.x - 4 && b.x < edge - 4 && !hits[r + 1].some((o) => below[o.cell] === b))
  return c && valid(h.kind, c.text) ? c.text : undefined
}

const CODE = /^(?:\d{1,3}|STD|SMA|SUB|DBT|LSS|XXX|S|B|D|M|L|\*|-)(?:\/(?:[A-Z]{3}|\d{1,3}))?$/
const NAMES: Record<string, string> = { S: 'STD', B: 'SUB', D: 'DBT', M: 'SMA', L: 'LSS', '*': 'XXX', '-': 'XXX' }
function cleanCode(s: string): string {
  const head = s.split('/')[0]
  return /^\d+$/.test(head) ? head.padStart(3, '0') : NAMES[head] ?? head
}
/** Splits cells into words, spreading x evenly over the characters. */
const words = (row: Row) => row.flatMap((c) => {
  const each = (c.end - c.x) / Math.max(1, c.text.length)
  return [...c.text.matchAll(/\S+/g)].map((m) => ({ text: m[0], mid: c.x + (m.index + m[0].length / 2) * each }))
})
type Word = ReturnType<typeof words>[number]
const nearest = (list: Word[], x: number) => list.reduce((a, b) => (Math.abs(b.mid - x) < Math.abs(a.mid - x) ? b : a))

function asMonth(s: string): string | undefined {
  let m = /^(\d{1,2})[-/](\d{2}|\d{4})$/.exec(s)
  if (m && +m[1] >= 1 && +m[1] <= 12) return `${fullYear(m[2])}-${pad(m[1])}`
  m = /^([A-Za-z]{3})[a-z]*[-/'](\d{2}|\d{4})$/.exec(s)
  const at = m ? MONTHS.indexOf(m[1].toLowerCase()) : -1
  return m && at >= 0 ? `${fullYear(m[2])}-${pad(at + 1)}` : undefined
}

/** Two shapes of payment history: codes above (or below) a row of months, or a grid with one row per year. */
function historyAt(rows: Word[][], r: number): Mark[] {
  const here = rows[r]
  const months = here.map((w) => ({ ...w, month: asMonth(w.text) }))
  if (here.length && months.every((m) => m.month)) {
    for (const near of [rows[r - 1], rows[r + 1]]) {
      const codes = near?.filter((w) => CODE.test(w.text)) ?? []
      if (codes.length && codes.length === near.length && codes.length >= here.length - 1) return months.map((m) => ({ month: m.month!, code: cleanCode(nearest(codes, m.mid).text) }))
    }
    return []
  }
  const names = here.filter((w) => /^(jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*$/i.test(w.text))
  if (names.length < 6) return []
  const out: Mark[] = []
  for (let i = r + 1; i < rows.length && /^(19|20)\d\d$/.test(rows[i][0]?.text ?? ''); i++) {
    for (const w of rows[i].slice(1)) {
      if (!CODE.test(w.text)) continue
      const at = MONTHS.indexOf(nearest(names, w.mid).text.slice(0, 3).toLowerCase())
      const code = cleanCode(w.text)
      if (code !== 'XXX' || w.text.startsWith('X')) out.push({ month: `${rows[i][0].text}-${pad(at + 1)}`, code })
    }
  }
  return out
}

function findBureau(text: string): Bureau | null {
  const count = (re: RegExp) => text.match(re)?.length ?? 0
  const votes: [Bureau, number][] = [
    ['CIBIL', count(/cibil/gi)], ['Experian', count(/experian/gi)], ['Equifax', count(/equifax/gi)], ['CRIF', count(/crif|high ?mark/gi)],
  ]
  const [best] = votes.sort((a, b) => b[1] - a[1])
  return best[1] > 0 ? best[0] : null
}

/** The biggest number from 300 to 900 printed near the word "score", skipping ranges such as "300-900". */
function findScore(rows: Row[]): number | undefined {
  let best: { size: number; value: number } | undefined
  rows.forEach((row, r) => {
    const near = rows.slice(Math.max(0, r - 5), r + 4).some((x) => x.some((c) => /\bscore\b/i.test(c.text)))
    if (near) for (const c of row) {
      const m = /^(?:.*score\s*:?\s*(?:is\s*)?)?([3-9]\d\d)(?:\s*\/\s*900)?$/i.exec(c.text)
      if (m && +m[1] <= 900 && (!best || c.size > best.size + 0.5)) best = { size: c.size, value: +m[1] }
    }
  })
  return best?.value
}

const ENQ_HEAD = /enquir(?:y|ies)|inquir(?:y|ies)/i
function findEnquiries(rows: Row[]): { list: Enquiry[]; from: number } {
  const list: Enquiry[] = []
  let from = Infinity
  for (let r = 0; r < rows.length; r++) {
    // The table's heading row names a date and a lender or purpose.
    const line = rows[r].map((c) => c.text).join(' ')
    if (rows[r].length < 3 || !ENQ_HEAD.test(rows.slice(Math.max(0, r - 4), r + 1).flat().map((c) => c.text).join(' '))) continue
    const col = (re: RegExp) => rows[r].find((c) => re.test(c.text))
    const date = col(/date/i)
    const lender = col(/member|lender|institution|grantor|name/i)
    if (!date || !lender || /past|total|:/i.test(line)) continue
    const columns = rows[r]
    const purpose = col(/purpose|type/i)
    const amount = col(/amount|amt/i)
    from = Math.min(from, r)
    let misses = 0
    for (let i = r + 1; i < rows.length && misses < 4; i++) {
      const under = (h?: Cell) => {
        if (!h) return ''
        const next = columns[columns.indexOf(h) + 1]?.x ?? Infinity
        return rows[i].filter((c) => (c.x + c.end) / 2 >= h.x - 12 && c.x < next - 4).map((c) => c.text).join(' ')
      }
      const when = rows[i].map((c) => parseDate(c.text)).find(Boolean)
      const who = under(lender).replace(DATE, '').trim()
      if (when && who && rows[i].length >= 2) {
        list.push({ id: `e${list.length}`, lender: tidy(who), date: when, purpose: tidy(under(purpose)) || undefined, amount: parseMoney(under(amount)) })
        misses = 0
      } else misses++
    }
  }
  return { list, from }
}

/** "HDFC BANK LTD" becomes "HDFC Bank Ltd". Text that already has small letters is left alone. */
export const tidy = (s: string) => (/[a-z]/.test(s) ? s : s.replace(/[A-Z]{2,}/g, (w) => (SHORT.has(w) || (!/[AEIOUY]/.test(w) && !/^(LTD|PVT)$/.test(w)) ? w : w[0] + w.slice(1).toLowerCase()))).trim()
const SHORT = new Set(['ICICI', 'IDFC', 'IDBI', 'AU', 'IIFL', 'UCO', 'OD', 'IOB'])
const READ: Record<Kind, (s: string) => string | number | undefined> = { text: tidy, date: parseDate, money: parseMoney }
const STARTS = new Set<Field>(['lender', 'number'])
const TROUBLE = /written|settle|suit|wil?lful|restructur/i

export function parseReport(pieces: Piece[], id: string): Report {
  const rows = toRows(pieces)
  const text = rows.map((r) => r.map((c) => c.text).join('  ')).join('\n')
  const bureau = findBureau(text)
  if (!bureau) throw new Error('This does not look like a credit report from CIBIL, Experian, Equifax or CRIF')
  const hits = rows.map(labelsIn)
  const split = rows.map(words)
  const enquiries = findEnquiries(rows)

  const accounts: Account[] = []
  let now: Partial<Account> & { history: Mark[] } = { history: [] }
  const close = () => {
    // A real account has a lender or number, plus at least two other facts.
    const facts = Object.keys(now).filter((k) => k !== 'history').length
    if ((now.lender || now.number) && facts >= 4) {
      const seen = new Map(now.history.map((m) => [m.month, m]))
      accounts.push({ ...now, id: `a${accounts.length}`, lender: now.lender ?? 'Lender not shown', type: now.type ?? 'Loan', history: [...seen.values()].sort((a, b) => (a.month < b.month ? 1 : -1)) })
    }
    now = { history: [] }
  }
  let statusUnder: { x: number; until: number } | null = null
  rows.forEach((row, r) => {
    if (r >= enquiries.from) return
    // In CIBIL's classic layout STATUS is a column heading, so its value sits in rows further down.
    const heading = row.find((c) => /^status$/i.test(c.text))
    if (heading && hits[r].length >= 3) { statusUnder = { x: heading.x, until: r + 5 }; return }
    const found = hits[r].flatMap((h) => {
      if (!h.field) return []
      const raw = valueOf(rows, hits, r, h)
      return raw === undefined ? [] : [{ field: h.field, value: READ[h.kind](raw)! }]
    })
    // A row naming a lender or account number opens an account. Anything before the first one is summary.
    const opens = found.some((f) => STARTS.has(f.field))
    if (found.some((f) => STARTS.has(f.field) && now[f.field] !== undefined)) close()
    if (!opens && !now.lender && !now.number) return
    for (const { field, value } of found) if (now[field] === undefined) Object.assign(now, { [field]: value })
    if (statusUnder && r <= statusUnder.until) {
      const c = row.find((x) => Math.abs(x.x - statusUnder!.x) < 25 && TROUBLE.test(x.text))
      if (c && !now.status) now.status = c.text
    }
    if (now.lender || now.number) now.history.push(...historyAt(split, r))
  })
  close()

  const dated = /(?:report date|date of (?:report|issue|request)|(?:^|\s{2,})date(?: of issue)?)\s*:?\s*([^\n]{6,40})/im.exec(text)
  const newest = accounts.map((a) => a.reported).filter(Boolean).sort().at(-1)
  const number = /(?:control number|report order (?:no|number)\.?|ern|chm ref #?|report (?:number|no\.?|id))\s*:?\s*([A-Z0-9][A-Z0-9,\-/]{5,})/i.exec(text)
  const born = /(?:date of birth|birth date|\bdob\b)\s*:?\s*([^\n]{8,30})/i.exec(text)
  return {
    id, bureau, born: born ? parseDate(born[1]) : undefined, date: (dated && parseDate(dated[1])) || newest || iso(new Date()), number: number?.[1],
    score: findScore(rows.slice(0, Math.max(60, Math.round(rows.length / 3)))), accounts, enquiries: enquiries.list,
  }
}
