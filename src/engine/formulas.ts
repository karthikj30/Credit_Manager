import type { Card } from './types.ts'

/**
 * No Indian bureau publishes its formula. CIBIL names what matters (payment history,
 * credit use, age of credit, enquiries) but not how much. So instead of guessing one
 * formula we draw several hundred plausible ones and plan for all of them.
 *
 * No number in this file comes from a bureau. The weights start from public guidance and one real data set.
 */
export const FACTORS = ['Paying on time', 'How full your cards are', 'Age of your credit', 'New applications', 'Settled or wrong accounts'] as const
/**
 * Middle weights. Among 51,336 real Indian borrowers (scripts/fit_real_data.py) paying on time, age of credit and
 * recent applications moved scores about equally, and card use hardly at all. CIBIL and lenders say card use matters,
 * and only 7% of those people had card data, so we meet halfway instead of dropping it. The last weight is our guess.
 */
const PRIOR = [0.3, 0.2, 0.18, 0.2, 0.12]

/** The facts a formula looks at. */
export interface Facts {
  overdue: boolean
  lateCount: number
  monthsSinceLate: number
  onTime: number
  /** Share of each card's limit in use. */
  cardUse: number[]
  totalUse: number
  oldestMonths: number
  inquiries: number[]
  marks: number
}

const BINS = 128
export interface Formulas {
  size: number
  /** Belief in each formula. Sums to 1. */
  belief: Float64Array
  weights: Float64Array
  recovery: Float64Array
  useMix: Float64Array
  inquiryScale: Float64Array
  inquiryWindow: Float64Array
  markHit: Float64Array
  /** Share of a predicted move that really shows up. Covers everything our five factors miss. */
  response: Float64Array
  /** Score value of card use, tabulated so the search never calls Math.pow. */
  useCurve: Float32Array
}

/** Small seeded random generator: same input, same plan, every time. */
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const steps = (u: number) => (u <= 0.3 ? 1 : u <= 0.5 ? 0.7 : u <= 0.75 ? 0.35 : u <= 1 ? 0.1 : 0)

export function drawFormulas(size = 300, seed = 7): Formulas {
  const r = rng(seed)
  const between = (a: number, b: number) => a + (b - a) * r()
  const arr = () => new Float64Array(size)
  const f: Formulas = {
    size, belief: arr().fill(1 / size), weights: new Float64Array(size * 5), recovery: arr(), useMix: arr(),
    inquiryScale: arr(), inquiryWindow: arr(), markHit: arr(), response: arr(), useCurve: new Float32Array(size * (BINS + 1)),
  }
  for (let i = 0; i < size; i++) {
    // Each factor can count from about half to double its middle value, then we rescale to 1.
    const w = PRIOR.map((x) => x * Math.exp(between(-0.7, 0.7)))
    const total = w.reduce((a, b) => a + b)
    w.forEach((x, k) => { f.weights[i * 5 + k] = x / total })
    f.recovery[i] = between(12, 36)
    f.useMix[i] = between(0.35, 0.9)
    f.inquiryScale[i] = between(2, 6)
    f.inquiryWindow[i] = Math.round(between(6, 12))
    f.markHit[i] = between(0.35, 0.7)
    f.response[i] = between(0.35, 0.95)
    const power = between(0.6, 1.7)
    const stepped = r()
    for (let b = 0; b <= BINS; b++) {
      const u = b / 100
      f.useCurve[i * (BINS + 1) + b] = (1 - stepped) * (1 - Math.min(1, u) ** power) + stepped * steps(u)
    }
  }
  return f
}

/** Rounds up, so 30.2% used never counts as "30% or less". */
const bin = (u: number) => Math.min(BINS, Math.ceil(u * 100 - 1e-9))

/** Everything except card use, as a 0-1 share. Same for every way of splitting card payments. */
export function fixedPart(f: Formulas, i: number, x: Facts): number {
  const depth = 0.55 + 0.45 * Math.min(1, x.onTime / 24)
  const pay = x.overdue ? 0.1
    : x.lateCount <= 0 ? 1
    // Capped so that paying what is overdue can never look worse than leaving it unpaid.
    : 1 - Math.min(0.85, 0.35 + 0.15 * x.lateCount) * Math.exp(-x.monthsSinceLate / f.recovery[i])
  let recent = 0
  for (const m of x.inquiries) if (m < f.inquiryWindow[i]) recent++
  const w = i * 5
  return f.weights[w] * pay * depth +
    f.weights[w + 2] * Math.min(1, Math.sqrt(x.oldestMonths / 120)) +
    f.weights[w + 3] * Math.exp(-recent / f.inquiryScale[i]) +
    f.weights[w + 4] * Math.max(0, 1 - x.marks * f.markHit[i])
}

/** The card-use share. Someone with no cards gets a neutral half. */
export function usePart(f: Formulas, i: number, cardUse: number[], totalUse: number): number {
  let use = 0.5
  if (cardUse.length) {
    const row = i * (BINS + 1)
    let each = 0
    for (const u of cardUse) each += f.useCurve[row + bin(u)]
    use = f.useMix[i] * f.useCurve[row + bin(totalUse)] + (1 - f.useMix[i]) * (each / cardUse.length)
  }
  return f.weights[i * 5 + 1] * use
}

/** Raw 300-900 score under formula i, before fitting it to the user. */
export const rawScore = (f: Formulas, i: number, x: Facts) =>
  300 + 600 * (fixedPart(f, i, x) + usePart(f, i, x.cardUse, x.totalUse))

/** The user's real score today and what each formula would have said. */
export interface Anchor { score: number; raw: Float64Array }

export function anchorTo(f: Formulas, x: Facts, realScore: number): Anchor {
  const raw = new Float64Array(f.size)
  for (let i = 0; i < f.size; i++) raw[i] = rawScore(f, i, x)
  return { score: realScore, raw }
}

/**
 * We never show a formula's raw score. We start from the user's real score and move it by
 * the share of the remaining room (up to 900 or down to 300) that the formula predicts.
 */
export const predict = (f: Formulas, i: number, x: Facts, a: Anchor) => fit(f, i, rawScore(f, i, x), a)

export function fit(f: Formulas, i: number, now: number, a: Anchor): number {
  const was = a.raw[i]
  return now >= was
    ? a.score + f.response[i] * (900 - a.score) * ((now - was) / Math.max(1, 900 - was))
    : a.score - f.response[i] * (a.score - 300) * ((was - now) / Math.max(1, was - 300))
}

export interface Forecast { low: number; mid: number; high: number; mean: number; each: Float64Array }

/** Weighted 10th, 50th and 90th percentile across all formulas. */
export function forecast(f: Formulas, x: Facts, a: Anchor): Forecast {
  const each = new Float64Array(f.size)
  let mean = 0
  for (let i = 0; i < f.size; i++) mean += f.belief[i] * (each[i] = predict(f, i, x, a))
  const order = Array.from(each.keys()).sort((p, q) => each[p] - each[q])
  const at = (share: number) => {
    let seen = 0
    for (const i of order) if ((seen += f.belief[i]) >= share) return each[i]
    return each[order[order.length - 1]]
  }
  return { low: at(0.1), mid: at(0.5), high: at(0.9), mean, each }
}

/** Belief-weighted share of formulas that put the user at or above the target. */
export const chanceOf = (f: Formulas, fc: Forecast, target: number) =>
  fc.each.reduce((sum, s, i) => sum + (s >= target ? f.belief[i] : 0), 0)

/**
 * Learning from a real score (Bayes' rule). Formulas that predicted it well gain belief,
 * the others lose it. `surprise` is true when hardly any formula could explain the score,
 * which usually means something new is on the report.
 */
export function learn(f: Formulas, predictions: Float64Array, realScore: number, noise = 10): { formulas: Formulas; surprise: boolean } {
  const belief = new Float64Array(f.size)
  let total = 0
  let nearest = Infinity
  for (let i = 0; i < f.size; i++) {
    const miss = (predictions[i] - realScore) / noise
    nearest = Math.min(nearest, Math.abs(miss))
    // The small floor keeps one odd reading from ruling a formula out for good.
    belief[i] = f.belief[i] * (Math.exp(-0.5 * miss * miss) + 0.01)
    total += belief[i]
  }
  for (let i = 0; i < f.size; i++) belief[i] /= total
  return { formulas: { ...f, belief }, surprise: nearest > 2.5 }
}

/** Average weight of each factor under current beliefs. */
export function factorBelief(f: Formulas): number[] {
  return FACTORS.map((_, k) => {
    let sum = 0
    for (let i = 0; i < f.size; i++) sum += f.belief[i] * f.weights[i * 5 + k]
    return sum
  })
}

/** A smaller set that represents the full one, for use inside the search (systematic resampling). */
export function sample(f: Formulas, a: Anchor, n: number): { formulas: Formulas; anchor: Anchor } {
  const picks: number[] = []
  let i = 0
  let seen = f.belief[0]
  for (let k = 0; k < n; k++) {
    const at = (k + 0.5) / n
    while (seen < at && i < f.size - 1) seen += f.belief[++i]
    picks.push(i)
  }
  const take = (src: Float64Array, width = 1) => {
    const out = new Float64Array(n * width)
    picks.forEach((p, k) => out.set(src.subarray(p * width, (p + 1) * width), k * width))
    return out
  }
  const useCurve = new Float32Array(n * (BINS + 1))
  picks.forEach((p, k) => useCurve.set(f.useCurve.subarray(p * (BINS + 1), (p + 1) * (BINS + 1)), k * (BINS + 1)))
  return {
    formulas: {
      size: n, belief: new Float64Array(n).fill(1 / n), weights: take(f.weights, 5), recovery: take(f.recovery),
      useMix: take(f.useMix), inquiryScale: take(f.inquiryScale), inquiryWindow: take(f.inquiryWindow),
      markHit: take(f.markHit), response: take(f.response), useCurve,
    },
    anchor: { score: a.score, raw: take(a.raw) },
  }
}

/** Belief-weighted value of using share `u` of one card. Used to compare payment splits. */
export function averageUseCurve(f: Formulas): Float64Array {
  const out = new Float64Array(BINS + 1)
  for (let i = 0; i < f.size; i++)
    for (let b = 0; b <= BINS; b++) out[b] += f.belief[i] * f.useCurve[i * (BINS + 1) + b]
  return out
}
export const useValue = (curve: Float64Array, balance: number, card: Pick<Card, 'limit'>) =>
  curve[bin(card.limit > 0 ? balance / card.limit : 1.28)]
