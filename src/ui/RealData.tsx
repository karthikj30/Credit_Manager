import real from '../engine/real.json'
import type { Profile } from '../engine/types'

/** Reads a curve between its measured points. */
export function readCurve(c: { at: number[]; points: number[] }, x: number): number {
  const i = c.at.findIndex((a) => a >= x)
  if (i === 0) return c.points[0]
  if (i < 0) return c.points[c.points.length - 1]
  const part = (x - c.at[i - 1]) / (c.at[i] - c.at[i - 1])
  return c.points[i - 1] + part * (c.points[i] - c.points[i - 1])
}
const { curves, people, typicalMiss, missGuessingAverage } = real.everyone

export function RealData({ p }: { p: Profile }) {
  const recent = p.inquiries.filter((m) => m < 3).length
  const lost = -readCurve(curves.applications, recent)
  const next = -(readCurve(curves.applications, recent + 1) - readCurve(curves.applications, recent))
  const age = Math.max(3, p.oldestMonths)
  const wait = readCurve(curves.age, age + 12) - readCurve(curves.age, age)
  const rows = [
    { name: recent ? `Your ${recent} recent ${recent === 1 ? 'application' : 'applications'}` : 'One new application', value: recent ? lost : next, sign: '−', note: recent ? `Same people with none in 3 months score this much higher. One more would go with about ${Math.round(next)} less.` : 'You have none in the last 3 months. One goes with a score this much lower.' },
    { name: p.lateCount ? 'Any late payment on record' : 'Never having been late', value: curves.sinceLate.none, sign: p.lateCount ? '−' : '+', note: 'People never late compared with people late at least once.' },
    { name: 'Another year of history', value: wait, sign: '+', note: 'Keeping your oldest account open 12 months longer.' },
  ]
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <section>
      <h2>What real borrowers show</h2>
      <p>From {people.toLocaleString('en-IN')} real Indian borrowers and their scores. Points that go with each fact, when the others are the same:</p>
      <div className="bars compare">{rows.map((r) => <div key={r.name}><span>{r.name}</span><span className="bar"><i style={{ width: `${(r.value / max) * 100}%` }} /></span><b>{Math.round(r.value) ? `${r.sign}${Math.round(r.value)}` : '0'}</b><small>{r.note}</small></div>)}</div>
      <p className="soft">With five facts this model misses a real score by {typicalMiss} points on average, against {missGuessingAverage} for guessing the average. It compares different people at one moment, so it shows what goes together, not what an action will do. In this data card use barely mattered, which disagrees with what CIBIL and lenders say. <a href="https://www.kaggle.com/datasets/saurabhbadole/leading-indian-bank-and-cibil-real-world-dataset">Data</a></p>
    </section>
  )
}
