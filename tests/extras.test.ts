import { beforeEach, describe, expect, it } from 'vitest'
import { drawFormulas } from '../src/engine/formulas'
import { makePlan } from '../src/engine/plan'
import { makeContext } from '../src/engine/planner'
import { SAMPLES } from '../src/engine/samples'
import { changesFor, emi, holdingBack, switchLoan, whatIf } from '../src/engine/whatif'
import { ics } from '../src/ics'
import { backup, restore } from '../src/ui/files'
import { matchLetter, settledLetter } from '../src/ui/words'

const F = drawFormulas(), today = new Date(2026, 11, 23), none = { blocked: [], caps: {} }

describe('what if', () => {
  for (const s of SAMPLES) it(`moves the right way for ${s.name}`, () => {
    const ctx = makeContext(s.profile, none, F, today)
    expect(whatIf(ctx, []).mean).toBeCloseTo(s.profile.score, 6)
    for (const c of changesFor(ctx)) {
      const move = whatIf(ctx, [c.id]).mean - s.profile.score
      if (c.good) expect(move, c.id).toBeGreaterThan(0); else expect(move, c.id).toBeLessThan(0)
    }
    expect(whatIf(ctx, ['cards10']).mean).toBeGreaterThanOrEqual(whatIf(ctx, ['cards30']).mean)
    expect(whatIf(ctx, ['apply', 'settle']).mean).toBeLessThan(whatIf(ctx, ['apply']).mean)
  })
  it('offers only what applies', () => {
    const ids = (i: number) => changesFor(makeContext(SAMPLES[i].profile, none, F, today)).map((c) => c.id)
    expect(ids(1)).toContain('clear'); expect(ids(1)).not.toContain('miss'); expect(ids(0)).not.toContain('clear')
    expect(changesFor(makeContext({ ...SAMPLES[2].profile, cards: [] }, none, F, today)).map((c) => c.id)).toEqual(['apply', 'miss', 'settle'])
  })
})

describe('what is holding the score back', () => {
  const of = (i: number) => holdingBack(makeContext(SAMPLES[i].profile, none, F, today))
  it('ranks every factor and never shows a loss', () => {
    for (let i = 0; i < 3; i++) {
      const costs = of(i).map((r) => r.cost)
      expect(costs).toHaveLength(5)
      expect(Math.min(...costs)).toBeGreaterThanOrEqual(0)
      expect(costs).toEqual([...costs].sort((a, b) => b - a))
      expect(costs[0]).toBeLessThan(900 - SAMPLES[i].profile.score)
    }
  })
  it('names the real problem', () => {
    const row = (i: number, name: string) => of(i).find((r) => r.name === name)!
    expect(row(1, 'Paying on time').why).toContain('ICICI card and Personal loan are overdue')
    expect(row(0, 'How full your cards are').why).toContain('Axis card is the fullest, at 84%')
    expect(row(0, 'New applications').why).toContain('One looks wrong')
    expect(row(0, 'Settled or wrong accounts').cost).toBeCloseTo(0, 6)
  })
  it('copes with an empty report', () => {
    const p = { ...SAMPLES[2].profile, cards: [], loans: [], inquiries: [], onTime: 0 }
    const rows = holdingBack(makeContext(p, none, F, today))
    expect(rows.find((r) => r.name === 'How full your cards are')!.cost).toBeCloseTo(0, 6)
    for (const r of rows) expect(r.cost).not.toBeNaN()
  })
})

it('a higher limit helps, and never less than nothing on top of paying down', () => {
  const ctx = makeContext(SAMPLES[0].profile, none, F, today)
  expect(changesFor(ctx).map((c) => c.id)).toContain('raise')
  expect(changesFor(makeContext(SAMPLES[1].profile, none, F, today)).map((c) => c.id)).not.toContain('raise')
  expect(whatIf(ctx, ['raise', 'cards30']).mean).toBeGreaterThanOrEqual(whatIf(ctx, ['cards30']).mean - 1e-9)
  expect(whatIf(ctx, ['raise', 'cards30']).mean).toBeCloseTo(whatIf(ctx, ['cards30', 'raise']).mean, 9)
})

describe('moving a loan', () => {
  it('counts the cost of moving', () => {
    const r = switchLoan(3_000_000, 180, 9.25, 8.5, 20_000)
    expect(r.net).toBeCloseTo(r.monthly * 180 - 20_000, 6)
    expect(r.monthly * r.payback).toBeGreaterThanOrEqual(20_000)
    expect(r.monthly * (r.payback - 1)).toBeLessThan(20_000)
    expect(switchLoan(100_000, 12, 12, 11.9, 5_000).net).toBeLessThan(0)
    expect(switchLoan(100_000, 12, 10, 10, 0).payback).toBe(Infinity)
  })
  it('writes the letter without inventing a score', () => {
    expect(matchLetter(3_000_000, 15, 9.25, 8.5)).toContain('My credit score is ______.')
    expect(matchLetter(3_000_000, 1, 9.25, 8.5)).toContain('1 year left')
  })
})

it('works out an EMI', () => {
  expect(emi(100_000, 12, 12)).toBeCloseTo(8884.88, 2)
  expect(emi(12_000, 12, 0)).toBe(1000)
})

it('writes a calendar with one escaped event per step', () => {
  const plan = makePlan({ profile: SAMPLES[1].profile, limits: none, formulas: F, today })
  const { steps } = plan.routes[0]
  const text = ics(steps.map((x) => ({ id: `${x.id}-${x.month}`, on: x.date, text: `Pay, ${x.name}` })))
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(steps.length)
  expect(new Set(text.match(/UID:.*/g)).size).toBe(steps.length)
  expect(text).toContain('SUMMARY:Pay\\, ')
  const settled = steps.find((x) => x.kind === 'settled')
  if (settled) expect(settledLetter(settled)).toContain('Closed, with no amount due')
})

describe('backup', () => {
  const store = new Map<string, string>()
  beforeEach(() => {
    store.clear()
    Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } })
  })
  it('comes back the same', () => {
    store.set('raasta-v1', JSON.stringify({ profile: SAMPLES[0].profile, limits: none, log: [], start: today.toISOString() }))
    store.set('raasta-report-v1', JSON.stringify({ reports: [{ accounts: [], enquiries: [] }], claims: [] }))
    const before = new Map(store), file = backup()
    store.clear()
    expect(restore(file)).toBe(true)
    expect(store).toEqual(before)
  })
  it('refuses other files and changes nothing', () => {
    store.set('raasta-v1', 'keep')
    for (const bad of ['', '{}', 'null', '[]', '{"app":"raasta"}', '{"app":"raasta","data":{"raasta-v1":{"profile":{"cards":1}}}}', '{"app":"raasta","data":{"raasta-report-v1":{"reports":[{}],"claims":[]}}}']) expect(restore(bad), bad).toBe(false)
    expect(store.get('raasta-v1')).toBe('keep')
  })
})
