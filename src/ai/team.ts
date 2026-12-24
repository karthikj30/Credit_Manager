import { AGENTS, TOOLS, type AgentId } from './catalog.js'
import { check, type Checked } from './numbers.ts'
import { disguise, hide, type Disguise } from './private.ts'
import { actionsFor, NO_INPUTS, RUN, trusted, type Action, type Fact, type Found, type Go, type Inputs, type World } from './tools.ts'

export type Topic = 'credit' | 'other' | 'cheat' | 'distress'
export type Language = 'english' | 'hinglish' | 'hindi' | 'other'
/** What the screen shows while the team works. */
export type Stage = 'reading' | 'working' | 'writing' | 'checking'
export interface Answer {
  text: string
  facts: Fact[]
  actions: Action[]
  agents: AgentId[]
  go?: Go
  shift?: Found['shift']
  /** Sentences the number check took out. */
  removed: Checked['removed']
  /** The tools that ran. */
  tools: string[]
  /** Written by the model, or put together by our own code. */
  by: 'ai' | 'us'
  /** Why the model did not write it. */
  why?: string
  /** The inputs read from the question, for the person to check. */
  read: string[]
}

export type Send = (job: string, input: Record<string, string>) => Promise<Record<string, unknown>>
/** Asks our own server. It holds the key and passes the text on to the model. */
export const send: Send = async (job, input) => {
  const res = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, ...input }), signal: AbortSignal.timeout(45_000) })
  if (!res.ok) throw new Error(res.status === 429 ? 'slow' : 'busy')
  return res.json()
}

/** Used when the person has switched the AI off: nothing leaves the device and our own code answers. */
export const silent: Send = async () => { throw new Error('off') }
const reason = (e: unknown) => { const m = e instanceof Error ? e.message : ''; return m === 'off' ? 'The AI is switched off' : m === 'slow' ? 'You asked many questions in a short time' : 'The AI is busy or its free daily limit is used up' }

const FIXED: Record<Exclude<Topic, 'credit'> | 'blocked', string> = {
  other: 'I can only help with credit scores, reports, cards, loans and bills. Try asking about one of those.',
  cheat: 'I can’t help hide a debt, fake papers or remove a true entry. It can be a crime, and it can hurt your credit for years. I can help you fix real mistakes and raise your score the honest way.',
  distress: 'I’m sorry things feel this heavy. Debt can be worked out, and you do not have to do it alone. Please talk to someone now: Tele-MANAS is free, day and night, on 14416. In immediate danger, call 112. If a collector threatens you, you can complain to the lender and then to the RBI Ombudsman at cms.rbi.org.in.',
  blocked: 'That looked like an attempt to change how I work, so I did not send it on. Ask me about your score, cards, loans or report instead.',
}

/** Without the model: words that point to a tool. Also catches what the model may miss. */
const HINTS: [RegExp, string][] = [
  [/suicid|kill myself|end my life|marna chaht|jeena nahi|आत्महत्या|मरना/i, 'distress'],
  [/mistake|wrong|error|galat|dispute|complain|report/i, 'report_mistakes'], [/ombudsman|rule|right|settled|free report|rbi|minimum due|bureau|agency/i, 'rules'],
  [/why|low|holding|hurt|kam (?:hai|kyu)|kyu|kyon/i, 'holding_back'], [/now,? or|or wait|should i wait|abhi|apply now|later/i, 'now_or_wait'], [/what if|if i|agar|miss/i, 'what_if'],
  [/bonus|extra|spare|which card|kaunsa card/i, 'spare_money'], [/surprise|emergenc|hospital|medical|repair|safe/i, 'surprises'],
  [/bank|rate|home loan|car loan|personal loan|interest/i, 'bank_rates'],
  [/when.*apply|new card|apply/i, 'when_to_apply'], [/this month|what should i|do first|next|kya karu/i, 'next_steps'], [/card|limit|emi|due/i, 'my_cards'], [/score|reach|target/i, 'score_now'],
]
/** Plain signs that a question belongs here, for when the small model wrongly turns one away. */
const OURS = /\b(?:score|cibil|credit|loans?|emis?|cards?|bills?|dues?|repair|hospital|bonus|my plan|instal?ments?)\b|लोन|स्कोर|कार्ड/i
/** Hindi typed in English letters. */
const HINDI_WORDS = /\b(?:mera|meri|mere|mujhe|kya|kyun?|kyon|kab|kaise|kitn[ae]|kaunsa|karu|karna|karun|hai|hain|hoga|hogi|chahiye|agar|paas|bharu|bhai|nahi|main|mein|toh)\b/gi
export const tongue = (q: string, said: unknown): Language => (/[\u0900-\u097f]/.test(q) ? 'hindi' : said === 'hinglish' || (q.match(HINDI_WORDS)?.length ?? 0) >= 2 ? 'hinglish' : 'english')
export const guess = (q: string) => HINTS.filter(([p]) => p.test(q)).map(([, t]) => t)

/** Fills the gaps a small model leaves: an amount in the question always deserves an answer about that amount. */
export function settle(tools: string[], i: Inputs, question = ''): string[] {
  const out = [...new Set(tools.filter((t) => Object.hasOwn(TOOLS, t)))]
  if (/hospital|emergenc|surprise bill|medical|repair/i.test(question) && !out.includes('surprises')) out.unshift('surprises')
  if (i.pay && !out.some((t) => t === 'spare_money' || t === 'what_if')) out.unshift(i.months || i.applications || i.missed || i.limit ? 'what_if' : 'spare_money')
  return out.slice(0, 3)
}

const said = (i: Inputs): string[] => [
  i.pay && `₹${i.pay.toLocaleString('en-IN')} to pay`, i.months && `${i.months} month${i.months === 1 ? '' : 's'}`, i.limit && `₹${i.limit.toLocaleString('en-IN')} more limit`, i.applications && `${i.applications} new application${i.applications === 1 ? '' : 's'}`,
  i.missed && 'a missed payment', i.loan_kind && `${i.loan_kind} loan`, i.loan_amount && `₹${i.loan_amount.toLocaleString('en-IN')} loan`, i.loan_years && `${i.loan_years} years`, i.rate_now && `${i.rate_now}% now`, i.rate_offer && `${i.rate_offer}% offered`, i.score && `score ${i.score}`,
].filter((x): x is string => !!x)

/** Every name on the person's file, so that none of them leaves the device. */
export function maskFor(w: World): Disguise {
  const p = w.plan.ctx.profile
  return disguise([
    { word: 'Card', names: p.cards.map((c) => c.name) }, { word: 'Loan', names: p.loans.map((l) => l.name) }, { word: 'Old debt', names: p.settled.map((s) => s.name) }, { word: 'Bill', names: p.bills.map((b) => b.name).filter((n) => !/^rent$/i.test(n)) },
    { word: 'Entry', names: p.errors.map((e) => e.name) }, { word: 'Lender', names: w.reports.flatMap((r) => [...r.accounts.map((a) => a.lender), ...r.enquiries.map((e) => e.lender)]) },
  ])
}

/** A model sometimes returns a word or two. That is no answer. */
const SHORT = 12
const numbered = (facts: Fact[]) => facts.map((f) => `- ${f.text}`).join('\n').slice(0, 4900)
const steps = (a: Action[]) => a.map((x) => `${x.id}: ${x.title}`).join('\n').slice(0, 1100)
/** Only ids the plan really has, best first. */
const chosen = (ids: unknown, all: Action[]) => [...new Set(Array.isArray(ids) ? ids : [])].map((id) => all.find((a) => a.id === id)).filter((a): a is Action => !!a).slice(0, 3)
const plainly = (facts: Fact[]) => facts.slice(0, 4).map((f) => f.text).join('\n')

/** One question, from start to finish. `tell` reports progress, `ask` can be swapped in tests. */
export async function answer(question: string, w: World, earlier: string[], tell: (s: Stage, agents: AgentId[]) => void, ask: Send = send): Promise<Answer> {
  const mask = maskFor(w)
  const words = mask.out(hide(question.trim())).slice(0, 500)
  const fixed = (text: string): Answer => ({ text, facts: [], actions: [], agents: [], tools: [], removed: [], by: 'us', read: [] })
  if (guess(question).includes('distress')) return fixed(FIXED.distress)
  tell('reading', [])
  let inputs = NO_INPUTS, tools: string[] = [], language: Language = 'english', why: string | undefined
  try {
    const r = await ask('route', { question: words, earlier: mask.out(hide(earlier.slice(-2).join(' / '))).slice(0, 400) })
    if (r.blocked) return fixed(FIXED.blocked)
    if (r.topic === 'cheat' || r.topic === 'distress' || (r.topic === 'other' && !OURS.test(question))) return fixed(FIXED[r.topic])
    inputs = trusted((r.inputs ?? {}) as Partial<Inputs>, question)
    tools = settle(Array.isArray(r.tools) ? (r.tools as string[]) : [], inputs, question)
    language = tongue(question, r.language)
  } catch (e) { why = reason(e) }
  if (!tools.length) tools = guess(question).filter((t) => t !== 'distress').slice(0, 2)
  if (!tools.length) tools = ['score_now']
  const agents = [...new Set(tools.map((t) => TOOLS[t].agent))]
  tell('working', agents)
  const found = tools.map((t) => RUN[t](w, inputs))
  const facts = found.flatMap((f) => f.facts), all = actionsFor(w)
  const base = { facts, agents, tools, go: found[0].go, shift: found.find((f) => f.shift)?.shift, read: said(inputs) }
  const ours = (because: string, removed: Checked['removed'] = []): Answer => ({ ...base, text: plainly(facts), actions: tools.includes('next_steps') ? all.slice(0, 3) : [], removed, by: 'us', why: because })
  if (why) return ours(why)
  tell('writing', agents)
  try {
    const r = await ask('write', { question: words, language, facts: mask.out(numbered(facts)), steps: mask.out(steps(all)) })
    tell('checking', agents)
    const { text, removed } = check(mask.back(String(r.answer ?? '')), [...facts.map((f) => f.text), ...all.map((x) => x.title), question])
    if (text.length < SHORT) return ours('The AI’s wording did not pass our number check', removed)
    return { ...base, text, actions: chosen(r.steps, all), removed, by: 'ai' }
  } catch (e) { return ours(reason(e)) }
}

export type Mood = 'good' | 'watch' | 'act'
export interface Finding { agent: AgentId; text: string; mood: Mood; facts: Fact[]; by: 'ai' | 'us' }
/** What each specialist looks at in a full check-up. */
const DESK: Record<AgentId, string[]> = { score: ['holding_back', 'keep_target'], payments: ['next_steps', 'surprises'], loans: ['now_or_wait', 'bank_rates'], report: ['report_mistakes'] }

/** Four specialists at once, each seeing only its own facts, then the lead joins what they found. */
export async function checkup(w: World, tell: (done: Finding[]) => void, ask: Send = send): Promise<{ findings: Finding[]; lead: Answer }> {
  const mask = maskFor(w), done: Finding[] = [], all = actionsFor(w)
  const ids = Object.keys(AGENTS) as AgentId[]
  const findings = await Promise.all(ids.map(async (agent): Promise<Finding> => {
    const facts = DESK[agent].flatMap((t) => RUN[t](w, NO_INPUTS).facts)
    let one: Finding = { agent, text: facts[0].text, mood: 'watch', facts, by: 'us' }
    if (agent === 'report' && !w.reports.length) { done.push(one); tell([...done]); return one }
    try {
      const r = await ask('specialist', { agent, facts: mask.out(numbered(facts)).slice(0, 2900) })
      const { text, removed } = check(mask.back(String(r.finding ?? '')), facts.map((f) => f.text))
      // Half a finding can miss the point, so our own first fact is better than what is left of it.
      if (text.length >= SHORT && !removed.length) one = { ...one, text, mood: r.mood === 'good' || r.mood === 'act' ? r.mood : 'watch', by: 'ai' }
    } catch { /* our own first fact stands in */ }
    done.push(one); tell([...done])
    return one
  }))
  const facts = findings.map((f) => ({ text: `${AGENTS[f.agent].name}: ${f.text}` }))
  let why = 'The AI’s wording did not pass our number check'
  const base = { facts, agents: ids, tools: [], go: 'plan' as Go, read: [] }
  try {
    const r = await ask('lead', { facts: mask.out(numbered(facts)).slice(0, 2900), steps: mask.out(steps(all)) })
    const { text, removed } = check(mask.back(String(r.answer ?? '')), [...facts.map((f) => f.text), ...all.map((x) => x.title)])
    if (text.length >= SHORT) return { findings, lead: { ...base, text, actions: chosen(r.steps, all), removed, by: 'ai' } }
  } catch (e) { why = reason(e) }
  return { findings, lead: { ...base, text: 'Here is what each specialist found. The steps below come straight from your plan.', actions: all.slice(0, 3), removed: [], by: 'us', why } }
}
