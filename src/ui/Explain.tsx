import { useMemo, type CSSProperties } from 'react'
import { bureauLooks, whereFrom, type Look } from '../engine/explain'
import type { Plan, PlannedRoute } from '../engine/plan'
import { visibleOn } from '../engine/schedule'
import { useCursor, useWidth } from './Charts'
import { percent, shortDate } from './format'

/** From today's score to the end of the plan, one block for every reason it moves. */
export function PointsFrom({ plan, current }: { plan: Plan; current: PlannedRoute }) {
  const shares = useMemo(() => whereFrom(plan.ctx, current.route), [plan, current])
  const { score } = plan.ctx.profile, last = current.route.months.at(-1)!, end = last.forecast.mean
  const moves = shares.filter((s) => Math.abs(s.points) >= 0.5).sort((a, b) => b.points - a.points)
  const stops = moves.reduce<number[]>((a, s) => [...a, a[a.length - 1] + s.points], [score])
  const low = Math.max(300, Math.floor((Math.min(...stops, end) - 30) / 10) * 10), high = Math.max(...stops, end)
  const at = (v: number) => ((v - low) / Math.max(1, high - low)) * 100
  const bar = (a: number, b: number, i: number) => ({ left: `${at(Math.min(a, b))}%`, width: `${Math.max(0.8, Math.abs(at(b) - at(a)))}%`, '--i': i } as CSSProperties)
  return (
    <section className="card">
      <h2>Where your points come from</h2>
      <p>{moves.length ? `“${moves[0].name}” brings the most: about ${Math.round(moves[0].points)} of the ${Math.round(end - score)} points.` : 'This plan mostly holds your score where it is.'}</p>
      <div className="fall">
        <div className="whole"><span>Today</span><span className="track"><i style={bar(low, score, 0)} /></span><b>{score}</b></div>
        {moves.map((s, i) => <div key={s.name} className={s.points < 0 ? 'down' : ''}><span>{s.name}</span><span className="track"><i style={bar(stops[i], stops[i + 1], i + 1)} /></span><b>{s.points > 0 ? '+' : '−'}{Math.abs(Math.round(s.points))}</b></div>)}
        <div className="whole"><span>By {shortDate(visibleOn(last))}</span><span className="track"><i style={bar(low, end, moves.length + 1)} /></span><b>{Math.round(end)}</b></div>
      </div>
      <p className="soft">Shared out fairly with Shapley values: each reason gets what it adds on average, whatever the order. Rounding can leave the sum a point off. The bars start at {low}, not at zero.</p>
    </section>
  )
}

/** Every bureau snapshot in the plan, and how much of the limits it will see in use. */
export function BureauLooks({ plan, current }: { plan: Plan; current: PlannedRoute }) {
  const looks = useMemo(() => bureauLooks(plan.ctx, current, plan.rules[0].route), [plan, current])
  return looks.length ? <LookChart looks={looks} /> : null
}

function LookChart({ looks }: { looks: Look[] }) {
  const [ref, w] = useWidth()
  const top = 18, h = 190, left = 44, right = 8
  const max = Math.max(1, ...looks.flatMap((l) => [l.use, l.lazy]))
  const wide = (w - left - right) / Math.max(1, looks.length), bar = Math.min(26, wide * 0.68)
  const x = (i: number) => left + wide * i + wide / 2, y = (v: number) => top + h - (v / max) * h
  const { at, handlers } = useCursor(looks.length, x)
  const best = looks.reduce((a, l, i) => (looks[a].lazy - looks[a].use >= l.lazy - l.use ? a : i), 0)
  const low = looks.findIndex((l) => l.use <= 0.3)
  const shown = looks[at ?? best]
  return (
    <section className="card">
      <h2>What the bureau sees each time it looks</h2>
      <p>Banks send your balance four times a month. {low >= 0 ? `From ${shortDate(looks[low].date)}, it should see 30% or less in use.` : 'Your plan brings it down a little each time.'}</p>
      <div className="chart" ref={ref}>
        {w > 0 && <svg width={w} height={top + h + 28} role="img" aria-label={`Card use at ${looks.length} bureau snapshots, from ${percent(looks[0].use)} to ${percent(looks.at(-1)!.use)}. Use arrow keys to read each one.`} {...handlers}>
          {[0, 0.5, 1].filter((v) => v <= max).map((v) => <g key={v}><line x1={left} x2={w - right} y1={y(v)} y2={y(v)} className="grid" /><text x={left - 8} y={y(v) + 4} textAnchor="end" className="tick">{percent(v)}</text></g>)}
          {looks.map((l, i) => <g key={i}>
            <rect x={x(i) - bar / 2} y={y(l.use)} width={bar} height={Math.max(2, top + h - y(l.use))} rx={Math.min(4, bar / 3)} className={`look${l.use <= 0.3 ? ' good' : ''}${at === i ? ' on' : ''}`} style={{ '--i': i } as CSSProperties} />
            <line x1={x(i) - bar / 2 - 1} x2={x(i) + bar / 2 + 1} y1={y(l.lazy)} y2={y(l.lazy)} className="look-lazy" />
            {(i === 0 ? looks[1]?.date.getMonth() === l.date.getMonth() : l.date.getMonth() !== looks[i - 1].date.getMonth()) && <text x={x(i) - bar / 2} y={top + h + 20} className="tick">{l.date.toLocaleDateString('en-IN', { month: 'short' })}</text>}
          </g>)}
          <line x1={left} x2={w - right} y1={y(0.3)} y2={y(0.3)} className="target" />
        </svg>}
      </div>
      <p className="key"><span><i className="k-box look-k" />Over 30%</span><span><i className="k-box now" />30% or less</span><span><i className="k-line muted" />If you paid only minimums</span></p>
      <p className="read-out" role="status"><b>{shortDate(shown.date)}:</b> the bureau sees {percent(shown.use)} of your limits in use, instead of {percent(shown.lazy)}.</p>
      <p className="soft">Assumes your spending is spread evenly over the month, and that a payment takes two days to post.</p>
    </section>
  )
}
