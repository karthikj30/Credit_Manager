import { useRef, useState } from 'react'
import type { Plan } from '../engine/plan'
import { changesFor, holdingBack, switchLoan, whatIf, type ChangeId } from '../engine/whatif'
import { Num } from './Details'
import { backup, restore, save } from './files'
import { rupees } from './format'
import { matchLetter } from './words'

const signed = (n: number) => (Math.round(n) ? `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}` : '0')

export function HoldingBack({ plan }: { plan: Plan }) {
  const rows = holdingBack(plan.ctx)
  const max = Math.max(1, ...rows.map((r) => r.cost))
  return (
    <section>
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
  const max = Math.max(1, ...each.map((c) => Math.abs(c.move)))
  // 30% and 10% are the same bill, so only one can be on.
  const toggle = (id: ChangeId) => setOn((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x.filter((y) => !(id.startsWith('cards') && y.startsWith('cards'))), id]))
  return (
    <section>
      <h2>What if?</h2>
      <p>Tick one or more to see where your score could be soon after the bureau shows it.</p>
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
      <p className="soft">Estimates from {ctx.formulas.size} possible formulas, not a bureau’s own. Together, changes do not simply add up.{all.some((c) => c.id === 'clear') && ' Clearing late bills starts small and keeps helping as the late mark gets older.'}</p>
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
      <p className="soft">This keeps the same end date. Starting a new, longer loan can cost more even at a lower rate. Moving counts as a new application, so use the dates above. Ask your own lender to match the rate first.</p>
      {ok && r.monthly > 0 && <details><summary>Letter asking your own lender to match it</summary><pre tabIndex={0}>{matchLetter(owed, years, now, offer)}</pre></details>}
    </section>
  )
}

export function Footer() {
  const input = useRef<HTMLInputElement>(null)
  const [said, setSaid] = useState('')
  const open = async (f?: File) => {
    if (!f) return
    if (restore(await f.text())) location.reload()
    else setSaid('That is not a Raasta backup, so nothing was changed.')
  }
  return (
    <footer className="wrap foot">
      <p className="soft">Your data lives only in this browser. A backup is not encrypted, so keep it somewhere private. Opening one replaces what is here.</p>
      <button type="button" className="text" onClick={() => save('raasta-backup.json', backup(), 'application/json')}>Save a backup</button>
      <button type="button" className="text" onClick={() => input.current?.click()}>Open a backup</button>
      <input ref={input} type="file" accept="application/json,.json" hidden aria-label="Backup file" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = '' }} />
      <span role="status">{said}</span>
    </footer>
  )
}
