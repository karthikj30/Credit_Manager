import { useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { minimumDue } from '../engine/cashflow'
import type { Card } from '../engine/types'
import { percent, rupees, shortDate } from './format'

export type Tone = 'midnight' | 'ice' | 'royal' | 'gold' | 'violet' | 'slate' | 'sky'
const TONES: Tone[] = ['midnight', 'royal', 'ice', 'gold']
export const BUREAU_TONE: Record<string, Tone> = { CIBIL: 'midnight', Experian: 'ice', Equifax: 'royal' }

/** Leans a card towards the mouse. The angles go to CSS, so nothing re-renders. */
export const lean = {
  onPointerMove: (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${Math.round(((e.clientX - box.left) / box.width) * 100)}%`)
    e.currentTarget.style.setProperty('--my', `${Math.round(((e.clientY - box.top) / box.height) * 100)}%`)
    e.currentTarget.style.setProperty('--ry', `${(((e.clientX - box.left) / box.width - 0.5) * 16).toFixed(1)}deg`)
    e.currentTarget.style.setProperty('--rx', `${((0.5 - (e.clientY - box.top) / box.height) * 12).toFixed(1)}deg`)
  },
  onPointerLeave: (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.removeProperty('--rx'); e.currentTarget.style.removeProperty('--ry') },
}

export const Chip = () => (
  <svg className="chip" width={42} height={32} viewBox="0 0 42 32" aria-hidden="true"><rect x={0.5} y={0.5} width={41} height={31} rx={6.5} /><path d="M0 11h13v10H0M42 11H29v10h13M13 0v32M29 0v32" /></svg>
)
export const Waves = () => <svg className="waves" width={20} height={24} viewBox="0 0 20 24" aria-hidden="true"><path d="M3 8a8 8 0 0 1 0 8M8 5a14 14 0 0 1 0 14M13 2a20 20 0 0 1 0 20" /></svg>

/** The front of a card: a name at the top, a chip, and two lines at the bottom. */
export const Face = ({ tone, name, children }: { tone: Tone; name: string; children: ReactNode }) => (
  <div className={`face ${tone}`}><div className="face-top"><b>{name}</b><Waves /></div><Chip /><div className="face-foot">{children}</div></div>
)

/** A few coins that fly off when a step is ticked, and more when the month is done. */
export const Coins = ({ big }: { big: boolean }) => (
  <span className="coins" aria-hidden="true">{Array.from({ length: big ? 26 : 9 }, (_, i) => <i key={i} style={{ '--a': `${(i * 137.5) % 360}deg`, '--d': `${(big ? 90 : 46) + ((i * 29) % 40)}px`, '--w': `${(i % 5) * 26}ms` } as CSSProperties} />)}</span>
)

/** Shown while a plan is being worked out. */
export const Thinking = ({ children }: { children: ReactNode }) => (
  <div className="wrap thinking" role="status"><div className="spin" aria-hidden="true"><span className="face royal"><Chip /></span><span className="face back midnight"><span className="stripe" /></span></div><p>{children}</p></div>
)

/** The person's own cards: how full each is now and after this month's steps. Pressing one turns it over. */
export function MyCards({ cards, after, by }: { cards: Card[]; after: number[]; by: Date }) {
  const [turned, setTurned] = useState<string | null>(null)
  if (!cards.length) return null
  return (
    <section className="my-cards">
      <h2>Your cards</h2>
      <p>How full each card is now, and by {shortDate(by)} if you follow this month’s steps. {cards.some((c, i) => c.limit > 0 && after[i] > c.balance / c.limit + 0.005) && 'One can rise while your money goes to another first. '}Press a card to turn it over.</p>
      <div className="deck">
        {cards.map((c, i) => {
          const now = c.limit > 0 ? c.balance / c.limit : 1
          const back = turned === c.id
          const tone = TONES[i % TONES.length]
          return (
            <button type="button" key={c.id} className={back ? 'cc turned' : 'cc'} aria-pressed={back} style={{ '--i': i } as CSSProperties} onClick={() => setTurned(back ? null : c.id)} {...lean}>
              <span className="cc-turn">
                <span className={`face ${tone}`} aria-hidden={back}>
                  <span className="face-top"><b>{c.name}</b><Waves /></span>
                  <span className="face-top"><Chip /><span>{rupees(c.balance)} of {rupees(c.limit)}</span></span>
                  <span className="face-foot">
                    <span className="full"><b>{percent(now)}</b> full, {percent(after[i])} after</span>
                    <span className="meter"><i style={{ width: `${Math.min(1, now) * 100}%` }} /><em style={{ left: `${Math.min(1, after[i]) * 100}%` }} /></span>
                  </span>
                </span>
                <span className={`face back ${tone}`} aria-hidden={!back}>
                  <span className="stripe" />
                  <span className="face-foot"><b>{c.name}{c.overdue > 0 && `, ${rupees(c.overdue)} late`}</b><span>Bill due on day {c.dueDay}</span><span>Pay at least {rupees(minimumDue(c.balance))}</span><span>{+(c.rate * 100).toFixed(2)}% interest a month</span></span>
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
