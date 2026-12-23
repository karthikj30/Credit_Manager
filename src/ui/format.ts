export const rupees = (x: number) => `₹${Math.round(x).toLocaleString('en-IN')}`
export const date = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })
export const shortDate = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
export const weekday = (d: Date) => d.toLocaleDateString('en-IN', { weekday: 'short' })
export const percent = (x: number) => `${Math.round(x * 100)}%`
export const points = (x: number) => (x < 1 ? 'under 1 point' : `about ${Math.round(x)} point${Math.round(x) === 1 ? '' : 's'}`)
