/** Whose plan is on screen. Each signed-in person gets their own shelf in this browser, and a guest gets the plain one. */
let owner = ''
export const shelf = (key: string) => (owner ? `${key}:${owner}` : key)
const KEYS = ['creditmanager-v1', 'creditmanager-report-v1']
/** Switches the shelf. Someone who signs in for the first time takes their guest work along. */
export function openShelf(id: string): void {
  if (id === owner) return
  owner = id
  if (!id) return
  try {
    if (KEYS.some((k) => localStorage.getItem(shelf(k)))) return
    const mine = JSON.parse(localStorage.getItem(KEYS[0]) ?? 'null')?.sample === 'mine' || JSON.parse(localStorage.getItem(KEYS[1]) ?? 'null')?.reports?.length
    if (mine) for (const k of KEYS) { const v = localStorage.getItem(k); if (v) { localStorage.setItem(shelf(k), v); localStorage.removeItem(k) } }
  } catch { /* storage is off or damaged */ }
}
