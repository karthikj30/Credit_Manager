import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { addDays, dayDiff } from '../engine/dates'
import { later, typical, type Credit, type Schedule } from '../engine/future'
import type { PlanMonth, Route } from '../engine/planner'
import { visibleOn, type Step } from '../engine/schedule'
import { rupees, shortDate } from './format'

export function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(ref.current!)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

export const line = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')

/** Tracks the nearest data index under the pointer or arrow keys. */
export function useCursor(count: number, xAt: (i: number) => number) {
  const [at, setAt] = useState<number | null>(null)
  return {
    at: at !== null && at < count ? at : null,
    handlers: {
      tabIndex: 0,
      onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
        const x = e.clientX - e.currentTarget.getBoundingClientRect().left
        let best = 0
        for (let i = 1; i < count; i++) if (Math.abs(xAt(i) - x) < Math.abs(xAt(best) - x)) best = i
        setAt(best)
      },
      onPointerLeave: () => setAt(null),
      onBlur: () => setAt(null),
      onFocus: () => setAt((v) => v ?? count - 1),
      onKeyDown: (e: KeyboardEvent) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
        if (step) { e.preventDefault(); setAt((v) => Math.min(count - 1, Math.max(0, (v ?? 0) + step))) }
      },
    },
  }
}

/** Counts up to a number when it first shows. Off for people who ask for less motion. */
function useCount(to: number) {
  const [n, setN] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? to : 300))
  const from = useRef(n)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(to); return }
    const start = performance.now(), a = from.current
    let id = requestAnimationFrame(function tick(t) {
      const k = Math.min(1, Math.max(0, (t - start) / 900))
      from.current = a + (to - a) * (1 - (1 - k) ** 3)
      setN(from.current)
      if (k < 1) id = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(id)
  }, [to])
  return Math.round(n)
}

/** Half-circle score dial from 300 to 900: today solid, the forecast lighter, the target as a mark. */
export function Dial({ score, next, by, target }: { score: number; next: number; by: Date; target: number }) {
  const shown = useCount(score)
  const r = 118, cx = 140, cy = 140, length = Math.PI * r
  const share = (s: number) => Math.min(1, Math.max(0, (s - 300) / 600))
  const arc = `M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}`
  const at = (s: number, d: number) => { const a = Math.PI * (1 - share(s)); return [cx + d * Math.cos(a), cy - d * Math.sin(a)] }
  const [x1, y1] = at(target, r - 15), [x2, y2] = at(target, r + 15)
  return (
    <div className="dial">
      <svg viewBox="0 0 280 166" role="img" aria-label={`Score ${score} today, about ${Math.round(next)} by ${shortDate(by)}, target ${target}`}>
        <path d={arc} className="dial-track" />
        <path d={arc} className="dial-next" strokeDasharray={`${share(Math.max(next, score)) * length} ${length * 2}`} />
        <path d={arc} className="dial-now" strokeDasharray={`${share(score) * length} ${length * 2}`} />
        <line x1={x1} y1={y1} x2={x2} y2={y2} className="dial-goal" />
        <text x={cx} y={128} textAnchor="middle" className="dial-score">{shown}</text>
        <text x={cx} y={152} textAnchor="middle" className="dial-text">your score today</text>
        <text x={cx - r} y={164} textAnchor="middle" className="dial-text">300</text>
        <text x={cx + r} y={164} textAnchor="middle" className="dial-text">900</text>
      </svg>
      <dl><div><dt>Likely by {shortDate(by)}</dt><dd>{Math.round(next)}</dd></div><div><dt>Your target</dt><dd>{target}</dd></div></dl>
    </div>
  )
}

/** Score forecast above a road, with one milestone per month. */
export function RoadChart({ score, target, start, route, minimum, reached }: { score: number; target: number; start: Date; route: Route; minimum: Route; reached: number }) {
  const [ref, w] = useWidth()
  const months = route.months
  const low = [score, ...months.map((m) => m.forecast.low)]
  const mid = [score, ...months.map((m) => m.forecast.mean)]
  const high = [score, ...months.map((m) => m.forecast.high)]
  const none = [score, ...minimum.months.map((m) => m.forecast.mean)]
  const dates = [start, ...months.map(visibleOn)]

  const top = 24
  const plot = w < 560 ? 210 : 270
  const yMin = Math.max(300, Math.floor((Math.min(...low, ...none) - 15) / 50) * 50)
  const yMax = Math.min(900, Math.ceil((Math.max(...high, target) + 10) / 50) * 50)
  const left = 58
  const stoneW = Math.min(58, Math.max(34, (w - left) / months.length - 14))
  const right = stoneW / 2 + 16
  const x = (i: number) => left + (i * (w - left - right)) / months.length
  const y = (s: number) => top + plot - ((s - yMin) / (yMax - yMin)) * plot
  const pts = (v: number[]) => v.map((s, i) => [x(i), y(s)] as [number, number])
  const grid: number[] = []
  for (let g = yMin; g <= yMax; g += yMax - yMin > 200 ? 100 : 50) grid.push(g)
  const { at, handlers } = useCursor(dates.length, x)

  const every = Math.ceil((stoneW + 6) / ((w - left - right) / months.length))
  const road = top + plot + 78
  /** The little card drives to the month you point at, or else to where the target is likely. */
  const stop = at ?? (reached >= 0 ? reached + 1 : months.length)
  return (
    <div className="road" ref={ref}>
      {w > 0 && (
        <svg width={w} height={road + 34} role="img" aria-label={`Forecast from ${score} today to about ${Math.round(mid.at(-1)!)} on ${shortDate(dates.at(-1)!)}. Use arrow keys to read each month.`} {...handlers}>
          {grid.map((g) => <g key={g}><line x1={left} x2={w - right} y1={y(g)} y2={y(g)} className="grid" /><text x={left - 8} y={y(g) + 4} textAnchor="end" className="tick">{g}</text></g>)}
          <path d={`${line(pts(high))}L${pts(low).reverse().map(([a, b]) => `${a} ${b}`).join('L')}Z`} className="band-fill" />
          <path d={line(pts(none))} className="line-muted" />
          <text x={x(months.length)} y={y(none.at(-1)!) + (none.at(-1)! > mid.at(-1)! - 20 ? 16 : -9)} textAnchor="end" className="label soft">Paying only minimums</text>
          <line x1={left} x2={w - right} y1={y(target)} y2={y(target)} className="target" />
          <text x={left + 4} y={y(target) - 8} className="label">Target {target}</text>
          <path d={line(pts(mid))} className="line-main draw" pathLength={1} />
          {pts(mid).map(([a, b], i) => <circle key={i} cx={a} cy={b} r={at === i ? 6 : 4} className="dot" />)}
          {at !== null && <line x1={x(at)} x2={x(at)} y1={top} y2={top + plot} className="cursor" />}

          <rect x={0} y={road} width={w} height={34} className="asphalt" />
          <line x1={0} x2={w} y1={road + 17} y2={road + 17} className="lane" />
          {dates.map((d, i) => i > 0 && (months.length - i) % every === 0 && (
            <g key={i} transform={`translate(${x(i) - stoneW / 2} ${road - 56})`} className={i === reached + 1 ? 'stone reached' : 'stone'}>
              <path d={`M0 62V22a${stoneW / 2} 22 0 0 1 ${stoneW} 0V62Z`} className="stone-body" />
              <path d={`M0 25V22a${stoneW / 2} 22 0 0 1 ${stoneW} 0V25Z`} className="stone-cap" />
              <text x={stoneW / 2} y={20} textAnchor="middle" className="stone-month">{d.toLocaleDateString('en-IN', { month: 'short' })}</text>
              <text x={stoneW / 2} y={49} textAnchor="middle" className="stone-score" fontSize={stoneW < 44 ? 17 : 22}>{Math.round(mid[i])}</text>
            </g>
          ))}
          <g className="rider" style={{ transform: `translate(${x(stop) - 17}px, ${road + 6}px)`, '--from': `${x(0) - x(stop)}px` } as CSSProperties}><g><rect width={34} height={22} rx={4} className="rider-card" /><rect x={5} y={6} width={8} height={6} rx={1.4} className="rider-chip" /><path d="M5 17h13M24 17h5" className="rider-line" /></g></g>
        </svg>
      )}
      {at !== null && (
        <div className="tip" style={{ left: Math.min(Math.max(x(at), 90), w - 90), top: 0 }}>
          <b>{at === 0 ? score : `${Math.round(low[at])} to ${Math.round(high[at])}`}</b>
          <span>{at === 0 ? 'Today' : `${shortDate(dates[at])}, most likely ${Math.round(mid[at])}`}</span>
          {at > 0 && <span>Paying only minimums: {Math.round(none[at])}</span>}
        </div>
      )}
    </div>
  )
}

/** Bank balance through one month, with payments and reporting snapshots marked. */
export function MonthChart({ month, cash, steps, buffer }: { month: PlanMonth; cash: number[]; steps: Step[]; buffer: number }) {
  const [ref, w] = useWidth()
  const start = month.calendar.start
  const n = cash.length
  const h = 150
  const top = 26
  const left = 46
  const right = 12
  const max = Math.max(...cash, buffer) * 1.08 || 1
  const min = Math.min(0, ...cash)
  const x = (d: number) => left + (d * (w - left - right)) / (n - 1)
  const y = (v: number) => top + h - ((v - min) / (max - min)) * h
  const { at, handlers } = useCursor(n, x)
  const step = `M${x(0)} ${y(cash[0])}` + cash.slice(1).map((v, i) => `H${x(i + 1).toFixed(1)}V${y(v).toFixed(1)}`).join('')
  const snaps = Array.from({ length: n }, (_, d) => addDays(start, d)).filter((d) => [9, 16, 23].includes(d.getDate()) || addDays(d, 1).getDate() === 1)
  const paid = steps.filter((s) => s.amount > 0)
  const label = (v: number) => (v >= 100_000 ? `${(v / 100_000).toFixed(1)}L` : `${Math.round(v / 1000)}K`)
  return (
    <div className="month-chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={top + h + 24} role="img" aria-label={`Bank balance from ${shortDate(start)}. Lowest point ${rupees(Math.min(...cash))}. Use arrow keys to read each day.`} {...handlers}>
          {[0, 0.5, 1].map((t) => { const v = min + (max - min) * t * 0.92; return <g key={t}><line x1={left} x2={w - right} y1={y(v)} y2={y(v)} className="grid" /><text x={left - 8} y={y(v) + 4} textAnchor="end" className="tick">{label(v)}</text></g> })}
          {snaps.map((d) => { const i = dayDiff(start, d); return (
            <g key={i}><line x1={x(i)} x2={x(i)} y1={top - 6} y2={top + h} className="snap" /><rect x={x(i) - 5} y={top - 14} width={10} height={8} rx={2} className="snap-mark" /><text x={x(i)} y={top + h + 17} textAnchor="middle" className="tick">{shortDate(d)}</text></g>
          ) })}
          <line x1={left} x2={w - right} y1={y(buffer)} y2={y(buffer)} className="target" />
          <path key={start.getTime()} d={step} className="line-main draw" pathLength={1} />
          {paid.map((s) => <circle key={s.id} cx={x(s.day)} cy={y(cash[s.day])} r={5} className="dot pay" />)}
          {at !== null && <line x1={x(at)} x2={x(at)} y1={top} y2={top + h} className="cursor" />}
        </svg>
      )}
      {at !== null && (
        <div className="tip" style={{ left: Math.min(Math.max(x(at), 90), w - 90), top: -8 }}>
          <b>{rupees(cash[at])}</b><span>in the bank on {shortDate(addDays(start, at))}</span>
          {paid.filter((s) => s.day === at).map((s) => <span key={s.id}>{rupees(s.amount)} to {s.name}</span>)}
        </div>
      )}
      <p className="key"><span><i className="k-line" />Bank balance</span><span><i className="k-dot" />Payment from this plan</span><span><i className="k-snap" />Bureau snapshot</span><span><i className="k-dash" />Your cushion, {rupees(buffer)}</span></p>
    </div>
  )
}

/** What people with this file typically score, month by month, with planned applications marked. */
export function FutureChart({ file, plan, rush, months, score, on }: { file: Credit; plan: Schedule; rush: Schedule | null; months: number; score: number; on: (m: number) => Date }) {
  const [ref, w] = useWidth()
  const path = (at: number[]) => Array.from({ length: months + 1 }, (_, m) => typical(later(file, m, at)))
  const main = path(plan.at)
  const other = rush && path(rush.at).map((t) => t.mid)
  const top = 16, h = w < 560 ? 210 : 250, left = 34, right = 14
  const all = [...main.flatMap((t) => [t.low, t.high]), ...(other ?? []), ...(score >= 300 && score <= 900 ? [score] : [])]
  const yMin = Math.floor((Math.min(...all) - 4) / 20) * 20
  const yMax = Math.ceil((Math.max(...all) + 4) / 20) * 20
  const x = (m: number) => left + (m * (w - left - right)) / months
  const y = (s: number) => top + h - ((s - yMin) / (yMax - yMin)) * h
  const pts = (v: number[]) => v.map((s, m) => [x(m), y(s)] as [number, number])
  const every = yMax - yMin > 200 ? 50 : yMax - yMin > 100 ? 40 : 20
  const grid = Array.from({ length: Math.floor((yMax - yMin) / every) + 1 }, (_, i) => yMin + i * every)
  const { at, handlers } = useCursor(months + 1, x)
  return (
    <div className="month-chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={top + h + 24} role="img" aria-label={`Typical score of people with your file: ${Math.round(main[0].mid)} today, ${Math.round(main[months].mid)} after ${months} months. Use arrow keys to read each month.`} {...handlers}>
          {grid.map((g) => <g key={g}><line x1={left} x2={w - right} y1={y(g)} y2={y(g)} className="grid" /><text x={left - 8} y={y(g) + 4} textAnchor="end" className="tick">{g}</text></g>)}
          {Array.from({ length: Math.floor(months / 3) + 1 }, (_, i) => i * 3).map((m) => <text key={m} x={x(m)} y={top + h + 17} textAnchor={m === 0 ? 'start' : m === months ? 'end' : 'middle'} className="tick">{m ? on(m).toLocaleDateString('en-IN', { month: 'short' }) : 'Today'}</text>)}
          <path d={`${line(pts(main.map((t) => t.high)))}L${pts(main.map((t) => t.low)).reverse().map(([a, b]) => `${a} ${b}`).join('L')}Z`} className="band-fill" />
          {other && <path d={line(pts(other))} className="line-muted" />}
          <path d={line(pts(main.map((t) => t.mid)))} className="line-main" />
          {plan.at.map((m) => <circle key={m} cx={x(m)} cy={y(main[m].mid)} r={5.5} className="dot pay" />)}
          {score >= yMin && score <= yMax && <circle cx={x(0)} cy={y(score)} r={5} className="you" />}
          {at !== null && <line x1={x(at)} x2={x(at)} y1={top} y2={top + h} className="cursor" />}
        </svg>
      )}
      {at !== null && (
        <div className="tip" style={{ left: Math.min(Math.max(x(at), 100), w - 100), top: -8 }}>
          <b>{Math.round(main[at].mid)}</b><span>typical on {shortDate(on(at))}, 8 in 10 from {Math.round(main[at].low)} to {Math.round(main[at].high)}</span>
          {other && <span>Applying right away: {Math.round(other[at])}</span>}
        </div>
      )}
      <p className="key"><span><i className="k-line" />People like you, on this plan</span>{plan.at.length > 0 && <span><i className="k-dot" />Apply for something</span>}{other && <span><i className="k-line muted" />If you apply right away, one a month</span>}<span><i className="k-you" />Your score now</span></p>
    </div>
  )
}
