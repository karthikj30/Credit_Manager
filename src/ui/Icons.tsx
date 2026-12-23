const PATHS = {
  report: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  plan: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 15l2.5 2.5L16 13',
  ahead: 'M4 19h16M5 15l5-5 4 3 6-7M15 6h5v5',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  clash: 'M7 7l10 10M17 7L7 17',
} as const

export const Icon = ({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
)

/** A milestone: the yellow-capped stones that line Indian highways. */
export const Logo = () => (
  <p className="logo"><svg width={26} height={30} viewBox="0 0 26 30" aria-hidden="true"><path d="M1 30V13a12 12 0 0 1 24 0v17z" className="logo-stone" /><path d="M1 14v-1a12 12 0 0 1 24 0v1z" className="logo-cap" /><path d="M13 18v3M13 24v3" className="logo-lane" /></svg>Raasta</p>
)
