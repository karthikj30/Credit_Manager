import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'
const KEY = 'creditmanager-theme'
const system = matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()
/** The person's own choice, or the phone's or computer's setting until they choose. index.html applies a saved choice before the first paint. */
const now = (): Theme => (document.documentElement.dataset.theme as Theme | undefined) ?? (system.matches ? 'dark' : 'light')
const listen = (f: () => void) => { listeners.add(f); system.addEventListener('change', f); return () => { listeners.delete(f); system.removeEventListener('change', f) } }
export const useTheme = () => useSyncExternalStore(listen, now)

export function ThemeSwitch() {
  const dark = useTheme() === 'dark'
  const flip = () => {
    const next: Theme = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem(KEY, next) } catch { /* private mode */ }
    listeners.forEach((f) => f())
  }
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Dark mode" title={dark ? 'Switch to light mode' : 'Switch to dark mode'} className="theme" onClick={flip}>
      <span className="knob" />
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx={12} cy={12} r={4.2} /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M5.6 18.4l1.5-1.5M16.9 7.1l1.5-1.5" /></svg>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z" /></svg>
    </button>
  )
}
