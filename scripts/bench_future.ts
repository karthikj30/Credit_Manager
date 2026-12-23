/**
 * Is the application scheduler better than what people usually do?
 * 1,000 files drawn in the same mix as the real data, each wanting 1 to 4 smaller things before a main loan in 6 to 18
 * months. Scores come from our own table, so this tests the timing, not real-world gains.
 * Run: npm run bench:future
 */
import { rng } from '../src/engine/formulas.ts'
import { FUTURE, habits, later, planApplications, typical, type Credit, type Schedule } from '../src/engine/future.ts'

const r = rng(3)
const int = (n: number) => Math.floor(r() * n)
const total = FUTURE.counts.reduce((a, b) => a + b, 0)
const [A, B] = FUTURE.size, bands = FUTURE.bands
const sum: Record<string, [number, number]> = {}
const add = (name: string, s: Schedule) => { const x = (sum[name] ??= [0, 0]); x[0] += s.main; x[1] += Math.min(...s.scores) }
const times: number[] = []
let wait3 = 0, wait12 = 0, busy = 0
const N = 1000
for (let i = 0; i < N; i++) {
  let pick = r() * total, k = 0
  while ((pick -= FUTURE.counts[k]) > 0) k++
  const band = k % bands.length, b = Math.floor(k / bands.length) % B, a = Math.floor(k / bands.length / B) % A
  const f: Credit = { asked: Array(12).fill(0), age: bands[band] + int((bands[band + 1] ?? 180) - bands[band]), late: k >= A * B * bands.length }
  for (let j = 0; j < a; j++) f.asked[int(3)]++
  for (let j = 0; j < b; j++) f.asked[3 + int(3)]++
  const n = 1 + int(4), loan = 6 + int(13)
  const t0 = performance.now()
  const plan = planApplications(f, n, loan)
  times.push(performance.now() - t0)
  add('CreditManager', plan)
  for (const h of habits(f, n, loan)) add(h.name, h.schedule)
  if (a >= 2) { busy++; wait3 += typical(later(f, 3)).mid - typical(f).mid; wait12 += typical(later(f, 12)).mid - typical(f).mid }
}
console.log('Typical score when applying'.padEnd(34), 'main loan', ' weakest smaller application')
for (const [name, [m, w]] of Object.entries(sum)) console.log(name.padEnd(34), (m / N).toFixed(1).padStart(9), (w / N).toFixed(1).padStart(12))
times.sort((a, b) => a - b)
console.log(`Time: median ${times[N / 2].toFixed(1)} ms, slowest 5% over ${times[N * 0.95].toFixed(0)} ms`)
console.log(`Not applying for anything, for people with 2+ recent applications (${busy}): +${(wait3 / busy).toFixed(1)} after 3 months, +${(wait12 / busy).toFixed(1)} after 12`)
