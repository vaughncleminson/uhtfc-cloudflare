// @vitest-environment node
import { filterActiveBookingHistory } from '@/admin/utils/getActiveBookingHistory'
import { validateBookingDates } from '@/admin/utils/validateBookingDates'
import type { BookingHistory, Location, Setting, User } from '@/payload-types'
import { describe, expect, it } from 'vitest'

const location = {
  id: 1,
  title: 'Lake',
  type: 'stillwater',
  layout: [{ blockType: 'locationDetails', rodLimit: 2, membersOnly: false }],
} as unknown as Location
const user = { id: 7, role: 'member' } as unknown as User
const settings = {
  bookingRules: {
    sameLocationBookingInWeek: 1,
    sameLocationBookingInMonth: 2,
    sameLocationBookingConsecutiveDays: false,
  },
  riversClosed: { closeDate: '2000-01-01', openDate: '2000-02-01' },
  damsClosed: { closeDate: '2000-01-01', openDate: '2000-02-01' },
} as unknown as Setting

const row = (date: string, bookingId = 1): BookingHistory =>
  ({ id: bookingId, bookingId, userId: 7, locationId: 1, date, rodsBooked: 1 }) as BookingHistory

const check = (date: string, history: BookingHistory[]) =>
  validateBookingDates({
    date: new Date(`${date}T00:00:00`),
    locations: [location],
    user,
    bookingSettings: history,
    settings,
  })[0]

describe('validateBookingDates quota windows', () => {
  it('weekly quota applies on day 3 after a Booking', () => {
    expect(check('2030-03-04', [row('2030-03-01')]).reason).toBe('Once a week quota reached')
  })

  it('weekly quota no longer applies exactly one week after the Booking', () => {
    expect(check('2030-03-08', [row('2030-03-01')]).available).toBe(true)
  })

  it('monthly quota applies within the month once two Bookings exist', () => {
    const res = check('2030-03-20', [row('2030-03-01', 1), row('2030-03-10', 2)])
    expect(res.reason).toBe('Twice a month quota reached')
  })

  it('monthly quota no longer applies exactly one month after the Booking', () => {
    expect(check('2030-04-01', [row('2030-03-01', 1), row('2030-03-02', 2)]).available).toBe(true)
  })
})

describe('filterActiveBookingHistory', () => {
  it('keeps only rows whose Booking is active, dropping rows with no Booking', () => {
    const rows = [
      row('2030-03-01', 1),
      row('2030-03-02', 2),
      { ...row('2030-03-03', 3), bookingId: null },
    ]
    expect(filterActiveBookingHistory(rows, [1]).map((r) => r.id)).toEqual([1])
  })
})
