import { forecast, type Facts, type Forecast } from './formulas.ts'
import { factsOf, startState, type Context } from './planner.ts'

export type ChangeId = 'clear' | 'cards30' | 'cards10' | 'miss' | 'apply' | 'settle'
export interface Change { id: ChangeId; name: string; good: boolean; /** Money it takes today. */ cost: number }

/** The changes that make sense for this person. */
export function changesFor(ctx: Context): Change[] {
  const { cards, loans } = ctx.profile
  const overdue = [...cards, ...loans].reduce((sum, a) => sum + a.overdue, 0)
  const down = (share: number) => cards.reduce((sum, c) => sum + Math.max(0, c.balance - c.limit * share), 0)
  const all: (Change | false)[] = [
    overdue > 0 && { id: 'clear', name: 'Clear everything overdue', good: true, cost: overdue },
    down(0.3) > 0 && { id: 'cards30', name: 'Bring every card down to 30% of its limit', good: true, cost: down(0.3) },
    down(0.1) > 0 && { id: 'cards10', name: 'Bring every card down to 10% of its limit', good: true, cost: down(0.1) },
    { id: 'apply', name: 'Apply for one more loan or card', good: false, cost: 0 },
    overdue <= 0 && { id: 'miss', name: 'Miss one payment', good: false, cost: 0 },
    { id: 'settle', name: 'Settle a loan for less than you owe', good: false, cost: 0 },
  ]
  return all.filter((c): c is Change => !!c)
}

function applyTo(x: Facts, id: ChangeId, ctx: Context): Facts {
  switch (id) {
    // The late mark stays on the report, but nothing is unpaid any more.
    case 'clear': return { ...x, overdue: false, lateCount: Math.max(1, x.lateCount), monthsSinceLate: 0 }
    case 'cards30': case 'cards10': {
      const share = id === 'cards30' ? 0.3 : 0.1
      const { cards } = ctx.profile
      const limit = cards.reduce((sum, c) => sum + c.limit, 0)
      const left = cards.reduce((sum, c, i) => sum + Math.min(x.cardUse[i], share) * c.limit, 0)
      return { ...x, cardUse: x.cardUse.map((u) => Math.min(u, share)), totalUse: limit > 0 ? Math.min(x.totalUse, left / limit) : x.totalUse }
    }
    case 'miss': return { ...x, overdue: true, lateCount: x.lateCount + 1, monthsSinceLate: 0 }
    case 'apply': return { ...x, inquiries: [...x.inquiries, 0] }
    case 'settle': return { ...x, marks: x.marks + 1 }
  }
}

/** Where the score would be if all of these had happened and the bureau had just shown them. */
export function whatIf(ctx: Context, ids: ChangeId[]): Forecast {
  const facts = ids.reduce((x, id) => applyTo(x, id, ctx), factsOf(ctx, startState(ctx.profile, ctx.tasks)))
  return forecast(ctx.formulas, facts, ctx.anchor)
}

/** Monthly instalment of a loan at a yearly rate in percent. */
export function emi(amount: number, months: number, rate: number): number {
  const r = rate / 1200
  return r > 0 ? (amount * r) / (1 - (1 + r) ** -months) : amount / months
}
