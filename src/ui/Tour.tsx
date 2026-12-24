import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Tab } from './App'
import { shelf } from './box'

const KEY = 'creditmanager-toured'
export const toured = () => { try { return localStorage.getItem(shelf(KEY)) === 'yes' } catch { return true } }
const remember = () => { try { localStorage.setItem(shelf(KEY), 'yes') } catch { /* private mode */ } }

interface Stop { tab: Tab; /** What to light up. Without one, the note sits in the middle. */ at?: string; title: string; text: string }
const STOPS: Stop[] = [
  { tab: 'home', at: '.score-card', title: 'Your score, and where it can go', text: 'The gold part is your score today. The light part is where your plan should take it, and the mark is your target.' },
  { tab: 'home', at: '.glance', title: 'Every bill on a calendar', text: 'Press any day to see what is due and how much money is left in the bank that night.' },
  { tab: 'report', at: '.report .hero .answer', title: 'Have your report? Add it here', text: 'Open the PDF from CIBIL, Experian, Equifax or CRIF High Mark. It is read on your device and never uploaded. We find the mistakes and write the complaint.' },
  { tab: 'plan', at: '#todo', title: 'What to pay, and on which day', text: 'Follow this list and tick things off. If a payment is too much, press “Too much for me” and the plan changes.' },
  { tab: 'whatif', at: 'main .deep', title: 'Try an idea before you do it', text: 'Move a slider, such as paying ₹50,000 or taking a new card, and watch the score follow.' },
  { tab: 'ahead', at: '#time', title: 'Look up to two years ahead', text: 'Built from 44,990 real borrowers. See your file age, and the best dates to apply for a loan.' },
  { tab: 'banks', at: '.banks .deep', title: 'What each point is worth', text: 'See the rate each bank publishes for your score today, and for the score you want.' },
  { tab: 'home', at: '.chat-door', title: 'Stuck? Ask here', text: 'Ask in English, Hindi or Hinglish. Our own code works out every number, and the AI only explains it.' },
]

/** Walks through the real pages, one note at a time. The page behind cannot be pressed until the tour ends. */
export function Tour({ name, mine, go, onEnd, onType, onReport }: { name: string; mine: boolean; go: (t: Tab) => void; onEnd: () => void; onType: () => void; onReport: () => void }) {
  /** -1 is the welcome, and one past the last stop is the goodbye. */
  const [n, setN] = useState(-1)
  const [box, setBox] = useState<DOMRect | null>(null)
  const note = useRef<HTMLDivElement>(null)
  const stop = STOPS[n] as Stop | undefined
  const end = () => { remember(); onEnd() }
  const turn = (to: number) => { setBox(null); setN(to); go(STOPS[to]?.tab ?? 'home') }

  // Follows the lit part while the page loads, scrolls or changes size.
  useLayoutEffect(() => {
    if (!stop?.at) return
    let id = 0, found = false, last = ''
    const look = () => {
      const e = document.querySelector(stop.at!)
      if (e) {
        if (!found) {
          found = true
          const r = e.getBoundingClientRect(), fixed = getComputedStyle(e).position === 'fixed'
          if (!fixed) scrollTo(0, Math.max(0, r.top + scrollY - (r.height > innerHeight * 0.5 ? 104 : innerHeight * 0.2)))
        }
        const r = e.getBoundingClientRect(), now = [r.x, r.y, r.width, r.height].map(Math.round).join()
        if (now !== last) { last = now; setBox(r) }
      }
      id = requestAnimationFrame(look)
    }
    look()
    return () => cancelAnimationFrame(id)
  }, [stop])
  useEffect(() => { note.current?.focus() }, [n])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') end()
      if (e.key !== 'Tab') return
      // Keyboard focus stays inside the note.
      const all = [...note.current!.querySelectorAll('button')], at = all.indexOf(document.activeElement as HTMLButtonElement)
      e.preventDefault(); all[(at + (e.shiftKey ? -1 + all.length : 1)) % all.length]?.focus()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  const pad = 8, wide = Math.min(380, innerWidth - 24), phone = innerWidth < 700
  const lit = stop && box ? { x: Math.max(4, box.x - pad), y: Math.max(4, box.y - pad), r: Math.min(innerWidth - 4, box.right + pad), b: Math.min(innerHeight - 4, box.bottom + pad) } : null
  // Beside the lit part if there is room, else under or above it, else over its lower edge.
  const place = !lit ? undefined
    : phone ? (lit.y > innerHeight * 0.55 ? { left: 12, top: 76 } : { left: 12, bottom: 84 })
    : innerWidth - lit.r > wide + 24 ? { left: lit.r + 14, top: Math.max(76, Math.min(lit.y, innerHeight - 330)) }
    : lit.x > wide + 24 ? { left: lit.x - wide - 14, top: Math.max(76, Math.min(lit.y, innerHeight - 330)) }
    : innerHeight - lit.b > 270 ? { left: Math.min(lit.x, innerWidth - wide - 12), top: lit.b + 14 }
    : lit.y > 290 ? { left: Math.min(lit.x, innerWidth - wide - 12), bottom: innerHeight - lit.y + 14 }
    : { right: 28, bottom: 28 }
  return (
    <div className={lit ? 'tour' : 'tour dark'}>
      {lit && <div className="tour-lit" style={{ left: lit.x, top: lit.y, width: lit.r - lit.x, height: Math.max(0, lit.b - lit.y) }} />}
      <div className={lit ? 'tour-note' : 'tour-note middle'} ref={note} role="dialog" aria-modal="true" aria-labelledby="tour-title" tabIndex={-1} style={{ width: wide, ...place }}>
        {n < 0 && <><h2 id="tour-title">{name ? `Welcome, ${name}` : 'Welcome'}</h2><p>A one-minute look at what each page does, and where your own numbers go.</p></>}
        {stop && <><h2 id="tour-title">{stop.title}</h2><p>{stop.text}</p></>}
        {n >= STOPS.length && <><h2 id="tour-title">{mine ? 'That is everything' : 'Now make it yours'}</h2><p>{mine ? 'Your own numbers are already in. You can change them at any time.' : 'So far you have seen a made-up person. Add your details and every page changes to match you. It takes about 3 minutes.'}</p></>}
        {stop && <p className="tour-dots" aria-label={`Stop ${n + 1} of ${STOPS.length}`}>{STOPS.map((_, i) => <i key={i} className={i === n ? 'on' : ''} />)}</p>}
        <div className="tour-go">
          {n < 0 && <><button type="button" className="text" onClick={end}>Skip</button><button type="button" onClick={() => turn(0)}>Show me around</button></>}
          {stop && <><button type="button" className="text" onClick={end}>Skip</button><span>{n > 0 && <button type="button" className="quiet" onClick={() => turn(n - 1)}>Back</button>}<button type="button" onClick={() => turn(n + 1)}>Next</button></span></>}
          {n >= STOPS.length && (mine ? <button type="button" onClick={end}>Go to my dashboard</button>
            : <><button type="button" className="main" onClick={() => { end(); onType() }}>Type my details</button><button type="button" className="quiet" onClick={() => { end(); onReport() }}>Open my report PDF</button><button type="button" className="text" onClick={end}>Look at the sample first</button></>)}
        </div>
      </div>
    </div>
  )
}
