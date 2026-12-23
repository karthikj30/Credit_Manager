import { useEffect, useRef, useState } from 'react'
import { addDays, dayDiff } from '../engine/dates'
import { chanceOf, FACTORS, factorBelief } from '../engine/formulas'
import type { Plan, PlannedRoute } from '../engine/plan'
import type { Profile } from '../engine/types'
import { SAMPLES } from '../engine/samples'
import { visibleOn, type Step } from '../engine/schedule'
import { holdingBack, vitals } from '../engine/whatif'
import { FuturePage } from './Future'
import { CardHeat, Dial, shortRupees, Trend } from './Charts'
import { Details } from './Details'
import { RealData } from './RealData'
import { ReportPage } from './Report'
import { useReports } from './useReports'
import { clock } from '../report/claims'
import { toProfile, type Money } from '../report/profile'
import { date, percent, rupees, shortDate, weekday } from './format'
import { freshState, useStore, type Store } from './useStore'
import { ics } from '../ics'
import { dues } from '../reminders'
import { planPdf, letterPdf } from '../pdf/plan'
import { BanksPage } from './Banks'
import { MonthGlance, Spending } from './Calendar'
import { Coins, MyCards, Thinking } from './CreditCard'
import { useRates } from './live'
import { Shock } from './Shock'
import { Outlook } from './Outlook'
import { Icon, Logo } from './Icons'
import { ExtraMoney, Footer, HoldingBack, WhatIf } from './Extras'
import { save } from './files'
import { BEFORE_PAYING, describe, disputeLetter, ROUTES, seenBy, settledLetter } from './words'

/** We call a target "likely" once 7 in 10 formulas agree. */
const LIKELY = 0.7

const PARTS = [['todo', 'To do'], ['outlook', 'Predictions'], ['shock', 'Shock test'], ['try', 'Try changes'], ['checkin', 'Check in'], ['proof', 'Does it work?']] as const

const TABS = [['report', 'Fix my report'], ['plan', 'Plan my payments'], ['ahead', 'See ahead'], ['banks', 'Compare banks']] as const
type Tab = (typeof TABS)[number][0]
const tabInAddress = (): Tab => TABS.find(([id]) => location.hash === `#${id}`)?.[0] ?? 'report'

export function App() {
  const store = useStore()
  const { saved, change, plan, busy, failed } = store
  const reports = useReports()
  useRates()
  const [tab, setTab] = useState(tabInAddress)
  const go = (t: Tab) => { if (t !== tabInAddress()) history.pushState(null, '', `#${t}`); setTab(t); scrollTo(0, 0) }
  useEffect(() => {
    // The Back button moves between sections.
    const follow = () => { setTab(tabInAddress()); scrollTo(0, 0) }
    addEventListener('popstate', follow)
    return () => removeEventListener('popstate', follow)
  }, [])
  const [part, setPart] = useState<(typeof PARTS)[number][0]>('todo')
  const [letter, setLetter] = useState<Step | null>(null)
  const planMine = (money: Money) => {
    const overdue = new Set(reports.claims.filter((c) => c.status === 'open' && clock(c, new Date()).late > 0).map((c) => c.id))
    const profile = toProfile(reports.reports, reports.cases.filter(reports.isWrong), overdue, money)
    store.replace({ ...freshState(), sample: 'mine', profile })
    go('plan')
  }
  const hasReport = reports.reports.length > 0
  const ahead = hasReport ? toProfile(reports.reports, reports.cases.filter(reports.isWrong), new Set(), { cash: 0, salary: 0, salaryDay: 1, living: 0, rent: 0 }) : saved.profile
  const who = SAMPLES.find((s) => s.id === saved.sample)?.name
  const aheadFrom = hasReport ? (reports.demo ? 'Using the demo reports.' : 'Using the report you opened.') : who ? `Using sample person ${who}. Open your report, or type your own details below.` : 'Using the details in your payment plan.'
  const current = plan?.routes.find((r) => r.route.id === saved.route)
  /** When the current plan is likely to reach a score. Only if the plan is about the same person. */
  const samePerson = !!plan && plan.ctx.profile.score === ahead.score && (!hasReport || saved.sample === 'mine')
  const later = samePerson && current ? current.route.months.map((m) => ({ date: visibleOn(m), wait: dayDiff(new Date(saved.start), visibleOn(m)) / 30.4, forecast: m.forecast })) : null
  const when = (score: number) => {
    const m = samePerson ? current?.route.months.find((x) => chanceOf(store.formulas, x.forecast, score) >= LIKELY) : undefined
    return m ? visibleOn(m) : null
  }
  const seen = reports.reports.filter((r) => r.score).map((r) => ({ bureau: r.bureau as string, score: r.score! }))

  return (
    <>
      <header className="top">
        <div className="wrap">
          <Logo />
          <nav aria-label="Sections">
            {TABS.map(([id, name]) => <button type="button" key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}><Icon name={id} />{name}</button>)}
          </nav>
          <p className="private" title="Nothing you enter leaves this browser"><Icon name="lock" size={17} /><span>Stays on your device</span></p>
        </div>
      </header>
      {tab === 'report' ? <ReportPage store={reports} onPlan={planMine} preview={plan && current && <section className="wrap"><h2>Then it plans every day of your month</h2><p className="soft">{saved.sample === 'mine' ? 'Your own plan.' : `A made-up person, ${who ?? 'Karthik'}.`} Press any day to see what happens to the money.</p><MonthGlance p={plan.ctx.profile} current={current} /><p><button type="button" onClick={() => go('plan')}>See the whole plan</button></p></section>} /> : tab === 'ahead' ? <FuturePage key={reports.reports.map((r) => r.id).join()} profile={ahead} from={aheadFrom} /> : tab === 'banks' ? <BanksPage key={ahead.score} score={ahead.score} from={hasReport ? 'From the report you opened.' : who ? `Sample person ${who}’s score.` : 'From your payment plan.'} seen={seen} when={when} later={later} formulas={store.formulas} rent={samePerson ? saved.profile.bills.find((b) => /rent/i.test(b.name))?.amount ?? 0 : 0} aim={(target) => { change((s) => ({ profile: { ...s.profile, target } }), true); go('plan') }} /> : <>
      <div className="wrap samples" >
        <span>{saved.sample === 'mine' ? (reports.demo ? 'Plan for the demo reports.' : 'Your plan.') : `Sample plan: ${who ?? 'Karthik'}. All numbers are made up.`}</span>
        {saved.sample === 'mine' ? <button type="button" className="text" onClick={() => store.replace(freshState())}>See Karthik’s sample</button> : <button type="button" className="text" onClick={() => go('report')}>Make one from my report</button>}
      </div>
      {failed && <p className="wrap warn" role="alert">The planner hit a problem with these details. Undo your last change or pick a sample.</p>}
      {plan && current ? (
        <main className={busy ? 'busy' : ''} aria-busy={busy}>
          <Hero store={store} current={current} />
          <Dashboard store={store} current={current} />
          <div className="wrap columns">
            <div>
              <div className="parts" role="tablist" aria-label="Parts of your plan">{PARTS.map(([id, name]) => <button type="button" role="tab" key={id} aria-selected={part === id} onClick={() => setPart(id)}>{name}</button>)}</div>
              {part === 'todo' && <><MyCards cards={plan.ctx.profile.cards} after={current.route.months[0].facts.cardUse} by={visibleOn(current.route.months[0])} />
              <Steps store={store} current={current} onLetter={(x) => (saved.sample === 'mine' && x.kind === 'dispute' ? go('report') : setLetter(x))} /></>}
              {part === 'shock' && <Shock plan={plan} current={current} setCushion={(buffer) => change((s) => ({ profile: { ...s.profile, buffer } }), true)} />}
              {part === 'outlook' && <Outlook plan={plan} current={current} formulas={store.formulas} likely={LIKELY} onBanks={() => go('banks')} aim={(target) => change((s) => ({ profile: { ...s.profile, target } }), true)} />}
              {part === 'checkin' && <CheckIn store={store} current={current} />}
              {part === 'try' && <><WhatIf plan={plan} /><ExtraMoney plan={plan} /></>}
              {part === 'proof' && <><Compare store={store} /><RealData p={saved.profile} /><Method /></>}
            </div>
            <Details p={saved.profile} set={(p) => change((s) => ({ profile: { ...s.profile, ...p } }))} />
          </div>
        </main>
      ) : !failed && <Thinking>Working out your route…</Thinking>}
      </>}
      <Footer />
      {letter && <Letter step={letter} store={store} onClose={() => setLetter(null)} />}
    </>
  )
}

const exportCalendar = (p: Profile, current: PlannedRoute) => save('creditmanager-plan.ics', ics([...current.steps.map((x) => ({ id: `${x.id}-${x.month}`, on: x.date, text: describe(x, p).title })), ...dues(p, current.route)]), 'text/calendar')

function Hero({ store, current }: { store: Store; current: PlannedRoute }) {
  const { saved, change, plan, formulas } = store
  const { profile: p } = plan!.ctx
  const months = current.route.months
  const end = (i: number) => visibleOn(months[i])
  const chance = months.map((m) => chanceOf(formulas, m.forecast, p.target))
  const hit = chance.findIndex((c) => c >= LIKELY)
  const last = months.length - 1
  const f = months[last].forecast
  const sample = SAMPLES.find((s) => s.id === saved.sample)
  return (
    <section className="hero">
      <div className="wrap"><div className="deep">
        <div className="answer">
          <h1>{plan!.shortfall ? `Your money runs out on ${date(plan!.shortfall.on)}`
            : p.score >= p.target ? `You are already at ${p.target}`
            : hit >= 0 ? `You are likely to reach ${p.target} by ${date(end(hit))}`
            : `${p.target} by ${date(end(last))} is a stretch`}</h1>
          <p>{plan!.shortfall
            ? `Even with nothing extra paid, you would be up to ${rupees(plan!.shortfall.amount)} short. Before anything else, call your lenders and ask for a lower EMI or a payment break. Do not take a new loan to cover this. The route below only holds if the gap gets filled.`
            : <>By {date(end(last))} you would most likely be at about {Math.round(f.mean)}, somewhere from {Math.round(f.low)} to {Math.round(f.high)}. {hit < 0 && p.score < p.target && `The chance of ${p.target} by then is about ${percent(chance[last])}. `}
              <span className="soft">{saved.log.length || !sample ? '' : `Sample person: ${sample.name}. ${sample.about}. `}</span><button type="button" className="text" onClick={() => document.getElementById('details')?.scrollIntoView({ behavior: 'smooth' })}>{saved.log.length || !sample ? 'Edit your details' : 'Use your own details'}</button></>}</p>
          <button type="button" className="with-icon" onClick={() => save('creditmanager-plan.pdf', planPdf(plan!, current, formulas, saved.log.length ? undefined : sample?.name), 'application/pdf')}><Icon name="pdf" />Download the plan as a PDF</button>
          {hit < 0 && p.score < p.target && p.months < 12 && !plan!.shortfall &&
            <button type="button" onClick={() => change((s) => ({ profile: { ...s.profile, months: Math.min(12, s.profile.months + 3) } }))}>Give it {Math.min(3, 12 - p.months)} more months</button>}
        </div>
        <Dial score={p.score} next={f.mean} by={end(last)} target={p.target} />
      </div></div>
    </section>
  )
}

/** The whole plan on one screen: month, balance, routes, forecast and cards. */
function Dashboard({ store, current }: { store: Store; current: PlannedRoute }) {
  const { saved, change, plan, formulas } = store
  const { profile: p } = plan!.ctx
  const months = current.route.months, last = months.length - 1
  const chance = months.map((m) => chanceOf(formulas, m.forecast, p.target))
  const dates = months.map(visibleOn)
  const by = shortDate(dates[last])
  return (
    <div className="wrap dash">
      <MonthGlance p={p} current={current} onExport={() => exportCalendar(p, current)} />
      <Tiles plan={plan!} />
      <div className="routes" role="radiogroup" aria-label="Choose a route">
        {plan!.routes.map(({ route, steps }) => {
          const at = route.months.findIndex((m) => chanceOf(formulas, m.forecast, p.target) >= LIKELY)
          return (
            <button type="button" role="radio" aria-checked={route.id === saved.route} key={route.id} onClick={() => change({ route: route.id })}>
              <b>{ROUTES[route.id].name}</b>
              <span>{ROUTES[route.id].about}</span>
              <span className="facts">{at >= 0 ? `Likely by ${shortDate(dates[at])}` : `About ${Math.round(route.months[last].forecast.mean)} by ${by}`}<br />{rupees(route.interest + route.fees)} in interest and fees<br />{steps.length} steps</span>
            </button>
          )
        })}
      </div>
      <div className="pair-row">
        <section className="card">
          <h2>Your road to {p.target}</h2>
          <Trend labels={['Today', ...dates.map(shortDate)]} format={(v) => `${Math.round(v)}`} goal={{ value: p.target, name: `Target ${p.target}` }}
            series={[{ name: 'With CreditManager', values: [p.score, ...months.map((m) => m.forecast.mean)], look: 'main' }, { name: 'Paying only minimums', values: [p.score, ...plan!.rules[0].route.months.map((m) => m.forecast.mean)], look: 'muted' }]}
            band={{ low: [p.score, ...months.map((m) => m.forecast.low)], high: [p.score, ...months.map((m) => m.forecast.high)] }} bandName="8 in 10 formulas"
            summary={`Forecast from ${p.score} today to about ${Math.round(months[last].forecast.mean)} by ${by}.`} />
          <details className="table"><summary>See the numbers</summary>
            <div className="scroll"><table><thead><tr><th>By</th><th>Low</th><th>Likely</th><th>High</th><th>Chance of {p.target}</th><th>Limit used</th></tr></thead>
              <tbody>{months.map((m, i) => <tr key={i}><td>{shortDate(dates[i])}</td><td>{Math.round(m.forecast.low)}</td><td>{Math.round(m.forecast.mean)}</td><td>{Math.round(m.forecast.high)}</td><td>{percent(chance[i])}</td><td>{percent(m.facts.totalUse)}</td></tr>)}</tbody></table></div>
          </details>
        </section>
        <Spending p={p} current={current} />
      </div>
      <div className="pair-row even">
        {p.cards.length > 0 && <section className="card">
          <h2>How full each card gets</h2>
          <p>A stronger blue means fuller. A tick marks 30% or less, the usual guide.</p>
          <CardHeat labels={['Today', ...dates.map(shortDate)]} rows={[
            ...p.cards.map((c, i) => ({ name: c.name, use: [c.limit > 0 ? c.balance / c.limit : 1, ...months.map((m) => m.facts.cardUse[i])] })),
            ...(p.cards.length > 1 ? [{ name: 'All cards', use: [p.cards.reduce((n, c) => n + c.balance, 0) / Math.max(1, p.cards.reduce((n, c) => n + c.limit, 0)), ...months.map((m) => m.facts.totalUse)] }] : []),
          ]} />
        </section>}
        <HoldingBack plan={plan!} />
      </div>
    </div>
  )
}

/** Four numbers that say how things stand. */
function Tiles({ plan }: { plan: Plan }) {
  const v = vitals(plan.ctx), worst = holdingBack(plan.ctx).reduce((a, b) => (b.cost > a.cost ? b : a))
  return (
    <ul className="tiles">
      {v.use !== null && <li><span>Card limit in use</span><b>{percent(v.use)}</b><span className="meter"><i style={{ width: percent(Math.min(1, v.use)) }} /><em style={{ left: '30%' }} /></span><small>{shortRupees(v.balance)} of {shortRupees(v.limit)}. The mark is 30%.</small></li>}
      {worst.cost >= 1 && <li><span>Biggest thing holding you back</span><b>{Math.round(worst.cost)} points</b><small>{worst.name}</small></li>}
      {v.interest >= 1 && <li><span>Card interest</span><b>{rupees(v.interest)}</b><small>a month, if you carry today’s balances</small></li>}
      {v.load !== null && <li><span>EMIs and card minimums</span><b>{percent(v.load)}</b><small>of your take-home. Lenders check this before a new loan.</small></li>}
    </ul>
  )
}

const stepKey = (s: Step) => `${s.id}-${s.month}`

function Steps({ store, current, onLetter }: { store: Store; current: PlannedRoute; onLetter: (s: Step) => void }) {
  const { saved, change, plan, undo, canUndo } = store
  const p = plan!.ctx.profile
  const { limits, done = [] } = saved
  const [open, setOpen] = useState(0)
  /** The step ticked a moment ago, for the card that swipes across it. */
  const [paid, setPaid] = useState('')
  const at = Math.min(open, current.route.months.length - 1)
  const month = current.route.months[at]
  const steps = current.steps.filter((s) => s.month === at)
  const total = month.decision.extra.reduce((a, b) => a + b, 0)
  const ticks = steps.filter((s) => done.includes(stepKey(s))).length

  const refuse = (s: Step) => change((x) => ({
    limits: s.kind === 'pay'
      ? { ...x.limits, caps: { ...x.limits.caps, [s.month]: Math.floor(total / 2 / 100) * 100 } }
      : { ...x.limits, blocked: [...x.limits.blocked, s.id] },
  }), true)
  const nameOf = (id: string) => {
    const [kind, ref] = id.split(':')
    const x = [...p.cards, ...p.loans, ...p.settled, ...p.errors].find((y) => y.id === ref)
    return kind === 'fdcard' ? 'No new card' : `Skipping: ${x?.name ?? 'removed item'}`
  }
  const lift = (id?: string, m?: string) => change((x) => {
    const caps = { ...x.limits.caps }
    if (m !== undefined) delete caps[+m]
    return { limits: { blocked: x.limits.blocked.filter((b) => b !== id), caps } }
  }, true)

  return (
    <section>
      <div className="row"><h2>What to do</h2>{canUndo && <button type="button" className="text" onClick={undo}>Undo last change</button>}</div>
      <div className="tabs" role="tablist" aria-label="Plan month">
        {current.route.months.map((m, i) => <button type="button" role="tab" aria-selected={i === at} key={i} onClick={() => setOpen(i)}>{shortDate(m.calendar.start)}</button>)}
      </div>
      {(limits.blocked.length > 0 || Object.keys(limits.caps).length > 0) && (
        <div className="chips"><span>Your rules:</span>
          {limits.blocked.map((b) => <button type="button" key={b} onClick={() => lift(b)}>{nameOf(b)} ×</button>)}
          {Object.entries(limits.caps).map(([m, v]) => <button type="button" key={m} onClick={() => lift(undefined, m)}>At most {rupees(v)} extra in month {+m + 1} ×</button>)}
        </div>
      )}
      {steps.length === 0 && <p>Nothing extra this month. Pay your usual bills on time.</p>}
      {steps.length > 0 && <div className="progress"><p role="status"><b>{ticks} of {steps.length} done</b> <span className="soft">The plan itself moves on when you check in.</span></p><span className="bar"><i style={{ width: percent(ticks / steps.length) }} /></span></div>}
      <ol className="steps">
        {steps.map((s) => {
          const w = describe(s, p)
          const key = stepKey(s)
          const ticked = done.includes(key)
          return (
            <li key={s.id} className={ticked ? (paid === key ? 'done swipe' : 'done') : ''}>
              <time dateTime={`${s.date.getFullYear()}-${s.date.getMonth() + 1}-${s.date.getDate()}`}><b>{s.date.getDate()}</b>{s.date.toLocaleDateString('en-IN', { month: 'short' })}<br />{weekday(s.date)}</time>
              <div><h3>{w.title}</h3><p>{w.why}</p>{w.note && <p className="note">{w.note}</p>}<p className="soft">{s.kind === 'dispute' ? `Should show at the bureau by ${shortDate(s.atBureau)}` : seenBy(s)}</p></div>
              <div className="do">
                {paid === key && ticked && <Coins big={steps.every((x) => done.includes(stepKey(x)))} />}
                <label className="tick"><input type="checkbox" aria-label={`Done: ${w.title}`} checked={ticked} onChange={() => { setPaid(ticked ? '' : key); change({ done: ticked ? done.filter((x) => x !== key) : [...done, key] }) }} />Done</label>
                {s.kind === 'dispute' && !p.errors.find((e) => e.id === s.ref)?.filed && <button type="button" onClick={() => onLetter(s)}>Write the letter</button>}
                {s.kind === 'settled' && s.amount > 0 && <button type="button" onClick={() => onLetter(s)}>Before you pay</button>}
                <button type="button" className="text" onClick={() => refuse(s)}>{s.kind === 'pay' ? 'Too much for me' : 'I can’t do this'}</button>
              </div>
            </li>
          )
        })}
      </ol>
      <p><button type="button" className="text" onClick={() => exportCalendar(p, current)}>Add every step and due date to my calendar</button></p>
      {(p.cards.length > 0 || p.loans.length > 0) && <p className="soft">Also set autopay so these are never late: {[
        ...p.cards.map((c, i) => month.minimums[i] >= 1 ? `${c.name} minimum ${rupees(month.minimums[i])} (day ${c.dueDay})` : ''),
        ...p.loans.map((l) => (l.monthsLeft > at ? `${l.name} ${rupees(l.emi)} (day ${l.dueDay})` : '')),
      ].filter(Boolean).join(', ') || 'nothing is due this month'}.</p>}
    </section>
  )
}

function CheckIn({ store, current }: { store: Store; current: PlannedRoute }) {
  const { saved, formulas, prior, checkIn, busy } = store
  const [value, setValue] = useState('')
  const month = current.route.months[0]
  const next = addDays(month.calendar.start, month.calendar.length)
  const when = visibleOn(month)
  const left = current.steps.filter((s) => s.month === 0 && !saved.done?.includes(stepKey(s))).length
  const real = +value
  const ok = value !== '' && real >= 300 && real <= 900
  const now = factorBelief(formulas)
  const before = factorBelief(prior)
  const last = saved.log.at(-1)
  const max = Math.max(...now, ...before)
  return (
    <section className="checkin">
      <h2>Check in each month</h2>
      <p>No bureau publishes its formula, so CreditManager plans with {prior.size} plausible ones. Your real score shows which of them fit you, and the forecast gets sharper.</p>
      <form onSubmit={(e) => { e.preventDefault(); if (ok && !busy) { checkIn(current, Math.round(real)); setValue('') } }}>
        <label className="field" htmlFor="real"><span>Your real score, from {shortDate(when)}</span><span className="input"><input id="real" type="number" inputMode="numeric" min={300} max={900} placeholder={`${Math.round(month.forecast.low)} to ${Math.round(month.forecast.high)} expected`} value={value} onChange={(e) => setValue(e.target.value)} /></span></label>
        <button type="submit" disabled={!ok || busy}>Save and replan</button>
      </form>
      <p className="soft">By {shortDate(when)} everything you did this month should be on your report. {left > 0 && `${left} of this month’s steps ${left === 1 ? 'is' : 'are'} not ticked yet. `}Saving assumes you followed them all and moves the plan to the month starting {date(next)}. If something went differently, correct your details afterwards.</p>
      {last && <p className={last.surprise ? 'warn' : 'result'} role="status">{last.surprise
        ? `You scored ${last.real}, but CreditManager expected ${Math.round(last.expected[0])} to ${Math.round(last.expected[1])}. Almost no formula explains that, so something new may be on your report. Get your free report and look for accounts or applications you do not recognise.`
        : `You scored ${last.real}; CreditManager expected ${Math.round(last.expected[0])} to ${Math.round(last.expected[1])}. The forecast above now leans on the formulas that came closest.`}</p>}
      {saved.log.length > 0 && <>
        <h3>Forecast against real</h3>
        <table><thead><tr><th scope="col">Month to</th><th scope="col">CreditManager expected</th><th scope="col">Your real score</th></tr></thead>
          <tbody>{saved.log.map((c) => <tr key={c.when}><th scope="row">{shortDate(new Date(c.when))}</th><td>{Math.round(c.expected[0])} to {Math.round(c.expected[1])}</td><td>{c.real}</td></tr>)}</tbody></table>
      </>}
      <h3>What seems to matter for your score</h3>
      <div className="bars">
        {FACTORS.map((name, k) => (
          <div key={name}><span>{name}</span><span className="bar"><i style={{ width: `${(now[k] / max) * 100}%` }} />{saved.log.length > 0 && <em style={{ left: `${(before[k] / max) * 100}%` }} />}</span><b>{percent(now[k])}</b></div>
        ))}
      </div>
      <p className="soft">{saved.log.length ? 'The dark line marks where each one started.' : 'These are starting assumptions, not bureau figures.'}</p>
    </section>
  )
}

function Compare({ store }: { store: Store }) {
  const { plan } = store
  const last = plan!.ctx.profile.months - 1
  const mid = Math.min(1, last)
  const rows = [
    { name: 'CreditManager, fastest route', route: plan!.routes[0].route, main: true },
    ...plan!.rules.map((r) => ({ ...r, main: false })).reverse(),
  ]
  const score = plan!.ctx.profile.score
  const edge = rows[0].route.months[mid].forecast.mean - Math.max(...rows.slice(1).map((r) => r.route.months[mid].forecast.mean))
  const max = Math.max(...rows.map((r) => Math.abs(r.route.months[mid].forecast.mean - score)), 1)
  return (
    <section>
      <h2>Is it better than a simple rule?</h2>
      <p>Same income, bills and fixes. Only how and when spare money is paid changes. Points gained after {mid + 1} months:</p>
      <div className="bars compare">
        {rows.map((r) => {
          const gain = r.route.months[mid].forecast.mean - score
          return <div key={r.name} className={r.main ? 'main' : ''}><span>{r.name}</span><span className="bar"><i style={{ width: `${(Math.max(0, gain) / max) * 100}%` }} /></span><b>{gain >= 0 ? '+' : '−'}{Math.abs(Math.round(gain))}</b><small>{Math.round(r.route.months[last].forecast.mean)} at the end, {rupees(r.route.interest)} interest</small></div>
        })}
      </div>
      <p className="soft">{edge >= 1 ? `For these details the gap to the best simple rule is about ${Math.round(edge)} points.` : 'For these details a simple rule does just as well.'} Across 200 random borrowers it averaged only about 1 point after two months. The big win is doing any of these instead of paying the minimum.</p>
    </section>
  )
}

function Method() {
  return (
    <section>
      <h2>How it works</h2>
      <p><b>Your money comes first.</b> For each day, CreditManager finds the most you can spend without dropping below your cushion on any later day.</p>
      <p><b>Every sensible split is considered.</b> It weighs ways to divide that money over your cards and drops those that another beats on cost, score and interest.</p>
      <p><b>Months are searched together.</b> A cheap choice now can cost you later, so it compares whole paths to your deadline, not single months.</p>
      <p><b>Dates are chosen for you.</b> Since July 2026 lenders report your balance as of the 9th, 16th, 23rd and month end. Each payment goes on the first safe day, and CreditManager allows two days for it to post.</p>
      <p><b>Limits.</b> These are estimates, not a CIBIL, Experian, Equifax or CRIF score. The formulas start from public guidance and one set of real borrowers, and CreditManager has not been tested on people over time. CreditManager earns nothing from lenders and never suggests settling a debt for less.</p>
      <p className="soft">Rules: <a href="https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13180&Mode=0">RBI reporting dates</a>, <a href="https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554">₹100 a day for late corrections</a>, <a href="https://www.cibil.com/freecibilscore">free yearly report</a>.</p>
    </section>
  )
}

function Letter({ step, store, onClose }: { step: Step; store: Store; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [copied, setCopied] = useState('')
  const settled = step.kind === 'settled'
  const text = settled ? settledLetter(step) : disputeLetter(step, store.plan!.ctx.profile)
  useEffect(() => { ref.current?.showModal() }, [])
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied('Copied') } catch { setCopied('Could not copy. Select the text instead.') }
  }
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="letter-title">
      <h2 id="letter-title">{settled ? 'Before you pay' : 'Dispute letter'}</h2>
      {settled && <><p>Paying first and asking later can leave the word “Settled” on your report. Pay only when the first two are true.</p><ul className="checks">{BEFORE_PAYING.map((x) => <li key={x}><label className="mine"><input type="checkbox" />{x}</label></li>)}</ul></>}
      <p className="soft">Fill in the blanks, then send it to the {settled ? 'lender' : 'bureau and the lender'}.</p>
      <pre tabIndex={0}>{text}</pre>
      <div className="row"><button type="button" onClick={copy}>Copy letter</button><button type="button" className="text" onClick={() => save('creditmanager-letter.pdf', letterPdf('Letter', text), 'application/pdf')}>Download as PDF</button><span role="status">{copied}</span><button type="button" className="text" onClick={() => ref.current?.close()}>Close</button></div>
    </dialog>
  )
}
