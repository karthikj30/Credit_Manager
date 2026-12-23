import { makePlan, type PlanInput } from '../engine/plan.ts'

self.onmessage = (e: MessageEvent<{ id: number; input: PlanInput }>) => {
  self.postMessage({ id: e.data.id, plan: makePlan(e.data.input) })
}
