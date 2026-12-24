import { useMemo, useState } from 'react'
import type { Plan } from '../engine/plan'
import { NOTHING, simulate, type Idea } from '../engine/simulate'
import { CardBars, Dial } from './Charts'
import { ExtraMoney, SwitchLoan, WhatIf } from './Extras'
import { rupees } from './format'

const signed = (n: number) => (Math.round(n) ? `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}` : '0')
const name = (i: Idea) => [i.pay > 0 && `Pay ${rupees(i.pay)}`, i.months > 0 && `${i.months} month${i.months === 1 ? '' : 's'} on time`, i.lift > 0 && `${rupees(i.lift)} more limit`, i.apply > 0 && `${i.apply} new application${i.apply === 1 ? '' : 's'}`, i.miss && 'Miss a payment'].filter(Boolean).join(' + ')

/** Move the sliders and watch the dial. Every change runs through all the formulas on this device. */
export function WhatIfPage({ plan, whose }: { plan: Plan; whose: string }) {
  const { ctx } = plan
  const { score, target, cards, loans } = ctx.profile
  const owed = cards.reduce((n, c) => n + Math.max(c.balance, c.overdue), 0) + loans.reduce((n, l) => n + l.overdue, 0)
  const top = Math.max(1_000, Math.ceil(owed / 1_000) * 1_000)
  const [kept, setKept] = useState<Idea[]>([])
  const [idea, setIdea] = useState<Idea>(() => ({ ...NOTHING, months: 3, pay: Math.min(top, 50_000) }))
  const r = useMemo(() => simulate(ctx, idea), [ctx, idea])
  const lift = Math.max(50_000, Math.ceil(cards.reduce((n, c) => n + c.limit, 0) / 50_000) * 50_000)
  const set = (x: Partial<Idea>) => setIdea((i) => ({ ...i, ...x }))
  const end = Math.round(r.forecast.mean), change = end - score
  const said = name(idea)
  const max = Math.max(1, ...r.factors.flatMap((f) => [f.now, f.then]))
  const moved = r.factors.map((f) => ({ ...f, by: f.now - f.then })).filter((f) => Math.abs(f.by) >= 1).sort((a, b) => Math.abs(b.by) - Math.abs(a.by))
  return (
    <main>
      <section className="hero wrap"><div className="deep sim">
        <div className="answer">
          <h1>What if you changed one thing?</h1>
          <p>Move a slider. The score, the reasons and the cards below follow. {whose}</p>
          <div className="sliders">
            {owed > 0 && <label className="slider" htmlFor="sim-pay"><span>Pay towards cards and late bills <b>{rupees(idea.pay)}</b></span><input id="sim-pay" type="range" min={0} max={top} step={1_000} value={Math.min(top, idea.pay)} onChange={(e) => set({ pay: +e.target.value })} /></label>}
            <label className="slider" htmlFor="sim-months"><span>Months of paying everything on time <b>{idea.months}</b></span><input id="sim-months" type="range" min={0} max={24} value={idea.months} onChange={(e) => set({ months: +e.target.value })} /></label>
            {cards.length > 0 && <label className="slider" htmlFor="sim-lift"><span>Higher limit on the fullest card <b>{rupees(idea.lift)}</b></span><input id="sim-lift" type="range" min={0} max={lift} step={10_000} value={Math.min(lift, idea.lift)} onChange={(e) => set({ lift: +e.target.value })} /></label>}
            <label className="slider" htmlFor="sim-apply"><span>New loans or cards you apply for <b>{idea.apply}</b></span><input id="sim-apply" type="range" min={0} max={6} value={idea.apply} onChange={(e) => set({ apply: +e.target.value })} /></label>
            <label className="mine"><input type="checkbox" checked={idea.miss} onChange={(e) => set({ miss: e.target.checked })} />Then miss one payment</label>
          </div>
        </div>
        <div className="sim-end">
          <Dial score={score} next={r.forecast.mean} target={target} />
          <p role="status">{said ? <><b>{signed(change)} points.</b> 8 in 10 of our formulas say {Math.round(r.forecast.low)} to {Math.round(r.forecast.high)}.</> : 'Nothing changed yet.'}</p>
          <div className="row">
            <button type="button" disabled={!said || kept.length > 3 || kept.some((k) => name(k) === said)} onClick={() => setKept([...kept, idea])}>Keep to compare</button>
            <button type="button" className="text" onClick={() => setIdea(NOTHING)}>Start again</button>
          </div>
        </div>
      </div></section>
      <div className="wrap dash">
        {kept.length > 0 && <section className="card"><h2>Your ideas, side by side</h2><div className="kept">
          {kept.map((k) => { const f = simulate(ctx, k).forecast; return <div key={name(k)}><button type="button" className="text" onClick={() => setIdea(k)}>{name(k)}</button><b>{Math.round(f.mean)}</b><span className={f.mean < score ? 'down' : ''}>{signed(f.mean - score)}</span><button type="button" className="text" aria-label="Remove this idea" onClick={() => setKept(kept.filter((x) => x !== k))}>×</button></div> })}
        </div></section>}
        <div className="pair-row even">
          <section className="card">
            <h2>Why the score moves</h2>
            <p>{moved.length ? `Biggest change: “${moved[0].name}” costs you ${Math.abs(Math.round(moved[0].by))} points ${moved[0].by > 0 ? 'less' : 'more'}.` : 'Points each thing costs you. Shorter is better.'}</p>
            <div className="shift">
              {r.factors.map((f) => <div key={f.name}><span>{f.name}</span><span className="two-bars"><i className="was" style={{ width: `${(f.now / max) * 100}%` }} /><i className={f.then > f.now + 0.5 ? 'now worse' : 'now'} style={{ width: `${(f.then / max) * 100}%` }} /></span><b>{Math.round(f.now)} → {Math.round(f.then)}</b></div>)}
            </div>
            <p className="key"><span><i className="k-box was" />Costs you now</span><span><i className="k-box now" />With these changes</span></p>
          </section>
          {cards.length > 0 && <section className="card">
            <h2>How full your cards get</h2>
            <p>{idea.pay > 0 || idea.lift > 0 ? `The money is split for the most points.${r.interest >= 1 ? ` It also saves about ${rupees(r.interest)} of interest a month.` : ''}${r.left >= 1 ? ` ${rupees(r.left)} is not needed.` : ''}` : 'Pay something or raise a limit to see these fall.'}</p>
            <CardBars cards={r.cards} before="Now" after="With these changes" />
          </section>}
        </div>
      </div>
      <div className="wrap columns one"><div>
        <WhatIf plan={plan} />
        <ExtraMoney plan={plan} />
        <SwitchLoan />
        <p className="soft">Estimates from {ctx.formulas.size} possible formulas, not a bureau’s own. Balances are held still while months pass, so your action plan is the better forecast.</p>
      </div></div>
    </main>
  )
}
