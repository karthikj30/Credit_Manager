import { useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { agenda, pages, type AgendaDay, type AgendaEvent, type EventKind } from '../engine/agenda'
import type { PlannedRoute } from '../engine/plan'
import type { Profile } from '../engine/types'
import { niceTicks, Ring, shortRupees, useCursor, useWidth } from './Charts'
import { rupees, shortDate, weekday } from './format'
import { describe } from './words'

/** Each kind has its own shape as well as its own colour. */
const KINDS: { id: EventKind; name: string }[] = [{ id: 'in', name: 'Money in' }, { id: 'bill', name: 'Bill' }, { id: 'step', name: 'Extra payment or step' }, { id: 'seen', name: 'Bureau snapshot' }]
const PARTS = [{ id: 'home', name: 'Rent and bills' }, { id: 'emi', name: 'EMIs' }, { id: 'minimum', name: 'Card minimums' }, { id: 'extra', name: 'Extra from your plan' }, { id: 'living', name: 'Everyday spending' }] as const
const label = (e: AgendaEvent, p: Profile) => (e.step ? describe(e.step, p).title : e.kind === 'seen' ? e.name : `${e.name}, ${rupees(e.amount)}`)
const monthName = (y: number, m: number) => new Date(y, m, 1).toLocaleDateString('en-IN', { month: 'long' })
const Mark = ({ kind }: { kind: EventKind }) => (
  <svg className={`mark m-${kind}`} viewBox="0 0 12 12" aria-hidden="true">{kind === 'in' ? <path d="M6 1l5.4 10H.6z" /> : kind === 'bill' ? <rect x={1} y={1} width={10} height={10} rx={1.5} /> : <circle cx={6} cy={6} r={kind === 'step' ? 5.4 : 4.2} />}</svg>
)

/** The month and the bank balance side by side: press a day in either one and both follow. */
export function MonthGlance({ p, current, onExport }: { p: Profile; current: PlannedRoute; onExport?: () => void }) {
  const months = useMemo(() => pages(agenda(p, current)), [p, current])
  // Opens on the first month with enough days in the plan to be worth looking at.
  const [page, setPage] = useState(() => (months[0].days.filter(Boolean).length < 10 && months.length > 1 ? 1 : 0))
  const [picked, setPicked] = useState<number | null>(null)
  const at = Math.min(page, months.length - 1)
  const { year, month, lead, days } = months[at]
  const inPlan = days.filter((d): d is AgendaDay => !!d)
  const has = (d: AgendaDay | null, kind: EventKind) => !!d?.events.some((e) => e.kind === kind)
  const first = days.findIndex((d) => has(d, 'step'))
  const chosen = picked !== null && days[picked] ? picked : first >= 0 ? first : days.findIndex(Boolean)
  const day = days[chosen]!
  const turn = (to: number) => { setPage(Math.min(months.length - 1, Math.max(0, to))); setPicked(null) }
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key]
    if (!by || !days[chosen + by]) return
    e.preventDefault(); setPicked(chosen + by)
    document.getElementById(`day-${chosen + by}`)?.focus()
  }
  const now = new Date(), today = (d: Date) => d.toDateString() === now.toDateString()
  const look = (d: AgendaDay) => (has(d, 'step') ? 'paying' : d.events.length ? 'marked' : '')
  return (
    <section className="card glance" aria-label="Your month">
      <div>
        <div className="row"><h2>Your month at a glance</h2>
          <div className="turn"><button type="button" disabled={at === 0} aria-label="Month before" onClick={() => turn(at - 1)}>‹</button><b aria-live="polite">{monthName(year, month)} {year}</b><button type="button" disabled={at === months.length - 1} aria-label="Next month" onClick={() => turn(at + 1)}>›</button></div></div>
        <p className="key">{KINDS.map((k) => <span key={k.id}><Mark kind={k.id} />{k.name}</span>)}</p>
        <div className="cal-grid" key={at} role="group" aria-label={`Days of ${monthName(year, month)}`} onKeyDown={onKey}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d} className="cal-name" aria-hidden="true">{d}</span>)}
          {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
          {days.map((d, i) => d
            ? <button type="button" key={i} id={`day-${i}`} tabIndex={i === chosen ? 0 : -1} aria-pressed={i === chosen} className={`${look(d)}${today(d.date) ? ' today' : ''}`} style={{ '--i': i } as CSSProperties} onClick={() => setPicked(i)} aria-label={`${shortDate(d.date)}: ${d.events.map((e) => label(e, p)).join('; ') || 'nothing planned'}`}>
                {i + 1}<span className="marks">{KINDS.filter((k) => has(d, k.id)).map((k) => <Mark key={k.id} kind={k.id} />)}</span></button>
            : <span key={i} className="cal-out">{i + 1}</span>)}
        </div>
        {onExport && <button type="button" className="text" onClick={onExport}>Add everything to my phone’s calendar</button>}
      </div>
      <div>
        <h2>Money in the bank, day by day</h2>
        <DayChart key={at} days={inPlan} buffer={p.buffer} chosen={day.date.getDate()} onPick={(d) => setPicked(d - 1)} />
        <div className="cal-day" key={`${at}-${chosen}`} role="status">
          <div><h3>{weekday(day.date)}, {shortDate(day.date)}</h3><p className="soft">{rupees(day.cash)} left that night</p></div>
          {day.events.length ? <ul>{day.events.map((e, i) => <li key={i}><Mark kind={e.kind} /><span>{label(e, p)}</span></li>)}</ul> : <p className="soft">Nothing planned. Press a marked day.</p>}
        </div>
      </div>
    </section>
  )
}

function DayChart({ days, buffer, chosen, onPick }: { days: AgendaDay[]; buffer: number; chosen: number; onPick: (day: number) => void }) {
  const [ref, w] = useWidth()
  const top = 14, h = 200, left = 52, right = 10
  const cash = days.map((d) => d.cash)
  const max = Math.max(...cash, buffer) * 1.08 || 1, min = Math.min(0, ...cash)
  // Every day is a flat step as wide as the day.
  const wide = (w - left - right) / days.length
  const x = (i: number) => left + i * wide
  const y = (v: number) => top + h - ((v - min) / (max - min)) * h
  const { at, handlers } = useCursor(days.length, (i) => x(i) + wide / 2)
  const step = `M${x(0)} ${y(cash[0]).toFixed(1)}` + cash.map((v, i) => `V${y(v).toFixed(1)}H${x(i + 1).toFixed(1)}`).join('')
  const mark = days.findIndex((d) => d.date.getDate() === chosen)
  const every = Math.max(1, Math.ceil(days.length / (w < 460 ? 4 : 8)))
  const low = cash.indexOf(Math.min(...cash))
  // The label goes to whichever end leaves more air between it and the balance.
  const third = Math.ceil(days.length / 3), roomy = Math.min(...cash.slice(0, third)) > Math.min(...cash.slice(-third))
  const paid = (d: AgendaDay) => d.events.some((e) => e.kind === 'step' && e.amount > 0)
  return (
    <div className="chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={top + h + 28} className="press" role="img" aria-label={`Bank balance by day. Lowest ${rupees(cash[low])} on ${shortDate(days[low].date)}. Use arrow keys to read each day.`} {...handlers} onClick={() => at !== null && onPick(days[at].date.getDate())}>
          <defs><linearGradient id="day-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--line)" stopOpacity={0.4} /><stop offset="1" stopColor="var(--line)" stopOpacity={0.08} /></linearGradient></defs>
          {niceTicks(min, max, 3).map((v) => <g key={v}><line x1={left} x2={w - right} y1={y(v)} y2={y(v)} className="grid" /><text x={left - 9} y={y(v) + 4} textAnchor="end" className="tick">{shortRupees(v)}</text></g>)}
          {mark >= 0 && <rect x={x(mark)} y={top} width={Math.max(0, wide)} height={h} className="day-now" />}
          <path d={`${step}V${y(min)}H${x(0)}Z`} fill="url(#day-fill)" className="fade" />
          <path d={step} className="line-main draw" pathLength={1} />
          <line x1={left} x2={w - right} y1={y(buffer)} y2={y(buffer)} className="target" />
          <text x={roomy ? left + 8 : w - right} y={y(buffer) - 7} textAnchor={roomy ? 'start' : 'end'} className="label strong">Keep aside {rupees(buffer)}</text>
          {days.map((d, i) => paid(d) && <circle key={i} cx={x(i) + wide / 2} cy={y(cash[i])} r={5} className="dot" />)}
          {days.map((d, i) => i % every === 0 && <text key={i} x={x(i) + wide / 2} y={top + h + 20} textAnchor={i === 0 ? 'start' : w - x(i) < 34 ? 'end' : 'middle'} className="tick">{shortDate(d.date)}</text>)}
          {at !== null && <line x1={x(at) + wide / 2} x2={x(at) + wide / 2} y1={top} y2={top + h} className="cursor" />}
        </svg>
      )}
      {at !== null && <div className="tip" style={{ left: Math.min(Math.max(x(at), 100), w - 100), top: -8 }}><b>{rupees(cash[at])}</b><span>on {shortDate(days[at].date)}</span>{days[at].events.filter((e) => e.amount > 0).map((e, i) => <span key={i}>{e.kind === 'in' ? '+' : '−'}{rupees(e.amount)} {e.name}</span>)}</div>}
    </div>
  )
}

/** Where a typical month's money goes. */
export function Spending({ p, current }: { p: Profile; current: PlannedRoute }) {
  const days = useMemo(() => { const all = agenda(p, current); return all.filter((d) => d.date < new Date(all[0].date.getFullYear(), all[0].date.getMonth() + 1, all[0].date.getDate())) }, [p, current])
  const events = days.flatMap((d) => d.events)
  const rows = PARTS.map((x, i) => ({ id: x.id as string, name: x.name, colour: `var(--c${i + 1})`, value: x.id === 'living' ? p.living : events.filter((e) => e.part === x.id).reduce((a, e) => a + e.amount, 0) })).filter((r) => r.value >= 1)
  if (!rows.length) return null
  const out = rows.reduce((a, r) => a + r.value, 0)
  return (
    <section className="card">
      <h2>Where this month’s money goes</h2>
      <Ring rows={rows} total={shortRupees(out)} name="goes out" />
    </section>
  )
}
