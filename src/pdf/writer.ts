/**
 * A small PDF writer: text, lines, boxes and curves on A4 pages, built in the browser.
 * It uses the Helvetica that every PDF reader already has, so nothing is downloaded and nothing is uploaded.
 */
export type Rgb = [number, number, number]
const PLAIN = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number)
const BOLD = '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584'.split(' ').map(Number)
/** Characters outside plain English that the font has, at their code in it. */
const EXTRA: Record<string, number> = { '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '·': 183, '×': 215, 'é': 233 }

/** The font has no rupee sign, so amounts are written "Rs 5,000", as Indian bank papers often do. */
export const printable = (s: string) => s.replace(/₹\s?/g, 'Rs ').replace(/−/g, '-').replace(/[\s\u00a0]+/g, ' ').replace(/[^\x20-\x7e]/g, (c) => (c in EXTRA ? c : '?'))
const code = (c: string) => EXTRA[c] ?? c.charCodeAt(0)
export const widthOf = (s: string, size: number, bold = false) => [...printable(s)].reduce((w, c) => w + ((bold ? BOLD : PLAIN)[c.charCodeAt(0) - 32] ?? 500), 0) * size / 1000

export function wrap(s: string, size: number, width: number, bold = false): string[] {
  const out: string[] = []
  for (const part of s.split('\n')) {
    let line = ''
    for (const word of part.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (line && widthOf(next, size, bold) > width) { out.push(line); line = word } else line = next
    }
    out.push(line)
  }
  return out
}

const n = (x: number) => String(+x.toFixed(2))
export const A4 = { w: 595, h: 842 }

export class Pdf {
  private pages: string[][] = []
  private shades: { from: Rgb; to: Rgb; box: number[] }[] = []
  readonly title: string
  constructor(title: string) { this.title = title; this.page() }
  page() { this.pages.push([]) }
  get count() { return this.pages.length }
  private put(s: string, page = this.pages.length - 1) { this.pages[page].push(s) }
  private static ink = (c: Rgb, fill: boolean) => `${c.map((x) => n(x / 255)).join(' ')} ${fill ? 'rg' : 'RG'}`

  /** `y` is the baseline, measured from the top of the page. */
  text(s: string, x: number, y: number, { size = 10, bold = false, color = [13, 24, 51] as Rgb, align = 'left' as 'left' | 'right' | 'center', page }: { size?: number; bold?: boolean; color?: Rgb; align?: 'left' | 'right' | 'center'; page?: number } = {}) {
    const clean = printable(s)
    const at = align === 'left' ? x : x - widthOf(clean, size, bold) / (align === 'right' ? 1 : 2)
    const bytes = [...clean].map((c) => { const k = code(c); return k > 126 || c === '(' || c === ')' || c === '\\' ? `\\${k.toString(8).padStart(3, '0')}` : c }).join('')
    this.put(`BT ${Pdf.ink(color, true)} /${bold ? 'B' : 'R'} ${n(size)} Tf ${n(at)} ${n(A4.h - y)} Td (${bytes}) Tj ET`, page)
  }
  private rounded(x: number, y: number, w: number, h: number, r: number) {
    const t = A4.h - y, b = t - h, k = r * 0.5523
    return `${n(x + r)} ${n(t)} m ${n(x + w - r)} ${n(t)} l ${n(x + w - r + k)} ${n(t)} ${n(x + w)} ${n(t - r + k)} ${n(x + w)} ${n(t - r)} c ${n(x + w)} ${n(b + r)} l ${n(x + w)} ${n(b + r - k)} ${n(x + w - r + k)} ${n(b)} ${n(x + w - r)} ${n(b)} c ${n(x + r)} ${n(b)} l ${n(x + r - k)} ${n(b)} ${n(x)} ${n(b + r - k)} ${n(x)} ${n(b + r)} c ${n(x)} ${n(t - r)} l ${n(x)} ${n(t - r + k)} ${n(x + r - k)} ${n(t)} ${n(x + r)} ${n(t)} c h`
  }
  box(x: number, y: number, w: number, h: number, color: Rgb, r = 0) { this.put(`${Pdf.ink(color, true)} ${r ? this.rounded(x, y, w, h, Math.min(r, w / 2, h / 2)) : `${n(x)} ${n(A4.h - y - h)} ${n(w)} ${n(h)} re`} f`) }
  /** A rounded box filled from its left edge to its right. */
  shade(x: number, y: number, w: number, h: number, from: Rgb, to: Rgb, r: number) {
    this.shades.push({ from, to, box: [x, A4.h - y, x + w, A4.h - y - h] })
    this.put(`q ${this.rounded(x, y, w, h, r)} W n /S${this.shades.length - 1} sh Q`)
  }
  line(points: [number, number][], color: Rgb, width = 1, dash = '') {
    this.put(`q ${Pdf.ink(color, false)} ${n(width)} w 1 j ${dash ? `[${dash}] 0 d ` : ''}${points.map(([x, y], i) => `${n(x)} ${n(A4.h - y)} ${i ? 'l' : 'm'}`).join(' ')} S Q`)
  }
  /** Part of a ring. Angles are in turns, clockwise from the top. */
  arc(cx: number, cy: number, r: number, from: number, to: number, color: Rgb, width: number, round = false) {
    const steps = Math.max(2, Math.ceil(Math.abs(to - from) * 90))
    const at = (i: number): [number, number] => { const a = (from + ((to - from) * i) / steps) * 2 * Math.PI; return [cx + r * Math.sin(a), cy - r * Math.cos(a)] }
    this.put(`q ${round ? 1 : 0} J`); this.line(Array.from({ length: steps + 1 }, (_, i) => at(i)), color, width); this.put('Q')
  }
  area(points: [number, number][], color: Rgb) { this.put(`${Pdf.ink(color, true)} ${points.map(([x, y], i) => `${n(x)} ${n(A4.h - y)} ${i ? 'l' : 'm'}`).join(' ')} h f`) }

  bytes(): Uint8Array<ArrayBuffer> {
    const objects: string[] = []
    const add = (s: string) => objects.push(s)
    const kids = this.pages.map((_, i) => `${5 + i * 2} 0 R`)
    add('<< /Type /Catalog /Pages 2 0 R /Lang (en-IN) >>')
    add(`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`)
    const shades = this.shades.map((s, i) => `/S${i} << /ShadingType 2 /ColorSpace /DeviceRGB /Coords [${s.box.map(n).join(' ')}] /Extend [true true] /Function << /FunctionType 2 /Domain [0 1] /C0 [${s.from.map((c) => n(c / 255)).join(' ')}] /C1 [${s.to.map((c) => n(c / 255)).join(' ')}] /N 1 >> >>`).join(' ')
    const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`
    add(`<< /Font << /R ${font('Helvetica')} /B ${font('Helvetica-Bold')} >> /Shading << ${shades} >> >>`)
    add(`<< /Title (${printable(this.title).replace(/[()\\]/g, '')}) /Producer (CreditManager) >>`)
    for (const p of this.pages) {
      const body = p.join('\n')
      add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources 3 0 R /Contents ${objects.length + 2} 0 R >>`)
      add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`)
    }
    let out = '%PDF-1.4\n'
    const at = objects.map((o, i) => { const pos = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return pos })
    const table = out.length
    out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((a) => `${String(a).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${table}\n%%EOF`
    // Every character above is plain ASCII, so one character is one byte and the offsets hold.
    return Uint8Array.from(out, (c) => c.charCodeAt(0))
  }
}
