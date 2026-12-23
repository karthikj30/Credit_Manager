import type { Piece } from './parse.ts'

export class NeedsPassword extends Error { wrong: boolean
  constructor(wrong: boolean) { super("password"); this.wrong = wrong } }
export class NoText extends Error {}

type PdfJs = typeof import('pdfjs-dist')

/** Text pieces with their position on the page. Runs wherever pdf.js runs; nothing leaves the device. */
export async function readPdf(pdfjs: PdfJs, data: Uint8Array, password?: string, worker?: InstanceType<PdfJs['PDFWorker']>): Promise<Piece[]> {
  const task = pdfjs.getDocument({ data, password, worker, useSystemFonts: true, verbosity: 0 })
  const pieces: Piece[] = []
  try {
    const doc = await task.promise
    for (let page = 1; page <= doc.numPages; page++) {
      const content = await (await doc.getPage(page)).getTextContent()
      for (const it of content.items) {
        if (!('str' in it) || !it.str.trim()) continue
        const [, , c, d, x, y] = it.transform as number[]
        pieces.push({ text: it.str, x, w: it.width, y: page * 10_000 - y, size: Math.hypot(c, d) })
      }
    }
  } catch (e) {
    const { name, code } = e as { name?: string; code?: number }
    if (name === 'PasswordException') throw new NeedsPassword(code === 2)
    throw e
  } finally { void task.destroy() }
  if (pieces.length < 20) throw new NoText('This PDF has no readable text')
  return pieces
}
