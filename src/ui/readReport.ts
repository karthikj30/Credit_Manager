import cibilDemo from '../demo/cibil-demo.pdf?inline'
import cibilLater from '../demo/cibil-demo-later.pdf?inline'
import experianDemo from '../demo/experian-demo.pdf?inline'
import { parseReport } from '../report/parse'
import { readPdf } from '../report/pdf'
import type { Report } from '../report/types'

/** pdf.js is large, so it loads only when someone opens a report. */
type PdfJs = typeof import('pdfjs-dist')
let loading: Promise<{ pdfjs: PdfJs; worker: InstanceType<PdfJs['PDFWorker']> }> | null = null
const load = () => (loading ??= (async () => {
  const [pdfjs, { default: PdfWorker }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.min.mjs') as unknown as Promise<PdfJs>,
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker&inline'),
  ])
  // One worker for every file. Giving it to pdf.js by name stops it being shut down after the first one.
  return { pdfjs, worker: new pdfjs.PDFWorker({ port: new PdfWorker() as never }) }
})())

export async function readReport(data: Uint8Array, password?: string): Promise<Report> {
  const { pdfjs, worker } = await load()
  return parseReport(await readPdf(pdfjs, data, password, worker), `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`)
}

export const DEMOS = [{ name: 'cibil-demo.pdf', url: cibilDemo }, { name: 'experian-demo.pdf', url: experianDemo }]
export const LATER = { name: 'cibil-demo-later.pdf', url: cibilLater }
/** The demo files are inside the page, so opening them needs no download. */
export const demoBytes = (url: string) => Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
