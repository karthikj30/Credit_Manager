// Reads the banks' own public rate pages and sends back the tables by credit score.
// The addresses are fixed and the request takes no input, so nothing about a user ever reaches this file.
// Plain JavaScript, so Vercel can run it without a compile step.

const AGENT = 'Mozilla/5.0 (compatible; CreditManager rate reader)'
const PAGES = {
  union: 'https://www.unionbankofindia.bank.in/pdf/retail_roi.pdf',
  pnb: 'https://pnb.bank.in/downloadprocess.aspx?fid=A19sxasyH4MqFLs9Dq7xdw==',
  uco: 'https://www.uco.bank.in/en/web/guest/repo',
  icici: 'https://www.icicibank.com/personal-banking/loans/home-loan/interest-rates',
  psb: 'https://punjabandsind.bank.in/content/prlr',
  iob: 'https://www.iob.bank.in/en/lending-interest-rates',
  sbi: 'https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/auto-loans',
}

/** @typedef {{ min: number, salaried: number | null, other: number | null, over?: number }} Band */
/** @typedef {{ bands: Band[], none?: [number, number] }} Table */
/** @typedef {{ home?: Table, car?: Table, personal?: Table }} Tables */

const NAMED = { amp: '&', lt: '<', gt: '>', nbsp: ' ', le: '≤', ge: '≥', ndash: '–', mdash: '—', quot: '"', apos: "'" }
/** @param {string} s */
const plain = (s) => s.replace(/<[^>]*>/g, ' ')
  .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10) || 32))
  .replace(/&(\w+);/g, (all, n) => NAMED[/** @type {keyof typeof NAMED} */ (n)] ?? all).replace(/\s+/g, ' ').trim()
/** Every table row on a page as a list of cells. Text between tables joins the row after it. @param {string} html */
export const rowsOf = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').split(/<\/tr>/i).map((r) => r.split(/<\/t[dh]>/i).map(plain).filter((c, i, all) => c || i < all.length - 1))

/** The lowest score a label covers, 'none' for people with no history, or null. @param {string} label */
export function scoreOf(label) {
  if (/(^|[\s(])-1\b|0 ?- ?1\b|< ?300/.test(label)) return 'none'
  const n = label.match(/\b([3-9]\d\d)\b/)
  if (!n) return null
  return /below|≤ ?\d{3} *$|≤\d{3} *\*?$/i.test(label) && !/\d{3}.*\d{3}/.test(label) ? 300 : +n[1]
}
/** @param {string | undefined} s */
const rate = (s) => { const m = s?.match(/\d{1,2}(?:\.\d+)?/); return m ? +m[0] : null }

/** Reads rows from `from` on until the table ends. @param {string[][]} rows @param {number} from @param {number} a @param {number} b */
function read(rows, from, a, b) {
  /** @type {Table} */
  const t = { bands: [] }
  if (from < 0) return t
  for (let i = from, seen = false; i < rows.length; i++) {
    const at = scoreOf(rows[i][0] || rows[i][1] || '')
    const x = rate(rows[i][a]), y = rate(rows[i][b])
    if (at === null || x === null || y === null) { if (seen) break; continue }
    seen = true
    if (at === 'none') t.none = [x, y]
    else { t.bands.push({ min: at, salaried: x, other: y }); if (/NTC/.test(rows[i][0])) t.none = [x, y] }
  }
  t.bands.sort((p, q) => p.min - q.min)
  return t
}
/** @param {string[][]} rows @param {RegExp} pattern @param {number} [after] */
const find = (rows, pattern, after = 0) => rows.findIndex((r, i) => i >= after && pattern.test(r.join(' ')))
/** One rate for both groups keeps only the salaried side. @param {Table} t @returns {Table} */
const salariedOnly = (t) => ({ bands: t.bands.map((b) => ({ ...b, other: null })) })

/** Bands in running text, as a PDF gives it: a label, then its rates. @param {string} text @param {RegExp} value @param {[number, number][]} [pick] */
function readText(text, value, pick = [[0, 0], [0, 1], [0, 1], [0, 2]]) {
  /** @type {Table} */
  const t = { bands: [] }
  const joined = /\((?:including)[^)]*\)|including ?- ?1[^ ]*/gi
  const labels = [...text.replace(joined, (m) => '~'.repeat(m.length)).matchAll(/>= ?\d{3}|\b\d{3} ?(?:(?:&|and) above|(?:and up )?to (?:less than )?\d{3}|[-–] ?\d{3})|\bbelow \d{3}|-1 & 1 to 5/gi)]
  labels.forEach((l, i) => {
    const part = text.slice(l.index + l[0].length, labels[i + 1]?.index)
    const found = [...part.matchAll(value)].map((m) => +m[1])
    if (!found.length) return
    const [a, b] = pick[Math.min(found.length, pick.length) - 1]
    const at = scoreOf(l[0])
    if (at === 'none') t.none = [found[a], found[b]]
    else if (at !== null && !t.bands.some((x) => x.min === at)) { t.bands.push({ min: at, salaried: found[a], other: found[b] }); if (joined.test(part)) t.none = [found[a], found[b]]; joined.lastIndex = 0 }
  })
  t.bands.sort((p, q) => p.min - q.min)
  return t
}
/** @param {string} s @param {string | RegExp} from @param {string | RegExp} to */
const between = (s, from, to) => { const i = s.search(from); if (i < 0) return ''; const rest = s.slice(i), j = rest.slice(1).search(to); return j < 0 ? rest : rest.slice(0, j + 1) }

/** One reader per bank. HTML pages give rows and PDFs give text. @type {Record<keyof typeof PAGES, (page: string) => Tables>} */
export const READERS = {
  union(text) {
    const value = /= ?(\d+\.\d+) ?%/g
    const both = (/** @type {Table} */ a, /** @type {Table} */ b) => ({ bands: a.bands.map((x, i) => ({ ...x, other: b.bands[i]?.min === x.min ? b.bands[i].salaried : null })), ...(a.none && b.none ? { none: /** @type {[number, number]} */ ([a.none[0], b.none[0]]) } : {}) })
    const personal = between(text, /7\.1 Personal Loan/, /Union Professional Personal - Salaried/)
    return {
      home: readText(between(between(text, /1\.1\. UNION HOME/, /1\.2\. /), /Applicable ROI/, /\* The above/), value),
      car: readText(between(text, /New 4-Wheeler/, /New 2-Wheeler/), value),
      personal: both(readText(between(personal, /800 & above/, /Union Personal – Non-Salaried/), value), readText(between(personal, /Union Personal – Non-Salaried/, /Schemes CIC/), value)),
    }
  },
  pnb(text) {
    const now = /presently (\d+\.\d+) ?%/gi
    const homes = between(text, /HOUSING LOAN\/HOME LOAN/, /HOME LOAN \(CRE/)
    const big = between(homes, /For loan above Rs\. 30/, /Irrespective of Loan/)
    const home = readText(between(homes, /Irrespective of Loan/, /Loan Amount upto/), now, [[0, 0]])
    for (const b of readText(big, now, [[0, 0]]).bands) if (!home.bands.some((x) => x.min === b.min)) home.bands.push({ ...b, over: 3_000_000 })
    return {
      home,
      car: readText(between(between(text, /CAR LOAN \(New Car\)/, /\*PNB PRIDE covers/), /Others Individual/, /\*PNB/), /i\.e\. ?(\d+\.\d+) ?%/g, [[0, 0]]),
      personal: readText(between(text, /Digital Personal loan to NTB/, /PAPL to fully/), now, [[0, 0]]),
    }
  },
  uco(html) {
    const rows = rowsOf(html)
    // Old circulars stay on the page, so start from the newest "UCO Float" date.
    const day = (/** @type {string[]} */ r) => { const m = /UCO Float \([^)]*\)%/.test(r.join(' ')) && r.join(' ').match(/w\.e\.f\.?:? ?(\d\d)\.(\d\d)\.(\d{4})/i); return m ? +(m[3] + m[2] + m[1]) : 0 }
    const newest = Math.max(...rows.map(day)), start = rows.findIndex((r) => newest > 0 && day(r) === newest)
    if (start < 0) return {}
    /** Rows from a heading to the next one, reading the last rate in each. @param {RegExp} from @param {RegExp} to */
    const part = (from, to) => {
      /** @type {Table} */
      const t = { bands: [] }
      const i = find(rows, from, start)
      /** @type {ReturnType<typeof scoreOf>} */
      let at = null
      for (const r of i < 0 ? [] : rows.slice(i + 1, find(rows, to, i + 1))) {
        const label = r.join(' ').match(/^.*?(?=\d+\.\d+%|$)/)?.[0] ?? ''
        if (/^\W*i\)|ii\)/.test(label) && !/iii\)/.test(label)) continue
        /** @type {ReturnType<typeof scoreOf>} */
        const found = /iii\)/.test(label) ? at : scoreOf(label.replace(/\(maintaining.*/, ''))
        const x = [...r.join(' ').matchAll(/(-?\d+\.\d+) ?%/g)].map((m) => +m[1])
        at = found
        if (found === null || !x.length || /maintaining salary/i.test(label)) continue
        const v = /** @type {number} */ (x.at(-1))
        if (found === 'none') t.none = [v, v]; else t.bands.push({ min: found, salaried: v, other: v })
      }
      t.bands.sort((p, q) => p.min - q.min)
      return t
    }
    const paid = part(/UCO Cash Loan: Other than Govt/i, /Non Salaried Class/i), own = part(/Non Salaried Class/i, /UCO Cash STP/i)
    return {
      home: part(/HOME LOAN \/ UCO HOME PLUS/, /Addl\. Concession/),
      car: part(/UCO CAR\/ STP/, /\*RoI on Car/),
      personal: { bands: paid.bands.map((b) => ({ ...b, other: own.bands.find((x) => x.min === b.min)?.salaried ?? null })) },
    }
  },
  icici(html) {
    const text = rowsOf(html).map((r) => r.join(' ')).join(' ').replace(/\s+/g, ' ')
    const m = between(text, /tailored to your credit score/, /linked to the repo/).match(/800 (\d+\.\d+)% (\d+\.\d+)% 750 ?[-–] ?800 (\d+\.\d+)% (\d+\.\d+)%/)
    return m ? { home: { bands: [{ min: 750, salaried: +m[3], other: +m[4] }, { min: 800, salaried: +m[1], other: +m[2] }] } } : {}
  },
  psb(html) {
    const rows = rowsOf(html)
    return {
      home: read(rows, find(rows, /PSB Apna Ghar & Kisan Home Loan/), 3, 3),
      car: read(rows, find(rows, /PSB Apna Vahan – Four Wheeler/), 3, 3),
      personal: salariedOnly(read(rows, find(rows, /PSB Personal Loan – Private Employee/), 3, 3)),
    }
  },
  iob(html) {
    const rows = rowsOf(html)
    return {
      home: read(rows, find(rows, /Housing Loan Scheme/), 2, 4),
      car: read(rows, find(rows, /Vehicle Loan \(Non-Electric\)/), 2, 2),
      personal: read(rows, find(rows, /Personal Loan.*Category A/), 6, 6),
    }
  },
  sbi(html) { const rows = rowsOf(html); return { car: read(rows, find(rows, /CIC Score.*Term of Loan/), 1, 1) } },
}

/** The same rule the app uses again on arrival: scores rise, rates never do, and each is one a bank could charge. @param {Table | undefined} t */
export const believable = (t) => !!t && t.bands.length >= 2 && t.bands.every((b, i) => [b.salaried, b.other].some((x) => x !== null)
  && (i === 0 || b.min > t.bands[i - 1].min) && [b.salaried, b.other].every((x, k) => x === null || (x >= 5 && x <= 25 && (i === 0 || x <= ([t.bands[i - 1].salaried, t.bands[i - 1].other][k] ?? 25)))))

/** @param {ArrayBuffer} data */
async function pdfText(data) {
  // Loading the worker first keeps everything in this process, and tells Vercel to ship the file.
  // @ts-ignore: this file has no types
  Object.assign(globalThis, { pdfjsWorker: await import('pdfjs-dist/legacy/build/pdf.worker.mjs') })
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const doc = await getDocument({ data: new Uint8Array(data), verbosity: 0 }).promise
  let text = ''
  for (let i = 1; i <= doc.numPages; i++) text += ' ' + (await (await doc.getPage(i)).getTextContent()).items.map((x) => ('str' in x ? x.str : '')).join(' ')
  return text.replace(/\s+/g, ' ')
}

/** Reads one bank and keeps only the tables that make sense. @param {keyof typeof PAGES} id @returns {Promise<Tables>} */
export async function readBank(id) {
  const res = await fetch(PAGES[id], { headers: { 'user-agent': AGENT, accept: 'text/html,application/pdf' }, signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.arrayBuffer()
  const pdf = new TextDecoder('latin1').decode(data.slice(0, 5)) === '%PDF-'
  const tables = READERS[id](pdf ? await pdfText(data) : new TextDecoder().decode(data))
  const good = Object.entries(tables).filter(([, t]) => believable(t))
  if (!good.length) throw new Error('no table found')
  return Object.fromEntries(good)
}

/** @param {unknown} _req @param {import('node:http').ServerResponse} res */
export default async function handler(_req, res) {
  const ids = /** @type {(keyof typeof PAGES)[]} */ (Object.keys(PAGES))
  const read = await Promise.allSettled(ids.map(readBank))
  /** @type {Record<string, Tables>} */
  const banks = {}
  read.forEach((r, i) => { if (r.status === 'fulfilled') banks[ids[i]] = r.value; else console.warn(`${ids[i]}: ${r.reason?.message} ${r.reason?.cause?.code ?? ''}`) })
  const all = ids.length === Object.keys(banks).length
  // Everyone shares one copy. It is read again after 6 hours, or after 30 minutes if a bank did not answer.
  res.setHeader('cache-control', `public, max-age=0, s-maxage=${all ? 21_600 : 1_800}, stale-while-revalidate=86400`)
  res.setHeader('content-type', 'text/javascript; charset=utf-8')
  res.setHeader('x-content-type-options', 'nosniff')
  // A script, not data: the page may not open connections (connect-src 'none'), and this keeps that promise.
  res.end(`window.liveRates=${JSON.stringify({ read: new Date().toISOString(), banks }).replace(/</g, '\\u003c')}`)
}
