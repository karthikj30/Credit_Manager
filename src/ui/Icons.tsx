const PATHS = {
  home: 'M4 4h7v9H4zM13 4h7v5h-7zM13 12h7v8h-7zM4 16h7v4H4z',
  whatif: 'M5 4v6M5 14v6M12 4v3M12 11v9M19 4v9M19 17v3M3 12h4M10 9h4M17 15h4',
  ask: 'M4 5h16v11h-8l-5 4v-4H4zM12 7.5l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  shield: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  report: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  plan: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 15l2.5 2.5L16 13',
  ahead: 'M4 19h16M5 15l5-5 4 3 6-7M15 6h5v5',
  banks: 'M4 10l8-5 8 5zM6 10v7M10 10v7M14 10v7M18 10v7M4 20h16',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  pdf: 'M12 4v10M8 10.5l4 4 4-4M5 19h14',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  clash: 'M7 7l10 10M17 7L7 17',
} as const

export const Icon = ({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
)

/** A credit card with its chip and stripe. index.html has the same drawing as the tab icon. */
export const Logo = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="logo" aria-label="CreditManager, open the dashboard" onClick={onClick}><svg width={40} height={30} viewBox="0 0 40 30" aria-hidden="true"><rect x={7} y={1} width={32} height={21} rx={4} className="logo-back" /><rect x={1} y={7} width={34} height={22} rx={4.5} className="logo-card" /><rect x={6} y={13} width={8} height={6.5} rx={1.6} className="logo-chip" /><path d="M6 24.5h11M28 24.5h2.5" className="logo-line" /></svg>CreditManager</button>
)
