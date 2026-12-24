import type { ReactNode } from 'react'
import { minimumDue } from '../engine/cashflow'
import type { Profile, ReportError, Settled } from '../engine/types'
import { rupees } from './format'

type Set = (p: Partial<Profile>) => void
let made = 0
export const newId = () => `n${Date.now().toString(36)}${made++}`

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

interface Part { p: Profile; set: Set }
export const Cards = ({ p, set }: Part) => (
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
)
export const Loans = ({ p, set }: Part) => (
    <List title="Loans" empty="No loans." items={p.loans} onChange={(loans) => set({ loans })} summary={(l) => `${rupees(l.emi)} a month`}
      blank={() => ({ id: newId(), name: 'New loan', emi: 3000, dueDay: 5, monthsLeft: 12, overdue: 0 })}>
      {(l, s) => <>
        <Num id={`${l.id}-emi`} label="EMI" unit="₹" value={l.emi} onChange={(emi) => s({ emi })} />
        <Num id={`${l.id}-due`} label="Due on day" value={l.dueDay} onChange={(dueDay) => s({ dueDay })} max={31} />
        <Num id={`${l.id}-left`} label="Months left" value={l.monthsLeft} onChange={(monthsLeft) => s({ monthsLeft })} />
        <Num id={`${l.id}-late`} label="Missed EMIs, unpaid" unit="₹" value={l.overdue} onChange={(overdue) => s({ overdue })} />
      </>}
    </List>
)
export const Bills = ({ p, set }: Part) => (
    <List title="Regular bills" empty="No bills." items={p.bills} onChange={(bills) => set({ bills })} summary={(b) => rupees(b.amount)}
      blank={() => ({ id: newId(), name: 'New bill', amount: 1000, day: 5 })}>
      {(b, s) => <>
        <Num id={`${b.id}-amount`} label="Amount" unit="₹" value={b.amount} onChange={(amount) => s({ amount })} />
        <Num id={`${b.id}-day`} label="On day" value={b.day} onChange={(day) => s({ day })} max={31} />
      </>}
    </List>
)
export const Mistakes = ({ p, set }: Part) => (
    <List title="Mistakes on your report" empty="None added. Each bureau gives you one free full report a year, so check." items={p.errors} onChange={(errors) => set({ errors })} summary={(e) => (e.filed ? 'Dispute sent' : 'Not disputed yet')}
      blank={(): ReportError => ({ id: newId(), name: 'Wrong entry', kind: 'late' })}>
      {(e, s) => <label className="field name" htmlFor={`${e.id}-kind`}><span>What is wrong</span><span className="input"><select id={`${e.id}-kind`} value={e.kind} onChange={(x) => s({ kind: x.target.value as ReportError['kind'] })}>
        <option value="late">A payment marked late that was not</option><option value="inquiry">An application I never made</option><option value="account">An account that is wrong or not mine</option></select></span></label>}
    </List>
)
export const SettledDebts = ({ p, set }: Part) => (
    <List title="Settled debts" empty="None. These are old debts a lender closed for less than you owed." items={p.settled} onChange={(settled) => set({ settled })} summary={(x) => (x.paid ? 'Paid, awaiting update' : `${rupees(x.shortfall)} unpaid`)}
      blank={(): Settled => ({ id: newId(), name: 'Old loan', shortfall: 10_000 })}>
      {(x, s) => <Num id={`${x.id}-short`} label="Amount written off" unit="₹" value={x.shortfall} onChange={(shortfall) => s({ shortfall })} />}
    </List>
)

/** The details behind the plan, in short. The two that people change most can be changed right here. */
export function MyDetails({ p, set, onEdit }: Part & { onEdit: () => void }) {
  const total = (x: { amount: number }[]) => x.reduce((a, b) => a + b.amount, 0)
  const rows: [string, string][] = [
    ['Score today', String(p.score)], ['Take-home', `${rupees(p.salary)} a month`], ['In the bank', rupees(p.cash)],
    ['Bills and daily life', `${rupees(total(p.bills) + p.living)} a month`],
    ['Cards', p.cards.length ? `${p.cards.length}, ${rupees(p.cards.reduce((a, c) => a + c.balance, 0))} owed` : 'None'],
    ['EMIs', p.loans.length ? `${rupees(p.loans.reduce((a, l) => a + l.emi, 0))} a month` : 'None'],
  ]
  return (
    <section className="my-details">
      <div className="row"><h2>Your details</h2><button type="button" onClick={onEdit}>Edit</button></div>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <label className="slider" htmlFor="target"><span>Target score <b>{p.target}</b></span>
        <input id="target" type="range" min={Math.min(850, Math.max(650, p.score))} max={850} step={5} value={p.target} onChange={(e) => set({ target: +e.target.value })} /></label>
      <label className="slider" htmlFor="months"><span>Time to get there <b>{p.months} months</b></span>
        <input id="months" type="range" min={2} max={12} value={p.months} onChange={(e) => set({ months: +e.target.value })} /></label>
      <label className="slider" htmlFor="buffer"><span>Always keep in the bank <b>{rupees(p.buffer)}</b></span>
        <input id="buffer" type="range" min={0} max={Math.max(50_000, Math.round(p.salary || 0), p.buffer)} step={1000} value={p.buffer} onChange={(e) => set({ buffer: +e.target.value })} /></label>
    </section>
  )
}
