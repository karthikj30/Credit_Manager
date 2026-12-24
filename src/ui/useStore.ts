import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clean, rollForward, shiftCaps } from '../engine/checkin'
import { addMonths } from '../engine/dates'
import { drawFormulas, learn, type Formulas } from '../engine/formulas'
import type { Plan, PlannedRoute } from '../engine/plan'
import { SAMPLES } from '../engine/samples'
import type { Limits, Profile, RouteId } from '../engine/types'
import { shelf } from './box'
import PlannerWorker from './planner.worker?worker&inline'

export interface CheckIn { when: string; expected: [number, number]; real: number; surprise: boolean }
export interface Saved {
  sample: string
  /** What to call the person, if they told us. */
  name?: string
  profile: Profile
  limits: Limits
  route: RouteId
  /** First day of the plan. */
  start: string
  belief: number[] | null
  log: CheckIn[]
  /** Steps ticked off this month. Older saves do not have it. */
  done?: string[]
}

const KEY = 'creditmanager-v1'
const FORMULAS = drawFormulas()
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) }

export const freshState = (sample = SAMPLES[0]): Saved => ({
  sample: sample.id, profile: structuredClone(sample.profile), limits: { blocked: [], caps: {} },
  route: 'fast', start: today().toISOString(), belief: null, log: [], done: [],
})

function load(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(shelf(KEY)) ?? 'null') as Saved | null
    if (saved?.profile?.cards && saved.limits && saved.start) {
      // Nobody has checked in yet, so an old plan should simply start from today.
      if (saved.sample !== 'mine' && !saved.log.length && !SAMPLES.some((s) => s.id === saved.sample)) return freshState()
      return saved.log.length ? saved : { ...saved, start: today().toISOString() }
    }
  } catch { /* storage is off or damaged: start fresh */ }
  return freshState()
}

let last: { of: string; plan: Plan } | null = null
/** Everything that a plan depends on. */
const question = (s: Saved) => JSON.stringify([s.profile, s.limits, s.start, s.belief])

export function useStore() {
  const [key] = useState(() => shelf(KEY))
  const [saved, setSaved] = useState(load)
  const [past, setPast] = useState<Saved[]>([])
  // Signing in starts the app afresh. The last plan is kept, so the same person's dashboard is there at once.
  const [plan, setPlan] = useState<Plan | null>(() => (last?.of === question(saved) ? last.plan : null))
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)

  const change = useCallback((next: Partial<Saved> | ((s: Saved) => Partial<Saved>), undoable = false) => {
    if (undoable) setPast((p) => [...p.slice(-19), saved])
    setSaved((s) => ({ ...s, ...(typeof next === 'function' ? next(s) : next) }))
  }, [saved])
  /** Someone else's plan: drop the old one at once, so it is never shown beside new details. */
  const replace = (next: Saved) => { setPlan(null); change({ ...next, name: next.name ?? saved.name }, true) }
  const undo = () => { const last = past.at(-1); if (last) { if (last.sample !== saved.sample) setPlan(null); setSaved(last); setPast(past.slice(0, -1)) } }

  const formulas = useMemo<Formulas>(() => (saved.belief ? { ...FORMULAS, belief: Float64Array.from(saved.belief) } : FORMULAS), [saved.belief])
  const { profile, limits, start } = saved

  // Planning runs in a background worker so typing and dragging stay smooth.
  const worker = useRef<Worker | null>(null)
  const latest = useRef(0)
  const asked = useRef('')
  useEffect(() => {
    const w = new PlannerWorker()
    worker.current = w
    w.onmessage = (e: MessageEvent<{ id: number; plan: Plan }>) => {
      if (e.data.id !== latest.current) return
      setPlan(e.data.plan)
      last = { of: asked.current, plan: e.data.plan }
      setBusy(false)
      setFailed(false)
    }
    w.onerror = () => { setBusy(false); setFailed(true) }
    return () => w.terminate()
  }, [])
  useEffect(() => {
    setBusy(true)
    const id = ++latest.current
    const t = setTimeout(() => { asked.current = question(saved); worker.current?.postMessage({ id, input: { profile: clean(profile), limits, formulas, today: new Date(start) } }) }, 120)
    return () => clearTimeout(t)
  }, [profile, limits, start, formulas])

  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(saved)) } catch { /* private mode */ } }, [saved, key])

  const checkIn = (current: PlannedRoute, realScore: number) => {
    if (!plan) return
    const month = current.route.months[0]
    const result = learn(formulas, month.forecast.each, realScore)
    const next = addMonths(new Date(start), 1)
    change({
      profile: rollForward(plan.ctx, month, realScore),
      limits: shiftCaps(limits),
      start: next.toISOString(),
      done: [],
      belief: Array.from(result.formulas.belief),
      log: [...saved.log, { when: next.toISOString(), expected: [month.forecast.low, month.forecast.high], real: realScore, surprise: result.surprise }],
    }, true)
  }

  return { saved, change, replace, undo, canUndo: past.length > 0, plan, busy, failed, formulas, prior: FORMULAS, checkIn }
}
export type Store = ReturnType<typeof useStore>
