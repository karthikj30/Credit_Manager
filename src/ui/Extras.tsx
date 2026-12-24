import { useMemo, useRef, useState } from 'react'
import type { Plan } from '../engine/plan'
import { changesFor, holdingBack, interestByYear, switchLoan, waysToPay, whatIf, type ChangeId, type Way, type WayId } from '../engine/whatif'
import { CardBars, shortRupees, Trend } from './Charts'
import { Num } from './Details'
import { backup, restore, save } from './files'
import { percent, rupees } from './format'
import { matchLetter } from './words'

const signed = (n: number) => (Math.round(n) ? `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}` : '0')

export function HoldingBack({ plan }: { plan: Plan }) {
  const rows = holdingBack(plan.ctx)
  const max = Math.max(1, ...rows.map((r) => r.cost))
  return (
    <section className="card">
      <h2>What is holding your score back</h2>
      <p>Roughly how many points you would gain if that one thing were perfect.</p>
      <div className="bars holding">
        {rows.map((r) => (
          <div key={r.name}><span>{r.name}</span><span className="bar"><i style={{ width: `${(r.cost / max) * 100}%` }} /></span><b>{Math.round(r.cost)}</b><small>{r.why}</small></div>
        ))}
      </div>
      <p className="soft">Averages over {plan.ctx.formulas.size} possible formulas, not a bureau’s own. They do not add up to one total.</p>
    </section>
  )
}

export function WhatIf({ plan }: { plan: Plan }) {
  const [on, setOn] = useState<ChangeId[]>([])
  const { ctx } = plan
  const all = changesFor(ctx)
  const picked = all.filter((c) => on.includes(c.id)).map((c) => c.id)
  const now = ctx.profile.score
  const each = all.map((c) => ({ ...c, move: whatIf(ctx, [c.id]).mean - now }))
  const total = whatIf(ctx, picked)
  /** Combinations put side by side, for this visit only. */
  const [kept, setKept] = useState<ChangeId[][]>([])
  const sets = kept.filter((ids) => ids.every((id) => all.some((c) => c.id === id)))
  const same = (ids: ChangeId[]) => ids.join() === picked.join()
  const max = Math.max(1, ...each.map((c) => Math.abs(c.move)))
  // 30% and 10% are the same bill, so only one can be on.
  const toggle = (id: ChangeId) => setOn((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x.filter((y) => !(id.startsWith('cards') && y.startsWith('cards'))), id]))
  return (
    <section>
      <h2>Quick changes, ranked</h2>
      <p>Each one shows its own effect. Tick several to see them together, soon after the bureau shows it.</p>
      <div className="ifs">
        {each.map((c) => (
          <label key={c.id}>
            <input type="checkbox" checked={picked.includes(c.id)} onChange={() => toggle(c.id)} />
            <span>{c.name}{c.cost > 0 && <small>{rupees(c.cost)} to pay</small>}</span>
            <span className="swing" aria-hidden="true"><i className={c.move < 0 ? 'down' : ''} style={{ width: `${(Math.abs(c.move) / max) * 50}%` }} /></span>
            <b>{signed(c.move)}</b>
          </label>
        ))}
      </div>
      <p className="result ifs-total" role="status">{picked.length
        ? <><b>{now} to about {Math.round(total.mean)}</b> {picked.length > 1 ? 'with all of these. ' : ''}8 in 10 of our formulas say between {Math.round(total.low)} and {Math.round(total.high)}.</>
        : <><b>{now}</b> is your score now.</>}</p>
      {picked.length > 0 && !sets.some(same) && sets.length < 4 && <p><button type="button" onClick={() => setKept([...sets, picked])}>Keep this to compare</button></p>}
      {sets.length > 0 && <div className="kept">
        <h3>Your ideas, side by side</h3>
        {sets.map((ids) => { const f = whatIf(ctx, ids), up = f.mean - now; return (
          <div key={ids.join()}><button type="button" className="text" onClick={() => setOn(ids)}>{ids.map((id) => all.find((c) => c.id === id)!.name).join(' + ')}</button><b>{Math.round(f.mean)}</b><span className={up < 0 ? 'down' : ''}>{signed(up)}</span><button type="button" className="text" aria-label="Remove this idea" onClick={() => setKept(sets.filter((y) => y !== ids))}>×</button></div>
        ) })}
      </div>}
      <p className="soft">Estimates from {ctx.formulas.size} possible formulas, not a bureau’s own. Together, changes do not simply add up.{all.some((c) => c.id === 'clear') && ' Clearing late bills starts small and keeps helping as the late mark gets older.'}</p>
    </section>
  )
}

const WAYS: Record<WayId, { name: string; about: string }> = {
  score: { name: 'Most points', about: 'CreditManager’s split' },
  rate: { name: 'Dearest card first', about: 'Saves the most interest' },
  small: { name: 'Smallest card first', about: 'Clears whole cards soonest' },
}

export function ExtraMoney({ plan }: { plan: Plan }) {
  const [amount, setAmount] = useState(25_000)
  const [way, setWay] = useState<WayId>('score')
  const { ctx } = plan
  const { cards, loans, score } = ctx.profile
  const ways = useMemo(() => waysToPay(ctx, amount), [ctx, amount])
  if (!cards.some((c) => c.balance > 0) && !loans.some((l) => l.overdue > 0)) return null
  const x = ways.find((y) => y.id === way)!
  const gain = (y: Way) => Math.round(y.forecast.mean - score)
  return (
    <section>
      <h2>Got extra money?</h2>
      <p>A bonus, a gift or a tax refund that is not in your plan. Late bills are cleared first. Then compare three ways to split the rest.</p>
      <div className="fields four"><Num id="extra-money" label="Extra money" unit="₹" step={1_000} value={amount} onChange={setAmount} /></div>
      {x.pay.length === 0 ? <p className="result">Type an amount to see where it should go.</p> : <>
        <div className="routes" role="radiogroup" aria-label="Way to split the money">
          {ways.map((y) => <button type="button" role="radio" key={y.id} aria-checked={y.id === way} onClick={() => setWay(y.id)}><b>{WAYS[y.id].name}</b><span>{WAYS[y.id].about}</span><span className="facts">{signed(gain(y))} points<br />{rupees(y.interest)} less interest a month</span></button>)}
        </div>
        {cards.length > 0 && <CardBars cards={x.cards} before="Now" after="After paying" />}
        <table><thead><tr><th scope="col">Pay</th><th scope="col">Amount</th><th scope="col">Limit in use</th></tr></thead>
          <tbody>{x.pay.map((p) => <tr key={p.id}><th scope="row">{p.name}</th><td>{rupees(p.amount)}{p.late > 0 && p.late < p.amount ? ` (${rupees(p.late)} is late)` : p.late > 0 ? ' (late)' : ''}</td><td>{p.from === undefined ? '' : `${percent(p.from)} to ${percent(p.to!)}`}</td></tr>)}</tbody></table>
        {x.left > 0 && <p className="result" role="status">{rupees(x.left)} is left for you to keep.</p>}
      </>}
      <p className="soft">Points are estimates. Keep some money aside for emergencies first.</p>
    </section>
  )
}

export function SwitchLoan() {
  const [owed, setOwed] = useState(3_000_000)
  const [years, setYears] = useState(15)
  const [now, setNow] = useState(9.25)
  const [offer, setOffer] = useState(8.5)
  const [fees, setFees] = useState(20_000)
  const ok = owed > 0 && years > 0 && years <= 40 && now >= 0 && now <= 60 && offer >= 0 && offer <= 60 && fees >= 0
  const months = Math.round(years * 12)
  const r = switchLoan(owed, months, now, offer, fees)
  return (
    <section>
      <h2>Is it worth moving your loan?</h2>
      <p>A better score can get you a cheaper offer. Type your loan and a rate a lender has really quoted you. The numbers here are only an example.</p>
      <div className="fields four">
        <Num id="loan-owed" label="You still owe" unit="₹" step={10_000} value={owed} onChange={setOwed} />
        <Num id="loan-years" label="Years left" value={years} onChange={setYears} max={40} />
        <Num id="loan-now" label="Rate now" unit="%" step={0.05} value={now} onChange={setNow} max={60} />
        <Num id="loan-offer" label="Rate offered" unit="%" step={0.05} value={offer} onChange={setOffer} max={60} />
        <Num id="loan-fees" label="Cost of moving" unit="₹" step={1_000} value={fees} onChange={setFees} />
      </div>
      <p className="result ifs-total" role="status">{!ok ? 'Fill in all five to see the difference.'
        : r.monthly <= 0 ? 'The offered rate is not lower, so moving saves nothing.'
        : r.net <= 0 ? `Not worth it. Moving costs ${rupees(fees)}, but you would only save ${rupees(r.monthly * months)}.`
        : <><b>{rupees(r.net)} saved</b> after the cost of moving. Your EMI falls from {rupees(r.before)} to {rupees(r.after)}{fees > 0 ? `, and you are ahead after ${r.payback === 1 ? '1 month' : `${r.payback} months`}` : ''}.</>}</p>
      <p className="soft">This keeps the same end date. Starting a new, longer loan can cost more even at a lower rate. Moving counts as a new application, so pick the date in “See ahead”. Ask your own lender to match the rate first.</p>
      {ok && r.monthly > 0 && years >= 2 && <>
        <h3>Interest you will have paid</h3>
        <Trend labels={Array.from({ length: Math.ceil(years) + 1 }, (_, i) => (i ? `Year ${i}` : 'Today'))} from={0} tall={210} format={rupees} axis={shortRupees}
          series={[{ name: 'If you move, with its cost', values: interestByYear(owed, months, offer, fees), look: 'main' }, { name: 'If you stay', values: interestByYear(owed, months, now), look: 'bad' }]} summary={`Interest over ${years} years: ${rupees(r.before * months - owed)} if you stay.`} />
      </>}
      {ok && r.monthly > 0 && <details><summary>Letter asking your own lender to match it</summary><pre tabIndex={0}>{matchLetter(owed, years, now, offer)}</pre></details>}
    </section>
  )
}

export function Footer({ onWelcome }: { onWelcome: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [said, setSaid] = useState('')
  const open = async (f?: File) => {
    if (!f) return
    if (restore(await f.text())) location.reload()
    else setSaid('That is not a CreditManager backup, so nothing was changed.')
  }
  return (
    <footer className="wrap foot">
      <p className="soft">Your report and plan are kept in this browser, not on a server. A backup is not encrypted, so keep it somewhere private. Opening one replaces what is here.</p>
      <button type="button" className="text" onClick={onWelcome}>About CreditManager</button>
      <button type="button" className="text" onClick={() => save('creditmanager-backup.json', backup(), 'application/json')}>Save a backup</button>
      <button type="button" className="text" onClick={() => input.current?.click()}>Open a backup</button>
      <input ref={input} type="file" accept="application/json,.json" hidden aria-label="Backup file" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = '' }} />
      <span role="status">{said}</span>
    </footer>
  )
}
