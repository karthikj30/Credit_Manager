import { useState, type CSSProperties } from 'react'
import { ladder, type Loan } from '../engine/banks'
import type { Forecast, Formulas } from '../engine/formulas'
import { applyWhen, type Choice } from '../engine/when'
import { Num } from './Details'
import { percent, rupees, shortDate } from './format'

export interface Later { date: Date; wait: number; forecast: Forecast }
const lakh = (v: number) => (Math.abs(v) >= 100_000 ? `₹${(v / 100_000).toFixed(1)} lakh` : rupees(v))

/** Puts the score forecast and the banks' tables together: is it cheaper to borrow today, or later? */
export function When({ score, later, formulas, loan, rent, what }: { score: number; later: Later[] | null; formulas: Formulas; loan: Loan; rent: number; what: string }) {
  const [waiting, setWaiting] = useState(rent)
  const [moving, setMoving] = useState(20_000)
  if (!later) return (
    <section><h2>Apply now, or wait?</h2><p>This needs a forecast of your score. Make a payment plan first, then come back.</p></section>
  )
  const safe = (x: number) => (Number.isFinite(x) ? x : 0)
  const all = applyWhen(score, later, formulas, ladder(loan), { amount: loan.amount, months: loan.months, waiting: safe(waiting), moving: safe(moving) })
  const best = all[0], now = all.find((c) => c.kind === 'now')
  const day = (c: Choice) => shortDate(later.find((l) => l.wait === c.at)?.date ?? new Date())
  const at = (kind: Choice['kind'], wait: number) => all.find((c) => c.kind === kind && c.at === wait)
  const top = Math.max(1, ...all.map((c) => Math.abs(c.gain)))
  const bar = (c: Choice | undefined, i: number, tone: string) => c && <i className={`${tone}${c.gain < 0 ? ' down' : ''}${c === best ? ' best' : ''}`} style={{ '--h': Math.abs(c.gain) / top, '--i': i } as CSSProperties} />
  return (
    <section className="when">
      <h2>Apply now, or wait?</h2>
      {!now || !best ? <p>No bank here publishes a rate for {score}, so there is nothing to compare yet. Raise your score first.</p> : <>
        <p className="big-line">{best.kind === 'now' ? <><b>Apply now.</b> Waiting would not make this {what} cheaper.</>
          : best.kind === 'wait' ? <><b>Wait until {day(best)}.</b> By then your score should earn a lower rate.</>
          : <><b>Borrow now, then move to a lower rate around {day(best)}.</b> Waiting costs you more than the higher rate does.</>}</p>
        {best.kind !== 'now' && <p>Expected to cost {lakh(best.gain)} less over the whole loan than applying today and staying. The EMI goes from {rupees(now.emi)} to about {rupees(best.then)}. It comes out cheaper in {best.sure > 0.999 ? 'all' : `${percent(best.sure)} of`} {formulas.size} score formulas we tried.</p>}
        <div className="fields four">
          <Num id="when-wait" label="Waiting costs you a month (rent)" unit="₹" step={1_000} value={waiting} onChange={setWaiting} />
          <Num id="when-move" label="Moving the loan costs" unit="₹" step={1_000} value={moving} onChange={setMoving} />
        </div>
        <div className="when-chart" role="img" aria-label={later.map((l) => `${shortDate(l.date)}: waiting ${lakh(at('wait', l.wait)?.gain ?? 0)}, moving ${lakh(at('move', l.wait)?.gain ?? 0)}`).join('; ')}>
          {later.map((l, i) => <div key={l.wait}><span className="pair">{bar(at('wait', l.wait), i, 'one')}{bar(at('move', l.wait), i, 'two')}</span><small>{shortDate(l.date)}</small></div>)}
        </div>
        <p className="key"><span><i className="k-box one" />Wait, then apply</span><span><i className="k-box two" />Apply now, move the loan then</span></p>
        <details className="table"><summary>See the numbers</summary><div className="scroll"><table><thead><tr><th scope="col">Date</th><th scope="col">Saves if you wait</th><th scope="col">Saves if you move</th><th scope="col">EMI after</th></tr></thead>
          <tbody>{later.map((l) => { const a = at('wait', l.wait), b = at('move', l.wait); return <tr key={l.wait}><th scope="row">{shortDate(l.date)}</th><td>{a ? rupees(a.gain).replace('₹-', '−₹') : '–'}</td><td>{b ? rupees(b.gain).replace('₹-', '−₹') : '–'}</td><td>{a ? rupees(a.then) : '–'}</td></tr> })}</tbody></table></div></details>
        <p className="soft">Uses the published rates on this page and assumes they stay the same and you follow your plan. Rates can move, and a bank can say no. It leaves out house prices, tax and other fees.</p>
      </>}
    </section>
  )
}
