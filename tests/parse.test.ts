import { readFileSync } from 'node:fs'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { describe, expect, it } from 'vitest'
import { cleanPair, print } from '../scripts/reports'
import { parseDate, parseMoney, parseReport, tidy } from '../src/report/parse'
import { NeedsPassword, readPdf } from '../src/report/pdf'
import type { Bureau, Report } from '../src/report/types'

const file = async (path: string, password?: string) => parseReport(await readPdf(pdfjs as never, new Uint8Array(readFileSync(path)), password), 'r')

describe('values', () => {
  it('reads dates in Indian order and refuses impossible ones', () => {
    expect(parseDate('09-11-2026')).toBe('2026-11-09')
    expect(parseDate('5 Mar 2024')).toBe('2024-03-05')
    expect(parseDate('31/12/99')).toBe('1999-12-31')
    expect(parseDate('31-02-2026')).toBeUndefined()
    expect(parseDate('-')).toBeUndefined()
  })
  it('reads Indian amounts', () => {
    expect(parseMoney('₹1,20,000')).toBe(120000)
    expect(parseMoney('Rs. 4,500.75')).toBe(4500)
    expect(parseMoney('NIL')).toBeUndefined()
    expect(parseMoney('12-11-2026')).toBeUndefined()
  })
  it('tidies names in capitals', () => { expect(tidy('HDFC BANK LTD')).toBe('HDFC Bank Ltd') })
})

/** The facts that must survive being printed and read back. */
const facts = (r: Report) => ({
  bureau: r.bureau, date: r.date, score: r.score,
  accounts: r.accounts.map((a) => ({ lender: tidy(a.lender), card: /card/i.test(a.type), opened: a.opened, closed: a.closed, lastPayment: a.lastPayment, reported: a.reported, sanctioned: a.sanctioned, limit: a.limit, balance: a.balance, overdue: a.overdue, emi: a.emi, history: a.history.map((m) => m.month + m.code).sort() })),
})
describe('layouts', () => {
  for (const bureau of ['CIBIL', 'Experian', 'Equifax', 'CRIF'] as Bureau[]) for (const style of ['columns', 'pairs'] as const) for (const order of ['dmy', 'words'] as const)
    it(`${bureau}, ${style}, ${order}: 25 printed reports read back exactly`, () => {
      for (let s = 0; s < 25; s++) {
        const r = { ...cleanPair(s)[0], bureau }
        expect(facts(parseReport(print(r, style, order), 'r'))).toEqual(facts(r))
      }
    })
  it('refuses a document that is not a credit report', () => {
    expect(() => parseReport([{ text: 'Electricity bill', x: 0, y: 0, w: 80, size: 10 }], 'r')).toThrow('does not look like')
  })
})

describe('demo PDFs', () => {
  it('reads the CIBIL layout', async () => {
    const r = await file('src/demo/cibil-demo.pdf')
    expect([r.bureau, r.score, r.date, r.accounts.length, r.enquiries.length]).toEqual(['CIBIL', 642, '2026-11-20', 7, 3])
    expect(r.born).toBe('1986-08-14')
    const card = r.accounts[0]
    expect([card.limit, card.balance]).toEqual([120000, 86400])
  })
  it('reads the Experian layout', async () => {
    const r = await file('src/demo/experian-demo.pdf')
    expect([r.bureau, r.score, r.date, r.accounts.length, r.enquiries.length]).toEqual(['Experian', 671, '2026-11-18', 6, 2])
  })
  it('asks for a password, and says when it is wrong', async () => {
    await expect(file('tests/files/locked.pdf')).rejects.toMatchObject({ wrong: false })
    await expect(file('tests/files/locked.pdf', 'nope')).rejects.toBeInstanceOf(NeedsPassword)
    expect((await file('tests/files/locked.pdf', 'abc123')).accounts).toHaveLength(7)
  })
})
