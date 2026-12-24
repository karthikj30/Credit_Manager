/** Takes personal details out of a text before it leaves the device. */
const HIDE: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]'],
  [/\b[A-Za-z]{5}\s?\d{4}\s?[A-Za-z]\b/g, '[PAN]'],
  [/(?:\+?91[\s-]?|\b0)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, '[phone]'],
  // Card, account, Aadhaar and reference numbers: nine or more digits, with or without gaps. Amounts keep their commas.
  [/\b(?:[\dXx*]{4}[\s-]){2,4}[\dXx*]{1,4}\b/g, '[number]'],
  [/\b[A-Z]{0,6}\d{9,}\b/gi, '[number]'],
  [/[Xx*]{2,}\d{2,}/g, '[number]'],
  // A greeting or "my name is", then a word in capitals that is not a common one.
  [/\b((?:[Dd]ear|DEAR|[Hh]i|[Hh]ello|[Mm]rs?|[Mm]s|[Ss]hri|[Ss]mt|[Mm]y name is|[Mm]era naam|[Nn]ame ?:|NAME ?:)\.? +)(?!Customer|CUSTOMER|Sir|SIR|Madam|MADAM|Team|Credit|Can|What|Why|How|When|Which|Will|Should|Is|My|I\b)\p{Lu}[\p{L}.]*(?: +\p{Lu}[\p{L}.]*){0,2}/gu, '$1[name]'],
]
export const hide = (text: string) => HIDE.reduce((s, [from, to]) => s.replace(from, to), text)

const letter = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : `${String.fromCharCode(64 + Math.floor(i / 26))}${String.fromCharCode(65 + (i % 26))}`)
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Swaps the names of someone's cards, loans and lenders for "Card A", and puts them back in the answer. */
export function disguise(groups: { word: string; names: string[] }[]) {
  const pairs = groups.flatMap(({ word, names }) => [...new Set(names.filter((n) => n.trim().length > 1))].map((name, i) => ({ name, code: `${word} ${letter(i)}` })))
  const swap = (text: string, list: { from: string; to: string }[]) => {
    if (!list.length) return text
    const by = new Map(list.map((x) => [x.from.toLowerCase(), x.to]))
    const find = new RegExp(`(?<![\\p{L}\\d])(?:${[...list].sort((a, b) => b.from.length - a.from.length).map((x) => escape(x.from)).join('|')})(?![\\p{L}\\d])`, 'giu')
    return text.replace(find, (m) => by.get(m.toLowerCase()) ?? m)
  }
  return {
    out: (text: string) => swap(text, pairs.map((p) => ({ from: p.name, to: p.code }))),
    back: (text: string) => swap(text, pairs.map((p) => ({ from: p.code, to: p.name }))),
  }
}
export type Disguise = ReturnType<typeof disguise>
