import { beforeEach, describe, expect, it } from 'vitest'
import { drawFormulas, forecast } from '../src/engine/formulas'
import { makePlan } from '../src/engine/plan'
import { factsOf, makeContext, startState } from '../src/engine/planner'
import { SAMPLES } from '../src/engine/samples'
import { changesFor, emi, extraMoney, holdingBack, switchLoan, whatIf } from '../src/engine/whatif'
import { ics } from '../src/ics'
import { BUREAUS, dues, freeReports, isStale } from '../src/reminders'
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

describe('extra money', () => {
  const ctxOf = (i: number) => makeContext(SAMPLES[i].profile, none, F, today)
  it('never spends more than there is, or more than is owed', () => {
    for (let i = 0; i < 3; i++) for (const amount of [0, 499, 7_000, 25_000, 90_000, 5_000_000]) {
      const p = SAMPLES[i].profile, x = extraMoney(ctxOf(i), amount)
      expect(x.pay.reduce((a, b) => a + b.amount, 0) + x.left).toBeCloseTo(amount, 6)
      for (const q of x.pay) expect(q.amount).toBeLessThanOrEqual([...p.cards.map((c) => ({ id: c.id, most: c.balance })), ...p.loans.map((l) => ({ id: l.id, most: l.overdue }))].find((a) => a.id === q.id)!.most)
      expect(x.forecast.mean).toBeGreaterThanOrEqual(p.score - 1e-6)
    }
  })
  it('clears late bills first', () => {
    const x = extraMoney(ctxOf(1), 12_200)
    expect(x.pay.map((p) => [p.name, p.amount, p.late])).toEqual([['ICICI card', 5_400, 5_400], ['Personal loan', 6_800, 6_800]])
  })
  it('is as good as trying every split in ₹2,500 steps', () => {
    const ctx = ctxOf(0), { cards } = ctx.profile, amount = 40_000
    const limit = cards.reduce((n, c) => n + c.limit, 0)
    const facts = factsOf(ctx, startState(ctx.profile, ctx.tasks))
    let best = 0
    for (let a = 0; a <= amount; a += 2_500) for (let b = 0; a + b <= amount; b += 2_500) {
      const now = cards.map((c, i) => Math.max(0, c.balance - [a, b, amount - a - b][i]))
      best = Math.max(best, forecast(F, { ...facts, cardUse: now.map((x, i) => x / cards[i].limit), totalUse: now.reduce((p, q) => p + q, 0) / limit }, ctx.anchor).mean)
    }
    expect(extraMoney(ctx, amount).forecast.mean).toBeGreaterThan(best - 1)
  })
})

describe('reminders', () => {
  it('has every minimum and EMI, three days early', () => {
    const p = SAMPLES[0].profile, plan = makePlan({ profile: p, limits: none, formulas: F, today })
    const list = dues(p, plan.routes[0].route)
    expect(list.filter((x) => x.id.startsWith('due-l1'))).toHaveLength(p.months)
    expect(list.filter((x) => x.id.startsWith('due-l1')).every((x) => x.on.getDate() === 7)).toBe(true)
    expect(new Set(list.map((x) => x.id)).size).toBe(list.length)
    expect(ics(list.slice(0, 1))).toContain('TRIGGER:-PT63H')
  })
  it('takes the bureaus in turn, three months apart', () => {
    const list = freeReports(today)
    expect(list).toHaveLength(BUREAUS.length)
    expect(list.map((x) => x.on.getMonth())).toEqual([11, 2, 5, 8])
  })
  it('knows an old report', () => {
    expect(isStale('2026-11-22', today)).toBe(false)
    expect(isStale('2026-11-21', today)).toBe(true)
  })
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
    store.set('creditmanager-v1', JSON.stringify({ profile: SAMPLES[0].profile, limits: none, log: [], start: today.toISOString() }))
    store.set('creditmanager-report-v1', JSON.stringify({ reports: [{ accounts: [], enquiries: [] }], claims: [] }))
    const before = new Map(store), file = backup()
    store.clear()
    expect(restore(file)).toBe(true)
    expect(store).toEqual(before)
  })
  it('refuses other files and changes nothing', () => {
    store.set('creditmanager-v1', 'keep')
    for (const bad of ['', '{}', 'null', '[]', '{"app":"creditmanager"}', '{"app":"creditmanager","data":{"creditmanager-v1":{"profile":{"cards":1}}}}', '{"app":"creditmanager","data":{"creditmanager-report-v1":{"reports":[{}],"claims":[]}}}']) expect(restore(bad), bad).toBe(false)
    expect(store.get('creditmanager-v1')).toBe('keep')
  })
})
