import { useMemo, useState, type CSSProperties } from 'react'
import { offers, type Loan } from '../engine/banks'
import { FUTURE, futureMap, groupOf, later, peopleLike, toNextGroup, typical, type Credit } from '../engine/future'
import { date, percent, rupees, shortDate } from './format'
import type { Later } from './When'

const HOME: Loan = { kind: 'home', salaried: true, amount: 3_500_000, months: 240 }
const count = (n: number) => n.toLocaleString('en-IN')
const signed = (n: number) => (Math.round(n) ? `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}` : '0')
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const GROUP = ['', 'First group', 'Second group', 'Third group', 'Last group']
const span = (m: number) => (m < 12 ? `${m} month${m === 1 ? '' : 's'}` : `${Math.floor(m / 12)} yr${m % 12 ? ` ${m % 12} mo` : ''}`)

/** The plan's score at a month between two of its dates. After the plan ends it holds still. */
function planAt(score: number, plan: Later[], month: number): number {
  let a = { wait: 0, mean: score }
  for (const p of plan) {
    if (p.wait >= month) return a.mean + ((month - a.wait) / Math.max(0.01, p.wait - a.wait)) * (p.forecast.mean - a.mean)
    a = { wait: p.wait, mean: p.forecast.mean }
  }
  return a.mean
}

/** Drag a date and see the same person then: their file, their score, their bank group and their loan rate. */
export function TimeMachine({ file, score, plan, on }: { file: Credit; score: number; plan: Later[] | null; on: (m: number) => Date }) {
  const [month, setMonth] = useState(6)
  const now = typical(file).mid
  const waited = (m: number) => Math.min(900, score + typical(later(file, m)).mid - now)
  const then = later(file, month)
  const two = [
    { name: 'If you only wait', score: Math.round(waited(month)), look: 'muted' },
    ...(plan ? [{ name: 'With your action plan', score: Math.round(Math.max(waited(month), planAt(score, plan, month))), look: 'main' }] : []),
  ]
  const recent = then.asked.slice(0, 3).reduce((a, b) => a + b, 0), year = then.asked.reduce((a, b) => a + b, 0)
  const rate = (s: number) => offers(s, HOME)[0]
  return (
    <section className="card machine" id="time">
      <div className="row"><h2>Your credit time machine</h2><b className="when-is">{month ? date(on(month)) + (on(month).getFullYear() !== on(0).getFullYear() ? ` ${on(month).getFullYear()}` : '') : 'Today'}</b></div>
      <label className="slider" htmlFor="travel"><span>Move to any month in the next two years <b>{month ? `${span(month)} from now` : 'today'}</b></span>
        <input id="travel" type="range" min={0} max={24} value={month} onChange={(e) => setMonth(+e.target.value)} /></label>
      <div className="then">
        {two.map((t) => { const o = rate(t.score), g = groupOf(t.score); return (
          <div key={t.name} className={t.look}>
            <p>{t.name}</p><b>{t.score}</b>
            <dl><div><dt>Bank’s group</dt><dd>{GROUP[g]}</dd></div><div><dt>Cheapest home loan</dt><dd>{o?.rate ? `${o.rate.toFixed(2)}%` : 'None'}</dd></div><div><dt>EMI on ₹35 lakh</dt><dd>{o?.rate ? rupees(o.emi) : '–'}</dd></div></dl>
          </div>) })}
        <div className="file"><p>Your file on that day</p><dl>
          <div><dt>Applications, last 3 months</dt><dd>{recent}</dd></div><div><dt>Applications, last 12 months</dt><dd>{year}</dd></div><div><dt>Oldest account</dt><dd>{span(then.age)}</dd></div><div><dt>Real people like that</dt><dd>{peopleLike(then) ? count(peopleLike(then)) : 'Under 20'}</dd></div></dl></div>
      </div>
      <Groups score={score} waited={waited(12)} plan={plan?.length ? plan.at(-1)! : null} />
      <p className="soft">{plan ? 'After your plan ends, its score is held still. ' : 'Add your details to see your action plan here too. '}Loan rates are today’s published ones, for a salaried person.</p>
    </section>
  )
}

/** Four groups on one line, with the person on it. */
function Groups({ score, waited, plan }: { score: number; waited: number; plan: Later | null }) {
  const { from, people, topInThird } = FUTURE.groups
  const low = Math.min(630, Math.floor(score / 10) * 10 - 20), high = 800
  const at = (s: number) => `${Math.min(100, Math.max(0, ((s - low) / (high - low)) * 100))}%`
  const edges = [low, ...from, high], all = people.reduce((a, b) => a + b, 0)
  const need = toNextGroup(score), g = groupOf(score)
  const marks = [{ name: 'You', s: score, look: 'you' }, ...(plan ? [{ name: shortDate(plan.date), s: plan.forecast.mean, look: 'goal' }] : [{ name: 'In a year', s: waited, look: 'goal' }])].filter((m, i) => !i || Math.abs(m.s - score) >= 1)
  return (
    <div className="groups">
      <h3>Which group would a bank put you in?</h3>
      <p>{need ? <><b>{need} more point{need === 1 ? '' : 's'}</b> would move you from the {GROUP[g].toLowerCase()} to the {GROUP[g - 1].toLowerCase()}.</> : 'You are already in the first group.'} One Indian bank sorted {count(all)} real borrowers this way, and the cut-offs sit at {from.join(', ').replace(/, (\d+)$/, ' and $1')}.</p>
      <div className="lane" role="img" aria-label={`You are at ${score}, in the ${GROUP[g].toLowerCase()}`}>
        {[4, 3, 2, 1].map((n, i) => <span key={n} className={`g${n}${n === g ? ' here' : ''}`} style={{ left: at(edges[i]), width: `calc(${at(edges[i + 1])} - ${at(edges[i])})` }}><em>{n === 3 ? '3rd' : n === 4 ? 'Last' : n === 2 ? '2nd' : 'First'}</em><small>{percent(people[n - 1] / all)}</small></span>)}
        {marks.map((m) => <i key={m.look} className={m.look} style={{ left: at(m.s) }}><b>{m.name} {Math.round(m.s)}</b></i>)}
      </div>
      <p className="soft">A score is not everything: {percent(topInThird)} of people at {from[2]} or more were still put in the third group. Other banks draw their own lines.</p>
    </div>
  )
}

const WAITS = [1, 2, 3, 6, 12, 24], ASKS = [0, 1, 2, 3, 4]
/** Blue for gains, red for losses, and a neutral middle. Strong shades carry white text. */
const tint = (d: number) => { const k = Math.min(1, Math.abs(d) / 24); return Math.abs(d) < 0.5 ? 0 : Math.round(k > 0.55 ? 78 + (k - 0.55) * 48 : 10 + k * 52) }

/** Every future on one grid: apply this often now, then wait this long. */
export function FutureMap({ file, on }: { file: Credit; on: (m: number) => Date }) {
  const rows = useMemo(() => futureMap(file, WAITS, ASKS), [file])
  const [pick, setPick] = useState<[number, number]>([1, 3])
  const c = rows[pick[0]][pick[1]]
  /** The first wait after which it hardly matters how often you applied. */
  const same = WAITS.findIndex((_, j) => { const v = rows.map((r) => r[j].change); return Math.max(...v) - Math.min(...v) < 1 })
  return (
    <section className="card">
      <h2>A map of your futures</h2>
      <p>Pick how many times you apply for credit now, then how long you leave it alone. Each box says how many points real people with that file sit above or below where you are today.{same > 0 && <> <b>After {span(WAITS[same])}, the rows match:</b> waiting matters more than how often you applied.</>}</p>
      <div className="scroll"><table className="heat map"><thead><tr><td />{WAITS.map((m) => <th key={m} scope="col">{m < 12 ? `${m} mo` : `${m / 12} yr`}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><th scope="row">{i ? `Apply ${times(i)}` : 'Apply for nothing'}</th>{r.map((x, j) => <td key={j}><button type="button" aria-pressed={pick[0] === i && pick[1] === j} aria-label={`${i ? `Apply ${times(i)}` : 'Apply for nothing'}, wait ${span(WAITS[j])}: ${signed(x.change)} points`} data-strong={tint(x.change) > 74 || undefined} className={`${x.change < 0 ? 'less' : 'more'}${x.people ? '' : ' few'}`} style={{ '--full': `${tint(x.change)}%`, '--i': i + j } as CSSProperties} onClick={() => setPick([i, j])}>{signed(x.change)}</button></td>)}</tr>)}</tbody></table></div>
      <p className="read-out" role="status"><b>{c.asks ? `Apply ${times(c.asks)} now` : 'Apply for nothing'}, then wait until {date(on(c.months))}:</b> people with that file typically score {Math.round(c.mid)}, {Math.round(c.change) ? `${Math.abs(Math.round(c.change))} ${c.change > 0 ? 'above' : 'below'} today` : 'the same as today'}. {c.people ? `${count(c.people)} real people were in that group.` : 'Fewer than 20 real people were in that group, so trust it less.'}</p>
      <p className="soft">A dashed box has fewer than 20 real people behind it.</p>
    </section>
  )
}

/** How long an application shows, straight from the data and not from the model. */
export function Fade() {
  const { gap, people } = FUTURE.fade, max = Math.max(...gap.flat())
  return (
    <section className="card">
      <h2>How fast an application fades</h2>
      <p>Applying once goes with about <b>{Math.round(gap[0][0])} points</b> less in the first 3 months, {Math.round(gap[1][0])} after that, and {gap[2][0] < 1 ? 'less than 1' : Math.round(gap[2][0])} once 6 months have passed.</p>
      <div className="fade-bars" role="img" aria-label={['In the last 3 months', '4 to 6 months ago', '7 to 12 months ago'].map((w, i) => `${w}: ${gap[i].map((g, k) => `applied ${times(k + 1)}, ${g} points`).join('; ')}`).join('. ')}>
        {gap.map((g, i) => <div key={i}><div>{g.map((v, k) => <span key={k} title={`${count(people[i][k])} people`}><b>{Math.round(v)}</b><i className={`n${k + 1}`} style={{ height: `${Math.max(1.5, (Math.max(0, v) / max) * 180)}px`, '--i': i * 3 + k } as CSSProperties} /></span>)}</div><p>{['Last 3 months', '4 to 6 months ago', '7 to 12 months ago'][i]}</p></div>)}
      </div>
      <p className="key"><span><i className="k-box n1" />Applied once</span><span><i className="k-box n2" />Twice</span><span><i className="k-box n3" />3 times</span></p>
      <p className="soft">Points below people of the same credit age who applied for nothing that year. {count(people.flat().reduce((a, b) => a + b, 0))} applicants. An application stays on your report, where a lender can still see it.</p>
    </section>
  )
}
