import { useMemo, useState } from 'react'
import { addMonths } from '../engine/dates'
import { FUTURE, habits, later, peopleLike, planApplications, toCredit, typical, type Credit, type Schedule } from '../engine/future'
import type { Profile } from '../engine/types'
import { FutureChart } from './Charts'
import { Chip } from './CreditCard'
import { Num } from './Details'
import { date, shortDate } from './format'
import { Fade, FutureMap, TimeMachine } from './TimeMachine'
import type { Later } from './When'

const count = (n: number) => n.toLocaleString('en-IN')
const list = (x: string[]) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} and ${x.at(-1)}`)
/** A typed-in count is placed in the most recent month of its window, the careful choice. */
const WINDOWS = [[0, 3], [3, 6], [6, 12]] as const

export function FuturePage({ profile, from, plan: road }: { profile: Profile; from: string; plan: Later[] | null }) {
  const [file, setFile] = useState<Credit>(() => toCredit(profile))
  const [score, setScore] = useState(profile.score)
  const [things, setThings] = useState(2)
  const [loan, setLoan] = useState(9)
  const today = useMemo(() => new Date(), [])
  const on = (m: number) => addMonths(today, m)

  const plan = useMemo(() => planApplications(file, things, loan), [file, things, loan])
  const usual = useMemo(() => habits(file, things, loan), [file, things, loan])
  const now = typical(file)
  const group = peopleLike(file)
  const gain = (m: number) => typical(later(file, m)).mid - now.mid
  const year = gain(12)
  const soon = Array.from({ length: 12 }, (_, i) => i + 1).find((m) => gain(m) >= year * 0.7) ?? 12
  const recent = file.asked.slice(0, 3).reduce((a, b) => a + b, 0)
  const cost = typical(later(file, 1)).mid - typical(later(file, 1, [0])).mid
  const setWindow = (i: number, n: number) => {
    const [a, b] = WINDOWS[i]
    setFile({ ...file, asked: file.asked.map((x, m) => (m < a || m >= b ? x : m === a ? Math.min(20, Math.max(0, Math.floor(n) || 0)) : 0)) })
  }

  return (
    <main className="ahead">
      <section className="hero">
        <div className="wrap"><div className="deep">
          <div className="answer">
            <h1>{year < 3 ? 'Waiting alone will not move your score much' : `Apply for nothing new, and you could gain about ${Math.round(gain(soon))} points by ${date(on(soon))}`}</h1>
            <p>{recent > 0
              ? `You applied for credit ${recent === 1 ? 'once' : `${recent} times`} in the last 3 months. As that gets older, your file starts to look like that of people who score higher.`
              : `One more application now would go with a score about ${Math.round(cost)} points lower next month.`}</p>
            <p className="soft">{from}</p>
          </div>
          <div className="like face midnight">
            <Chip />
            <h2>People with a file like yours</h2>
            <p className="big">{Math.round(now.mid)}</p>
            <p>is their typical score. 8 in 10 are between {Math.round(now.low)} and {Math.round(now.high)}. {group ? `${count(group)} real people were in this group.` : 'Fewer than 20 real people were in this group, so be careful with it.'}</p>
            {score < now.low && <p className="note">You are at {score}, lower than most of them. Something not counted here is holding you back, such as full cards, a settled loan or a mistake on your report.</p>}
            {score > now.high && <p className="note">You are at {score}, higher than most of them.</p>}
          </div>
        </div></div>
      </section>
      <div className="wrap dash">
        <TimeMachine file={file} score={score} plan={score === profile.score ? road : null} on={on} />
        <div className="pair-row"><FutureMap file={file} on={on} /><Fade /></div>
      </div>
      <div className="wrap columns">
        <div>
          <section>
            <h2>The months ahead</h2>
            <FutureChart file={file} plan={plan} rush={things ? usual[0].schedule : null} months={Math.max(12, loan)} score={score} on={on} />
          </section>
          <section>
            <h2>When to apply</h2>
            <p>Say what you want before your main loan, such as a card or a phone on EMI. CreditManager finds the dates that protect the main loan and still let you ask for the rest from a strong position.</p>
            <div className="fields wants">
              <label className="slider" htmlFor="things"><span>Smaller things to apply for <b>{things}</b></span><input id="things" type="range" min={0} max={4} value={things} onChange={(e) => setThings(+e.target.value)} /></label>
              <label className="slider" htmlFor="loan"><span>Main loan <b>{date(on(loan))}</b></span><input id="loan" type="range" min={4} max={24} value={loan} onChange={(e) => setLoan(+e.target.value)} /></label>
            </div>
            <ol className="steps">
              {plan.at.map((m, i) => <Apply key={m} when={on(m)} title={`Apply for ${plan.at.length === 1 ? 'your smaller thing' : `smaller thing ${i + 1}`}`} score={plan.scores[i]} />)}
              <Apply when={on(loan)} title="Apply for your main loan" score={plan.main} />
            </ol>
            {plan.at.length > 0 && <Table rows={[{ name: 'CreditManager', schedule: plan }, ...usual]} on={on} loan={loan} />}
          </section>
          <Why />
        </div>
        <form className="details" onSubmit={(e) => e.preventDefault()}>
          <h2>Your file</h2>
          <p className="soft">These details stay in this browser.</p>
          <h3>Times you applied for credit</h3>
          <div className="fields">
            {WINDOWS.map(([a, b], i) => <Num key={a} id={`asked-${i}`} label={i ? `${a + 1} to ${b} months ago` : 'Last 3 months'} value={file.asked.slice(a, b).reduce((x, y) => x + y, 0)} onChange={(n) => setWindow(i, n)} max={20} />)}
            <Num id="file-age" label="Months since your first loan or card" value={file.age} onChange={(n) => setFile({ ...file, age: Math.min(720, Math.max(0, n || 0)) })} max={720} />
            <Num id="file-score" label="Your score" value={score} onChange={(n) => setScore(n || 0)} max={900} />
          </div>
          <label className="mine"><input type="checkbox" checked={file.late} onChange={(e) => setFile({ ...file, late: e.target.checked })} />Late on a payment in the last 3 years</label>
        </form>
      </div>
    </main>
  )
}

const Apply = ({ when, title, score }: { when: Date; title: string; score: number }) => (
  <li>
    <time dateTime={`${when.getFullYear()}-${when.getMonth() + 1}-${when.getDate()}`}><b>{when.getDate()}</b>{when.toLocaleDateString('en-IN', { month: 'short' })}<br />{when.getFullYear()}</time>
    <div><h3>{title}</h3><p>People with your file by then typically score {Math.round(score)}.</p></div>
  </li>
)

function Table({ rows, on, loan }: { loan: number; rows: { name: string; schedule: Schedule }[]; on: (m: number) => Date }) {
  return (
    <>
      <h3>Compared with what people usually do</h3>
      <div className="scroll"><table><thead><tr><th>Plan</th><th>Apply on</th><th>Weakest smaller one</th><th>Main loan</th></tr></thead>
        <tbody>{rows.map(({ name, schedule: s }, i) => <tr key={name} className={i ? '' : 'ours'}><td>{name}</td><td>{list(s.at.map((m) => `${shortDate(on(m))}${loan > 12 ? ` ${on(m).getFullYear()}` : ''}`))}</td><td>{Math.round(Math.min(...s.scores))}</td><td>{Math.round(s.main)}</td></tr>)}</tbody></table></div>
      <p className="soft">Typical scores at the time of applying.</p>
    </>
  )
}

function Why() {
  const f = FUTURE
  return (
    <section>
      <h2>Why this is different</h2>
      <p><b>No guessed formula.</b> CreditManager ages your file month by month, then reads what real people with that file score. It learned from {count(f.people)} Indian borrowers.</p>
      <p><b>No impossible advice.</b> The usual research method says “be like the closest person who scores more”. When we tried it, {Math.round(f.impossible * 100)}% of that advice could not happen within a year, because nobody can make an account older or erase a late payment. Here, only time that really passes counts.</p>
      <p><b>A range that was checked.</b> On {count(f.tested)} people it had never seen, the 8-in-10 range held {(f.inside * 100).toFixed(1)}% of real scores. Its best guess misses by {f.typicalMiss} points on average, against {f.missGuessing} for giving everyone the same number.</p>
      <p><b>A trap we avoid.</b> In this data, people last late 2 to 3 years ago score {f.lateMonthsAgo['24to36']}, below the {f.lateMonthsAgo.upTo3} of people late in the last 3 months. That shows who is left in the data, not that a recent late payment helps, so we never promise points for an old late payment fading.</p>
      <p><b>Limits.</b> The data shows many people at one moment, not the same people over time. So this says what usually goes with a file like yours, not what will surely happen. It cannot see card use, income or settled loans, and lenders decide on more than a score. The source of the data could not be checked.</p>
      <p className="soft">Research behind it: <a href="https://arxiv.org/abs/1909.09369">advice through real people</a>, <a href="https://arxiv.org/abs/2410.08007">why time breaks advice</a>, <a href="https://arxiv.org/abs/1905.03222">ranges you can check</a>. <a href="https://www.kaggle.com/datasets/saurabhbadole/leading-indian-bank-and-cibil-real-world-dataset">Data</a>.</p>
    </section>
  )
}
