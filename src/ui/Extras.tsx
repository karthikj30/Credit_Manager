import { useRef, useState } from 'react'
import type { Plan } from '../engine/plan'
import { changesFor, emi, whatIf, type ChangeId } from '../engine/whatif'
import { Num } from './Details'
import { backup, restore, save } from './files'
import { rupees } from './format'

const signed = (n: number) => (Math.round(n) ? `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}` : '0')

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

export function RateValue() {
  const [amount, setAmount] = useState(2_000_000)
  const [years, setYears] = useState(20)
  const [now, setNow] = useState(9.5)
  const [better, setBetter] = useState(8.75)
  const ok = amount > 0 && years > 0 && years <= 40 && now >= 0 && now <= 60 && better >= 0 && better <= 60
  const months = Math.round(years * 12)
  const gap = ok ? emi(amount, months, now) - emi(amount, months, better) : 0
  return (
    <section>
      <h2>What a better rate is worth</h2>
      <p>Lenders often give better rates to higher scores. Type two rates that lenders have really quoted you. The numbers here are only an example.</p>
      <div className="fields four">
        <Num id="rate-amount" label="Loan" unit="₹" step={10_000} value={amount} onChange={setAmount} />
        <Num id="rate-years" label="Years" value={years} onChange={setYears} max={40} />
        <Num id="rate-now" label="Rate now" unit="%" step={0.05} value={now} onChange={setNow} max={60} />
        <Num id="rate-better" label="Better rate" unit="%" step={0.05} value={better} onChange={setBetter} max={60} />
      </div>
      <p className="result ifs-total" role="status">{!ok ? 'Fill in all four to see the difference.' : gap > 0
        ? <><b>{rupees(gap * months)} less</b> over the whole loan. Your EMI would be {rupees(emi(amount, months, better))} instead of {rupees(emi(amount, months, now))}.</>
        : 'The second rate is not lower, so it saves nothing.'}</p>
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
