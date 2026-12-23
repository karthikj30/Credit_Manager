import { agenda } from '../engine/agenda.ts'
import { ladder, offers, type Loan } from '../engine/banks.ts'
import { chanceOf, type Formulas } from '../engine/formulas.ts'
import type { Plan, PlannedRoute } from '../engine/plan.ts'
import { visibleOn } from '../engine/schedule.ts'
import { holdingBack } from '../engine/whatif.ts'
import { date, percent, rupees, shortDate } from '../ui/format.ts'
import { describe, ROUTES } from '../ui/words.ts'
import { A4, Pdf, wrap, type Rgb } from './writer.ts'

const SOFT: Rgb = [82, 96, 125], RULE: Rgb = [224, 230, 242], PANEL: Rgb = [238, 242, 250]
const BLUE: Rgb = [31, 94, 234], PALE: Rgb = [220, 230, 252], GOLD: Rgb = [255, 197, 49], WHITE: Rgb = [255, 255, 255], ICE: Rgb = [211, 223, 255]
const L = 44, R = A4.w - 44, BOTTOM = A4.h - 58

/** The whole plan on paper: where the score is going, what to do on which day, and what must never be late. */
export function planPdf(plan: Plan, current: PlannedRoute, formulas: Formulas, who?: string): Uint8Array<ArrayBuffer> {
  const { profile: p } = plan.ctx
  const months = current.route.months, last = months[months.length - 1]
  const dates = months.map(visibleOn), end = dates[dates.length - 1]
  const start = months[0].calendar.start
  const doc = new Pdf('CreditManager plan')
  let y = 0
  const room = (h: number) => { if (y + h > BOTTOM) { doc.page(); y = 56 } }
  const heading = (s: string, next = 40) => { room(30 + next); y += 30; doc.text(s, L, y, { size: 15, bold: true }); y += 8 }
  const para = (s: string, color = SOFT, size = 10) => { for (const l of wrap(s, size, R - L)) { room(14); y += 14; doc.text(l, L, y, { size, color }) } }

  // Cover band with a card
  doc.shade(L, 40, R - L, 176, [13, 37, 120], [23, 71, 196], 18)
  doc.text(who ? `${who}’s credit plan` : 'Your credit plan', L + 24, 80, { size: 24, bold: true, color: WHITE })
  doc.text(`${ROUTES[current.route.id].name} route, from ${date(start)} ${start.getFullYear()}`, L + 24, 100, { size: 11, color: ICE })
  const stat = (x: number, big: string, small: string) => { doc.text(big, x, 158, { size: 26, bold: true, color: GOLD }); doc.text(small, x, 176, { size: 10, color: ICE }) }
  stat(L + 24, String(p.score), 'score now')
  stat(L + 108, String(Math.round(last.forecast.mean)), `likely by ${shortDate(end)}`)
  stat(L + 216, percent(chanceOf(formulas, last.forecast, p.target)), `chance of ${p.target}`)
  doc.shade(R - 172, 62, 148, 94, [28, 108, 230], [11, 72, 180], 10)
  doc.box(R - 158, 88, 24, 18, GOLD, 4)
  doc.text('CreditManager', R - 158, 80, { size: 10, bold: true, color: WHITE })
  doc.text(`${p.score}  to  ${Math.round(last.forecast.mean)}`, R - 158, 140, { size: 15, bold: true, color: WHITE })
  y = 226

  // Forecast chart
  heading('Where your score is going', 190)
  const top = y + 14, h = 140, x0 = L + 30, x1 = R - 46
  const all = [p.score, p.target, ...months.flatMap((m) => [m.forecast.low, m.forecast.high]), ...plan.rules[0].route.months.map((m) => m.forecast.mean)]
  const lo = Math.max(300, Math.floor((Math.min(...all) - 10) / 50) * 50), hi = Math.min(900, Math.ceil((Math.max(...all) + 5) / 50) * 50)
  const X = (i: number) => x0 + ((x1 - x0) * i) / months.length, Y = (s: number) => top + h - ((s - lo) / (hi - lo)) * h
  for (let g = lo; g <= hi; g += hi - lo > 200 ? 100 : 50) { doc.line([[x0, Y(g)], [x1, Y(g)]], RULE, 0.8); doc.text(String(g), x0 - 6, Y(g) + 3, { size: 8.5, color: SOFT, align: 'right' }) }
  const path = (f: (m: (typeof months)[number]) => number, from = months): [number, number][] => [[X(0), Y(p.score)], ...from.map((m, i): [number, number] => [X(i + 1), Y(f(m))])]
  doc.area([...path((m) => m.forecast.high), ...path((m) => m.forecast.low).reverse()], PALE)
  const lazy = path((m) => m.forecast.mean, plan.rules[0].route.months), mine = path((m) => m.forecast.mean)
  doc.line(lazy, [150, 162, 184], 1.4)
  doc.line([[x0, Y(p.target)], [x1, Y(p.target)]], SOFT, 1, '4 3')
  doc.text(`Target ${p.target}`, x0 + 4, Y(p.target) - 5, { size: 8.5 })
  doc.line(mine, BLUE, 2.2)
  for (const [x, yy] of mine) doc.box(x - 2.6, yy - 2.6, 5.2, 5.2, BLUE, 2.6)
  doc.text(String(Math.round(last.forecast.mean)), x1 + 7, mine[mine.length - 1][1] + 4, { size: 11, bold: true })
  ;[start, ...dates].forEach((d, i) => doc.text(i ? shortDate(d) : 'Today', X(i), top + h + 14, { size: 8.5, color: SOFT, align: 'center' }))
  y = top + h + 22
  para('Blue is this plan and the pale band holds 8 in 10 of our formulas. Grey is paying only the minimums.', SOFT, 9)

  heading('What is holding your score back', 90)
  const why = holdingBack(plan.ctx), max = Math.max(1, ...why.map((r) => r.cost))
  for (const r of why) {
    room(19); y += 19
    doc.text(r.name, L, y, { size: 10 })
    doc.box(L + 170, y - 8, 260, 8, PANEL, 4); if (r.cost >= 1) doc.box(L + 170, y - 8, Math.max(8, (260 * r.cost) / max), 8, BLUE, 4)
    doc.text(`${Math.round(r.cost)} points`, R, y, { size: 10, bold: true, align: 'right' })
  }

  heading('What to do, by date', 90)
  if (!current.steps.length) para('Nothing extra. Pay your usual bills on time.')
  for (const s of current.steps) {
    const w = describe(s, p)
    const title = wrap(w.title, 11, R - L - 90, true), about = wrap([w.why, w.note].filter(Boolean).join(' '), 9.5, R - L - 90)
    const tall = 16 + title.length * 14 + about.length * 12
    room(tall); const from = y + 8
    doc.box(L, from, 44, 34, PANEL, 8)
    doc.text(String(s.date.getDate()), L + 22, from + 17, { size: 14, bold: true, align: 'center' })
    doc.text(s.date.toLocaleDateString('en-IN', { month: 'short' }), L + 22, from + 28, { size: 8.5, color: SOFT, align: 'center' })
    doc.line([[R - 12, from + 2], [R, from + 2], [R, from + 14], [R - 12, from + 14], [R - 12, from + 2]], SOFT, 1)
    let at = from
    for (const l of title) { at += 13; doc.text(l, L + 58, at, { size: 11, bold: true }) }
    for (const l of about) { at += 12; doc.text(l, L + 58, at, { size: 9.5, color: SOFT }) }
    y = Math.max(y + tall, from + 36)
  }

  heading('Never be late with these', 60)
  const due = agenda(p, current).flatMap((d) => d.events.filter((e) => e.kind === 'bill').map((e) => ({ ...e, date: d.date })))
  const col = (R - L) / 2
  due.forEach((e, i) => {
    if (i % 2 === 0) { room(16); y += 16 }
    const x = L + (i % 2) * col
    doc.text(shortDate(e.date), x, y, { size: 9.5, color: SOFT }); doc.text(e.name, x + 44, y, { size: 9.5 })
    doc.text(rupees(e.amount), x + col - 18, y, { size: 9.5, bold: true, align: 'right' })
  })

  const loan: Loan = { kind: 'home', salaried: true, amount: 3_500_000, months: 240 }
  const now = offers(p.score, loan), then = offers(last.forecast.mean, loan)
  if (ladder(loan).length && then[0]?.rate !== null) {
    heading('What banks publish for your score', 130)
    para(`Home loan of ${rupees(loan.amount)} for 20 years. Published rates, not offers. A bank also checks income and past payments.`, SOFT, 9)
    y += 18
    doc.text('Bank', L, y, { size: 9, color: SOFT }); doc.text(`At ${p.score}`, R - 200, y, { size: 9, color: SOFT, align: 'right' }); doc.text(`At ${Math.round(last.forecast.mean)}`, R - 110, y, { size: 9, color: SOFT, align: 'right' }); doc.text('EMI then', R, y, { size: 9, color: SOFT, align: 'right' })
    for (const o of then) {
      room(18); y += 5; doc.line([[L, y], [R, y]], RULE, 0.8); y += 13
      const before = now.find((x) => x.bank === o.bank)?.rate ?? null
      doc.text(o.bank.name, L, y); doc.text(before === null ? 'none' : `${before.toFixed(2)}%`, R - 200, y, { align: 'right' }); doc.text(o.rate === null ? 'none' : `${o.rate.toFixed(2)}%`, R - 110, y, { bold: true, align: 'right' }); doc.text(o.rate === null ? '' : rupees(o.emi), R, y, { align: 'right' })
    }
  }

  for (let i = 0; i < doc.count; i++) {
    doc.text('Estimates from CreditManager, not a bureau score or an offer. Made on your device.', L, A4.h - 30, { size: 8.5, color: SOFT, page: i })
    doc.text(`${i + 1} of ${doc.count}`, R, A4.h - 30, { size: 8.5, color: SOFT, align: 'right', page: i })
  }
  return doc.bytes()
}

/** A letter on plain paper, ready to sign. */
export function letterPdf(title: string, text: string): Uint8Array<ArrayBuffer> {
  const doc = new Pdf(title)
  let y = 60
  for (const l of wrap(text, 11, A4.w - 128)) { if (y > A4.h - 70) { doc.page(); y = 60 } y += 16; doc.text(l, 64, y, { size: 11 }) }
  return doc.bytes()
}
