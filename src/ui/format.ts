export const rupees = (x: number) => `₹${Math.round(x).toLocaleString('en-IN')}`
export const date = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })
export const shortDate = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
export const weekday = (d: Date) => d.toLocaleDateString('en-IN', { weekday: 'short' })
export const percent = (x: number) => `${Math.round(x * 100)}%`
export const points = (x: number) => (x < 1 ? 'under 1 point' : `about ${Math.round(x)} point${Math.round(x) === 1 ? '' : 's'}`)
export const shortRupees = (v: number) => {
  const n = Math.abs(v), sign = v < 0 ? '−' : ''
  return n < 1 ? '₹0' : n >= 100_000 ? `${sign}₹${+(n / 100_000).toFixed(1)}L` : n >= 1000 ? `${sign}₹${+(n / 1000).toFixed(1)}K` : `${sign}₹${Math.round(n)}`
}
