import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { describe, expect, it } from 'vitest'
import { drawFormulas } from '../src/engine/formulas'
import { makePlan } from '../src/engine/plan'
import { letterPdf, planPdf } from '../src/pdf/plan'
import { printable, widthOf, wrap } from '../src/pdf/writer'
import { rupees } from '../src/ui/format'
import { SAMPLES } from './people'

async function readBack(bytes: Uint8Array) {
  const doc = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise
  const pages = await Promise.all(Array.from({ length: doc.numPages }, async (_, i) => (await (await doc.getPage(i + 1)).getTextContent()).items.flatMap((x) => ('str' in x ? [{ text: x.str, x: x.transform[4] as number, y: x.transform[5] as number, right: (x.transform[4] as number) + x.width }] : []))))
  return { pages, text: pages.flat().map((t) => t.text).join(' ').replace(/\s+/g, ' ') }
}

describe('PDF export', () => {
  const formulas = drawFormulas()
  it('prints every step, inside the page, for each person', async () => {
    for (const s of SAMPLES) {
      const plan = makePlan({ profile: s.profile, limits: { blocked: [], caps: {} }, formulas, today: new Date(2026, 11, 23) })
      const { pages, text } = await readBack(planPdf(plan, plan.routes[0], formulas, s.name))
      expect(text).toContain(`1 of ${pages.length}`)
      for (const step of plan.routes[0].steps) if (step.amount > 0) expect(text).toContain(printable(rupees(step.amount)))
      for (const t of pages.flat()) { expect(t.x, t.text).toBeGreaterThanOrEqual(40); expect(t.right, t.text).toBeLessThanOrEqual(556); expect(t.y).toBeGreaterThan(20) }
      expect(text).not.toContain('?')
    }
  })
  it('keeps special characters readable, and long letters whole', async () => {
    const line = 'A (very) \\ odd ₹1,20,000 “quote” – it’s fine'
    const { pages, text } = await readBack(letterPdf('Letter', Array(80).fill(line).join('\n')))
    expect(pages.length).toBeGreaterThan(1)
    expect(text.split('A (very) \\ odd Rs 1,20,000 “quote” – it’s fine')).toHaveLength(81)
  })
  it('wraps to the width it was given', () => { for (const l of wrap('some words that go on for quite a while '.repeat(5), 10, 120)) expect(widthOf(l, 10)).toBeLessThanOrEqual(120) })
})
