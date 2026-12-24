import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AGENTS, type AgentId } from '../ai/catalog.js'
import { fill, NEXT, readReply, type Filled, type Reply } from '../ai/forms'
import { answer, checkup, silent, send, type Answer, type Finding, type Stage } from '../ai/team'
import type { World } from '../ai/tools'
import type { Profile } from '../engine/types'
import type { Tab } from './App'
import { Icon } from './Icons'

export interface Turn { q: string; a: Answer | null }
const PARTS = [['ask', 'Ask'], ['checkup', 'Check-up'], ['fill', 'Fill my plan'], ['reply', 'Read a reply']] as const
type Part = (typeof PARTS)[number][0]
const IDEAS = ['Why is my score low?', 'What if I pay ₹50,000 and wait 3 months?', 'Mere paas ₹25,000 extra hai, kaunsa card pehle bharu?', 'Home loan now, or wait?', 'When should I apply for a new card?', 'An agency wants money to delete a late payment. Is it real?']
const KEY = 'creditmanager-ai'
const wasOn = () => { try { return localStorage.getItem(KEY) } catch { return null } }

/** The chatbot in the corner. Specialists look things up with the app's own code, the AI puts it in words, and a checker compares every number. */
export function ChatBox({ world, who, log, setLog, first, onFirst, open, setOpen, go, onProfile }: {
  world: World; who: string; log: Turn[]; setLog: (f: (l: Turn[]) => Turn[]) => void; /** A question pressed on another page. */ first: string; onFirst: () => void
  open: boolean; setOpen: (x: boolean) => void; go: (t: Tab) => void; onProfile: (p: Profile) => void
}) {
  const [part, setPart] = useState<Part>('ask')
  const [on, setOn] = useState<boolean | null>(() => ({ yes: true, no: false })[wasOn() ?? ''] ?? null)
  const choose = (x: boolean) => { setOn(x); try { localStorage.setItem(KEY, x ? 'yes' : 'no') } catch { /* private mode */ } }
  const box = useRef<HTMLElement>(null), door = useRef<HTMLButtonElement>(null), opened = useRef(false)
  const small = () => matchMedia('(max-width: 860px)').matches
  /** On a phone the chat covers the page, so it steps aside when a link is pressed. */
  const leave = (t: Tab) => { if (small()) setOpen(false); go(t) }
  const close = () => { setOpen(false); setTimeout(() => door.current?.focus()) }
  useEffect(() => { if (first) setPart('ask') }, [first])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [open])
  useEffect(() => {
    if (!open || opened.current) { opened.current = open; return }
    opened.current = true
    box.current?.querySelector<HTMLElement>(small() ? '.shut' : '#say, .consent button')?.focus({ preventScroll: true })
  }, [open])
  return (
    <>
      <button ref={door} type="button" className="chat-door" hidden={open} aria-expanded={open} onClick={() => setOpen(true)}><Icon name="ask" size={24} />Ask AI</button>
      <aside ref={box} className="chat-box" role="dialog" aria-label="Ask AI" hidden={!open}>
        <header>
          <span className="bot"><Icon name="ask" size={24} /></span>
          <div><h2>Ask AI</h2><p>{on ? 'Our code does every sum' : on === false ? 'AI is off. Our own code answers' : 'About your score and money'}</p></div>
          {on !== null && <label className="ai-on"><input type="checkbox" role="switch" checked={on} onChange={(e) => choose(e.target.checked)} />AI</label>}
          <button type="button" className="shut" aria-label="Close the chat" onClick={close}><Icon name="clash" size={22} /></button>
        </header>
        {on === null ? (
          <div className="box-body"><section className="consent">
            <h3>You will be talking to an AI</h3>
            <p>Your question and the few numbers it needs go to Groq, the company that runs the AI model. Lender names, phone numbers, PAN and account numbers are swapped out first. Your report file is never sent.</p>
            <p>It can be wrong, so check before you act. You can switch it off at any time.</p>
            <div className="row start"><button type="button" onClick={() => choose(true)}>Use the AI</button><button type="button" className="text" onClick={() => choose(false)}>Answer without AI</button></div>
          </section></div>
        ) : <>
          <div className="parts" role="tablist" aria-label="Ways to use the helper">{PARTS.map(([id, name]) => <button type="button" role="tab" key={id} aria-selected={part === id} onClick={() => setPart(id)}>{name}</button>)}</div>
          <div className="box-body">
            <div className="pane" hidden={part !== 'ask'}><Chat world={world} who={who} on={on} log={log} setLog={setLog} first={first} onFirst={onFirst} go={leave} /></div>
            <div className="pane" hidden={part !== 'checkup'}><CheckUp world={world} on={on} go={leave} /></div>
            <div className="pane" hidden={part !== 'fill'}>{on ? <Fill onProfile={(p) => { if (small()) setOpen(false); onProfile(p) }} /> : <NeedsAi />}</div>
            <div className="pane" hidden={part !== 'reply'}>{on ? <ReadReply go={leave} /> : <NeedsAi />}</div>
          </div>
        </>}
      </aside>
    </>
  )
}
const NeedsAi = () => <p className="card">This part needs the AI. Switch it on at the top to use it.</p>

const STAGE: Record<Stage, string> = { reading: 'Lead is reading your question', working: 'looking up your numbers', writing: 'Writing the answer', checking: 'Checker is comparing every number' }
function Trail({ stage, agents }: { stage: Stage | 'done'; agents: AgentId[] }) {
  const order = ['reading', 'working', 'writing', 'checking', 'done'], at = order.indexOf(stage)
  const nodes = [{ name: 'Lead', from: 0, to: 0 }, ...agents.map((a) => ({ name: AGENTS[a].name, from: 1, to: 2 })), { name: 'Checker', from: 3, to: 3 }]
  return <ol className="trail" aria-hidden="true">{nodes.map((n) => <li key={n.name} className={at > n.to ? 'done' : at >= n.from ? 'on' : ''}>{n.name}</li>)}</ol>
}

function Chat({ world, who, on, log, setLog, first, onFirst, go }: { world: World; who: string; on: boolean; log: Turn[]; setLog: (f: (l: Turn[]) => Turn[]) => void; first: string; onFirst: () => void; go: (t: Tab) => void }) {
  const [text, setText] = useState('')
  const [stage, setStage] = useState<{ at: Stage; agents: AgentId[] } | null>(null)
  const busy = stage !== null
  const end = useRef<HTMLDivElement>(null)
  const put = async (q: string) => {
    if (busy || !q.trim()) return
    setText(''); setStage({ at: 'reading', agents: [] }); setLog((l) => [...l, { q, a: null }])
    const a = await answer(q, world, log.map((t) => t.q), (at, agents) => setStage({ at, agents }), on ? send : silent)
    setLog((l) => l.map((t, i) => (i === l.length - 1 ? { q, a } : t))); setStage(null)
  }
  useEffect(() => { if (first && !busy) { onFirst(); void put(first) } })
  useEffect(() => { if (log.length) end.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }) }, [log.length, busy])
  const submit = (e: FormEvent) => { e.preventDefault(); void put(text) }
  return (
    <section className="chat asking">
      <div className="talk" aria-live="polite">
        <div className="said"><p>Hello! Ask me about your score, your cards or a loan.</p><p className="soft">{who}</p></div>
      {log.length === 0 && <div className="asks">{IDEAS.map((q) => <button type="button" key={q} onClick={() => void put(q)}>{q}</button>)}</div>}
        {log.map((t, i) => <div key={i} ref={i === log.length - 1 ? end : undefined} className="turn-pair"><p className="mine-said">{t.q}</p>
          {t.a ? <Said a={t.a} go={go} /> : stage && <div className="said"><Trail stage={stage.at} agents={stage.agents} /><p className="soft">{stage.at === 'working' ? `${stage.agents.map((a) => AGENTS[a].name).join(' and ')} ${STAGE.working}` : STAGE[stage.at]}…</p></div>}</div>)}
      {log.length > 0 && !busy && <button type="button" className="text" onClick={() => setLog(() => [])}>Clear this chat</button>}
      </div>
      <form className="say-bar" onSubmit={submit}><div className="say">
        <label htmlFor="say" className="hidden">Your question</label>
        <input id="say" autoComplete="off" maxLength={500} placeholder="Ask in English, Hindi or Hinglish" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" disabled={busy || !text.trim()}>Ask</button>
      </div></form>
    </section>
  )
}

const PAGE: Record<Tab, string> = { home: 'Open the dashboard', report: 'Open Fix my report', plan: 'Open my action plan', whatif: 'Try it in What if', ahead: 'Open See ahead', banks: 'Open Compare banks' }
function Said({ a, go }: { a: Answer; go: (t: Tab) => void }) {
  const share = (s: number) => `${Math.min(100, Math.max(0, ((s - 300) / 600) * 100))}%`
  return (
    <div className="said">
      {a.agents.length > 0 && <Trail stage="done" agents={a.agents} />}
      {a.text.split('\n').map((line, i) => <p key={i} className="says">{line}</p>)}
      {a.shift && <div className="move" role="img" aria-label={`Score from ${a.shift.from} to about ${a.shift.to}`}><span className="move-line"><i style={{ left: share(a.shift.low), right: `calc(100% - ${share(a.shift.high)})` }} /><em className="from" style={{ left: share(a.shift.from) }} /><em style={{ left: share(a.shift.to) }} /></span><b>{a.shift.from} → {a.shift.to}</b></div>}
      {a.actions.length > 0 && <ul className="next">{a.actions.map((x) => <li key={x.id}><button type="button" className="text" onClick={() => go(x.go)}>{x.title}</button>{x.points >= 1 && <b>+{Math.round(x.points)}</b>}</li>)}</ul>}
      {a.read.length > 0 && <p className="soft">I read: {a.read.join(', ')}. If that is wrong, ask again with the right number.</p>}
      {a.removed.length > 0 && <p className="soft">The checker removed {a.removed.length === 1 ? 'a sentence' : `${a.removed.length} sentences`}: {a.removed.map((r) => r.why).join('; ')}.</p>}
      {a.why && <p className="soft">{a.why}, so these words come from our own code.</p>}
      {a.facts.length > 0 && <details><summary>How we worked it out</summary><ul className="proofs">{a.facts.map((f, i) => <li key={i}>{f.text}{f.url && <> <a href={f.url}>Source</a></>}</li>)}</ul></details>}
      {a.go && <button type="button" className="text" onClick={() => go(a.go!)}>{PAGE[a.go]}</button>}
    </div>
  )
}

const MOOD = { good: 'Fine', watch: 'Keep an eye', act: 'Act now' } as const
function CheckUp({ world, on, go }: { world: World; on: boolean; go: (t: Tab) => void }) {
  const [found, setFound] = useState<Finding[]>([]), [lead, setLead] = useState<Answer | null>(null), [busy, setBusy] = useState(false)
  const start = async () => { setBusy(true); setFound([]); setLead(null); const r = await checkup(world, setFound, on ? send : silent); setFound(r.findings); setLead(r.lead); setBusy(false) }
  return (
    <section className="chat">
      <p>Four specialists look at your file at the same time. Each sees only its own part. Then the lead says what matters first.</p>
      <div><button type="button" disabled={busy} onClick={() => void start()}>{busy ? 'Checking…' : found.length ? 'Check again' : 'Start the check-up'}</button></div>
      {(busy || found.length > 0) && <div className="desks">{(Object.keys(AGENTS) as AgentId[]).map((id) => { const f = found.find((x) => x.agent === id); return (
        <article key={id} className={`card ${f?.mood ?? 'wait'}`}><h3>{AGENTS[id].name}{f && <span className="mood">{MOOD[f.mood]}</span>}</h3><p>{f?.text ?? 'Looking…'}</p></article>) })}</div>}
      {lead && <div className="lead-says"><h2>What matters first</h2><Said a={lead} go={go} /></div>}
    </section>
  )
}

function Fill({ onProfile }: { onProfile: (p: Profile) => void }) {
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [got, setGot] = useState<Filled | null>(null), [note, setNote] = useState('')
  const read = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setNote(''); setGot(null)
    try { const r = await fill(text); if (r === 'nothing') setNote('No amounts found. Add your score, pay, cards and loans.'); else if (r === 'blocked') setNote('That did not look like money details.'); else setGot(r) } catch { setNote('The AI is busy. Try again in a minute, or type your details in the action plan.') }
    setBusy(false)
  }
  return (
    <section className="chat">
      <p>Say it the way you would tell a friend. The AI finds the numbers, and anything you did not type is thrown away.</p>
      <form className="paste" onSubmit={(e) => void read(e)}>
        <label htmlFor="fill">Your money in your own words</label>
        <textarea id="fill" rows={5} maxLength={2000} placeholder="Score 690. Salary 62,000 on the 1st, rent 16,000. HDFC card 48,000 used of 1 lakh, SBI card 20,000 of 60,000. Bike EMI 3,400, 14 months left. Paid late once last year." value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" disabled={busy || text.trim().length < 10}>{busy ? 'Reading…' : 'Read it'}</button>
      </form>
      {note && <p className="warn" role="status">{note}</p>}
      {got && <div className="card got"><h2>Is this right?</h2>
        <dl>{got.read.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {got.assumed.length > 0 && <p className="soft">You did not say, so we assume {got.assumed.join('; ')}. You can change all of it in the action plan.</p>}
        <p className="soft">This replaces the plan you have now.</p>
        <div className="row start"><button type="button" onClick={() => onProfile(got.profile)}>Make my plan</button><button type="button" className="text" onClick={() => setGot(null)}>Not right</button></div></div>}
    </section>
  )
}

function ReadReply({ go }: { go: (t: Tab) => void }) {
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [got, setGot] = useState<Reply | null>(null), [note, setNote] = useState('')
  const read = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setNote(''); setGot(null)
    try { setGot(await readReply(text)) } catch { setNote('The AI is busy. Try again in a minute.') }
    setBusy(false)
  }
  return (
    <section className="chat">
      <p>Paste an email or SMS from a bureau, a bank or a “score repair” company. It says what they mean and what to do next.</p>
      <form className="paste" onSubmit={(e) => void read(e)}>
        <label htmlFor="reply">The message you got</label>
        <textarea id="reply" rows={6} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" disabled={busy || text.trim().length < 10}>{busy ? 'Reading…' : 'What does it mean?'}</button>
      </form>
      {note && <p className="warn" role="status">{note}</p>}
      {got && <div className={`card got${got.kind === 'scam' ? ' danger' : ''}`} role="status"><h2>{NEXT[got.kind].title}</h2><p>{got.meaning}</p>{got.asks && got.kind !== 'scam' && <p><b>They ask you to:</b> {got.asks}</p>}<p><b>What to do:</b> {NEXT[got.kind].next}</p>
        <p className="soft">The AI sorted the message. The advice is ours. Read the original before you act.</p>{['refused', 'waiting', 'fixed'].includes(got.kind) && <button type="button" className="text" onClick={() => go('report')}>Open Fix my report</button>}</div>}
    </section>
  )
}
