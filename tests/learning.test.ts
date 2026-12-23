import { describe, expect, it } from 'vitest'
import { drawFormulas, learn, predict } from '../src/engine/formulas'
import { findRoutes, makeContext } from '../src/engine/planner'
import { SAMPLES } from '../src/engine/samples'

const today = new Date(2026, 11, 23)
const start = drawFormulas()
const ctx = makeContext(SAMPLES[0].profile, { blocked: [], caps: {} }, start, today)
const [route] = findRoutes(ctx)

describe('learning from real scores', () => {
  it('narrows the range and predicts later months better', () => {
    // Pretend one formula we have never seen is the bureau's real one.
    const hidden = drawFormulas(12, 999)
    let before = 0
    let after = 0
    let widthBefore = 0
    let widthAfter = 0
    const hiddenCtx = makeContext(SAMPLES[0].profile, { blocked: [], caps: {} }, hidden, today)
    for (let h = 0; h < hidden.size; h++) {
      let f = start
      for (const m of route.months.slice(0, 3)) f = learn(f, m.forecast.each, predict(hidden, h, m.facts, hiddenCtx.anchor)).formulas
      const last = route.months[5]
      const truth = predict(hidden, h, last.facts, hiddenCtx.anchor)
      const stats = (belief: Float64Array) => {
        const mean = belief.reduce((s, b, i) => s + b * last.forecast.each[i], 0)
        return [Math.abs(mean - truth), Math.sqrt(belief.reduce((s, b, i) => s + b * (last.forecast.each[i] - mean) ** 2, 0))]
      }
      const [e0, w0] = stats(start.belief)
      const [e1, w1] = stats(f.belief)
      before += e0; after += e1; widthBefore += w0; widthAfter += w1
    }
    expect(after).toBeLessThan(before * 0.6)
    expect(widthAfter).toBeLessThan(widthBefore * 0.7)
  })
  it('keeps beliefs adding up to 1', () => {
    const { formulas } = learn(start, route.months[0].forecast.each, 700)
    expect(formulas.belief.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9)
  })
  it('flags a score that none of the formulas can explain', () => {
    const each = route.months[0].forecast.each
    expect(learn(start, each, 705).surprise).toBe(false)
    expect(learn(start, each, 590).surprise).toBe(true)
  })
})
