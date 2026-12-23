import { useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { agenda, pages, type AgendaDay, type AgendaEvent, type EventKind } from '../engine/agenda'
import type { PlannedRoute } from '../engine/plan'
import type { Profile } from '../engine/types'
import { useCursor, useWidth } from './Charts'
import { rupees, shortDate, weekday } from './format'
import { describe } from './words'

const KINDS: { id: EventKind; name: string }[] = [{ id: 'in', name: 'Money in' }, { id: 'bill', name: 'Bill, EMI or minimum' }, { id: 'step', name: 'Step in your plan' }, { id: 'seen', name: 'Bureau snapshot' }]
const PARTS = [{ id: 'home', name: 'Rent and bills' }, { id: 'emi', name: 'EMIs' }, { id: 'minimum', name: 'Card minimums' }, { id: 'extra', name: 'Extra from your plan' }, { id: 'living', name: 'Everyday spending' }] as const
const label = (e: AgendaEvent, p: Profile) => (e.step ? describe(e.step, p).title : e.kind === 'seen' ? e.name : `${e.name}, ${rupees(e.amount)}`)
const monthName = (y: number, m: number, style: 'long' | 'short' = 'long') => new Date(y, m, 1).toLocaleDateString('en-IN', { month: style })

/** The plan as a month you can press: what comes in, what goes out, and what is left in the bank each day. */
export function Calendar({ p, current, onExport }: { p: Profile; current: PlannedRoute; onExport: () => void }) {
  const months = useMemo(() => pages(agenda(p, current)), [p, current])
  const [page, setPage] = useState(() => (months[0].days.filter(Boolean).length < 10 && months.length > 1 ? 1 : 0))
  const [picked, setPicked] = useState<number | null>(null)
  const at = Math.min(page, months.length - 1)
  const { year, month, lead, days } = months[at]
  const inPlan = days.filter((d): d is AgendaDay => !!d)
  const first = days.findIndex((d) => d?.events.some((e) => e.kind !== 'seen'))
  const chosen = picked !== null && days[picked] ? picked : Math.max(first, days.findIndex(Boolean))
  const day = days[chosen]!
  const turn = (to: number) => { setPage(Math.min(months.length - 1, Math.max(0, to))); setPicked(null) }
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key]
    if (!by || !days[chosen + by]) return
    e.preventDefault(); setPicked(chosen + by)
    document.getElementById(`day-${chosen + by}`)?.focus()
  }
  const now = new Date(), today = (d: Date) => d.toDateString() === now.toDateString()
  return (
    <>
      <section className="calendar">
        <div className="row"><h2>{monthName(year, month)} {year}</h2>
          <div className="turn"><button type="button" className="text" disabled={at === 0} aria-label="Month before" onClick={() => turn(at - 1)}>←</button><button type="button" className="text" disabled={at === months.length - 1} aria-label="Next month" onClick={() => turn(at + 1)}>→</button></div></div>
        <div className="cal-body">
          <div>
            <div className="cal-grid" key={at} role="group" aria-label={`Days of ${monthName(year, month)}`} onKeyDown={onKey}>
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <span key={d} className="cal-name" aria-hidden="true">{d}</span>)}
              {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
              {days.map((d, i) => d
                ? <button type="button" key={i} id={`day-${i}`} tabIndex={i === chosen ? 0 : -1} aria-pressed={i === chosen} className={`${d.events.some((e) => e.kind !== 'seen') ? 'busy-day' : ''}${today(d.date) ? ' today' : ''}`} style={{ '--i': i } as CSSProperties} onClick={() => setPicked(i)} aria-label={`${shortDate(d.date)}: ${d.events.map((e) => label(e, p)).join('; ') || 'nothing planned'}`}>
                    {i + 1}<span className="dots">{KINDS.filter((k) => d.events.some((e) => e.kind === k.id)).map((k) => <i key={k.id} className={`d-${k.id}`} />)}</span></button>
                : <span key={i} className="cal-out">{i + 1}</span>)}
            </div>
            <p className="key">{KINDS.map((k) => <span key={k.id}><i className={`d-${k.id}`} />{k.name}</span>)}</p>
          </div>
          <div className="cal-day" key={`${at}-${chosen}`} role="status">
            <h3>{weekday(day.date)}, {shortDate(day.date)}</h3>
            <p><b className="cal-cash">{rupees(day.cash)}</b> in the bank at the end of the day</p>
            {day.events.length ? <ul>{day.events.map((e, i) => <li key={i}><i className={`d-${e.kind}`} /><span>{label(e, p)}</span></li>)}</ul> : <p className="soft">Nothing planned. Press a day with dots.</p>}
          </div>
        </div>
        <p><button type="button" className="text" onClick={onExport}>Add everything to my phone’s calendar</button></p>
      </section>
      <section>
        <h2>Money in the bank, day by day</h2>
        <DayChart days={inPlan} buffer={p.buffer} chosen={day.date.getDate()} onPick={(d) => setPicked(d - 1)} />
      </section>
      <Split days={inPlan} p={p} name={monthName(year, month)} whole={inPlan.length === days.length} />
    </>
  )
}

function DayChart({ days, buffer, chosen, onPick }: { days: AgendaDay[]; buffer: number; chosen: number; onPick: (day: number) => void }) {
  const [ref, w] = useWidth()
  const top = 14, h = 190, left = 48, right = 12
  const cash = days.map((d) => d.cash)
  const max = Math.max(...cash, buffer) * 1.08 || 1, min = Math.min(0, ...cash)
  const x = (i: number) => left + (i * (w - left - right)) / Math.max(1, days.length - 1)
  const y = (v: number) => top + h - ((v - min) / (max - min)) * h
  const { at, handlers } = useCursor(days.length, x)
  const step = `M${x(0)} ${y(cash[0])}` + cash.slice(1).map((v, i) => `H${x(i + 1).toFixed(1)}V${y(v).toFixed(1)}`).join('')
  const short = (v: number) => (Math.abs(v) < 500 ? '0' : v >= 100_000 ? `${(v / 100_000).toFixed(1)}L` : `${Math.round(v / 1000)}K`)
  const mark = days.findIndex((d) => d.date.getDate() === chosen)
  const every = Math.max(1, Math.ceil(days.length / (w < 480 ? 4 : 7)))
  const low = cash.indexOf(Math.min(...cash))
  return (
    <div className="month-chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={top + h + 24} role="img" aria-label={`Bank balance by day. Lowest ${rupees(cash[low])} on ${shortDate(days[low].date)}. Use arrow keys to read each day.`} {...handlers} onClick={() => at !== null && onPick(days[at].date.getDate())}>
          <defs><linearGradient id="day-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--line)" stopOpacity={0.34} /><stop offset="1" stopColor="var(--line)" stopOpacity={0.02} /></linearGradient></defs>
          {[0, 0.5, 1].map((t) => { const v = min + (max - min) * t * 0.92; return <g key={t}><line x1={left} x2={w - right} y1={y(v)} y2={y(v)} className="grid" /><text x={left - 8} y={y(v) + 4} textAnchor="end" className="tick">{short(v)}</text></g> })}
          {days.map((d, i) => i % every === 0 && <text key={i} x={x(i)} y={top + h + 17} textAnchor={i === 0 ? 'start' : x(i) > w - 40 ? 'end' : 'middle'} className="tick">{shortDate(d.date)}</text>)}
          <path d={`${step}V${y(min)}H${x(0)}Z`} fill="url(#day-fill)" className="fade" />
          <line x1={left} x2={w - right} y1={y(buffer)} y2={y(buffer)} className="target" />
          <path key={shortDate(days[0].date)} d={step} className="line-main draw" pathLength={1} />
          {mark >= 0 && <circle cx={x(mark)} cy={y(cash[mark])} r={6} className="dot pay" />}
          {at !== null && <line x1={x(at)} x2={x(at)} y1={top} y2={top + h} className="cursor" />}
        </svg>
      )}
      {at !== null && <div className="tip" style={{ left: Math.min(Math.max(x(at), 100), w - 100), top: -8 }}><b>{rupees(cash[at])}</b><span>on {shortDate(days[at].date)}</span>{days[at].events.filter((e) => e.amount > 0).map((e, i) => <span key={i}>{e.kind === 'in' ? '+' : '−'}{rupees(e.amount)} {e.name}</span>)}</div>}
      <p className="key"><span><i className="k-line" />Bank balance</span><span><i className="k-dash" />Your cushion, {rupees(buffer)}</span><span><i className="k-dot" />The day you picked</span></p>
    </div>
  )
}

/** Where the month's money goes, as one bar and a list. */
function Split({ days, p, name, whole }: { days: AgendaDay[]; p: Profile; name: string; whole: boolean }) {
  const sum = (part: string) => days.flatMap((d) => d.events).filter((e) => e.part === part).reduce((a, e) => a + e.amount, 0)
  const rows = PARTS.map((x, i) => ({ ...x, slot: i + 1, value: x.id === 'living' ? (p.living * 12 * days.length) / 365 : sum(x.id) })).filter((r) => r.value >= 1)
  const out = rows.reduce((a, r) => a + r.value, 0)
  const income = days.flatMap((d) => d.events).filter((e) => e.kind === 'in').reduce((a, e) => a + e.amount, 0)
  const [at, setAt] = useState<string | null>(null)
  if (!out) return null
  return (
    <section>
      <h2>Where {name}’s money goes</h2>
      <p>{rupees(out)} goes out{whole ? '' : ` in the ${days.length} days shown`}, and {income > 0 ? `${rupees(income)} comes in` : 'no salary comes in'}.</p>
      <div className="split" role="img" aria-label={rows.map((r) => `${r.name} ${Math.round((r.value / out) * 100)}%`).join(', ')}>{rows.map((r) => <i key={r.id} className={at && at !== r.id ? 'dim' : ''} style={{ flexGrow: r.value, background: `var(--c${r.slot})` }} onPointerEnter={() => setAt(r.id)} onPointerLeave={() => setAt(null)} />)}</div>
      <ul className="split-list">{rows.map((r) => <li key={r.id} className={at === r.id ? 'on' : ''} onPointerEnter={() => setAt(r.id)} onPointerLeave={() => setAt(null)}><i style={{ background: `var(--c${r.slot})` }} /><span>{r.name}</span><b>{rupees(r.value)}</b><span>{Math.round((r.value / out) * 100)}%</span></li>)}</ul>
    </section>
  )
}
