import type { ReactNode } from 'react'
import { enough, ladder, offers, type Loan } from '../engine/banks'
import { chanceOf, type Formulas } from '../engine/formulas'
import type { Plan, PlannedRoute } from '../engine/plan'
import { visibleOn } from '../engine/schedule'
import { emi, holdingBack, vitals } from '../engine/whatif'
import type { Tab } from './App'
import { MonthGlance } from './Calendar'
import { CardHeat, Dial, shortRupees, Trend } from './Charts'
import { HoldingBack } from './Extras'
import { Icon } from './Icons'
import { useRates } from './live'
import { percent, rupees, shortDate } from './format'
import type { Reports } from './useReports'
import { leftOver } from './Setup'
import { describe } from './words'

const HOME: Loan = { kind: 'home', salaried: true, amount: 3_500_000, months: 240 }

/** Everything on one screen. Each card leads to the page that explains it. */
export function Home({ plan, current, formulas, reports, likely, hello, onExport, go, ask }: {
  plan: Plan; current: PlannedRoute; formulas: Formulas; reports: Reports; likely: number; hello: ReactNode; onExport: () => void; go: (t: Tab) => void; ask: (q: string) => void
}) {
  useRates()
  const { profile: p } = plan.ctx
  const months = current.route.months, last = months.at(-1)!
  const dates = months.map(visibleOn), labels = ['Today', ...dates.map(shortDate)]
  const hit = months.findIndex((m) => chanceOf(formulas, m.forecast, p.target) >= likely)
  const first = current.steps.filter((s) => s.month === 0).toSorted((a, b) => b.points - a.points).slice(0, 4)
  const now = offers(p.score, HOME).find((o) => o.rate !== null), rungs = ladder(HOME), goal = enough(rungs)
  const saves = now && goal.from > p.score ? now.emi - emi(HOME.amount, HOME.months, goal.rate) : 0
  const wrong = reports.cases.filter(reports.isWrong).length
  return (
    <main>
      <div className="wrap home">
        {hello}
        <section className="deep score-card">
          <Dial score={p.score} next={last.forecast.mean} by={dates.at(-1)!} target={p.target} />
          <div className="answer">
            <h1>{plan.shortfall ? 'Your bills are more than your money' : p.score >= p.target ? `You are already at ${p.target}` : hit >= 0 ? `${p.target} is likely by ${shortDate(dates[hit])}` : `${p.target} needs more time`}</h1>
            <p>{plan.shortfall ? 'See the action plan for what to do first.' : current.steps.length ? `${current.steps.length} step${current.steps.length === 1 ? '' : 's'}, using only money you can spare.` : p.cards.some((c) => c.balance > 0) ? 'Nothing extra is safe to pay yet. Keep every bill on time.' : 'No card debt to clear, so time does the work. Keep every bill on time.'}</p>
            <button type="button" className="main" onClick={() => go('plan')}>Open my action plan</button>
          </div>
        </section>
        <Tiles plan={plan} current={current} />
      </div>
      <div className="wrap dash">
        {saves >= 1 && <section className="deep saving"><Icon name="banks" size={34} /><p><b>{rupees(saves)} less a month</b>On an example home loan of ₹35 lakh over 20 years, the cheapest published rate is {now!.rate!.toFixed(2)}% at {p.score} and {goal.rate.toFixed(2)}% at {goal.from}.</p><button type="button" onClick={() => go('banks')}>Compare banks</button></section>}
        <div className="pair-row">
          <section className="card">
            <h2>Your road to {p.target}</h2>
            <Trend tall={430} labels={labels} format={(v) => `${Math.round(v)}`} goal={{ value: p.target, name: `Target ${p.target}` }}
              series={[{ name: 'With CreditManager', values: [p.score, ...months.map((m) => m.forecast.mean)], look: 'main' }, { name: 'Paying only minimums', values: [p.score, ...plan.rules[0].route.months.map((m) => m.forecast.mean)], look: 'muted' }]}
              band={{ low: [p.score, ...months.map((m) => m.forecast.low)], high: [p.score, ...months.map((m) => m.forecast.high)] }} bandName="8 in 10 formulas"
              summary={`Forecast from ${p.score} today to about ${Math.round(last.forecast.mean)} by ${labels.at(-1)}.`} />
          </section>
          <HoldingBack plan={plan} />
        </div>
        <div className="pair-row">
          {p.cards.length > 0 && <section className="card">
            <h2>How full each card gets</h2>
            <p>A stronger blue means fuller. A tick marks 30% or less, the usual guide.</p>
            <CardHeat labels={labels} rows={[
              ...p.cards.map((c, i) => ({ name: c.name, use: [c.limit > 0 ? c.balance / c.limit : 1, ...months.map((m) => m.facts.cardUse[i])] })),
              ...(p.cards.length > 1 ? [{ name: 'All cards', use: [p.cards.reduce((n, c) => n + c.balance, 0) / Math.max(1, p.cards.reduce((n, c) => n + c.limit, 0)), ...months.map((m) => m.facts.totalUse)] }] : []),
            ]} />
          </section>}
          <section className="card">
            <h2>Best steps this month</h2>
            {first.length ? <ol className="next">{first.map((s) => <li key={s.id}><span>{describe(s, p).title}<small>{shortDate(s.date)}</small></span>{s.points >= 1 && <b>+{Math.round(s.points)}</b>}</li>)}</ol> : <p>Nothing extra this month. Pay your usual bills on time.</p>}
            <p className="soft">Points are estimates, each on its own.</p>
            <button type="button" className="text" onClick={() => go('plan')}>See every step</button>
          </section>
        </div>
        <MonthGlance p={p} current={current} onExport={onExport} />
        <div className="pair-row even">
          <section className="card lead"><Icon name="report" size={30} /><h2>{reports.reports.length ? (wrong ? `${wrong} ${wrong === 1 ? 'entry looks' : 'entries look'} wrong on your report` : 'No clear mistakes on your report') : 'Is your report even right?'}</h2>
            <p>{reports.reports.length ? `${reports.reports.length} ${reports.reports.length === 1 ? 'report' : 'reports'} open${reports.claims.length ? `, ${reports.claims.length} ${reports.claims.length === 1 ? 'complaint' : 'complaints'} sent` : ''}.` : 'Open your bureau PDF. It is checked on this device, and the complaint letter is written for you.'}</p>
            <button type="button" onClick={() => go('report')}>{reports.reports.length ? 'Open my report' : 'Check my report'}</button></section>
          <section className="card lead"><Icon name="ask" size={30} /><h2>Ask about your score</h2>
            <p>The AI explains. Our own code works out every number.</p>
            <div className="asks">{['Why is my score low?', 'I got ₹40,000. Which card first?', 'Home loan now, or wait?'].map((q) => <button type="button" key={q} onClick={() => ask(q)}>{q}</button>)}</div></section>
        </div>
      </div>
    </main>
  )
}

/** Four numbers that say how things stand. */
function Tiles({ plan, current }: { plan: Plan; current: PlannedRoute }) {
  const v = vitals(plan.ctx), worst = holdingBack(plan.ctx).reduce((a, b) => (b.cost > a.cost ? b : a))
  const p = plan.ctx.profile, gain = current.route.months.at(-1)!.forecast.mean - p.score, left = leftOver(p)
  // The first four that apply, so there is never a gap in the grid.
  const tiles = [
    v.use !== null && <li key="use"><span>Card limit in use</span><b>{percent(v.use)}</b><span className="meter"><i style={{ width: percent(Math.min(1, v.use)) }} /><em style={{ left: '30%' }} /></span><small>{shortRupees(v.balance)} of {shortRupees(v.limit)}. The mark is 30%.</small></li>,
    worst.cost >= 1 && <li key="worst"><span>Biggest thing holding you back</span><b>{Math.round(worst.cost)} points</b><small>{worst.name}</small></li>,
    <li key="gain"><span>What the plan could add</span><b>{gain >= 1 ? `+${Math.round(gain)}` : 'Little'}</b><small>points by {shortDate(visibleOn(current.route.months.at(-1)!))}</small></li>,
    v.interest >= 1 && <li key="interest"><span>Card interest</span><b>{rupees(v.interest)}</b><small>a month, if you carry today’s balances</small></li>,
    v.load !== null && v.load > 0 && <li key="load"><span>EMIs and card minimums</span><b>{percent(v.load)}</b><small>of your take-home. Lenders check this before a new loan.</small></li>,
    p.salary > 0 && <li key="left"><span>Left in a normal month</span><b>{left < 0 ? '−' : ''}{rupees(Math.abs(left))}</b><small>after spending, bills and minimums</small></li>,
    <li key="age"><span>Oldest account</span><b>{p.oldestMonths < 24 ? `${p.oldestMonths} months` : `${+(p.oldestMonths / 12).toFixed(1)} years`}</b><small>Keep it open. Age only grows with time.</small></li>,
    <li key="late"><span>Late payments</span><b>{p.lateCount || 'None'}</b><small>on your report, last 2 years</small></li>,
  ]
  return (
    <ul className="tiles">{tiles.filter(Boolean).slice(0, 4)}</ul>
  )
}
