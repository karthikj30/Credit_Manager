import type { ReactNode } from 'react'
import { minimumDue } from '../engine/cashflow'
import type { Profile, ReportError, Settled } from '../engine/types'
import { rupees } from './format'

type Set = (p: Partial<Profile>) => void
let made = 0
const newId = () => `n${Date.now().toString(36)}${made++}`

export function Num({ id, label, value, onChange, unit, step = 1, max }: { id: string; label: string; value: number; onChange: (x: number) => void; unit?: string; step?: number; max?: number }) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <span className="input">{unit === '₹' && <i>₹</i>}
        <input id={id} type="number" inputMode="decimal" min={0} max={max} step={step} value={Number.isFinite(value) ? value : ''} onChange={(e) => onChange(e.target.value === '' ? NaN : +e.target.value)} />
        {unit && unit !== '₹' && <i>{unit}</i>}</span>
    </label>
  )
}
const Name = ({ id, value, onChange, label }: { id: string; value: string; onChange: (x: string) => void; label: string }) =>
  <label className="field name" htmlFor={id}><span>{label}</span><span className="input"><input id={id} value={value} onChange={(e) => onChange(e.target.value)} /></span></label>

function List<T extends { id: string; name: string }>({ title, empty, items, blank, onChange, children, summary }: {
  title: string; empty: string; items: T[]; blank: () => T; onChange: (x: T[]) => void; summary: (x: T) => string
  children: (x: T, set: (c: Partial<T>) => void) => ReactNode
}) {
  return (
    <section className="list">
      <header><h3>{title}</h3><button type="button" className="text" onClick={() => onChange([...items, blank()])}>Add</button></header>
      {items.length === 0 && <p className="soft">{empty}</p>}
      {items.map((it) => {
        const set = (c: Partial<T>) => onChange(items.map((x) => (x.id === it.id ? { ...x, ...c } : x)))
        return (
          <details key={it.id}>
            <summary><b>{it.name || 'Unnamed'}</b><span>{summary(it)}</span></summary>
            <div className="fields"><Name id={`${it.id}-name`} label="Name" value={it.name} onChange={(name) => set({ name } as Partial<T>)} />{children(it, set)}</div>
            <button type="button" className="text" onClick={() => onChange(items.filter((x) => x.id !== it.id))}>Remove</button>
          </details>
        )
      })}
    </section>
  )
}

export function Details({ p, set }: { p: Profile; set: Set }) {
  return (
    <form id="details" className="details" onSubmit={(e) => e.preventDefault()}>
      <h2>Your details</h2>
      <p className="soft">Everything stays in this browser. Nothing is sent anywhere.</p>
      <div className="fields">
        <Num id="score" label="Score today" value={p.score} onChange={(score) => set({ score })} max={900} />
        <Num id="target" label="Target" value={p.target} onChange={(target) => set({ target })} max={900} />
      </div>
      <label className="slider" htmlFor="months"><span>Time to get there <b>{p.months} months</b></span>
        <input id="months" type="range" min={2} max={12} value={p.months} onChange={(e) => set({ months: +e.target.value })} /></label>
      <label className="slider" htmlFor="buffer"><span>Always keep in the bank <b>{rupees(p.buffer)}</b></span>
        <input id="buffer" type="range" min={0} max={Math.max(50_000, Math.round(p.salary || 0), p.buffer)} step={1000} value={p.buffer} onChange={(e) => set({ buffer: +e.target.value })} /></label>

      <section className="list"><header><h3>Income and spending</h3></header>
        <div className="fields">
          <Num id="cash" label="In the bank now" unit="₹" value={p.cash} onChange={(cash) => set({ cash })} />
          <Num id="salary" label="Monthly take-home" unit="₹" value={p.salary} onChange={(salary) => set({ salary })} />
          <Num id="salaryDay" label="Paid on day" value={p.salaryDay} onChange={(salaryDay) => set({ salaryDay })} max={31} />
          <Num id="living" label="Daily life, per month" unit="₹" value={p.living} onChange={(living) => set({ living })} />
        </div>
      </section>
      <List title="Cards" empty="No cards." items={p.cards} onChange={(cards) => set({ cards })} summary={(c) => `${rupees(c.balance)} of ${rupees(c.limit)}`}
        blank={() => ({ id: newId(), name: 'New card', limit: 50_000, balance: 10_000, spend: 3000, rate: 0.036, dueDay: 15, overdue: 0 })}>
        {(c, s) => <>
          <Num id={`${c.id}-limit`} label="Limit" unit="₹" value={c.limit} onChange={(limit) => s({ limit })} />
          <Num id={`${c.id}-balance`} label="Owed now" unit="₹" value={c.balance} onChange={(balance) => s({ balance })} />
          <Num id={`${c.id}-spend`} label="New spending a month" unit="₹" value={c.spend} onChange={(spend) => s({ spend })} />
          <Num id={`${c.id}-rate`} label="Interest a month" unit="%" step={0.05} value={+(c.rate * 100).toFixed(3)} onChange={(x) => s({ rate: x / 100 })} />
          <Num id={`${c.id}-due`} label="Bill due on day" value={c.dueDay} onChange={(dueDay) => s({ dueDay })} max={31} />
          <Num id={`${c.id}-late`} label="Of this, overdue" unit="₹" value={c.overdue} onChange={(overdue) => s({ overdue })} />
          <p className="soft wide">Minimum payment assumed: {rupees(minimumDue(c.balance || 0))}</p>
        </>}
      </List>
      <List title="Loans" empty="No loans." items={p.loans} onChange={(loans) => set({ loans })} summary={(l) => `${rupees(l.emi)} a month`}
        blank={() => ({ id: newId(), name: 'New loan', emi: 3000, dueDay: 5, monthsLeft: 12, overdue: 0 })}>
        {(l, s) => <>
          <Num id={`${l.id}-emi`} label="EMI" unit="₹" value={l.emi} onChange={(emi) => s({ emi })} />
          <Num id={`${l.id}-due`} label="Due on day" value={l.dueDay} onChange={(dueDay) => s({ dueDay })} max={31} />
          <Num id={`${l.id}-left`} label="Months left" value={l.monthsLeft} onChange={(monthsLeft) => s({ monthsLeft })} />
          <Num id={`${l.id}-late`} label="Missed EMIs, unpaid" unit="₹" value={l.overdue} onChange={(overdue) => s({ overdue })} />
        </>}
      </List>
      <List title="Regular bills" empty="No bills." items={p.bills} onChange={(bills) => set({ bills })} summary={(b) => rupees(b.amount)}
        blank={() => ({ id: newId(), name: 'New bill', amount: 1000, day: 5 })}>
        {(b, s) => <>
          <Num id={`${b.id}-amount`} label="Amount" unit="₹" value={b.amount} onChange={(amount) => s({ amount })} />
          <Num id={`${b.id}-day`} label="On day" value={b.day} onChange={(day) => s({ day })} max={31} />
        </>}
      </List>
      <List title="Mistakes on your report" empty="None added. Each bureau gives you one free full report a year, so check." items={p.errors} onChange={(errors) => set({ errors })} summary={(e) => (e.filed ? 'Dispute sent' : 'Not disputed yet')}
        blank={(): ReportError => ({ id: newId(), name: 'Wrong entry', kind: 'late' })}>
        {(e, s) => <label className="field name" htmlFor={`${e.id}-kind`}><span>What is wrong</span><span className="input"><select id={`${e.id}-kind`} value={e.kind} onChange={(x) => s({ kind: x.target.value as ReportError['kind'] })}>
          <option value="late">A payment marked late that was not</option><option value="inquiry">An application I never made</option><option value="account">An account that is wrong or not mine</option></select></span></label>}
      </List>
      <List title="Settled debts" empty="None. These are old debts a lender closed for less than you owed." items={p.settled} onChange={(settled) => set({ settled })} summary={(x) => (x.paid ? 'Paid, awaiting update' : `${rupees(x.shortfall)} unpaid`)}
        blank={(): Settled => ({ id: newId(), name: 'Old loan', shortfall: 10_000 })}>
        {(x, s) => <Num id={`${x.id}-short`} label="Amount written off" unit="₹" value={x.shortfall} onChange={(shortfall) => s({ shortfall })} />}
      </List>
      <section className="list"><header><h3>Credit history</h3></header>
        <div className="fields">
          <Num id="late" label="Late payments, last 2 years" value={p.lateCount} onChange={(lateCount) => set({ lateCount })} />
          <Num id="since" label="Months since the last one" value={p.monthsSinceLate} onChange={(monthsSinceLate) => set({ monthsSinceLate })} />
          <Num id="oldest" label="Oldest account, months" value={p.oldestMonths} onChange={(oldestMonths) => set({ oldestMonths })} />
          <Num id="ontime" label="On-time payments on report" value={p.onTime} onChange={(onTime) => set({ onTime })} />
          <Num id="inq" label="Applications, last 6 months" value={p.inquiries.filter((m) => m < 6).length} max={20}
            onChange={(n) => set({ inquiries: [...Array.from({ length: Math.min(20, Math.max(0, Math.round(n || 0))) }, (_, i) => p.inquiries.filter((m) => m < 6)[i] ?? 2), ...p.inquiries.filter((m) => m >= 6)] })} />
        </div>
      </section>
    </form>
  )
}
