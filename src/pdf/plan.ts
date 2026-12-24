import { agenda, pages, spending } from '../engine/agenda.ts'
import { ladder, offers, type Loan } from '../engine/banks.ts'
import { bureauLooks, whereFrom } from '../engine/explain.ts'
import { chanceOf, type Formulas } from '../engine/formulas.ts'
import type { Plan, PlannedRoute } from '../engine/plan.ts'
import { visibleOn } from '../engine/schedule.ts'
import { factsNow } from '../engine/whatif.ts'
import { date, percent, rupees, shortDate, shortRupees } from '../ui/format.ts'
import { describe, ROUTES } from '../ui/words.ts'
import { A4, Pdf, widthOf, wrap, type Rgb } from './writer.ts'

const INK: Rgb = [13, 24, 51], SOFT: Rgb = [82, 96, 125], RULE: Rgb = [224, 230, 242], PANEL: Rgb = [238, 242, 250]
const BLUE: Rgb = [31, 94, 234], PALE: Rgb = [220, 230, 252], GOLD: Rgb = [255, 197, 49], WHITE: Rgb = [255, 255, 255], ICE: Rgb = [211, 223, 255]
const L = 44, R = A4.w - 44, BOTTOM = A4.h - 58

const DEEP: Rgb = [18, 52, 156], GREY: Rgb = [150, 162, 184], ORANGE: Rgb = [224, 138, 0], RED: Rgb = [200, 55, 45]
/** The same five colours, in the same order, as the ring in the app. */
const PARTS: Rgb[] = [BLUE, ORANGE, [138, 63, 209], [224, 69, 123], [14, 143, 179]]
const mix = (a: Rgb, b: Rgb, t: number) => a.map((x, i) => x + (b[i] - x) * t) as Rgb
const month = (d: Date) => d.toLocaleDateString('en-IN', { month: 'short' })

/** The whole plan on paper: where the score is going and why, what to do on which day, and a page to fill in by hand. */
export function planPdf(plan: Plan, current: PlannedRoute, formulas: Formulas, who?: string): Uint8Array<ArrayBuffer> {
  const { profile: p } = plan.ctx
  const months = current.route.months, last = months[months.length - 1], final = Math.round(last.forecast.mean)
  const dates = months.map(visibleOn), end = dates[dates.length - 1]
  const start = months[0].calendar.start
  const days = agenda(p, current)
  const doc = new Pdf('CreditManager plan')
  let y = 0
  const room = (h: number) => { if (y + h > BOTTOM) { doc.page(); y = 44 } }
  const heading = (s: string, next = 40) => { room(30 + next); y += 30; doc.text(s, L, y, { size: 15, bold: true }); y += 8 }
  const para = (s: string, color = SOFT, size = 10) => { for (const l of wrap(s, size, R - L)) { room(14); y += 14; doc.text(l, L, y, { size, color }) } }
  /** Small text in a column, which does not move the page along. Returns where it ended. */
  const note = (s: string, x: number, at: number, w: number, size = 9) => { for (const l of wrap(s, size, w)) { doc.text(l, x, at, { size, color: SOFT }); at += size + 3 } return at }
  const half = (R - L - 28) / 2, mid = L + half + 28

  // Cover: the dial, and the three numbers that matter
  doc.shade(L, 40, R - L, 210, [13, 37, 120], [23, 71, 196], 18)
  doc.text(who ? `${who}’s credit plan` : 'Your credit plan', L + 26, 84, { size: 25, bold: true, color: WHITE })
  doc.text(`${ROUTES[current.route.id].name} route, from ${date(start)} ${start.getFullYear()}`, L + 26, 104, { size: 11, color: ICE })
  const stat = (x: number, big: string, small: string) => { doc.text(big, x, 184, { size: 28, bold: true, color: WHITE }); doc.text(small, x, 202, { size: 10, color: ICE }) }
  stat(L + 26, String(final), `likely by ${shortDate(end)}`)
  stat(L + 132, percent(chanceOf(formulas, last.forecast, p.target)), `chance of ${p.target}`)
  stat(L + 226, String(current.steps.length), current.steps.length === 1 ? 'step' : 'steps')
  const cx = R - 100, cy = 168, turn = (s: number) => -0.29 + (Math.min(900, Math.max(300, s)) - 300) / 600 * 0.58
  doc.arc(cx, cy, 66, turn(300), turn(900), [62, 98, 205], 13, true)
  doc.arc(cx, cy, 66, turn(p.score), turn(Math.max(p.score, final)), [142, 176, 255], 13, true)
  doc.arc(cx, cy, 66, turn(300), turn(p.score), GOLD, 13, true)
  const goal = turn(p.target) * 2 * Math.PI
  doc.line([[cx + 56 * Math.sin(goal), cy - 56 * Math.cos(goal)], [cx + 77 * Math.sin(goal), cy - 77 * Math.cos(goal)]], WHITE, 2.4)
  doc.text(String(p.score), cx, cy + 8, { size: 34, bold: true, color: WHITE, align: 'center' })
  doc.text('score today', cx, cy + 24, { size: 9.5, color: ICE, align: 'center' })
  doc.text(`Target ${p.target}`, cx, cy + 50, { size: 10, bold: true, color: GOLD, align: 'center' })
  y = 254

  // Forecast
  heading('Where your score is going', 190)
  {
    const top = y + 14, h = 140, x0 = L + 30, x1 = R - 46
    const all = [p.score, p.target, ...months.flatMap((m) => [m.forecast.low, m.forecast.high]), ...plan.rules[0].route.months.map((m) => m.forecast.mean)]
    const lo = Math.max(300, Math.floor((Math.min(...all) - 10) / 50) * 50), hi = Math.min(900, Math.ceil((Math.max(...all) + 5) / 50) * 50)
    const X = (i: number) => x0 + ((x1 - x0) * i) / months.length, Y = (s: number) => top + h - ((s - lo) / (hi - lo)) * h
    for (let g = lo; g <= hi; g += hi - lo > 200 ? 100 : 50) { doc.line([[x0, Y(g)], [x1, Y(g)]], RULE, 0.8); doc.text(String(g), x0 - 6, Y(g) + 3, { size: 8.5, color: SOFT, align: 'right' }) }
    const path = (f: (m: (typeof months)[number]) => number, from = months): [number, number][] => [[X(0), Y(p.score)], ...from.map((m, i): [number, number] => [X(i + 1), Y(f(m))])]
    doc.area([...path((m) => m.forecast.high), ...path((m) => m.forecast.low).reverse()], PALE)
    const lazy = path((m) => m.forecast.mean, plan.rules[0].route.months), mine = path((m) => m.forecast.mean)
    doc.line(lazy, GREY, 1.4)
    doc.line([[x0, Y(p.target)], [x1, Y(p.target)]], SOFT, 1, '4 3')
    doc.text(`Target ${p.target}`, x0 + 4, Y(p.target) - 5, { size: 8.5 })
    doc.line(mine, BLUE, 2.2)
    for (const [x, yy] of mine) doc.box(x - 2.6, yy - 2.6, 5.2, 5.2, BLUE, 2.6)
    doc.text(String(final), x1 + 7, mine[mine.length - 1][1] + 4, { size: 11, bold: true })
    ;[start, ...dates].forEach((d, i) => doc.text(i ? shortDate(d) : 'Today', X(i), top + h + 14, { size: 8.5, color: SOFT, align: 'center' }))
    y = top + h + 22
    para('Blue is this plan and the pale band holds 8 in 10 of our formulas. Grey is paying only the minimums.', SOFT, 9)
  }

  // Two columns: what adds the points, and the chance of the target on each date
  room(230)
  {
    const top = y + 34
    doc.text('Where the points come from', L, top, { size: 15, bold: true })
    const shares = whereFrom(plan.ctx, current.route).filter((s) => Math.abs(s.points) >= 0.5).sort((a, b) => b.points - a.points)
    const stops = shares.reduce<number[]>((a, s) => [...a, a[a.length - 1] + s.points], [p.score])
    const lo = Math.min(...stops) - 25, hi = Math.max(...stops, last.forecast.mean), at = (v: number) => L + ((v - lo) / Math.max(1, hi - lo)) * (half - 34)
    let yy = top + 12
    const row = (name: string, a: number, b: number, color: Rgb, value: string) => {
      doc.text(name, L, yy + 10, { size: 9 }); doc.text(value, L + half, yy + 23, { size: 9.5, bold: true, align: 'right' })
      doc.box(at(Math.min(a, b)), yy + 14, Math.max(2, Math.abs(at(b) - at(a))), 11, color, 2); yy += 28
    }
    row('Today', lo, p.score, BLUE, String(p.score))
    shares.forEach((s, i) => row(s.name, stops[i], stops[i + 1], s.points > 0 ? ORANGE : RED, `${s.points > 0 ? '+' : '-'}${Math.abs(Math.round(s.points))}`))
    row(`By ${shortDate(end)}`, lo, last.forecast.mean, BLUE, String(final))
    yy = note(`The bars start at ${Math.round(lo)}, not at zero.`, L, yy + 10, half)

    doc.text(`Chance of ${p.target}, by date`, mid, top, { size: 15, bold: true })
    const tall = 112, base = top + 34 + tall, wide = half / months.length
    doc.line([[mid, base], [R, base]], RULE, 1)
    months.forEach((m, i) => {
      const c = chanceOf(formulas, m.forecast, p.target), x = mid + wide * i + wide / 2, w = Math.min(30, wide * 0.68)
      doc.box(x - w / 2, base - tall, w, tall, PANEL, 3); if (c > 0.004) doc.box(x - w / 2, base - tall * c, w, Math.max(2, tall * c), c >= 0.7 ? BLUE : [140, 170, 240], 3)
      doc.text(percent(c), x, base - tall - 6, { size: wide > 32 ? 9 : 7, bold: true, align: 'center' })
      doc.text(shortDate(dates[i]), x, base + 12, { size: wide > 32 ? 8 : 6, color: SOFT, align: 'center' })
    })
    y = Math.max(yy, note('The share of our formulas that reach the target. Dark blue is 7 in 10 or better.', mid, base + 28, half))
  }

  // Money: the ring, the first full month, and the bank balance
  doc.page(); y = 24
  {
    const top = y + 30
    const parts = spending(p, current), out = parts.reduce((a, r) => a + r.value, 0)
    doc.text('Where this month’s money goes', L, top, { size: 15, bold: true })
    if (out) {
      let from = 0
      for (const r of parts) { const to = from + r.value / out, gap = parts.length > 1 ? 0.004 : 0; doc.arc(L + 62, top + 78, 44, from + gap, Math.max(from + gap + 0.002, to - gap), PARTS[r.place], 20); from = to }
      doc.text(shortRupees(out), L + 62, top + 80, { size: 13, bold: true, align: 'center' }); doc.text('goes out', L + 62, top + 91, { size: 8, color: SOFT, align: 'center' })
      parts.forEach((r, i) => { const at = top + 36 + i * 21; doc.box(L + 130, at - 7, 8, 8, PARTS[r.place], 2); doc.text(r.name, L + 143, at - 1, { size: 8.5 }); doc.text(rupees(r.value), L + 143, at + 9, { size: 8.5, bold: true }) })
    }
    // Mini calendar of the fullest month
    const sheet = pages(days).reduce((a, b) => (b.days.filter(Boolean).length > a.days.filter(Boolean).length ? b : a))
    doc.text(new Date(sheet.year, sheet.month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }), mid, top, { size: 15, bold: true })
    const cell = half / 7
    ;['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d, i) => doc.text(d, mid + cell * i + cell / 2, top + 20, { size: 7.5, color: SOFT, align: 'center' }))
    const mark = (kind: string, x: number, at: number) => (kind === 'in' ? doc.area([[x - 2.6, at + 2.4], [x + 2.6, at + 2.4], [x, at - 2.4]], PARTS[4]) : kind === 'bill' ? doc.box(x - 2.2, at - 2.2, 4.4, 4.4, ORANGE) : kind === 'step' ? doc.box(x - 2.4, at - 2.4, 4.8, 4.8, BLUE, 2.4) : doc.arc(x, at, 1.9, 0, 1, INK, 1))
    sheet.days.forEach((d, i) => {
      const k = i + sheet.lead, x = mid + cell * (k % 7), at = top + 26 + Math.floor(k / 7) * 23, kinds = [...new Set(d?.events.map((e) => e.kind))]
      if (kinds.length) doc.box(x + 1.5, at, cell - 3, 21, PANEL, 4)
      doc.text(String(i + 1), x + cell / 2, at + 10, { size: 8.5, bold: kinds.length > 0, align: 'center', color: d ? INK : GREY })
      kinds.forEach((kind, j) => mark(kind, x + cell / 2 + (j - (kinds.length - 1) / 2) * 7, at + 16))
    })
    const under = top + 26 + Math.ceil((sheet.lead + sheet.days.length) / 7) * 23 + 10
    ;(['in', 'bill', 'step', 'seen'] as const).forEach((kind, i) => { const x = mid + [0, 54, 88, 158][i]; mark(kind, x + 4, under - 3); doc.text(['Money in', 'Bill', 'Extra or step', 'Bureau looks'][i], x + 11, under, { size: 8, color: SOFT }) })
    y = Math.max(under, top + 142)
  }
  heading('Money in the bank, day by day', 130)
  {
    const top = y + 8, h = 92, x0 = L + 34, x1 = R, most = Math.max(1, p.buffer, ...days.map((d) => d.cash)), least = Math.min(0, ...days.map((d) => d.cash))
    const X = (i: number) => x0 + ((x1 - x0) * i) / Math.max(1, days.length - 1), Y = (v: number) => top + h - ((v - least) / (most - least)) * h
    for (const v of [least, most / 2, most]) { doc.line([[x0, Y(v)], [x1, Y(v)]], RULE, 0.8); doc.text(shortRupees(v), x0 - 5, Y(v) + 3, { size: 8, color: SOFT, align: 'right' }) }
    const steps = days.flatMap((d, i): [number, number][] => (i ? [[X(i), Y(days[i - 1].cash)], [X(i), Y(d.cash)]] : [[X(0), Y(d.cash)]]))
    doc.area([[X(0), Y(least)], ...steps, [x1, Y(least)]], PALE); doc.line(steps, BLUE, 1.5)
    if (p.buffer > 0) { doc.line([[x0, Y(p.buffer)], [x1, Y(p.buffer)]], INK, 1, '4 3'); doc.box(x1 - 4 - widthOf(`Keep aside ${rupees(p.buffer)}`, 8, true) - 4, Y(p.buffer) - 13, widthOf(`Keep aside ${rupees(p.buffer)}`, 8, true) + 8, 11, WHITE, 2); doc.text(`Keep aside ${rupees(p.buffer)}`, x1 - 4, Y(p.buffer) - 4, { size: 8, bold: true, align: 'right' }) }
    days.forEach((d, i) => { if (d.date.getDate() === 1 && X(i) < x1 - 12) doc.text(month(d.date), X(i), top + h + 12, { size: 8.5, color: SOFT }) })
    const low = days.reduce((a, d) => (d.cash < a.cash ? d : a))
    y = top + h + 16
    para(`The lowest day is ${date(low.date)}, with ${rupees(low.cash)} left.`, SOFT, 9)
  }

  if (p.cards.length) {
    heading('How full each card gets', 40 + p.cards.length * 25)
    const cols = [factsNow(plan.ctx).cardUse, ...months.map((m) => m.facts.cardUse)], x0 = L + 108, w = (R - x0) / cols.length
    y += 12
    ;[start, ...dates].forEach((d, i) => doc.text(i ? shortDate(d) : 'Now', x0 + w * i + w / 2, y, { size: 8, color: SOFT, align: 'center' }))
    y += 6
    p.cards.forEach((c, j) => {
      room(26)
      doc.text(wrap(c.name, 9.5, 102)[0], L, y + 14, { size: 9.5, bold: true })
      cols.forEach((use, i) => { const u = use[j]; doc.box(x0 + w * i + 1.5, y, w - 3, 21, mix(PANEL, DEEP, Math.min(1, Math.max(0, u))), 4); doc.text(percent(u), x0 + w * i + w / 2, y + 14, { size: 9, bold: true, align: 'center', color: u > 0.55 ? WHITE : INK }) })
      y += 25
    })
    const looks = bureauLooks(plan.ctx, current, plan.rules[0].route)
    if (looks.length) {
      heading('What the bureau sees each time it looks', 110)
      const top = y + 8, h = 74, x1 = L + 30, wide = (R - x1) / looks.length, most = Math.max(1, ...looks.flatMap((l) => [l.use, l.lazy])), Y = (v: number) => top + h - (v / most) * h
      for (const v of [0, 0.5, 1]) { doc.line([[x1, Y(v)], [R, Y(v)]], RULE, 0.8); doc.text(percent(v), x1 - 5, Y(v) + 3, { size: 8, color: SOFT, align: 'right' }) }
      looks.forEach((l, i) => {
        const b = Math.min(18, wide * 0.68), x = x1 + wide * i + (wide - b) / 2
        doc.box(x, Y(l.use), b, Math.max(1, top + h - Y(l.use)), l.use <= 0.3 ? BLUE : ORANGE, 2); doc.line([[x - 1, Y(l.lazy)], [x + b + 1, Y(l.lazy)]], GREY, 1.6)
        if (i ? l.date.getMonth() !== looks[i - 1].date.getMonth() : looks[1]?.date.getMonth() === l.date.getMonth()) doc.text(month(l.date), x, top + h + 12, { size: 8.5, color: SOFT })
      })
      doc.line([[x1, Y(0.3)], [R, Y(0.3)]], INK, 1, '4 3')
      y = top + h + 16
      para('Banks send balances on the 9th, 16th, 23rd and month end. Blue is 30% or less of your limits. Grey is paying only the minimums.', SOFT, 9)
    }
  }

  // The list
  doc.page(); y = 24
  heading('What to do, by date', 90)
  if (!current.steps.length) para('Nothing extra. Pay your usual bills on time.')
  for (const s of current.steps) {
    const w = describe(s, p)
    const title = wrap(w.title, 11, R - L - 90, true), about = wrap([w.why, w.note].filter(Boolean).join(' '), 9.5, R - L - 90)
    const tall = 16 + title.length * 14 + about.length * 12
    room(tall); const from = y + 8
    doc.box(L, from, 44, 34, PANEL, 8)
    doc.text(String(s.date.getDate()), L + 22, from + 17, { size: 14, bold: true, align: 'center' })
    doc.text(month(s.date), L + 22, from + 28, { size: 8.5, color: SOFT, align: 'center' })
    doc.line([[R - 12, from + 2], [R, from + 2], [R, from + 14], [R - 12, from + 14], [R - 12, from + 2]], SOFT, 1)
    let at = from
    for (const l of title) { at += 13; doc.text(l, L + 58, at, { size: 11, bold: true }) }
    for (const l of about) { at += 12; doc.text(l, L + 58, at, { size: 9.5, color: SOFT }) }
    y = Math.max(y + tall, from + 36)
  }

  if (days.some((d) => d.events.some((e) => e.kind === 'bill'))) heading('Never be late with these', 60)
  const due = days.flatMap((d) => d.events.filter((e) => e.kind === 'bill').map((e) => ({ ...e, date: d.date })))
  const col = (R - L) / 2
  due.forEach((e, i) => {
    if (i % 2 === 0) { room(16); y += 16 }
    const x = L + (i % 2) * col
    doc.text(shortDate(e.date), x, y, { size: 9.5, color: SOFT }); doc.text(wrap(e.name, 9.5, 120)[0], x + 44, y, { size: 9.5 })
    doc.text(rupees(e.amount), x + col - 18, y, { size: 9.5, bold: true, align: 'right' })
  })

  const loan: Loan = { kind: 'home', salaried: true, amount: 3_500_000, months: 240 }
  const now = offers(p.score, loan), then = offers(last.forecast.mean, loan)
  if (ladder(loan).length && then[0]?.rate !== null) {
    heading('What the new score is worth on a home loan', 60 + then.length * 32)
    para(`EMI on ${rupees(loan.amount)} over 20 years, at the rate each bank publishes for ${p.score} (grey) and ${final} (blue). Not offers: a bank also checks income and past payments.`, SOFT, 9)
    y += 8
    const emis = [...now, ...then].filter((o) => o.rate !== null).map((o) => o.emi), lo = Math.min(...emis) * 0.94, hi = Math.max(...emis), x0 = L + 124, full = R - x0 - 96
    for (const o of then) {
      const before = now.find((x) => x.bank === o.bank)
      const bar = (e: { rate: number | null; emi: number } | undefined, at: number, color: Rgb) => { if (!e || e.rate === null) { doc.text(`No rate at ${at === y + 11 ? p.score : final}`, x0, at, { size: 8, color: SOFT }); return } const w = Math.max(3, (full * (e.emi - lo)) / Math.max(1, hi - lo)); doc.box(x0, at - 7, w, 8, color, 2); doc.text(`${e.rate.toFixed(2)}%  ${rupees(e.emi)}`, x0 + w + 6, at, { size: 8.5, bold: color === BLUE }) }
      doc.text(wrap(o.bank.name, 9.5, 118)[0], L, y + 16, { size: 9.5, bold: true }); bar(before, y + 11, GREY); bar(o, y + 22, BLUE)
      y += 32
    }
    para(`The bars start at ${rupees(lo)}, not at zero, so small gaps can be seen.`, SOFT, 9)
  }

  // A page to keep on the fridge
  heading('Write in your real score', 60 + months.length * 26)
  para('Look up your score on each date, then type it into Check in. The plan learns from it.', SOFT, 9)
  y += 8
  ;[['Date', 0], ['Plan says', 120], ['Likely range', 210], ['My real score', 330], ['All bills paid', 430]].forEach(([t, x]) => doc.text(t as string, L + (x as number), y + 12, { size: 9, color: SOFT }))
  y += 18
  months.forEach((m, i) => {
    room(26); doc.line([[L, y], [R, y]], RULE, 0.8)
    doc.text(date(dates[i]), L, y + 17, { bold: true }); doc.text(String(Math.round(m.forecast.mean)), L + 120, y + 17, { size: 12, bold: true, color: BLUE }); doc.text(`${Math.round(m.forecast.low)} to ${Math.round(m.forecast.high)}`, L + 210, y + 17, { color: SOFT })
    for (const [x, w] of [[330, 70], [430, 16]]) doc.line([[L + x, y + 5], [L + x + w, y + 5], [L + x + w, y + 21], [L + x, y + 21], [L + x, y + 5]], GREY, 1)
    y += 26
  })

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
