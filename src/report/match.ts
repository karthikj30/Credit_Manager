import { isCard, type Account } from './types.ts'

/** Edit distance with two rolling rows: O(length × length) time, O(length) memory. */
export function editDistance(a: string, b: string): number {
  let above = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++)
      row[j] = Math.min(above[j] + 1, row[j - 1] + 1, above[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    above = row
  }
  return above[b.length]
}

const FILLER = /\b(limited|ltd|pvt|private|bank|the|of|co|company|corporation|financial|finance|services|finserv|india|credit|cards?)\b/g
const ALIASES: [RegExp, string][] = [
  [/\bstate bank( of india)?\b|\bsbi ?cards?( and payment services)?\b/g, 'sbi'], [/\bhousing development finance( corporation)?\b/g, 'hdfc'],
  [/\bindustrial credit and investment\b/g, 'icici'], [/\bpunjab national\b/g, 'pnb'], [/\bidfc first\b/g, 'idfc'],
]
/** "HDFC BANK LTD" and "Hdfc Bank" both become "hdfc". */
export function lenderKey(name: string): string {
  let s = name.toLowerCase().replace(/[^a-z0-9 ]/g, ' ')
  for (const [from, to] of ALIASES) s = s.replace(from, to)
  const short = s.replace(FILLER, ' ').replace(/\s+/g, ' ').trim()
  return short || s.replace(/\s+/g, ' ').trim()
}
export function sameLender(a: string, b: string): number {
  const x = lenderKey(a), y = lenderKey(b)
  if (!x || !y) return 0
  if (x === y || x.split(' ')[0] === y.split(' ')[0] && x.split(' ')[0].length > 3) return 1
  return Math.max(0, 1 - editDistance(x, y) / Math.max(x.length, y.length))
}

/** Last four characters of an account number. "NOT DISCLOSED" has no digits, so it counts as unknown. */
export const tail = (n?: string) => (/\d/.test(n ?? '') ? n! : '').replace(/[^0-9a-z]/gi, '').replace(/x+/gi, '').slice(-4)
const daysBetween = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000

/** How likely two entries are the same loan or card, from 0 to 1. Fields missing on either side are left out. */
export function likeness(a: Account, b: Account): number {
  if (isCard(a) !== isCard(b)) return 0
  let score = 0, total = 0
  const add = (weight: number, value: number) => { score += weight * value; total += weight }
  const x = tail(a.number), y = tail(b.number)
  if (x.length === 4 && y.length === 4) add(4, x === y ? 1 : 0)
  add(3, sameLender(a.lender, b.lender))
  if (a.opened && b.opened) add(3, Math.max(0, 1 - daysBetween(a.opened, b.opened) / 90))
  if (a.sanctioned && b.sanctioned && !isCard(a)) add(2, Math.min(a.sanctioned, b.sanctioned) / Math.max(a.sanctioned, b.sanctioned) > 0.98 ? 1 : 0)
  return score / total
}

/**
 * Hungarian algorithm: the cheapest one-to-one pairing of rows to columns, in O(n³).
 * Taking the best match for each account in turn can steal a partner another account needed; this cannot.
 */
export function assign(cost: number[][]): number[] {
  const n = cost.length
  const m = Math.max(n, cost[0]?.length ?? 0)
  const at = (i: number, j: number) => cost[i]?.[j] ?? 1
  const u = new Float64Array(m + 1), v = new Float64Array(m + 1)
  const owner = new Int32Array(m + 1), way = new Int32Array(m + 1)
  for (let i = 1; i <= m; i++) {
    owner[0] = i
    let j0 = 0
    const least = new Float64Array(m + 1).fill(Infinity)
    const used = new Uint8Array(m + 1)
    do {
      used[j0] = 1
      const i0 = owner[j0]
      let delta = Infinity, j1 = 0
      for (let j = 1; j <= m; j++) {
        if (used[j]) continue
        const c = at(i0 - 1, j - 1) - u[i0] - v[j]
        if (c < least[j]) { least[j] = c; way[j] = j0 }
        if (least[j] < delta) { delta = least[j]; j1 = j }
      }
      for (let j = 0; j <= m; j++) {
        if (used[j]) { u[owner[j]] += delta; v[j] -= delta } else least[j] -= delta
      }
      j0 = j1
    } while (owner[j0] !== 0)
    do { const j1 = way[j0]; owner[j0] = owner[j1]; j0 = j1 } while (j0)
  }
  const out = Array<number>(n).fill(-1)
  for (let j = 1; j <= m; j++) if (owner[j] <= n && j <= (cost[0]?.length ?? 0)) out[owner[j] - 1] = j - 1
  return out
}

export const SAME = 0.72
/** Pairs up the accounts of two reports. Unpaired ones come back separately. */
export function matchAccounts(a: Account[], b: Account[]) {
  const like = a.map((x) => b.map((y) => likeness(x, y)))
  const to = a.length && b.length ? assign(like.map((row) => row.map((s) => (s >= SAME ? 1 - s : 1)))) : a.map(() => -1)
  const pairs: [Account, Account][] = []
  const onlyA: Account[] = []
  const taken = new Set<number>()
  a.forEach((x, i) => {
    if (to[i] >= 0 && like[i][to[i]] >= SAME) { pairs.push([x, b[to[i]]]); taken.add(to[i]) } else onlyA.push(x)
  })
  return { pairs, onlyA, onlyB: b.filter((_, j) => !taken.has(j)) }
}
