/**
 * The number check. A language model is good with words and bad with sums, so it never gets to state a figure of its
 * own: every number in its answer must already be in the facts our own code worked out, or in the person's question.
 */
export interface Figure { value: number; /** Half of the last digit shown, so "7.6 lakh" matches 7,58,234. */ slack: number; text: string }

const SCALE: Record<string, number> = { k: 1e3, thousand: 1e3, hazaar: 1e3, hazar: 1e3, 'हज़ार': 1e3, 'हजार': 1e3, l: 1e5, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, 'लाख': 1e5, cr: 1e7, crore: 1e7, crores: 1e7, 'करोड़': 1e7, 'करोड': 1e7 }
const UNITS = Object.keys(SCALE).sort((a, b) => b.length - a.length).join('|')
/** ०-९ to 0-9. */
export const plainDigits = (s: string) => s.replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966))

export function figures(text: string): Figure[] {
  const out: Figure[] = []
  for (const m of plainDigits(text).matchAll(new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s*(${UNITS})?(?![\\p{L}\\p{M}])`, 'giu'))) {
    const raw = m[1].replace(/,/g, '').replace(/\.$/, '')
    const scale = m[2] ? SCALE[m[2].toLowerCase()] : 1
    const places = raw.split('.')[1]?.length ?? 0
    out.push({ value: +raw * scale, slack: scale > 1 ? (scale / 10 ** places) / 2 : 0, text: m[0].trim() })
  }
  // "10th" or "3-month": digits joined to letters are still numbers.
  for (const m of plainDigits(text).matchAll(/(\d[\d,]*(?:\.\d+)?)(?=[\p{L}])/gu)) if (!out.some((f) => f.text.startsWith(m[1]))) out.push({ value: +m[1].replace(/,/g, ''), slack: 0, text: m[1] })
  return out
}

/** Big amounts written in words, such as "two lakh", cannot be checked, so they are not allowed. */
const IN_WORDS = /\b(?:hundred|thousand|lakhs?|lacs?|crores?|million|hazaa?r)\b/gi
const wordy = (text: string) => { const plain = plainDigits(text); return [...plain.matchAll(IN_WORDS)].some((m) => !/\d[\d,.]*\s*$/.test(plain.slice(0, m.index))) }

export function unknownFigures(answer: string, known: string[]): string[] {
  const allowed = known.flatMap(figures)
  const bad = figures(answer).filter((f) => !allowed.some((a) => Math.abs(a.value - f.value) <= Math.max(f.slack, a.slack) + 1e-9)).map((f) => f.text)
  return wordy(answer) ? [...bad, 'an amount written in words'] : bad
}

/** Promises nobody can keep. */
const PROMISE = /\b(?:guaranteed?|definitely|surely|certainly|for sure|100 ?%)\b/i
const DENIES = /\b(?:not|no|never|cannot|can['’]t|isn['’]t|nobody|without|won['’]t)\b/i

export interface Checked { text: string; removed: { sentence: string; why: string }[] }
/** Drops each sentence that has a figure we did not work out, or a promise. */
export function check(answer: string, known: string[]): Checked {
  const removed: Checked['removed'] = []
  const text = answer.split(/\n+/).map((block) => block.split(/(?<=[.!?।])\s+(?=\S)/).filter((sentence) => {
    const bad = unknownFigures(sentence, known)
    const why = bad.length ? `${bad.join(', ')} did not come from our own sums` : PROMISE.test(sentence) && !DENIES.test(sentence) ? 'it made a promise' : ''
    if (why) removed.push({ sentence, why })
    return !why
  }).join(' ')).filter(Boolean).join('\n')
  return { text, removed }
}
