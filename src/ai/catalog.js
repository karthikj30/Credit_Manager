// What each specialist may look up. The server offers this list to the model, and the browser runs the tools.
// Plain JavaScript, so the same file works on both sides without a compile step.

/** @typedef {'score' | 'payments' | 'loans' | 'report'} AgentId */
/** @type {Record<AgentId, { name: string, job: string }>} */
export const AGENTS = {
  score: { name: 'Score', job: 'what the score is, what holds it back, what a change would do, when to apply' },
  payments: { name: 'Payments', job: 'cards, bills, what to pay and when, spare money, surprises' },
  loans: { name: 'Loans', job: 'bank rates by score, applying now or later, moving a loan' },
  report: { name: 'Report', job: 'mistakes on the credit report, complaints, rights and rules' },
}

/** @type {Record<string, { agent: AgentId, use: string }>} */
export const TOOLS = {
  score_now: { agent: 'score', use: 'score today, target, forecast by month and the chance of reaching the target' },
  holding_back: { agent: 'score', use: 'why the score is low: every factor, in points' },
  what_if: { agent: 'score', use: 'predict the score after paying some money, waiting some months on time, a higher card limit, new applications or a missed payment' },
  keep_target: { agent: 'score', use: 'how much to go above the target so it still holds on the day of applying' },
  when_to_apply: { agent: 'score', use: 'effect of new applications, and good dates for applying' },
  next_steps: { agent: 'payments', use: 'what to do this month, in order. Not for a bonus or a surprise' },
  my_cards: { agent: 'payments', use: 'each card and loan: balance, limit, share used, due day, interest' },
  spare_money: { agent: 'payments', use: 'they have a bonus, gift or extra money: which card or bill to put it on' },
  surprises: { agent: 'payments', use: 'emergencies: a hospital bill, repair or late salary. Can they still pay everything, and how much to keep aside' },
  bank_rates: { agent: 'loans', use: 'cheapest banks at this score for a home, car or personal loan, and the score that is enough' },
  now_or_wait: { agent: 'loans', use: 'is it cheaper to take a home loan now, wait, or take it now and move it later' },
  move_loan: { agent: 'loans', use: 'is moving an existing loan to a lower rate worth it. Needs amount, years and both rates' },
  report_mistakes: { agent: 'report', use: 'mistakes found on the opened credit reports and complaints already sent' },
  rules: { agent: 'report', use: 'general facts: RBI rules, disputes and deadlines, free report, settled or closed, minimum due, bureaus, score myths, repair agencies' },
}
export const TOOL_IDS = Object.keys(TOOLS)

/** The numbers a person may put in a question. Null means they did not say. */
export const INPUTS = {
  pay: 'rupees of extra money to pay or that they received',
  months: 'months to wait',
  limit: 'rupees of extra card limit',
  applications: 'new cards or loans to apply for',
  missed: 'true if they ask about missing or delaying a payment',
  loan_kind: 'home, car or personal',
  loan_amount: 'rupees of the loan',
  loan_years: 'years of the loan, or years left',
  rate_now: 'yearly rate paid now, in percent',
  rate_offer: 'yearly rate offered, in percent',
  score: 'another score they ask about, 300 to 900',
}
