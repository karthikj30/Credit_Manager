import { describe, expect, it } from 'vitest'
import { FUTURE, GIVE, habits, later, peopleLike, planApplications, scoreSchedule, typical, type Credit } from '../src/engine/future'
import { rng } from '../src/engine/formulas'

const r = rng(11)
const int = (n: number) => Math.floor(r() * n)
const file = (): Credit => ({ asked: Array.from({ length: 12 }, () => (r() < 0.35 ? 1 + int(3) : 0)), age: int(200), late: r() < 0.3 })
const files = Array.from({ length: 300 }, file)

describe('ageing a file', () => {
  it('moves applications back and never makes the file younger or its late payment go away', () => {
    const f: Credit = { asked: [2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4], age: 10, late: true }
    expect(later(f, 1)).toEqual({ asked: [0, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0], age: 11, late: true })
    expect(later(f, 0)).toEqual(f)
    expect(later(f, 4, [1]).asked).toEqual([0, 0, 0, 1, 2, 1, 0, 0, 0, 0, 0, 0])
  })
  it('gives the same file in one jump or many', () => {
    for (const f of files) expect(later(later(f, 3), 4)).toEqual(later(f, 7))
  })
})

describe('typical scores', () => {
  it('never drop by waiting and never rise by applying', () => {
    for (const f of files) for (let m = 0; m < 24; m++) {
      expect(typical(later(f, m + 1)).mid).toBeGreaterThanOrEqual(typical(later(f, m)).mid - 1e-9)
      expect(typical(later(f, m + 1, [m])).mid).toBeLessThanOrEqual(typical(later(f, m + 1)).mid + 1e-9)
    }
  })
  it('stay in order and inside the scores in the data', () => {
    for (const f of files) { const t = typical(f); expect(t.low).toBeLessThanOrEqual(t.mid); expect(t.mid).toBeLessThanOrEqual(t.high); expect(t.low).toBeGreaterThan(469); expect(t.high).toBeLessThan(811) }
  })
  it('handle files outside the measured range', () => {
    const odd: Credit = { asked: Array(12).fill(9), age: 900, late: true }
    expect(Number.isFinite(typical(odd).mid)).toBe(true)
    expect(peopleLike(odd)).toBeGreaterThanOrEqual(0)
  })
  it('never report a group of fewer than 20 people', () => {
    expect(FUTURE.counts.every((c) => c === 0 || c >= 20)).toBe(true)
    expect(FUTURE.inside).toBeGreaterThan(0.77)
  })
})

/** Every way to pick `n` of the months before the loan. */
function* choices(n: number, months: number, from = 0): Generator<number[]> {
  if (!n) { yield []; return }
  for (let m = from; m <= months - n; m++) for (const rest of choices(n - 1, months, m + 1)) yield [m, ...rest]
}

describe('when to apply', () => {
  it('matches trying every schedule', () => {
    for (const f of files.slice(0, 80)) {
      const n = 1 + int(4), loan = n + int(12 - n)
      const all = [...choices(n, loan)].map((at) => scoreSchedule(f, at, loan))
      const top = Math.max(...all.map((s) => s.main))
      const allowed = all.filter((s) => s.main >= top - GIVE - 1e-9)
      const strongest = Math.max(...allowed.map((s) => Math.min(...s.scores)))
      const got = planApplications(f, n, loan)
      expect(got.at).toHaveLength(n)
      expect(got.main).toBeGreaterThanOrEqual(top - GIVE - 1e-9)
      expect(Math.min(...got.scores)).toBeCloseTo(strongest, 6)
    }
  })
  it('never hurts the main loan more than the usual habits do', () => {
    for (const f of files.slice(0, 80)) { const got = planApplications(f, 3, 12); for (const h of habits(f, 3, 12)) expect(got.main).toBeGreaterThanOrEqual(h.schedule.main - GIVE - 1e-9) }
  })
  it('copes with nothing to apply for and with more things than months', () => {
    expect(planApplications(files[0], 0, 6).at).toEqual([])
    expect(planApplications(files[0], 4, 2).at).toEqual([0, 1])
    expect(planApplications(files[0], 2, 0).at).toEqual([])
  })
})
