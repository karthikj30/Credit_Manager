import { useState, type CSSProperties } from 'react'
import { BANKS, enough, ladder, offers, type Loan } from '../engine/banks'
import type { Plan, PlannedRoute } from '../engine/plan'
import { visibleOn } from '../engine/schedule'
import { emi } from '../engine/whatif'
import { useAccount } from './account'
import { CostChart, Deck, Feed, RateChart } from './Banks'
import { Dial, Trend } from './Charts'
import { Icon } from './Icons'
import { useRates } from './live'
import { percent, rupees, shortDate } from './format'
import { Clash, Why } from './Report'

const LOAN: Loan = { kind: 'home', salaried: true, amount: 3_500_000, months: 240 }
const PAGES = [
  ['report', 'Fix my report', 'Open the PDF from any of the four bureaus. It finds wrong entries, writes the complaint and counts the ₹100 a day you are owed when a fix is late.'],
  ['plan', 'Action plan', 'Which bill, how much, on which day. It checks every day of the plan so that rent and EMIs are always covered.'],
  ['whatif', 'What if', 'Move sliders for paying, waiting, a higher limit or a new card, and watch the score and its reasons move.'],
  ['ahead', 'See ahead', 'What real borrowers with a file like yours score, month by month, and the best dates to apply.'],
  ['banks', 'Compare banks', 'The rate each bank publishes for your score, and whether to borrow now or wait.'],
  ['ask', 'Ask AI', 'Four specialists explain your own numbers in English, Hindi or Hinglish. Code checks every number.'],
] as const

/** The first screen. It shows what the app does with a made-up person, then asks to sign in. */
export function Landing({ plan, current, onDemo, onOpen }: { plan: Plan | null; current?: PlannedRoute; onDemo: () => void; onOpen: () => void }) {
  const account = useAccount()
  const canSign = account.state === 'out' || account.state === 'loading'
  const inside = account.state === 'in' || account.state === 'off'
  const months = current?.route.months
  const p = plan?.ctx.profile
  const doors = <div className="doors">
    {canSign && <button type="button" className="main" disabled={account.state === 'loading'} onClick={account.signUp}>Create a free account</button>}
    {inside && <button type="button" className="main" onClick={onOpen}>Open the dashboard</button>}
    {canSign && <button type="button" disabled={account.state === 'loading'} onClick={account.signIn}>Sign in</button>}
    {!inside && <button type="button" className={canSign ? 'text' : 'main'} onClick={onDemo}>Try the demo without an account</button>}
  </div>
  return (
    <main className="landing">
      <section className="wrap hero"><div className="deep">
        <div className="answer">
          <h1>Your credit score, with a date on it.</h1>
          <p>CreditManager finds the mistakes on your report, tells you which bill to pay on which day, and shows what each point is worth at real banks.</p>
          {doors}
          {account.state === 'failed' && <p className="soft">Sign-in is not answering right now. The demo works without it.</p>}
        </div>
        {p && months ? <div className="stage"><Dial score={p.score} next={months.at(-1)!.forecast.mean} by={visibleOn(months.at(-1)!)} target={p.target} />
          <div className="stage-cards">{p.cards.slice(0, 3).map((c, i) => <div key={c.id} className={`face ${(['midnight', 'gold', 'ice'] as const)[i]}`} style={{ '--i': i } as CSSProperties}><b>{c.name}</b><span>Limit used<strong>{percent(c.balance / c.limit)} → {percent(months.at(-1)!.facts.cardUse[i])}</strong></span></div>)}</div>
          <p className="soft">Made-up example. Not a real person.</p></div> : <div className="stage" />}
      </div></section>

      <section className="wrap band" id="features">
        <h2>Six tools, one dashboard</h2>
        <ul className="pages">{PAGES.map(([id, name, what]) => <li key={id}><Icon name={id} size={28} /><h3>{name}</h3><p>{what}</p></li>)}</ul>
      </section>

      <section className="wrap band" id="usps">
        <h2>What we did not find in any Indian app</h2>
        <div className="usps">
          <div className="deep usp-wide"><div className="answer"><h3>One bureau’s report proves another wrong</h3><p>On test reports we made, one report alone caught 3% of false late marks. Two together caught 99%.</p></div><Clash /></div>
          <div className="card usp"><h3>Will the plan survive a bad month?</h3><div className="futures" role="img" aria-label="62 of 100 futures end with every bill paid">{Array.from({ length: 100 }, (_, i) => <i key={i} className={i < 62 ? 'ok' : ''} style={{ '--i': i } as CSSProperties} />)}</div><p>It lives through 1,000 possible futures with surprise bills. In our example every bill is paid in 62 of 100. Keeping ₹31,000 aside makes it 90.</p></div>
          <div className="card usp"><h3>Will 750 still hold on the day you apply?</h3>
            <div className="bars hold"><div><span>Nothing goes wrong</span><span className="bar"><i style={{ width: '76%' }} /></span><b>76%</b></div><div><span>After two slips</span><span className="bar"><i className="weak" style={{ width: '51%' }} /></span><b>51%</b></div></div>
            <p>One new application and one expensive month can undo the work. So it says to aim for about 785 in our example, not 750.</p></div>
          <div className="card usp"><h3>Learned from real borrowers</h3><p className="huge">8.5</p><p>points off on average, on 9,128 people the model had never seen. Giving everyone the same score is off by 15.3.</p></div>
        </div>
      </section>

      {p && months && <section className="wrap band">
        <h2>From {p.score} to {p.target}, step by step</h2>
        <div className="card road">
          <Trend labels={['Today', ...months.map((m) => shortDate(visibleOn(m)))]} format={(v) => `${Math.round(v)}`} goal={{ value: p.target, name: `Target ${p.target}` }}
            series={[{ name: 'With CreditManager', values: [p.score, ...months.map((m) => m.forecast.mean)], look: 'main' }, { name: 'Paying only minimums', values: [p.score, ...plan!.rules[0].route.months.map((m) => m.forecast.mean)], look: 'muted' }]}
            band={{ low: [p.score, ...months.map((m) => m.forecast.low)], high: [p.score, ...months.map((m) => m.forecast.high)] }} bandName="8 in 10 formulas" summary={`Forecast from ${p.score} to about ${Math.round(months.at(-1)!.forecast.mean)}.`} />
          <p className="soft">An estimate for the made-up example, from 300 possible formulas. No bureau publishes its own.</p>
        </div>
      </section>}

      <Banks />

      <section className="wrap band"><h2>Why this matters</h2><Why /></section>

      <section className="wrap band"><div className="deep trust">
        <div className="answer"><h2>Private by design</h2><p>Your report is read in your browser and never uploaded. Your plan stays on your device. The AI is optional: it gets your question and the few numbers it needs, with lender names swapped out.</p>{doors}</div>
        <ul><li><Icon name="shield" />No bank pays us</li><li><Icon name="lock" />No report leaves your device</li><li><Icon name="check" />Every AI number is checked by code</li></ul>
      </div></section>
    </main>
  )
}

function Banks() {
  useRates()
  const [score, setScore] = useState(690)
  const list = offers(score, LOAN)
  const best = list.find((o) => o.rate !== null), goal = enough(ladder(LOAN))
  const save = best && goal.from > score ? best.emi - emi(LOAN.amount, LOAN.months, goal.rate) : 0
  return (
    <section className="wrap band" id="rates">
      <h2>One score, {BANKS.filter((b) => b.rates.home).length} banks, live rates</h2>
      <Feed />
      <div className="pair-row even">
        <div className="card road">
          <label className="slider score-slider" htmlFor="land-score"><span>Slide a score <b>{score}</b></span><input id="land-score" type="range" min={600} max={850} step={5} value={score} onChange={(e) => setScore(+e.target.value)} /></label>
          <p>{best ? <>Cheapest home loan at {score}: <b>{best.bank.name}, {best.rate!.toFixed(2)}%</b>.{save >= 1 ? ` Reaching ${goal.from} would save ${rupees(save)} a month on ₹35 lakh over 20 years.` : ' That is nearly as low as it gets.'}</> : 'No bank here publishes a rate for this score.'}</p>
          <RateChart loan={LOAN} score={score} />
        </div>
        <div className="card road"><CostChart loan={LOAN} score={score} /></div>
      </div>
      <Deck list={list} ok wide />
      <p className="soft">Published rates, not offers. A bank also checks income and past payments.</p>
    </section>
  )
}
