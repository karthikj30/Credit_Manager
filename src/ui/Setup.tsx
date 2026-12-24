import { useEffect, useRef, useState } from 'react'
import { minimumDue } from '../engine/cashflow'
import { clean } from '../engine/checkin'
import type { Card, Profile } from '../engine/types'
import { Face, type Tone } from './CreditCard'
import { Bills, Loans, Mistakes, newId, Num, SettledDebts } from './Details'
import { percent, rupees } from './format'
import { Icon } from './Icons'

const STEPS = ['You', 'Money', 'Cards', 'Loans and bills', 'History'] as const
const TONES: Tone[] = ['midnight', 'royal', 'ice', 'gold']
/** Nothing is filled in that the person did not say, except where the form tells them so. */
const blank = (): Profile => ({
  score: NaN, target: 750, months: 6, cash: NaN, buffer: 5_000, salary: NaN, salaryDay: 1, living: NaN,
  bills: [], cards: [], loans: [], settled: [], errors: [], inquiries: [], lateCount: 0, monthsSinceLate: 12, oldestMonths: NaN, onTime: NaN,
})
const newCard = (n: number): Card => ({ id: newId(), name: `Card ${n}`, limit: NaN, balance: NaN, spend: 0, rate: 0.036, dueDay: 15, overdue: 0 })
const n0 = (x: number) => (Number.isFinite(x) ? x : 0)
const isRent = (b: { name: string }) => /^rent$/i.test(b.name)

/** Asks for the person's own details, one small page at a time, then hands over a finished profile. */
export function SetupPage({ start, name: known, onDone, onReport, onCancel }: { start: Profile | null; name: string; onDone: (p: Profile, name: string) => void; onReport: () => void; onCancel: () => void }) {
  const [p, setP] = useState<Profile>(() => (start ? structuredClone(start) : blank()))
  const [name, setName] = useState(known)
  const [step, setStep] = useState(0)
  const [tried, setTried] = useState(false)
  const set = (c: Partial<Profile>) => setP((x) => ({ ...x, ...c }))
  const title = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  useEffect(() => { if (moved.current) { title.current?.focus(); scrollTo(0, 0) } moved.current = true }, [step])

  const rent = p.bills.find(isRent)?.amount ?? NaN
  const setRent = (amount: number) => set({ bills: Number.isFinite(amount) && amount > 0 ? (p.bills.some(isRent) ? p.bills.map((b) => (isRent(b) ? { ...b, amount } : b)) : [{ id: newId(), name: 'Rent', amount, day: 5 }, ...p.bills]) : p.bills.filter((b) => !isRent(b)) })
  const setCard = (id: string, c: Partial<Card>) => set({ cards: p.cards.map((x) => (x.id === id ? { ...x, ...c } : x)) })
  const asked = p.inquiries.filter((m) => m < 6).length

  /** What is still missing on each page, in words. */
  const missing: string[][] = [
    [!(p.score >= 300 && p.score <= 900) && 'your score, from 300 to 900', !(p.target >= 300 && p.target <= 900) && 'a target, from 300 to 900'],
    [!(p.salary >= 0) && 'your take-home pay', !(p.cash >= 0) && 'the money in your bank', !(p.living >= 0) && 'your everyday spending'],
    p.cards.flatMap((c) => [!(c.limit > 0) && `the limit of ${c.name || 'a card'}`, !(c.balance >= 0) && `what you owe on ${c.name || 'a card'}`]),
    [],
    [!(p.oldestMonths >= 0) && 'the age of your oldest account'],
  ].map((x) => x.filter((y): y is string => !!y))
  const gaps = missing[step]
  const finish = () => {
    const paid = Number.isFinite(p.onTime) ? p.onTime : Math.max(1, Math.round(p.oldestMonths) - p.lateCount)
    onDone(clean({ ...p, onTime: paid }), name.trim())
  }
  const next = () => {
    if (gaps.length) { setTried(true); return }
    setTried(false)
    if (step < STEPS.length - 1) setStep(step + 1)
    else finish()
  }

  return (
    <main className="setup">
      <div className="wrap">
        <ol className="stages" aria-label="Pages">{STEPS.map((s, i) => <li key={s} className={i < step ? 'done' : i === step ? 'here' : ''}><button type="button" aria-current={i === step ? 'step' : undefined} disabled={i > step} onClick={() => { setTried(false); setStep(i) }}><i>{i < step ? <Icon name="check" size={16} /> : i + 1}</i>{s}</button></li>)}</ol>
        <div className="setup-row">
          <form className="card" key={step} noValidate onSubmit={(e) => { e.preventDefault(); next() }}>
            {step === 0 && <>
              <h1 ref={title} tabIndex={-1}>First, your score</h1>
              <p className="soft">Everything you type stays in this browser. Have a bureau PDF? <button type="button" className="text" onClick={onReport}>Open it instead</button> and most of this fills itself in.</p>
              <div className="fields">
                <label className="field" htmlFor="my-name"><span>Your first name</span><span className="input"><input id="my-name" autoComplete="given-name" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} /></span></label>
                <Num id="score" label="Credit score today" value={p.score} onChange={(score) => set({ score })} max={900} />
              </div>
              <p className="soft">No score at hand? You can see it free at <a href="https://www.cibil.com/freecibilscore" target="_blank" rel="noreferrer">CIBIL</a>, once a year.</p>
              <Slide id="set-target" label="Score you want" value={p.target} show={String(p.target)} min={650} max={850} step={5} onChange={(target) => set({ target })} />
              <Slide id="set-months" label="Time to get there" value={p.months} show={`${p.months} months`} min={2} max={12} onChange={(months) => set({ months })} />
            </>}
            {step === 1 && <>
              <h1 ref={title} tabIndex={-1}>Your money each month</h1>
              <p className="soft">This is how the plan knows what you can spare. Rough numbers are fine.</p>
              <div className="fields">
                <Num id="salary" label="Take-home pay" unit="₹" value={p.salary} onChange={(salary) => set({ salary })} />
                <Num id="salaryDay" label="Paid on day" value={p.salaryDay} onChange={(salaryDay) => set({ salaryDay })} max={31} />
                <Num id="cash" label="In the bank now" unit="₹" value={p.cash} onChange={(cash) => set({ cash })} />
                <Num id="living" label="Food, travel, daily life" unit="₹" value={p.living} onChange={(living) => set({ living })} />
                <Num id="rent" label="Rent, if any" unit="₹" value={rent} onChange={setRent} />
              </div>
              <Slide id="set-buffer" label="Always keep in the bank" value={p.buffer} show={rupees(p.buffer)} min={0} max={Math.max(50_000, n0(p.salary), p.buffer)} step={1000} onChange={(buffer) => set({ buffer })} />
            </>}
            {step === 2 && <>
              <h1 ref={title} tabIndex={-1}>Your credit cards</h1>
              <p className="soft">Usually the fastest way to move a score. No cards? Just press Next.</p>
              {p.cards.map((c) => (
                <fieldset className="one-card" key={c.id}>
                  <legend>{c.name || 'Card'}</legend>
                  <div className="fields">
                    <label className="field name" htmlFor={`${c.id}-name`}><span>Card name</span><span className="input"><input id={`${c.id}-name`} value={c.name} onChange={(e) => setCard(c.id, { name: e.target.value })} /></span></label>
                    <Num id={`${c.id}-limit`} label="Limit" unit="₹" value={c.limit} onChange={(limit) => setCard(c.id, { limit })} />
                    <Num id={`${c.id}-balance`} label="Owed now" unit="₹" value={c.balance} onChange={(balance) => setCard(c.id, { balance })} />
                  </div>
                  <details><summary>Due date, interest and late bills</summary><div className="fields">
                    <Num id={`${c.id}-due`} label="Bill due on day" value={c.dueDay} onChange={(dueDay) => setCard(c.id, { dueDay })} max={31} />
                    <Num id={`${c.id}-spend`} label="New spending a month" unit="₹" value={c.spend} onChange={(spend) => setCard(c.id, { spend })} />
                    <Num id={`${c.id}-rate`} label="Interest a month" unit="%" step={0.05} value={+(c.rate * 100).toFixed(3)} onChange={(x) => setCard(c.id, { rate: x / 100 })} />
                    <Num id={`${c.id}-late`} label="Of this, overdue" unit="₹" value={c.overdue} onChange={(overdue) => setCard(c.id, { overdue })} />
                  </div><p className="soft">Until you change them, we assume a bill due on day 15 and 3.6% interest a month.</p></details>
                  <button type="button" className="text" onClick={() => set({ cards: p.cards.filter((x) => x.id !== c.id) })}>Remove this card</button>
                </fieldset>
              ))}
              <button type="button" className="add" onClick={() => set({ cards: [...p.cards, newCard(p.cards.length + 1)] })}>+ Add {p.cards.length ? 'another' : 'a'} card</button>
            </>}
            {step === 3 && <>
              <h1 ref={title} tabIndex={-1}>Loans and other bills</h1>
              <p className="soft">These must never be late, so the plan pays them first. Press an item to change it.</p>
              <Loans p={p} set={set} /><Bills p={p} set={set} />
            </>}
            {step === 4 && <>
              <h1 ref={title} tabIndex={-1}>Your credit history</h1>
              <p className="soft">Your report has all of this. A best guess works too.</p>
              <div className="fields">
                <Num id="oldest" label="Oldest loan or card, in years" step={0.5} value={+(p.oldestMonths / 12).toFixed(1)} onChange={(y) => set({ oldestMonths: Math.round(y * 12), onTime: NaN })} max={60} />
                <Num id="inq" label="Loans or cards applied for, last 6 months" value={asked} max={20} onChange={(n) => set({ inquiries: [...Array.from({ length: Math.min(20, Math.max(0, Math.round(n || 0))) }, (_, i) => p.inquiries.filter((m) => m < 6)[i] ?? 2), ...p.inquiries.filter((m) => m >= 6)] })} />
                <Num id="late" label="Late payments, last 2 years" value={p.lateCount} onChange={(lateCount) => set({ lateCount })} />
                {p.lateCount > 0 && <Num id="since" label="Months since the last one" value={p.monthsSinceLate} onChange={(monthsSinceLate) => set({ monthsSinceLate })} />}
              </div>
              <Mistakes p={p} set={set} /><SettledDebts p={p} set={set} />
            </>}
            {tried && gaps.length > 0 && <p className="warn" role="alert">Please add {gaps.join(', ')}.</p>}
            <div className="setup-go">
              <button type="button" className="text" onClick={() => (step ? (setTried(false), setStep(step - 1)) : onCancel())}>{step ? 'Back' : 'Cancel'}</button>
              <button type="submit" className="main">{step === STEPS.length - 1 ? 'Show my dashboard' : 'Next'}</button>
            </div>
          </form>
          <SoFar p={p} name={name.trim()} />
        </div>
      </div>
    </main>
  )
}

const Slide = ({ id, label, value, show, onChange, ...range }: { id: string; label: string; value: number; show: string; min: number; max: number; step?: number; onChange: (x: number) => void }) => (
  <label className="slider" htmlFor={id}><span>{label} <b>{show}</b></span><input id={id} type="range" value={value} {...range} onChange={(e) => onChange(+e.target.value)} /></label>
)

/** What a normal month leaves after spending, bills, EMIs and card minimums. */
export const leftOver = (p: Profile) => n0(p.salary) - n0(p.living) - [...p.bills.map((b) => n0(b.amount)), ...p.loans.map((l) => n0(l.emi)), ...p.cards.filter((c) => c.limit > 0).map((c) => minimumDue(n0(c.balance)))].reduce((a, b) => a + b, 0)

/** Fills up as the person types, so they see that every answer counts. */
function SoFar({ p, name }: { p: Profile; name: string }) {
  const cards = p.cards.filter((c) => c.limit > 0)
  const owed = cards.reduce((a, c) => a + n0(c.balance), 0), limit = cards.reduce((a, c) => a + c.limit, 0)
  const left = leftOver(p), use = limit ? owed / limit : 0
  return (
    <aside className="deep so-far" aria-label="What you have told us so far">
      <h2>{name ? `${name}’s file so far` : 'Your file so far'}</h2>
      <div className="so-score"><b>{p.score >= 300 && p.score <= 900 ? Math.round(p.score) : '– – –'}</b><Icon name="arrow" size={26} /><b className="goal">{p.target}</b></div>
      {cards.length > 0 ? <div className="so-cards">{cards.slice(0, 4).map((c, i) => <Face key={c.id} tone={TONES[i % TONES.length]} name={c.name || 'Card'}><span className="full"><b>{percent(n0(c.balance) / c.limit)}</b> full</span></Face>)}</div>
        : <p className="soft">Cards you add show up here.</p>}
      <dl>
        <div><dt>Card limit in use</dt><dd>{limit ? percent(use) : '–'}</dd><span className="meter"><i style={{ width: percent(Math.min(1, use)) }} /><em style={{ left: '30%' }} /></span></div>
        <div><dt>Left each month after bills and minimums</dt><dd>{p.salary >= 0 ? `${left < 0 ? '−' : ''}${rupees(Math.abs(left))}` : '–'}</dd>{p.salary > 0 && <span className="meter"><i style={{ width: percent(Math.min(1, Math.max(0, left / p.salary))) }} /></span>}</div>
      </dl>
      {p.salary >= 0 && left < 0 && <p>More goes out than comes in. The plan will say so and start with what matters most.</p>}
    </aside>
  )
}
