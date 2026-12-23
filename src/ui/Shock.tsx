import { useDeferredValue, useMemo, useState, type CSSProperties } from 'react'
import { addDays } from '../engine/dates'
import type { Plan, PlannedRoute } from '../engine/plan'
import { shockTest, type ShockTest } from '../engine/shock'
import { whatIf } from '../engine/whatif'
import { line, useCursor, useWidth } from './Charts'
import { percent, rupees, shortDate } from './format'

const GOAL = 0.9
const short = (v: number) => (Math.abs(v) < 500 ? '0' : Math.abs(v) >= 100_000 ? `${(v / 100_000).toFixed(1)}L` : `${Math.round(v / 1000)}K`)
/** Never rounds a risk away: 99.6% is not "100 in 100". */
const of100 = (x: number) => (x >= 1 ? 100 : Math.min(99, Math.round(x * 100)))

/** Lives through a thousand made-up futures to see if the plan survives a bad month. */
export function Shock({ plan, current, setCushion }: { plan: Plan; current: PlannedRoute; setCushion: (x: number) => void }) {
  const p = plan.ctx.profile
  const usual = Math.max(2_000, Math.round((p.salary * 0.15) / 1000) * 1000)
  const [perYear, setPerYear] = useState(2)
  const [size, setSize] = useState(usual)
  const [late, setLate] = useState(false)
  const shocks = useDeferredValue(useMemo(() => ({ perYear, size, lateSalary: late ? 0.1 : 0 }), [perYear, size, late]))
  const r = useMemo(() => shockTest(p, current, shocks, GOAL), [p, current, shocks])
  const safe = of100(r.safe)
  const overdue = [...p.cards, ...p.loans].some((a) => a.overdue > 0)
  const cost = overdue ? 0 : p.score - whatIf(plan.ctx, ['miss']).mean
  const more = r.cushion !== null && r.cushion > p.buffer
  return (
    <>
      <section className="shock">
        <h2>Will this plan survive a bad month?</h2>
        <p>A hospital bill or a broken phone can make you miss a payment, and {cost >= 1 ? `one missed payment would cost you about ${Math.round(cost)} points` : 'a missed payment hurts your score most'}. CreditManager lives through {r.futures.toLocaleString('en-IN')} possible futures with surprises like these.</p>
        <div className="fields wants">
          <label className="slider" htmlFor="shock-many"><span>Surprise bills a year <b>{perYear}</b></span><input id="shock-many" type="range" min={0} max={8} value={perYear} onChange={(e) => setPerYear(+e.target.value)} /></label>
          <label className="slider" htmlFor="shock-size"><span>Usual size of one <b>{rupees(size)}</b></span><input id="shock-size" type="range" min={1_000} max={Math.max(20_000, Math.round((p.salary * 0.6) / 1000) * 1000)} step={1_000} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
        </div>
        <label className="mine"><input type="checkbox" checked={late} onChange={(e) => setLate(e.target.checked)} />My salary sometimes comes late (1 month in 10)</label>
        <div className="survive">
          <div className="futures" role="img" aria-label={`Every bill is paid in ${safe} of 100 futures`}>{Array.from({ length: 100 }, (_, i) => <i key={i} className={i < safe ? 'ok' : ''} style={{ '--i': i } as CSSProperties} />)}</div>
          <div>
            <p className="big-line"><b>{safe} in 100</b> futures, every bill, EMI and minimum gets paid.</p>
            <p>That is with {rupees(p.buffer)} kept aside, and extra payments paused when money gets tight. Paying every step on its date no matter what, it would be {of100(r.rigid)}.</p>
            <p className="result" role="status">{more
              ? <>Keep <b>{rupees(r.cushion!)}</b> aside instead, and it becomes {of100(GOAL)} in 100. You would still make about {percent(r.paidThen)} of the extra payments.</>
              : r.cushion !== null ? <>Your cushion is enough. {r.cushion < p.buffer ? `Even ${rupees(r.cushion)} would keep you safe in ${of100(GOAL)} of 100.` : ''}</>
              : <>No cushion gets you to {of100(GOAL)} in 100. Even with no extra payments at all it is {of100(r.best)}. Build savings first, or ask for a lower EMI.</>}</p>
            {more && <button type="button" onClick={() => setCushion(r.cushion!)}>Keep {rupees(r.cushion!)} aside and replan</button>}
          </div>
        </div>
      </section>
      <section>
        <h2>Your money across those futures</h2>
        <Fan r={r} start={current.route.months[0].calendar.start} buffer={p.buffer} />
      </section>
      <section>
        <h2>How much is enough to keep aside?</h2>
        <Enough r={r} buffer={p.buffer} />
        <p className="soft">Set the surprises to match your own life: they are assumptions, not data about you. The test counts only money in the bank, so it does not count borrowing from family or a card. Pausing an extra payment makes the next minimum slightly bigger, which it leaves out.</p>
      </section>
    </>
  )
}

function Fan({ r, start, buffer }: { r: ShockTest; start: Date; buffer: number }) {
  const [ref, w] = useWidth()
  const n = r.fan.mid.length
  const top = 14, h = 220, left = 50, right = 12
  const max = Math.max(...r.fan.high) * 1.05 || 1, min = Math.min(0, ...r.fan.low)
  const x = (i: number) => left + (i * (w - left - right)) / (n - 1)
  const y = (v: number) => top + h - ((v - min) / (max - min)) * h
  const pts = (v: number[]) => v.map((s, i) => [x(i), y(s)] as [number, number])
  const { at, handlers } = useCursor(n, x)
  const grid = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max * 0.95)
  const every = Math.ceil(n / (w < 480 ? 3 : 6))
  return (
    <div className="month-chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={top + h + 24} role="img" aria-label={`Bank balance across futures. By the end: ${rupees(r.fan.low[n - 1])} in a bad one, ${rupees(r.fan.mid[n - 1])} in the middle, ${rupees(r.fan.high[n - 1])} in a good one. Use arrow keys to read each day.`} {...handlers}>
          {grid.map((v) => <g key={v}><line x1={left} x2={w - right} y1={y(v)} y2={y(v)} className="grid" /><text x={left - 8} y={y(v) + 4} textAnchor="end" className="tick">{short(v)}</text></g>)}
          {Array.from({ length: Math.ceil(n / every) }, (_, i) => i * every).map((i) => <text key={i} x={x(i)} y={top + h + 17} textAnchor={i === 0 ? 'start' : 'middle'} className="tick">{shortDate(addDays(start, i))}</text>)}
          <path d={`${line(pts(r.fan.high))}L${pts(r.fan.low).reverse().map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L')}Z`} className="band-fill fade" />
          <line x1={left} x2={w - right} y1={y(buffer)} y2={y(buffer)} className="target" />
          <path d={line(pts(r.fan.low))} className="line-bad" />
          <path d={line(pts(r.fan.mid))} className="line-main" />
          {at !== null && <line x1={x(at)} x2={x(at)} y1={top} y2={top + h} className="cursor" />}
        </svg>
      )}
      {at !== null && <div className="tip" style={{ left: Math.min(Math.max(x(at), 110), w - 110), top: -8 }}><b>{rupees(r.fan.mid[at])}</b><span>middle future, {shortDate(addDays(start, at))}</span><span>1 in 10 has under {rupees(r.fan.low[at])}</span><span>1 in 10 has over {rupees(r.fan.high[at])}</span></div>}
      <p className="key"><span><i className="k-line" />Middle future</span><span><i className="k-line bad" />Bad future, 1 in 10</span><span><i className="k-band" />8 in 10 futures</span><span><i className="k-dash" />Your cushion</span></p>
    </div>
  )
}

function Enough({ r, buffer }: { r: ShockTest; buffer: number }) {
  const [ref, w] = useWidth()
  const c = r.curve, top = 16, h = 180, left = 46, right = 18
  const end = c.at(-1)!.cushion
  const lo = Math.max(0, Math.floor((Math.min(...c.map((q) => q.safe)) - 0.05) * 10) / 10)
  const x = (v: number) => left + (v / end) * (w - left - right)
  const y = (v: number) => top + h - ((v - lo) / (1 - lo)) * h
  const { at, handlers } = useCursor(c.length, (i) => x(c[i].cushion))
  const spot = Math.min(buffer, end)
  const gap = lo < 0.45 ? 2 : 1, tens = Math.round((1 - lo) * 10)
  const ticks = Array.from({ length: Math.floor(tens / gap) + 1 }, (_, i) => 1 - (i * gap) / 10)
  return (
    <div className="month-chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={top + h + 26} role="img" aria-label={`Futures with every bill paid, by cushion: ${c.map((q) => `${rupees(q.cushion)} ${percent(q.safe)}`).join(', ')}`} {...handlers}>
          {ticks.map((g) => <g key={g}><line x1={left} x2={w - right} y1={y(g)} y2={y(g)} className="grid" /><text x={left - 8} y={y(g) + 4} textAnchor="end" className="tick">{Math.round(g * 100)}%</text></g>)}
          {[0, 0.25, 0.5, 0.75, 1].filter((t) => w > 420 || t % 0.5 === 0).map((t) => <text key={t} x={x(t * end)} y={top + h + 19} textAnchor={t === 1 ? 'end' : 'middle'} className="tick">₹{short(t * end)}</text>)}
          <line x1={left} x2={w - right} y1={y(GOAL)} y2={y(GOAL)} className="target" />
          <path d={`${line(c.map((q) => [x(q.cushion), y(q.safe)]))}V${top + h}H${left}Z`} className="band-fill" />
          <path d={line(c.map((q) => [x(q.cushion), y(q.safe)]))} className="line-main draw" pathLength={1} />
          <circle cx={x(spot)} cy={y(r.safe)} r={6.5} className="dot pay" />
          {r.cushion !== null && r.cushion > buffer && <circle cx={x(r.cushion)} cy={y(GOAL)} r={6} className="you" />}
          {at !== null && <line x1={x(c[at].cushion)} x2={x(c[at].cushion)} y1={top} y2={top + h} className="cursor" />}
        </svg>
      )}
      {at !== null && <div className="tip" style={{ left: Math.min(Math.max(x(c[at].cushion), 110), w - 110), top: -8 }}><b>{of100(c[at].safe)} in 100</b><span>with {rupees(c[at].cushion)} kept aside</span></div>}
      <p className="key"><span><i className="k-line" />Futures with every bill paid</span><span><i className="k-dot" />Now</span>{r.cushion !== null && r.cushion > buffer && <span><i className="k-you" />Enough</span>}<span><i className="k-dash" />{of100(GOAL)} in 100</span></p>
    </div>
  )
}
