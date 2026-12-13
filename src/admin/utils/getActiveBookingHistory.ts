import type { BookingHistory } from '@/payload-types'
import type { Payload } from 'payload'

/**
 * Single definition of which Booking history rows count toward availability (weekly/monthly
 * quota, rod capacity). A row counts only when the Booking it references exists and is active.
 * Rows with no bookingId, or pointing at a missing or inactive Booking, do not count.
 *
 * Reuse this wherever availability data is loaded so callers cannot disagree.
 */
export const filterActiveBookingHistory = (
  history: BookingHistory[],
  activeBookingIds: Iterable<number>,
): BookingHistory[] => {
  const active = new Set(activeBookingIds)
  return history.filter((row) => row.bookingId != null && active.has(row.bookingId))
}

/**
 * Loads Booking history rows whose Booking is active. Joins in memory rather than using an SQL
 * `IN` list, to stay under D1's bound-parameter limit.
 */
export const getActiveBookingHistory = async (payload: Payload): Promise<BookingHistory[]> => {
  const [history, activeBookings] = await Promise.all([
    payload.find({ collection: 'bookingHistory', limit: 0, depth: 0, pagination: false }),
    payload.find({
      collection: 'bookings',
      limit: 0,
      depth: 0,
      pagination: false,
      where: { active: { equals: true } },
      select: {},
    }),
  ])
  return filterActiveBookingHistory(
    history.docs,
    activeBookings.docs.map((b) => b.id),
  )
}

/** Like {@link getActiveBookingHistory}, but logs and returns undefined on failure. */
export const getActiveBookingHistorySafe = async (
  payload: Payload,
): Promise<BookingHistory[] | undefined> => {
  try {
    return await getActiveBookingHistory(payload)
  } catch (e) {
    console.log(e)
  }
}
