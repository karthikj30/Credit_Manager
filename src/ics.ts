const stamp = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`

/** An all-day calendar file with a 9 am reminder on each day. */
export function ics(events: { id: string; on: Date; text: string; /** Days before the date to be reminded. */ early?: number }[]): string {
  const now = new Date()
  const event = (e: (typeof events)[number]) => `BEGIN:VEVENT\r\nUID:${e.id.replace(/[^a-z0-9-]/gi, '')}@creditmanager\r\nDTSTAMP:${stamp(now)}T000000Z\r\nDTSTART;VALUE=DATE:${stamp(e.on)}\r\nSUMMARY:${e.text.replace(/([,;\\])/g, '\\$1')}\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:CreditManager\r\nTRIGGER:${e.early ? `-PT${e.early * 24 - 9}H` : 'PT9H'}\r\nEND:VALARM\r\nEND:VEVENT\r\n`
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//CreditManager//EN\r\n${events.map(event).join('')}END:VCALENDAR\r\n`
}
