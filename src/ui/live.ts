import { useSyncExternalStore } from 'react'
import { applyLive, type Live } from '../engine/banks'

declare global { interface Window { liveRates?: Live } }

export interface RateState { status: 'asking' | 'live' | 'saved'; read?: Date; /** Banks whose own page was just read. */ banks: number }
let state: RateState = { status: 'asking', banks: 0 }
const listeners = new Set<() => void>()
const set = (next: RateState) => { state = next; listeners.forEach((f) => f()) }

/**
 * Asks our own site for today's bank rates, once. It arrives as a script because this page may not open connections,
 * and the request carries nothing about the user. Opened as a file, or offline, the saved copy stays in use.
 */
export function askForRates(): void {
  const saved = () => set({ status: 'saved', banks: 0 })
  if (import.meta.env.MODE === 'single' || !location.protocol.startsWith('http')) return saved()
  const tag = document.createElement('script')
  tag.src = '/api/rates'
  tag.async = true
  tag.onerror = saved
  tag.onload = () => {
    const live = window.liveRates
    const banks = Object.keys(live?.banks ?? {}).length
    if (!live || !banks) return saved()
    applyLive(live)
    set({ status: 'live', read: new Date(live.read), banks })
  }
  document.head.append(tag)
}

/** Redraws the component when live rates arrive. */
export const useRates = (): RateState => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => state)
