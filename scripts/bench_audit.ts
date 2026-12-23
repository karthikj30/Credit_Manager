/** How many planted mistakes does the checker catch, and how often does it cry wolf? Run: npm run bench:audit */
import { rng } from '../src/engine/formulas.ts'
import { audit, toCases } from '../src/report/audit.ts'
import { cleanPair, MISTAKES } from './reports.ts'

export function measure(people: number) {
  let accounts = 0, false1 = 0, false2 = 0
  for (let s = 0; s < people; s++) {
    const [a, b] = cleanPair(s)
    accounts += a.accounts.length + b.accounts.length
    false1 += toCases(audit([a])).length + toCases(audit([b])).length
    false2 += toCases(audit([a, b])).length
  }
  const rows = MISTAKES.map((m) => {
    let planted = 0, one = 0, two = 0
    for (let s = 0; s < people; s++) {
      const [a, b] = cleanPair(s)
      const r = rng(s + 99)
      const where = m.plant(a, (n) => Math.floor(r() * n))
      if (!where) continue
      planted++
      const hit = (list: ReturnType<typeof audit>) => list.some((f) => f.reportId === a.id && where.split('|').includes(f.accountId ?? ''))
      if (hit(audit([a]))) one++
      if (hit(audit([a, b]))) two++
    }
    return { name: m.name, planted, one: one / planted, two: two / planted }
  })
  return { accounts, false1, false2, rows }
}
if (process.argv[1]?.endsWith('bench_audit.ts')) {
  const r = measure(1000)
  console.table(r.rows.map((x) => ({ Mistake: x.name, Planted: x.planted, 'One report': `${Math.round(x.one * 100)}%`, 'Two bureaus': `${Math.round(x.two * 100)}%` })))
  console.log(`Clean reports: ${r.accounts} accounts, ${r.false1} false alarms one report at a time, ${r.false2} when comparing two bureaus`)
}
