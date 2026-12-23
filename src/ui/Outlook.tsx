import type { PlannedRoute, Plan } from '../engine/plan'
import { chanceOf, type Formulas } from '../engine/formulas'
import { visibleOn } from '../engine/schedule'
import { ladder } from '../engine/banks'
import { line, useCursor, useWidth } from './Charts'
import { percent, rupees, shortDate } from './format'

const LOAN = { kind: 'home', salaried: true, amount: 3_500_000, months: 240 } as const
const round = (x: number) => (x < 0.01 ? 'under 1%' : x > 0.99 ? 'over 99%' : percent(x))

/** Three questions people ask about a plan, each with one chart. */
export function Outlook({ plan, current, formulas, likely, onBanks }: { plan: Plan; current: PlannedRoute; formulas: Formulas; likely: number; onBanks: () => void }) {
  const { profile: p } = plan.ctx
  const months = current.route.months
  const dates = months.map(visibleOn)
  const chance = months.map((m) => chanceOf(formulas, m.forecast, p.target))
  const hit = chance.findIndex((c) => c >= likely)
  const sum = (x: number[]) => x.reduce((a, b) => a + b, 0)
  const start = sum(p.cards.map((c) => c.balance))
  const owed = [start, ...months.map((m) => sum(m.closing.balances))]
  // A bank stops a card at its limit, so unpaid spending cannot pile up past it.
  const minimum = plan.rules[0].route.months.map((m) => m.closing.balances)
  const full = minimum.at(-1)!.some((b, i) => b > p.cards[i].limit)
  const lazy = [start, ...minimum.map((m) => sum(m.map((b, i) => Math.min(b, Math.max(p.cards[i].limit, p.cards[i].balance)))))]
  const end = months.at(-1)!.forecast.mean
  const at = (score: number) => ladder(LOAN).findLast((r) => r.from <= score)
  const now = at(p.score), then = at(end)
  const saved = plan.rules[0].route.interest - current.route.interest
  return (
    <>
      <section>
        <h2>Will I reach {p.target}?</h2>
        <p>{p.score >= p.target ? `You are already there.` : hit >= 0 ? `Likely by ${shortDate(dates[hit])}. After that the chance keeps growing if you follow the plan.` : `Not likely yet. By ${shortDate(dates.at(-1)!)} the chance is ${round(chance.at(-1)!)}. More months or a lower target would help.`}</p>
        <div className="chances" role="img" aria-label={`Chance of reaching ${p.target}: ${chance.map((c, i) => `${round(c)} by ${shortDate(dates[i])}`).join(', ')}`}>
          {chance.map((c, i) => (
            <div key={i} className={c >= likely ? 'yes' : ''}><span className="col"><i style={{ height: `${Math.max(1.5, c * 100)}%`, animationDelay: `${i * 70}ms` }} /></span><b>{percent(c)}</b><small>{shortDate(dates[i])}</small></div>
          ))}
          <span className="bar-line" style={{ '--at': likely } as React.CSSProperties}><em>Likely</em></span>
        </div>
        <p className="soft">The share of {formulas.size} possible score formulas that put you at {p.target} or more by each date.</p>
      </section>
      <section>
        <h2>Where could my score land?</h2>
        <p>Each column counts how many of the {formulas.size} formulas end there on {shortDate(dates.at(-1)!)}. {p.score < p.target && 'Blue ones reach your target.'}</p>
        <Spread each={months.at(-1)!.forecast.each} belief={formulas.belief} target={p.target} now={p.score} />
      </section>
      {start > 0 && <section>
        <h2>How fast will my card debt fall?</h2>
        <p>{owed.at(-1)! < 1 ? 'To nothing' : `To ${rupees(owed.at(-1)!)}`} by {shortDate(dates.at(-1)!)}, from {rupees(start)} today. {full ? 'Paying only minimums while you keep spending would fill a card to its limit.' : <>Paying only minimums would leave {rupees(lazy.at(-1)!)}{saved >= 100 && ` and cost ${rupees(saved)} more in interest`}.</>}</p>
        <Owed owed={owed} lazy={lazy} labels={['Today', ...dates.map(shortDate)]} />
      </section>}
      {then && <section>
        <h2>What could that do for a home loan?</h2>
        {!now ? <p>At {p.score} no bank we compare publishes a rate. At {Math.round(end)}, likely by {shortDate(dates.at(-1)!)}, the cheapest one is {then.rate.toFixed(2)}%.</p> : then.rate < now.rate
          ? <><div className="rates"><p><b>{now.rate.toFixed(2)}%</b>cheapest published rate at {p.score}</p><span aria-hidden="true">→</span><p><b>{then.rate.toFixed(2)}%</b>at {Math.round(end)}, likely by {shortDate(dates.at(-1)!)}</p></div></>
          : <p>The cheapest published rate is {now.rate.toFixed(2)}% both at {p.score} and at {Math.round(end)}.</p>}
        <p className="soft">A bank also checks your income and past payments, so this is a guide and not an offer.</p>
        <p><button type="button" onClick={onBanks}>Compare banks</button></p>
      </section>}
    </>
  )
}

const WIDE = 10
/** How the formulas spread out, in steps of 10 points. */
function Spread({ each, belief, target, now }: { each: Float64Array; belief: Float64Array; target: number; now: number }) {
  const [ref, w] = useWidth()
  const lo = Math.floor(Math.min(...each, now) / WIDE) * WIDE, hi = Math.floor(Math.max(...each) / WIDE) * WIDE + WIDE
  const bins = Array.from({ length: (hi - lo) / WIDE }, (_, i) => ({ from: lo + i * WIDE, share: 0 }))
  each.forEach((s, i) => { bins[Math.floor((s - lo) / WIDE)].share += belief[i] })
  const top = 30, h = 170, left = 8, right = 8, max = Math.max(...bins.map((b) => b.share))
  const wide = (w - left - right) / bins.length
  const x = (s: number) => left + ((s - lo) / WIDE) * wide
  const { at, handlers } = useCursor(bins.length, (i) => x(bins[i].from) + wide / 2)
  const every = Math.max(1, Math.ceil(44 / wide)) * WIDE
  return (
    <div className="month-chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={top + h + 24} role="img" aria-label={`Possible scores: ${bins.filter((b) => b.share > 0).map((b) => `${b.from} to ${b.from + WIDE - 1}: ${round(b.share)}`).join(', ')}`} {...handlers}>
          {bins.map((b, i) => b.share > 0 && <rect key={b.from} x={x(b.from) + 1} width={Math.max(1, wide - 2)} y={top + h - (b.share / max) * h} height={(b.share / max) * h} rx={Math.min(4, wide / 4)} className={`bin${b.from >= target ? ' yes' : ''}${at !== null && at !== i ? ' dim' : ''}`} style={{ animationDelay: `${i * 22}ms` }} />)}
          <line x1={left} x2={w - right} y1={top + h} y2={top + h} className="axis" />
          {bins.filter((b) => b.from % every === 0).map((b) => <text key={b.from} x={x(b.from)} y={top + h + 17} textAnchor={x(b.from) < 20 ? 'start' : 'middle'} className="tick">{b.from}</text>)}
          {target > lo && target < hi && <><line x1={x(target)} x2={x(target)} y1={top - 12} y2={top + h} className="target" /><text x={x(target) + 6} y={top - 6} className="label">Target {target}</text></>}
        </svg>
      )}
      {at !== null && <div className="tip" style={{ left: Math.min(Math.max(x(bins[at].from) + wide / 2, 90), w - 90), top: -8 }}><b>{bins[at].share > 0 ? round(bins[at].share) : 'none'}</b><span>of formulas say {bins[at].from} to {bins[at].from + WIDE - 1}</span></div>}
    </div>
  )
}

function Owed({ owed, lazy, labels }: { owed: number[]; lazy: number[]; labels: string[] }) {
  const [ref, w] = useWidth()
  const top = 26, h = 190, left = 48, right = 16
  const max = Math.max(...owed, ...lazy) * 1.06
  const x = (i: number) => left + (i * (w - left - right)) / (owed.length - 1)
  const y = (v: number) => top + h - (v / max) * h
  const pts = (v: number[]) => v.map((s, i) => [x(i), y(s)] as [number, number])
  const { at, handlers } = useCursor(owed.length, x)
  const short = (v: number) => (v < 1 ? '0' : v >= 100_000 ? `${+(v / 100_000).toFixed(1)}L` : `${Math.round(v / 1000)}K`)
  const every = Math.ceil(56 / ((w - left - right) / (owed.length - 1)))
  return (
    <div className="month-chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={top + h + 24} role="img" aria-label={`Card debt falls from ${rupees(owed[0])} to ${rupees(owed.at(-1)!)} on this plan, against ${rupees(lazy.at(-1)!)} if you pay only minimums. Use arrow keys to read each month.`} {...handlers}>
          {[0, 0.5, 1].map((t) => { const v = (max / 1.06) * t; return <g key={t}><line x1={left} x2={w - right} y1={y(v)} y2={y(v)} className="grid" /><text x={left - 8} y={y(v) + 4} textAnchor="end" className="tick">{short(v)}</text></g> })}
          {labels.map((l, i) => i % every === 0 && (i === 0 || w - right - x(i) > 30 || i === labels.length - 1) && <text key={l} x={x(i)} y={top + h + 17} textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'} className="tick">{l}</text>)}
          <path d={`${line(pts(owed))}L${x(owed.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} className="band-fill" />
          <path d={line(pts(lazy))} className="line-muted" />
          <path d={line(pts(owed))} className="line-main draw" pathLength={1} />
          {at !== null && <><line x1={x(at)} x2={x(at)} y1={top} y2={top + h} className="cursor" /><circle cx={x(at)} cy={y(owed[at])} r={5} className="dot" /></>}
        </svg>
      )}
      {at !== null && <div className="tip" style={{ left: Math.min(Math.max(x(at), 100), w - 100), top: -8 }}><b>{rupees(owed[at])}</b><span>owed on cards, {labels[at] === 'Today' ? 'today' : `by ${labels[at]}`}</span><span>Paying only minimums: {rupees(lazy[at])}</span></div>}
      <p className="key"><span><i className="k-line" />This plan</span><span><i className="k-line muted" />Paying only minimums</span></p>
    </div>
  )
}
