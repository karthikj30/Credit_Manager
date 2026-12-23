import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import { RULES, showDate, type Case } from '../report/audit'
import { letterPdf } from '../pdf/plan'
import { calendar, clock, DESKS, letter, OMBUDSMAN, TOTAL_DAYS, LENDER_DAYS, type Claim, type LetterKind } from '../report/claims'
import { NeedsPassword, NoText } from '../report/pdf'
import type { Money } from '../report/profile'
import { isCard, isLate, type Account, type Report } from '../report/types'
import { ics } from '../ics'
import { freeReports, isStale } from '../reminders'
import { BUREAU_TONE, Chip, Face, lean } from './CreditCard'
import { Icon } from './Icons'
import { save } from './files'
import { rupees } from './format'
import { DEMOS, demoBytes, LATER, readReport } from './readReport'
import type { Reports } from './useReports'

const FREE = [
  ['CIBIL', 'https://www.cibil.com/freecibilscore'], ['Experian', 'https://www.experian.in/consumer/consumer-services/'],
  ['Equifax', 'https://www.equifax.co.in/en/support/free-credit-report'], ['CRIF High Mark', 'https://www.crifhighmark.com/'],
] as const

export function ReportPage({ store, onPlan, preview }: { store: Reports; onPlan: (m: Money) => void; /** The plan's month, shown until a report is open. */ preview?: ReactNode }) {
  const [open, setOpen] = useState<{ claim: Claim; kind: LetterKind; filed: boolean } | null>(null)
  const { reports, cases, claims } = store
  const waiting = cases.filter((c) => !store.claimFor(c))
  const wrong = waiting.filter(store.isWrong)
  const ask = waiting.filter((c) => !store.isWrong(c))
  const start = (c: Case): void => {
    const r = reports.find((x) => x.id === c.findings[0].reportId)!
    const account = r.accounts.find((a) => a.id === c.findings[0].accountId)?.number
    setOpen({ filed: false, kind: 'complain', claim: { id: c.id, findings: c.findings, account, report: { id: r.id, number: r.number, date: r.date }, filed: store.today, status: 'open' } })
  }
  return (
    <main className="report">
      <section className="hero wrap"><div className="deep">
          <div className="answer">
            <h1>{reports.length === 0 ? 'Find the mistakes on your credit report. Get them fixed.' : `${wrong.length ? `${wrong.length} ${wrong.length === 1 ? 'entry looks' : 'entries look'} wrong` : claims.length ? 'Your complaints are on the way' : 'No clear mistakes found'}${ask.length ? `, ${ask.length} to check` : ''}`}</h1>
            <p>{reports.length === 0 ? 'Open your report from CIBIL, Experian, Equifax or CRIF High Mark. CreditManager checks it against the rules lenders must follow, writes the complaint, and tracks the ₹100 a day you are owed when a fix is late.'
              : wrong.length ? 'Start at the top. Each one has the proof and a ready complaint.' : 'CreditManager checks what the report contradicts. Only you can tell whether every account and enquiry below is really yours.'}{reports.length === 1 && ' Add a second bureau’s report: when two bureaus disagree, one is your proof against the other.'}</p>
            <Upload store={store} />
          </div>
          {reports.length === 0 ? <Clash /> : <Wallet store={store} />}
        </div>
        {reports.length === 0 && <Why />}
      </section>
      {reports.length === 0 && preview}
      {store.news && <NewsBox store={store} />}
      {claims.length > 0 && <section className="wrap"><h2>Your complaints</h2><ul className="cases">{claims.map((c) => <ClaimRow key={c.id} c={c} store={store} onLetter={(kind) => setOpen({ claim: c, kind, filed: true })} />)}</ul></section>}
      {wrong.length > 0 && <section className="wrap"><h2>Wrong entries</h2><ul className="cases">{wrong.map((c) => <CaseRow key={c.id} c={c}>
        <button type="button" onClick={() => start(c)}>Write the complaint</button><button type="button" className="text" onClick={() => store.answer(c, 'right')}>It is right</button></CaseRow>)}</ul></section>}
      {ask.length > 0 && <section className="wrap"><h2>Only you can tell</h2><ul className="cases">{ask.map((c) => <CaseRow key={c.id} c={c}>
        <button type="button" onClick={() => store.answer(c, 'wrong')}>Yes, it is wrong</button><button type="button" className="text" onClick={() => store.answer(c, 'right')}>It is right</button></CaseRow>)}</ul></section>}
      {Object.values(store.answers).includes('right') && <p className="wrap"><button type="button" className="text" onClick={store.restore}>Show the entries I marked as right</button></p>}
      {reports.length > 0 && <Everything store={store} />}
      {reports.length > 0 && <MoneyForm store={store} onPlan={onPlan} />}
      {open && <LetterBox {...open} store={store} onClose={() => setOpen(null)} />}
    </main>
  )
}

/** The core idea in one picture. The names match the demo reports. */
function Clash() {
  return (
    <div className="clash" role="img" aria-label="Example: CIBIL says a loan is open with ₹18,250 owed, Experian says it was closed. The two reports disagree, so one proves the other wrong.">
      <div className="cc one" {...lean}><Face tone="midnight" name="CIBIL"><span>Sahyadri Finance loan</span><span className="full"><b>Open</b> ₹18,250 owed</span></Face></div>
      <div className="cc two" {...lean}><Face tone="ice" name="Experian"><span>Sahyadri Finance loan</span><span className="full"><b>Closed</b> 10 Mar 2025</span></Face></div>
      <div className="found"><Icon name="clash" size={24} />One report proves the other wrong.</div>
    </div>
  )
}

/** The opened reports, as cards in a wallet. Everything that matters is on the part that shows. */
const Wallet = ({ store }: { store: Reports }) => (
  <ul className="loaded">{store.reports.map((r, i) => (
    <li key={r.id} className={`face ${BUREAU_TONE[r.bureau] ?? 'gold'}`} style={{ '--i': i } as CSSProperties}>
      <div className="face-top"><b>{r.bureau}</b><span>{r.score ? <>Score <strong>{r.score}</strong></> : 'Score not found'}</span></div>
      <div className="face-top"><span>{showDate(r.date)}</span><span>{r.accounts.length} accounts</span><button type="button" className="text" onClick={() => store.remove(r.id)}>Remove</button></div>
      <Chip />
    </li>))}</ul>
)

function Why() {
  return (
    <div className="why">
      <p><b>35.8%</b> of the credit-report complaints in RBI’s 2025-26 Ombudsman sample were about closed loans or cards still shown as open. <a href="https://factly.in/loans-accounted-for-nearly-one-in-three-rbi-ombudsman-complaints/">Source</a></p>
      <p><b>129 of 1,001</b> people in a US government study saw their score change after disputing mistakes. On 62 reports it rose by more than 25 points. <a href="https://ago.vermont.gov/sites/ago/files/wp-content/uploads/2018/02/2012-12-FTC-FACTA-report.pdf">Source</a></p>
      <p><b>₹26.8 lakh</b> is what RBI fined CIBIL in August 2026 for not paying people their late-correction money on time. <a href="https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=63520">Source</a></p>
    </div>
  )
}

function Upload({ store }: { store: Reports }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const old = store.reports.filter((r) => isStale(r.date))
  const [notes, setNotes] = useState<string[]>([])
  const [locked, setLocked] = useState<{ name: string; data: Uint8Array; wrong: boolean }[]>([])
  const [password, setPassword] = useState('')
  const { reports } = store

  const read = async (files: { name: string; data: Uint8Array }[], pass?: string, demo = false) => {
    setBusy(true)
    const said: string[] = [], shut: typeof locked = []
    for (const f of files) {
      try {
        // pdf.js takes over the bytes it is given, so it gets a copy.
        const r = await readReport(f.data.slice(), pass)
        const old = reports.find((x) => x.bureau === r.bureau)
        if (!r.accounts.length && !r.enquiries.length) said.push(`${f.name}: found the ${r.bureau} report but could not read any accounts. Its layout may be new to CreditManager.`)
        else if (!demo && old && !store.demo && r.date < old.date) said.push(`${f.name} is older than the ${r.bureau} report you already have, so it was not added.`)
        else store.add(r, demo)
      } catch (e) {
        if (e instanceof NeedsPassword) shut.push({ ...f, wrong: e.wrong })
        else if (e instanceof NoText) said.push(`${f.name} is a scan or photo, so there is no text to read. Download the original PDF from the bureau.`)
        else said.push(`${f.name}: ${e instanceof Error && e.message.startsWith('This does not') ? e.message : 'this file could not be opened as a PDF'}.`)
      }
    }
    setLocked(shut); setNotes(said); setBusy(false); setPassword('')
  }
  const take = async (list: FileList | null) => {
    if (list?.length) await read(await Promise.all([...list].map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) }))))
    if (input.current) input.current.value = ''
  }
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files) }

  return (
    <div className="upload">
      <div className={`drop${over ? ' over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={drop}>
        <input ref={input} id="file" type="file" accept="application/pdf,.pdf" multiple hidden onChange={(e) => void take(e.target.files)} />
        <button type="button" className="main" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Reading…' : reports.length ? 'Add another report' : 'Open my report (PDF)'}</button>
        {reports.length === 0 && <button type="button" className="text" disabled={busy} onClick={() => void read(DEMOS.map((d) => ({ name: d.name, data: demoBytes(d.url) })), undefined, true)}>Try it with two demo reports</button>}
        <p className="soft">Your file is read inside this browser and never uploaded. The page is locked so that it cannot send data anywhere.</p>
      </div>
      {locked.length > 0 && <form className="lock" onSubmit={(e) => { e.preventDefault(); void read(locked, password) }}>
        <label className="field" htmlFor="pass"><span>{locked[0].wrong ? 'That password did not work. Try again' : `Password for ${locked.map((l) => l.name).join(', ')}`}</span>
          <span className="input"><input id="pass" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} /></span></label>
        <button type="submit" disabled={busy || !password}>Unlock</button>
        <p className="soft">The bureau’s email or download page says what it is.</p>
      </form>}
      {notes.map((n) => <p key={n} className="warn" role="alert">{n}</p>)}
      {reports.length === 0 &&
        <p>No report yet? Each bureau gives you one free full report a year: {FREE.map(([n, u], i) => <span key={n}>{i > 0 && ', '}<a href={u}>{n}</a></span>)}.</p>}
      {!store.demo && old.length > 0 && <p className="note">Your {old.map((r) => r.bureau).join(' and ')} {old.length === 1 ? 'report is' : 'reports are'} more than a month old, so balances have probably changed. Open a newer one, or correct the amounts in your plan.</p>}
      <p><button type="button" className="text" onClick={() => save('creditmanager-free-reports.ics', ics(freeReports(new Date())), 'text/calendar')}>Remind me every 3 months, a different bureau each time</button></p>
      {store.demo && <p className="soft">These are demo reports about a made-up person. Download them to try the upload yourself: {DEMOS.map((d, i) => <span key={d.name}>{i > 0 && ', '}<a href={d.url} download={d.name}>{d.name}</a></span>)}. Opening your own report clears them.</p>}
      {store.demo && store.claims.some((c) => c.status === 'open') && !store.news && <button type="button" disabled={busy} onClick={() => { store.backdate(); void read([{ name: LATER.name, data: demoBytes(LATER.url) }], undefined, true) }}>Skip ahead a month: open the next demo report</button>}
      {reports.length > 0 && <p><button type="button" className="text" onClick={store.clear}>Delete everything on this page</button></p>}
    </div>
  )
}

function CaseRow({ c, children }: { c: Case; children: React.ReactNode }) {
  const [f, ...more] = c.findings
  const rules = [...new Set(c.findings.map((x) => x.rule))]
  return (
    <li>
      <div className="what"><p className="bureau">{f.bureau}</p><h3>{f.title}</h3><p>{f.why}</p>
        {more.length > 0 && <ul>{more.map((x) => <li key={x.key}>{x.title}</li>)}</ul>}
        <p className="soft">{rules.map((k, i) => <span key={k}>{i > 0 && ' '}{RULES[k].text} <a href={RULES[k].url}>Rule</a></span>)}</p></div>
      <div className="side"><table className="proof"><tbody>{c.findings.flatMap((x) => x.proof.map(([k, v]) => [x.key + k, k, v] as const)).slice(0, 7).map(([id, k, v]) => <tr key={id}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>
        <div className="do">{children}</div></div>
    </li>
  )
}

function ClaimRow({ c, store, onLetter }: { c: Claim; store: Reports; onLetter: (k: LetterKind) => void }) {
  const t = clock(c, new Date())
  const f = c.findings[0]
  const open = c.status === 'open'
  const left = TOTAL_DAYS - t.day
  return (
    <li>
      <div className="what"><p className="bureau">{f.bureau}</p><h3>{f.title}</h3>
        <p>{c.status === 'fixed' ? `Fixed${c.ended ? `, seen on ${showDate(c.ended)}` : ''}.${t.owed ? ` If that is when they sent you the correction, it took ${t.day} days and ${rupees(t.owed)} is due to you within five working days.` : ''}`
          : c.status === 'refused' ? 'They refused. They must give you a reason. If it does not hold up, take it to the RBI Ombudsman, which is free.'
          : t.late ? `Day ${t.day}. They are ${t.late} ${t.late === 1 ? 'day' : 'days'} late, so you are owed ${rupees(t.owed)}, and ₹100 more each day.`
          : `Day ${t.day} of ${TOTAL_DAYS}. ${t.day > LENDER_DAYS ? 'The lender’s 21 days are over. The bureau has the rest.' : `The lender has until ${showDate(isoOf(t.lenderBy))}.`} From ${showDate(isoOf(new Date(t.dueBy.getTime() + 86_400_000)))} you are owed ₹100 a day.`}
          {open && c.seen && ` Still wrong on the report of ${showDate(c.seen)}.`}</p>
        {open && <div className="days" role="img" aria-label={t.late ? `${t.late} days late` : `${left} days left`}><i style={{ width: `${Math.min(100, (t.day / TOTAL_DAYS) * 100)}%` }} className={t.late ? 'late' : ''} /><em style={{ left: `${(LENDER_DAYS / TOTAL_DAYS) * 100}%` }} /></div>}
      </div>
      <div className="side">
        <label className="field" htmlFor={`${c.id}-sent`}><span>Sent on</span><span className="input"><input id={`${c.id}-sent`} type="date" max={store.today} value={c.filed} onChange={(e) => e.target.value && store.updateClaim(c.id, { filed: e.target.value })} /></span></label>
        <div className="do">
          {t.owed > 0 && <button type="button" onClick={() => onLetter('claim')}>Claim {rupees(t.owed)}</button>}
          {((open && t.late > 0) || c.status === 'refused') && <button type="button" className={t.owed ? 'text' : ''} onClick={() => onLetter('ombudsman')}>Go to the RBI Ombudsman</button>}
          {open && !t.late && <button type="button" onClick={() => save('creditmanager-reminders.ics', calendar(c), 'text/calendar')}>Add reminders to my calendar</button>}
          {open && <><button type="button" className="text" onClick={() => store.updateClaim(c.id, { status: 'fixed', ended: store.today })}>They fixed it</button>
            <button type="button" className="text" onClick={() => store.updateClaim(c.id, { status: 'refused', ended: store.today })}>They refused</button></>}
          <button type="button" className="text" onClick={() => store.dropClaim(c.id)}>Remove</button>
        </div>
      </div>
    </li>
  )
}
const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function NewsBox({ store }: { store: Reports }) {
  const { news } = store
  if (!news) return null
  const { score, newAccounts, newEnquiries } = news.change
  return (
    <section className="wrap"><div className="news" role="status"><h2>What changed at {news.bureau}</h2>
      <p>{score ? `Your score went from ${score[0]} to ${score[1]}` : 'Compared with your last report'} between {showDate(news.from)} and {showDate(news.to)}.</p>
      {news.fixed.length > 0 && <p><b>Fixed:</b> {news.fixed.join('; ')}.</p>}
      {news.still.length > 0 && <p><b>Still wrong:</b> {news.still.join('; ')}.</p>}
      {newAccounts.length > 0 && <p><b>New accounts:</b> {newAccounts.map((a) => `${a.lender} (${showDate(a.opened)})`).join(', ')}. Make sure each one is yours.</p>}
      {newEnquiries.length > 0 && <p><b>New enquiries:</b> {newEnquiries.map((e) => `${e.lender} (${showDate(e.date)})`).join(', ')}.</p>}
    </div></section>
  )
}

function Everything({ store }: { store: Reports }) {
  return (
    <section className="wrap"><h2>Is all of this yours?</h2>
      <p>This is everything CreditManager read. Mark anything you do not recognise, and correct any number that differs from the PDF.</p>
      <div className="reads">{store.reports.map((r) => <div key={r.id} className="read">
        <h3>{r.bureau}, {showDate(r.date)}</h3>
        {r.born && <div className="line"><span><b>Date of birth</b> {showDate(r.born)}</span>
          <label className="mine"><input type="checkbox" checked={!!r.bornWrong} onChange={(e) => store.flagBirth(r.id, e.target.checked)} />Wrong</label></div>}
        {r.accounts.map((a) => <AccountRow key={a.id} r={r} a={a} store={store} />)}
        {r.enquiries.length > 0 && <><h4>Who checked your report</h4>
          {r.enquiries.map((e) => <div key={e.id} className="line"><span><b>{e.lender}</b> {[e.purpose, showDate(e.date)].filter(Boolean).join(', ')}</span>
            <label className="mine"><input type="checkbox" checked={!!e.notMine} onChange={(x) => store.flagEnquiry(r.id, e.id, x.target.checked)} />I did not apply</label></div>)}</>}
      </div>)}</div>
    </section>
  )
}

const EDIT = [['balance', 'Balance'], ['overdue', 'Overdue'], ['limit', 'Credit limit'], ['emi', 'EMI']] as const
const DATES = [['opened', 'Opened'], ['closed', 'Closed'], ['lastPayment', 'Last payment'], ['reported', 'Reported']] as const
function AccountRow({ r, a, store }: { r: Report; a: Account; store: Reports }) {
  const set = (patch: Partial<Account>) => store.editAccount(r.id, a.id, patch)
  const late = a.history.filter((m) => isLate(m.code)).length
  return (
    <div className="line">
      <details><summary><span><b>{a.lender}</b> {a.type.toLowerCase()}</span><span className="soft">{a.closed ? `closed ${showDate(a.closed)}` : `${rupees(a.balance ?? 0)} owed`}{late ? `, ${late} late ${late === 1 ? 'mark' : 'marks'}` : ''}</span></summary>
        <div className="fields">
          {EDIT.filter(([k]) => (k === 'limit' ? isCard(a) : k === 'emi' ? !isCard(a) : true)).map(([k, label]) => <label key={k} className="field" htmlFor={`${r.id}${a.id}${k}`}><span>{label}</span><span className="input"><i>₹</i><input id={`${r.id}${a.id}${k}`} type="number" min={0} value={a[k] ?? ''} onChange={(e) => set({ [k]: e.target.value === '' ? undefined : +e.target.value })} /></span></label>)}
          {DATES.map(([k, label]) => <label key={k} className="field" htmlFor={`${r.id}${a.id}${k}`}><span>{label}</span><span className="input"><input id={`${r.id}${a.id}${k}`} type="date" value={a[k] ?? ''} onChange={(e) => set({ [k]: e.target.value || undefined })} /></span></label>)}
        </div>
        <p className="soft">{[a.number && `Account ${a.number}`, a.ownership, a.status, a.sanctioned !== undefined && `${isCard(a) ? 'Highest used' : 'Loan amount'} ${rupees(a.sanctioned)}`, `${a.history.length} months of history`].filter(Boolean).join(' · ')}</p>
      </details>
      <label className="mine"><input type="checkbox" checked={!!a.notMine} onChange={(e) => set({ notMine: e.target.checked })} />Not mine</label>
    </div>
  )
}

function MoneyForm({ store, onPlan }: { store: Reports; onPlan: (m: Money) => void }) {
  const [m, setM] = useState<Partial<Money>>(store.money ?? (store.demo ? { cash: 32_000, salary: 52_000, salaryDay: 1, living: 11_000, rent: 12_000 } : { salaryDay: 1 }))
  const fields: [keyof Money, string, boolean][] = [['salary', 'Monthly take-home', true], ['salaryDay', 'Paid on day', false], ['cash', 'In the bank now', true], ['rent', 'Rent', true], ['living', 'Daily life, per month', true]]
  const ok = (m.salary ?? 0) > 0 && (m.salaryDay ?? 0) >= 1 && (m.salaryDay ?? 0) <= 31 && m.cash !== undefined && m.living !== undefined
  return (
    <section className="wrap"><div className="checkin"><h2>Now plan the rest</h2>
      <p>Mistakes are free to fix. For what you do owe, CreditManager plans which bill to pay, how much and on which day. Your report cannot tell it five things:</p>
      <form className="money" onSubmit={(e) => { e.preventDefault(); if (ok) { const all = { rent: 0, ...m } as Money; store.setMoney(all); onPlan(all) } }}>
        {fields.map(([k, label, money]) => <label key={k} className="field" htmlFor={`m-${k}`}><span>{label}</span><span className="input">{money && <i>₹</i>}<input id={`m-${k}`} type="number" inputMode="numeric" min={0} value={m[k] ?? ''} onChange={(e) => setM({ ...m, [k]: e.target.value === '' ? undefined : +e.target.value })} /></span></label>)}
        <button type="submit" disabled={!ok}>Make my plan</button>
      </form>
      <p className="soft">It uses your real balances, limits and EMIs, and leaves out entries you say are wrong. Due dates and card interest are not on a report, so check those in the plan.</p></div></section>
  )
}

function LetterBox({ claim, kind, filed, store, onClose }: { claim: Claim; kind: LetterKind; filed: boolean; store: Reports; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [copied, setCopied] = useState('')
  const text = letter(kind, claim, new Date())
  const desk = DESKS[claim.findings[0].bureau]
  useEffect(() => { ref.current?.showModal() }, [])
  const copy = async () => {
    try { await navigator.clipboard.writeText(`Subject: ${text.subject}\n\n${text.body}`); setCopied('Copied') } catch { setCopied('Could not copy. Select the text instead.') }
  }
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="letter-title">
      <h2 id="letter-title">{kind === 'complain' ? 'Your complaint' : kind === 'claim' ? 'Your compensation claim' : 'Your Ombudsman complaint'}</h2>
      <p className="soft">{kind === 'ombudsman' ? <>File it free at <a href={OMBUDSMAN}>cms.rbi.org.in</a>. <a href="https://kotakinsights.substack.com/p/paid-off-loan-closure-noc-credit-report-rbi-ombudsman">89% of complaints</a> were turned away in 2025-26 without being judged, often on procedure, so attach your first complaint and any reply. It cannot rule on how a score is calculated.</> : <>Send it to {claim.findings[0].bureau}: <a href={desk.url}>dispute page</a>. {desk.how} {claim.findings[0].kind !== 'birth' && 'Email a copy to the lender. '}Read it first and fill in the blanks.</>}</p>
      <pre tabIndex={0}>{`Subject: ${text.subject}\n\n${text.body}`}</pre>
      <div className="row"><button type="button" onClick={copy}>Copy</button><button type="button" className="text" onClick={() => save('creditmanager-letter.pdf', letterPdf(text.subject, `Subject: ${text.subject}\n\n${text.body}`), 'application/pdf')}>Save as PDF</button><button type="button" className="text" onClick={() => save('creditmanager-letter.txt', `Subject: ${text.subject}\n\n${text.body}`, 'text/plain')}>Save as a file</button><span role="status">{copied}</span>
        {!filed && <button type="button" onClick={() => { store.file({ ...claim, filed: store.today }); ref.current?.close() }}>I sent it, start the clock</button>}
        <button type="button" className="text" onClick={() => ref.current?.close()}>Close</button></div>
    </dialog>
  )
}
