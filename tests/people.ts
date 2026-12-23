import { SAMPLES as DEMO } from '../src/engine/samples.ts'

/** The app's sample person and two more, so the tests cover late payments and a short history too. */
export const SAMPLES: typeof DEMO = [
  ...DEMO,
  {
    id: 'rebuilding', name: 'late payer', about: 'Missed payments and an old settled loan',
    profile: {
      score: 561, target: 680, months: 9, cash: 21_000, buffer: 6_000, salary: 58_000, salaryDay: 30, living: 11_000,
      bills: [{ id: 'b1', name: 'Rent', amount: 13_000, day: 4 }],
      cards: [
        { id: 'c1', name: 'ICICI card', limit: 75_000, balance: 58_000, spend: 2_500, rate: 0.0375, dueDay: 15, overdue: 5_400 },
        { id: 'c2', name: 'Kotak card', limit: 30_000, balance: 17_500, spend: 2_000, rate: 0.035, dueDay: 20, overdue: 0 },
      ],
      loans: [{ id: 'l1', name: 'Personal loan', emi: 6_800, dueDay: 10, monthsLeft: 14, overdue: 6_800 }],
      settled: [{ id: 's1', name: 'Consumer loan settled in 2023', shortfall: 18_000 }],
      errors: [{ id: 'e1', name: 'Late payment marked on a closed account', kind: 'late' }],
      inquiries: [3, 4, 8], lateCount: 4, monthsSinceLate: 0, oldestMonths: 60, onTime: 48,
    },
  },
  {
    id: 'starting', name: 'first-timer', about: 'First job, one card, short history',
    profile: {
      score: 694, target: 750, months: 9, cash: 46_000, buffer: 12_000, salary: 48_000, salaryDay: 1, living: 12_000,
      bills: [{ id: 'b1', name: 'PG rent', amount: 11_000, day: 5 }],
      cards: [{ id: 'c1', name: 'First card', limit: 25_000, balance: 17_000, spend: 16_000, rate: 0.036, dueDay: 22, overdue: 0 }],
      loans: [], settled: [], errors: [], inquiries: [2], lateCount: 0, monthsSinceLate: 24, oldestMonths: 8, onTime: 8,
    },
  },
]
