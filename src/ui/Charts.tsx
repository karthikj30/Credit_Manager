import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { later, typical, type Credit, type Schedule } from '../engine/future'
import { percent, rupees, shortDate } from './format'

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
export function Dial({ score, next, by, target }: { score: number; next: number; /** Left out when this is an idea being tried, not a forecast. */ by?: Date; target: number }) {
  const shown = useCount(by ? score : Math.round(next))
  const r = 118, cx = 140, cy = 140, length = Math.PI * r
  const share = (s: number) => Math.min(1, Math.max(0, (s - 300) / 600))
  const arc = `M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}`
  const at = (s: number, d: number) => { const a = Math.PI * (1 - share(s)); return [cx + d * Math.cos(a), cy - d * Math.sin(a)] }
  const [x1, y1] = at(target, r - 15), [x2, y2] = at(target, r + 15)
  return (
    <div className="dial">
      <svg viewBox="0 0 280 166" role="img" aria-label={`Score ${score} today, about ${Math.round(next)} ${by ? `by ${shortDate(by)}` : 'with these changes'}, target ${target}`}>
        <path d={arc} className="dial-track" />
        <path d={arc} className="dial-next" strokeDasharray={`${share(Math.max(next, score)) * length} ${length * 2}`} />
        <path d={arc} className="dial-now" strokeDasharray={`${share(by ? score : Math.min(score, next)) * length} ${length * 2}`} />
        <line x1={x1} y1={y1} x2={x2} y2={y2} className="dial-goal" />
        <text x={cx} y={128} textAnchor="middle" className="dial-score">{shown}</text>
        <text x={cx} y={152} textAnchor="middle" className="dial-text">{by ? 'your score today' : 'with these changes'}</text>
        <text x={cx - r} y={164} textAnchor="middle" className="dial-text">300</text>
        <text x={cx + r} y={164} textAnchor="middle" className="dial-text">900</text>
      </svg>
      <dl>{by ? <div><dt>Likely by {shortDate(by)}</dt><dd>{Math.round(next)}</dd></div> : <div><dt>Score today</dt><dd>{score}</dd></div>}<div><dt>Your target</dt><dd>{target}</dd></div></dl>
    </div>
  )
}

/** ₹40K, ₹1.2L: short money for axes. */
export const shortRupees = (v: number) => {
  const n = Math.abs(v), sign = v < 0 ? '−' : ''
  return n < 1 ? '₹0' : n >= 100_000 ? `${sign}₹${+(n / 100_000).toFixed(1)}L` : n >= 1000 ? `${sign}₹${+(n / 1000).toFixed(1)}K` : `${sign}₹${Math.round(n)}`
}

/** Round axis marks (1, 2, 2.5 or 5 times a power of ten) from low to high, about `count` of them. */
export function niceTicks(low: number, high: number, count = 4): number[] {
  const rough = Math.max(1e-9, (high - low) / count), power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((k) => k * power).find((k) => k >= rough * 0.999)!
  const out: number[] = []
  for (let i = Math.ceil(low / step - 1e-9); i * step <= high + step * 1e-9; i++) out.push(+(i * step).toPrecision(12))
  return out
}

/** A smooth line through every point that never bulges above or below its neighbours (monotone cubic). */
export function smooth(pts: [number, number][]): string {
  const n = pts.length
  if (n < 3) return line(pts)
  const slope = pts.slice(1).map(([x, y], i) => (y - pts[i][1]) / (x - pts[i][0]))
  const tangent = pts.map((_, i) => {
    if (i === 0) return slope[0]
    if (i === n - 1) return slope[n - 2]
    const a = slope[i - 1], b = slope[i]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}` + pts.slice(1).map(([x, y], i) => {
    const [x0, y0] = pts[i], third = (x - x0) / 3
    return `C${(x0 + third).toFixed(1)} ${(y0 + tangent[i] * third).toFixed(1)} ${(x - third).toFixed(1)} ${(y - tangent[i + 1] * third).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
  }).join('')
}

export interface Series { name: string; values: number[]; look: 'main' | 'muted' | 'bad' }

/** One line chart for everything that changes over time. The main series is filled; the rest are for comparison. */
export function Trend({ series, labels, format, axis = format, band, goal, from, tall = 250, summary, bandName }: {
  series: Series[]; labels: string[]; format: (v: number) => string; axis?: (v: number) => string
  band?: { low: number[]; high: number[] }; bandName?: string; goal?: { value: number; name: string }
  /** Where the axis starts. Leave out to start just under the lowest value. */
  from?: number; tall?: number; summary: string
}) {
  const [ref, w] = useWidth()
  const id = useId()
  const n = labels.length
  const all = [...series.flatMap((s) => s.values), ...(band ? [...band.low, ...band.high] : []), ...(goal ? [goal.value] : [])]
  const spread = Math.max(...all) - Math.min(...all) || 1
  const top = 22, h = w < 520 ? tall * 0.84 : tall, left = 48, right = 50
  const min = from ?? Math.min(...all) - spread * 0.1, max = Math.max(...all) + spread * 0.04
  const x = (i: number) => left + (i * (w - left - right)) / Math.max(1, n - 1)
  const y = (v: number) => top + h - ((v - min) / (max - min)) * h
  const pts = (v: number[]) => v.map((s, i) => [x(i), y(s)] as [number, number])
  const { at, handlers } = useCursor(n, x)
  const main = series.find((s) => s.look === 'main') ?? series[0]
  const every = Math.max(1, Math.ceil((w < 520 ? 58 : 66) / ((w - left - right) / Math.max(1, n - 1))))
  // Values at the right end, nudged apart so that they never touch.
  const ends = series.map((s) => ({ s, y: y(s.values[n - 1]) })).sort((a, b) => a.y - b.y)
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 17)
  return (
    <div className="chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={top + h + 28} role="img" aria-label={`${summary} Use arrow keys to read each point.`} {...handlers}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--line)" stopOpacity={0.36} /><stop offset="1" stopColor="var(--line)" stopOpacity={0.02} /></linearGradient></defs>
          {niceTicks(min, max).map((v) => <g key={v}><line x1={left} x2={w - right} y1={y(v)} y2={y(v)} className="grid" /><text x={left - 9} y={y(v) + 4} textAnchor="end" className="tick">{axis(v)}</text></g>)}
          <line x1={left} x2={w - right} y1={top + h} y2={top + h} className="axis" />
          {labels.map((l, i) => (n - 1 - i) % every === 0 && <text key={i} x={x(i)} y={top + h + 20} textAnchor="middle" className="tick">{l}</text>)}
          {band
            ? <path d={`${smooth(pts(band.high))}L${smooth(pts(band.low).reverse()).slice(1)}Z`} className="band-fill fade" />
            : <path d={`${smooth(pts(main.values))}L${x(n - 1)} ${top + h}L${x(0)} ${top + h}Z`} fill={`url(#${CSS.escape(id)})`} className="fade" />}
          {goal && <><line x1={left} x2={w - right} y1={y(goal.value)} y2={y(goal.value)} className="target" /><text x={left + 6} y={y(goal.value) - 8} className="label strong">{goal.name}</text></>}
          {series.filter((s) => s !== main).map((s) => <path key={s.name} d={smooth(pts(s.values))} className={s.look === 'bad' ? 'line-bad' : 'line-muted'} />)}
          <path d={smooth(pts(main.values))} className="line-main draw" pathLength={1} />
          {ends.map(({ s, y: at }) => <text key={s.name} x={w - right + 9} y={at + 5} className={s === main ? 'label strong' : 'label soft'}>{axis(s.values[n - 1])}</text>)}
          <circle cx={x(0)} cy={y(main.values[0])} r={4.5} className="dot" /><circle cx={x(n - 1)} cy={y(main.values[n - 1])} r={5.5} className="dot" />
          {at !== null && <><line x1={x(at)} x2={x(at)} y1={top} y2={top + h} className="cursor" />{series.map((s) => <circle key={s.name} cx={x(at)} cy={y(s.values[at])} r={5} className={s === main ? 'dot' : 'dot other'} />)}</>}
        </svg>
      )}
      {at !== null && (
        <div className="tip" style={{ left: Math.min(Math.max(x(at), 112), w - 112), top: -8 }}>
          <b>{format(main.values[at])}</b><span>{labels[at]}{series.length > 1 && `, ${main.name.toLowerCase()}`}</span>
          {band && <span>{bandName ?? 'Range'}: {format(band.low[at])} to {format(band.high[at])}</span>}
          {series.filter((s) => s !== main).map((s) => <span key={s.name}>{s.name}: {format(s.values[at])}</span>)}
        </div>
      )}
      {(series.length > 1 || band) && <p className="key">{series.map((s) => <span key={s.name}><i className={`k-line${s.look === 'main' ? '' : ` ${s.look}`}`} />{s.name}</span>)}{band && <span><i className="k-band" />{bandName ?? 'Range'}</span>}</p>}
    </div>
  )
}

/** How full each card is, before and after, against the 30% most lenders like to see. */
/** Darker with use, skipping the middle shades where neither black nor white text is easy to read. */
const shade = (u: number) => Math.round(u > 0.6 ? 74 + Math.min(0.4, u - 0.6) * 65 : 6 + u * 75)

/** One row per card, one cell per month. A real table, so it can be read aloud as well as seen. */
export function CardHeat({ labels, rows }: { labels: string[]; rows: { name: string; use: number[] }[] }) {
  return (
    <div className="scroll"><table className="heat">
      <thead><tr><td />{labels.map((l) => <th key={l} scope="col">{l}</th>)}</tr></thead>
      <tbody>{rows.map((r, j) => <tr key={r.name + j}>
        <th scope="row">{r.name}</th>
        {r.use.map((u, i) => <td key={i}><span data-dark={u > 0.6 || undefined} style={{ '--full': `${shade(u)}%`, '--i': i + j } as CSSProperties}>{Math.round(u * 100)}%{Math.round(u * 100) <= 30 && <small aria-label="30% or less">✓</small>}</span></td>)}
      </tr>)}</tbody>
    </table></div>
  )
}

export function CardBars({ cards, before, after }: { cards: { name: string; from: number; to: number }[]; before: string; after: string }) {
  const [on, setOn] = useState<number | null>(null)
  const top = Math.max(1, ...cards.flatMap((c) => [c.from, c.to]))
  const tall = (v: number) => ({ height: `${Math.max(1.2, (v / top) * 100)}%` })
  return (
    <div className="chart">
      <div className="card-bars" role="img" aria-label={cards.map((c) => `${c.name}: ${percent(c.from)} ${before.toLowerCase()}, ${percent(c.to)} ${after.toLowerCase()}`).join('. ')}>
        <span className="thirty" style={{ bottom: `${(0.3 / top) * 100}%` }}><em>30%</em></span>
        {cards.map((c, i) => (
          <div key={c.name} className={on !== null && on !== i ? 'dim' : ''} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)}>
            <span className="was" style={{ ...tall(c.from), '--i': i } as CSSProperties}><b>{percent(c.from)}</b></span>
            <span className="now" style={{ ...tall(c.to), '--i': i + 1 } as CSSProperties}><b>{percent(c.to)}</b></span>
          </div>
        ))}
      </div>
      <div className="card-names" aria-hidden="true">{cards.map((c) => <span key={c.name}>{c.name}</span>)}</div>
      <p className="key"><span><i className="k-box was" />{before}</span><span><i className="k-box now" />{after}</span><span><i className="k-dash" />30% guide</span></p>
    </div>
  )
}

/** Parts of a whole as a ring, with the list beside it. Point at either to pick out a part. */
export function Ring({ rows, total, name }: { rows: { id: string; name: string; value: number; colour: string }[]; total: string; name: string }) {
  const [on, setOn] = useState<string | null>(null)
  const sum = rows.reduce((a, r) => a + r.value, 0)
  const r = 74, round = 2 * Math.PI * r, gap = rows.length > 1 ? 3 : 0
  let seen = 0
  const picked = rows.find((x) => x.id === on)
  return (
    <div className="ring">
      <svg viewBox="0 0 200 200" role="img" aria-label={`${name}: ${rows.map((x) => `${x.name} ${percent(x.value / sum)}`).join(', ')}`}>
        {rows.map((x, i) => {
          const length = (x.value / sum) * round, start = seen
          seen += length
          return <circle key={x.id} cx={100} cy={100} r={r} transform="rotate(-90 100 100)" className={`arc${on && on !== x.id ? ' dim' : ''}`} style={{ stroke: x.colour, '--i': i, '--len': Math.max(1, length - gap) } as CSSProperties} strokeDasharray={`${Math.max(1, length - gap)} ${round}`} strokeDashoffset={-start} onPointerEnter={() => setOn(x.id)} onPointerLeave={() => setOn(null)} />
        })}
        <text x={100} y={99} textAnchor="middle" className="ring-big">{picked ? percent(picked.value / sum) : total}</text>
        <text x={100} y={120} textAnchor="middle" className="ring-small">{picked ? picked.name : name}</text>
      </svg>
      <ul>{rows.map((x) => <li key={x.id} className={on === x.id ? 'on' : ''} onPointerEnter={() => setOn(x.id)} onPointerLeave={() => setOn(null)}><i style={{ background: x.colour }} /><span>{x.name}</span><b>{rupees(x.value)}</b></li>)}</ul>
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
