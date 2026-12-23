import type { Profile, Task } from './types.ts'

/** Fixed deposit for a secured card. The bank typically gives 90% of it as the limit. */
export const FD_AMOUNT = 15_000
export const FD_LIMIT = FD_AMOUNT * 0.9

/**
 * Kahn's algorithm: repeatedly take a task whose prerequisites are all done. O(tasks + links).
 * Throws on a cycle, because a circular to-do list can never be finished.
 */
export function inOrder<T extends { id: string; needs: string[] }>(tasks: T[]): T[] {
  const waiting = new Map(tasks.map((t) => [t.id, t.needs.length]))
  const unlocks = new Map<string, T[]>()
  for (const t of tasks) for (const n of t.needs) unlocks.set(n, [...(unlocks.get(n) ?? []), t])
  const ready = tasks.filter((t) => t.needs.length === 0)
  const out: T[] = []
  for (let i = 0; i < ready.length; i++) {
    const t = ready[i]
    out.push(t)
    for (const next of unlocks.get(t.id) ?? []) {
      const left = waiting.get(next.id)! - 1
      waiting.set(next.id, left)
      if (left === 0) ready.push(next)
    }
  }
  if (out.length !== tasks.length) throw new Error('These tasks depend on each other in a circle')
  return out
}

/** One-off actions that make sense for this person, prerequisites first. */
export function tasksFor(p: Profile, blocked: string[] = []): Task[] {
  const tasks: Task[] = []
  for (const a of [...p.cards, ...p.loans]) {
    if (a.overdue > 0) tasks.push({ id: `arrears:${a.id}`, kind: 'arrears', ref: a.id, name: a.name, cost: a.overdue, lag: 0, needs: [] })
  }
  const arrears = tasks.map((t) => t.id)
  for (const e of p.errors) tasks.push({ id: `dispute:${e.id}`, kind: 'dispute', ref: e.id, name: e.name, cost: 0, lag: e.filed ? 0 : 1, needs: [] })
  for (const s of p.settled) tasks.push({ id: `settled:${s.id}`, kind: 'settled', ref: s.id, name: s.name, cost: s.paid ? 0 : s.shortfall, lag: s.paid ? 0 : 1, needs: s.paid ? [] : arrears })
  // A US randomised trial (CFPB, 2020) found that credit-builder products did not help people who
  // already had debts to repay, and could hurt them. So we only suggest one to people with a thin file.
  const thin = p.loans.length === 0 && p.cards.length <= 1 && arrears.length === 0 && p.onTime < 18
  if (thin) tasks.push({ id: 'fdcard:new', kind: 'fdcard', ref: 'new', name: 'FD-backed credit card', cost: FD_AMOUNT, lag: 0, needs: [] })

  const no = new Set(blocked)
  // Dropping a task also drops whatever needed it.
  return inOrder(tasks).filter((t) => {
    if (t.needs.some((n) => no.has(n))) no.add(t.id)
    return !no.has(t.id)
  })
}
