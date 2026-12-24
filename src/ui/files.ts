import { shelf } from './box.ts'

export const save = (name: string, body: string | Uint8Array<ArrayBuffer>, type: string) => {
  const url = URL.createObjectURL(new Blob([body], { type }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const KEYS = ['creditmanager-v1', 'creditmanager-report-v1'] as const

/** Everything CreditManager keeps in this browser, as one file. */
export function backup(): string {
  return JSON.stringify({ app: 'creditmanager', made: new Date().toISOString(), data: Object.fromEntries(KEYS.map((k) => [k, JSON.parse(localStorage.getItem(shelf(k)) ?? 'null')])) })
}

/** Checks a backup file and puts it back. Returns false, and changes nothing, if the file is not ours. */
export function restore(text: string): boolean {
  try {
    const file = JSON.parse(text)
    const plan = file?.data?.['creditmanager-v1'], report = file?.data?.['creditmanager-report-v1']
    const list = (x: unknown) => Array.isArray(x)
    const p = plan?.profile
    const planOk = !plan || (p && ['cards', 'loans', 'bills', 'settled', 'errors', 'inquiries'].every((k) => list(p[k])) && Number.isFinite(p.score) && list(plan.limits?.blocked) && plan.limits.caps && list(plan.log) && !Number.isNaN(Date.parse(plan.start)))
    const reportOk = !report || (list(report.claims) && list(report.reports) && report.reports.every((r: { accounts: unknown; enquiries: unknown }) => list(r?.accounts) && list(r?.enquiries)))
    if (file?.app !== 'creditmanager' || !(plan || report) || !planOk || !reportOk) return false
    for (const k of KEYS) if (file.data[k]) localStorage.setItem(shelf(k), JSON.stringify(file.data[k])); else localStorage.removeItem(shelf(k))
    return true
  } catch { return false }
}
