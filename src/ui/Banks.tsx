import { useMemo, useState, type CSSProperties } from 'react'
import { BANKS, CHECKED, enough, isOld, ladder, offers, rateAt, VAGUE, type Kind, type Loan, type Offer } from '../engine/banks'
import { emi } from '../engine/whatif'
import { useCursor, useWidth } from './Charts'
import { Chip, type Tone } from './CreditCard'
import { Num } from './Details'
import { date, rupees, shortDate } from './format'

const KINDS: { id: Kind; name: string; amount: number; years: number }[] = [
  { id: 'home', name: 'Home loan', amount: 3_500_000, years: 20 }, { id: 'car', name: 'Car loan', amount: 800_000, years: 5 }, { id: 'personal', name: 'Personal loan', amount: 300_000, years: 3 },
]
const TONE: Record<string, Tone> = { union: 'royal', pnb: 'gold', uco: 'ice', icici: 'midnight' }
const pc = (r: number) => `${r.toFixed(2)}%`
const LOW = 500, TOP = 900

export function BanksPage({ score: known, from, seen, when, aim }: { score: number; from: string; seen: { bureau: string; score: number }[]; when: (score: number) => Date | null; aim: (score: number) => void }) {
  const [score, setScore] = useState(Math.min(TOP, Math.max(300, known || 700)))
  const [kind, setKind] = useState<Kind>('home')
  const [amount, setAmount] = useState(KINDS[0].amount)
  const [years, setYears] = useState(KINDS[0].years)
  const [salaried, setSalaried] = useState(true)
  const ok = amount > 0 && years > 0 && years <= 40
  const loan: Loan = useMemo(() => ({ kind, salaried, amount: ok ? amount : 1, months: ok ? Math.max(1, Math.round(years * 12)) : 1 }), [kind, salaried, amount, years, ok])
  const list = offers(score, loan)
  const rungs = ladder(loan)
  const best = list[0].rate === null ? null : list[0]
  const priced = list.filter((o) => o.rate !== null)
  const goal = enough(rungs)
  const what = KINDS.find((k) => k.id === kind)!.name.toLowerCase()
  const pay = (rate: number) => emi(loan.amount, loan.months, rate)
  const here = rungs.findLast((r) => r.from <= score)
  const next = rungs.filter((r) => r.from > score)
  const toGoal = goal.from > score ? goal : null
  const near = next[0] && next[0].from - score <= 30 ? next[0] : null
  const spread = priced.length > 1 ? priced.at(-1)!.emi - priced[0].emi : 0
  const today = new Date()
  const old = isOld(today) || BANKS.some((b) => isOld(today, b.rates[kind]?.until))
  const pick = (k: (typeof KINDS)[number]) => { setKind(k.id); setAmount(k.amount); setYears(k.years) }

  return (
    <main className="banks">
      <section className="hero">
        <div className="wrap"><div className="deep">
          <div className="answer">
            <h1>{best ? `At ${score}, the cheapest published ${what} is ${pc(best.rate!)}` : `No bank here publishes a ${what} rate for ${score}`}</h1>
            <p>{!ok ? 'Fill in the loan to see what it costs a month.' : best
              ? <>{best.bank.name}, about {rupees(best.emi)} a month.{spread >= 1 && ` The same score costs ${rupees(spread)} a month more at the dearest one.`}{near && ` Only ${near.from - score} more ${near.from - score === 1 ? 'point' : 'points'} could save ${rupees(best.emi - pay(near.rate))} a month.`}{toGoal && toGoal !== near && ` Reaching ${toGoal.from} could save ${rupees(best.emi - pay(toGoal.rate))}.`}</>
              : `The first published rate starts at ${rungs[0].from}.`}</p>
            <label className="slider score-slider" htmlFor="bank-score"><span>Slide your score <b>{score}</b></span><input id="bank-score" type="range" min={Math.min(LOW, score)} max={TOP} value={score} onChange={(e) => setScore(+e.target.value)} /></label>
            <p className="soft">{score === known ? from : <button type="button" className="text" onClick={() => setScore(known)}>Back to {known}</button>}</p>
          </div>
          <Deck list={list} ok={ok} />
        </div></div>
      </section>
      <div className="wrap columns">
        <div>
          {old && <p className="warn">Some of these rates may have changed. They were copied on {date(new Date(`${CHECKED}T00:00`))}, so check the bank’s page first.</p>}
          <section>
            <h2>What a better score is worth</h2>
            <RateChart loan={loan} score={score} />
          </section>
          <section>
            <h2>Where to aim</h2>
            <p>{score >= goal.from ? `You are past ${goal.from}, where nearly all of the saving is done. Chasing a higher score would change little here.` : `Aim for ${goal.from}. It earns at least nine tenths of all a better score can save on this loan. Going higher adds little.`}</p>
            {next.length > 0 && ok && <div className="scroll"><table className="aims"><thead><tr><th scope="col">Score</th><th scope="col" className="who">Cheapest</th><th scope="col">Rate</th><th scope="col">{here ? 'Saves a month' : 'EMI'}</th><th scope="col">Likely by</th><th /></tr></thead>
              <tbody>{next.map((r) => { const d = when(r.from); return <tr key={r.from} className={r === goal ? 'ours' : ''}><th scope="row">{r.from}</th><td className="who">{r.bank.name}</td><td>{pc(r.rate)}</td><td>{here ? rupees(pay(here.rate) - pay(r.rate)) : rupees(pay(r.rate))}</td><td>{d ? shortDate(d) : '–'}</td><td><button type="button" className="text" onClick={() => aim(r.from)}>Aim for this</button></td></tr> })}</tbody></table></div>}
            {next.some((r) => when(r.from)) && <p className="soft">“Likely by” comes from your payment plan.</p>}
          </section>
          <section>
            <h2>Every published rate</h2>
            <p>Your group is marked at each bank. The cut-offs differ, so one score can be good at one bank and average at the next.</p>
            <ul className="bank-list">{list.map((o) => <Bands key={o.bank.id} o={o} loan={loan} score={score} />)}</ul>
          </section>
          <section>
            <h2>Banks that do not say</h2>
            <p>These publish a range for home loans, not one rate for one score. Ask them for yours in writing.</p>
            <ul className="vague">{VAGUE.map((v) => <li key={v.name}><b>{v.name}</b><span>{v.says}</span><a href={v.url}>Bank’s page</a></li>)}</ul>
          </section>
          <section>
            <h2>Why your score changes from bank to bank</h2>
            {seen.length > 1 && <div className="seen">{seen.map((s) => <p key={s.bureau}><b>{s.score}</b>{s.bureau}</p>)}</div>}
            <p><b>Four bureaus, four scores.</b> CIBIL, Experian, Equifax and CRIF High Mark each use their own formula and may hold different records. {seen.length > 1 ? 'Your own reports above show it.' : 'Open two reports in “Fix my report” to see the gap in yours.'}</p>
            <p><b>The bank picks the bureau.</b> Ask which one it will check, then look at that report first.</p>
            <p><b>Each bank draws its own lines.</b> For a home loan, 690 sits in a 680 to 699 group at Union Bank and in a 600 to 699 group at Punjab National Bank.</p>
            <p><b>The score is not everything.</b> Income, job, other EMIs and the property count too.</p>
          </section>
        </div>
        <form className="details" onSubmit={(e) => e.preventDefault()}>
          <h2>Your loan</h2>
          <div className="kinds" role="radiogroup" aria-label="Kind of loan">{KINDS.map((k) => <button type="button" role="radio" key={k.id} aria-checked={kind === k.id} onClick={() => pick(k)}>{k.name}</button>)}</div>
          <div className="fields">
            <Num id="bank-amount" label="Amount" unit="₹" step={10_000} value={amount} onChange={setAmount} />
            <Num id="bank-years" label="Years" value={years} onChange={setYears} max={40} />
          </div>
          <label className="mine"><input type="checkbox" checked={salaried} onChange={(e) => setSalaried(e.target.checked)} />I get a monthly salary</label>
          <p className="soft">Rates copied from each bank’s own page on {date(new Date(`${CHECKED}T00:00`))}. They are not offers. CreditManager is not paid by any bank.</p>
        </form>
      </div>
    </main>
  )
}

/** One credit card per bank, cheapest on top. They change places as the score slides. */
function Deck({ list, ok }: { list: Offer[]; ok: boolean }) {
  return (
    <div className="bank-deck" style={{ '--n': list.length } as CSSProperties} role="img" aria-label={`Banks from cheapest: ${list.map((o) => `${o.bank.name} ${o.rate === null ? 'no published rate' : pc(o.rate)}`).join(', ')}`}>
      {BANKS.filter((b) => list.some((o) => o.bank === b)).map((b) => {
        const rank = list.findIndex((o) => o.bank === b), o = list[rank]
        return (
          <div key={b.id} className={`face ${TONE[b.id]}${o.rate === null ? ' off' : ''}`} style={{ '--rank': rank, zIndex: rank } as CSSProperties}>
            <div className="face-top"><b>{b.name}</b><strong>{o.rate === null ? '' : pc(o.rate)}</strong></div>
            <div className="face-top"><span>{o.rate === null ? 'No rate at this score' : o.rate === list[0].rate ? 'Cheapest' : ' '}</span><span>{o.rate !== null && ok && `${rupees(o.emi)} a month`}</span></div>
            <Chip />
          </div>
        )
      })}
    </div>
  )
}

function Bands({ o, loan, score }: { o: Offer; loan: Loan; score: number }) {
  const r = o.bank.rates[loan.kind]!
  const rows = r.bands.filter((b) => (b.over ?? 0) < loan.amount).map((b) => ({ min: b.min, rate: b[loan.salaried ? 'salaried' : 'other'] }))
  const at = rows.findLastIndex((b) => b.min <= score)
  const none = r.none?.[loan.salaried ? 0 : 1]
  return (
    <li>
      <div className="row"><h3>{o.bank.name}</h3><a href={o.bank.url}>Bank’s page</a></div>
      <ol>{rows.map((b, i) => <li key={b.min} className={i === at ? 'here' : ''} aria-current={i === at || undefined}><span>{b.min === 300 ? `Below ${rows[1].min}` : i === rows.length - 1 ? `${b.min}+` : `${b.min}–${rows[i + 1].min - 1}`}</span><b>{Number.isNaN(b.rate) ? 'Not given' : pc(b.rate)}</b></li>)}
        {none !== undefined && <li className="none"><span>No history yet</span><b>{pc(none)}</b></li>}</ol>
      <p className="soft">{o.bank.from && `From ${date(new Date(`${o.bank.from}T00:00`))}. `}{r.until && `Until ${date(new Date(`${r.until}T00:00`))}. `}{r.note}</p>
    </li>
  )
}

const STEP = 5, FROM = 600
/** The cheapest published rate at each score, over a faint line for every bank. */
function RateChart({ loan, score }: { loan: Loan; score: number }) {
  const [ref, w] = useWidth()
  const banks = BANKS.filter((b) => b.rates[loan.kind])
  const scores = Array.from({ length: (TOP - FROM) / STEP + 1 }, (_, i) => FROM + i * STEP)
  const lines = banks.map((b) => scores.map((s) => rateAt(b, s, loan)))
  const cheap = scores.map((_, i) => Math.min(...lines.map((l) => l[i] ?? Infinity)))
  const rungs = ladder(loan)
  const all = lines.flat().filter((r) => r !== null)
  const lo = Math.floor(Math.min(...all) * 2 - 0.2) / 2, hi = Math.ceil(Math.max(...all) * 2) / 2
  const top = 12, h = w < 560 ? 220 : 270, left = 46, right = 10
  const x = (s: number) => left + ((s - FROM) / (TOP - FROM)) * (w - left - right)
  const y = (r: number) => top + h - ((r - lo) / (hi - lo)) * h
  const steps = (v: (number | null)[]) => {
    let d = '', on = false
    v.forEach((r, i) => { if (r === null || !Number.isFinite(r)) { on = false; return } d += on ? `H${x(scores[i]).toFixed(1)}V${y(r).toFixed(1)}` : `M${x(scores[i]).toFixed(1)} ${y(r).toFixed(1)}`; on = true })
    return d
  }
  const { at, handlers } = useCursor(scores.length, (i) => x(scores[i]))
  const grid = Array.from({ length: Math.floor((hi - lo) / (hi - lo > 3 ? 1 : 0.5)) + 1 }, (_, i) => lo + i * (hi - lo > 3 ? 1 : 0.5))
  const mine = Math.max(...rungs.map((r) => (r.from <= score ? r.from : 0)))
  const rate = rungs.find((r) => r.from === mine)?.rate
  const spot = Math.max(FROM, score)
  const rows = at === null ? [] : offers(scores[at], loan)
  return (
    <div className="month-chart" ref={ref}>
      {w > 0 && (
        <svg width={w} height={top + h + 26} role="img" aria-label={`Cheapest published rate by score: ${rungs.map((r) => `${pc(r.rate)} from ${r.from}`).join(', ')}. Use arrow keys to read each score.`} {...handlers}>
          {grid.map((g) => <g key={g}><line x1={left} x2={w - right} y1={y(g)} y2={y(g)} className="grid" /><text x={left - 8} y={y(g) + 4} textAnchor="end" className="tick">{g}%</text></g>)}
          {[600, 650, 700, 750, 800, 850, 900].filter((s) => w > 420 || s % 100 === 0).map((s) => <text key={s} x={x(s)} y={top + h + 19} textAnchor={s === TOP ? 'end' : 'middle'} className="tick">{s}</text>)}
          {lines.map((l, i) => <path key={banks[i].id} d={steps(l)} className="line-faint" />)}
          <path d={steps(cheap)} className="line-main" />
          {rungs.map((r, i) => { const a = Math.max(FROM, r.from), b = rungs[i + 1]?.from ?? TOP; return x(b) - x(a) > 52 && r.from !== mine && <text key={r.from} x={(x(a) + x(b)) / 2} y={y(r.rate) + 20} textAnchor="middle" className="label">{pc(r.rate)}</text> })}
          {rate !== undefined && <><line x1={x(spot)} x2={x(spot)} y1={top} y2={top + h} className="target" /><text x={x(spot) + 11} y={y(rate) - 10} className="label" fontWeight={700}>{pc(rate)}</text><circle cx={x(spot)} cy={y(rate)} r={6.5} className="dot pay" /></>}
          {at !== null && <line x1={x(scores[at])} x2={x(scores[at])} y1={top} y2={top + h} className="cursor" />}
        </svg>
      )}
      {at !== null && <div className="tip" style={{ left: Math.min(Math.max(x(scores[at]), 118), w - 118), top: -8 }}><b>At {scores[at]}</b>{rows.map((o) => <span key={o.bank.id}>{o.rate === null ? 'Not given' : pc(o.rate)} {o.bank.name}</span>)}</div>}
      <p className="key"><span><i className="k-line" />Cheapest bank</span><span><i className="k-line faint" />Each bank</span><span><i className="k-dot" />Your score</span></p>
    </div>
  )
}
