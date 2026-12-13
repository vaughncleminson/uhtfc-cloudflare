import type { Booking, CatchReturn } from '@/payload-types'
import type { Payload, PayloadRequest } from 'payload'

export type CatchReturnGateResult = { blocked: false } | { blocked: true; publicId: string }

export async function getOutstandingCatchReturnGate(
  payload: Payload,
  userId: number,
  now: Date,
  req?: PayloadRequest,
): Promise<CatchReturnGateResult> {
  const catchReturns = await payload.find({
    collection: 'catchReturns',
    depth: 1,
    limit: 0,
    req,
    where: { userId: { equals: userId } },
  })

  // The relationship can come back as a bare id (unpopulated) rather than a Booking. Resolve
  // those in one query; a Booking that cannot be found is treated as inactive and ignored.
  const unpopulatedIds = [
    ...new Set(
      catchReturns.docs
        .map((catchReturn) => catchReturn.booking)
        .filter((booking): booking is number => typeof booking === 'number'),
    ),
  ]
  const resolved = new Map<number, Booking>()
  if (unpopulatedIds.length > 0) {
    const found = await payload.find({
      collection: 'bookings',
      depth: 0,
      limit: 0,
      pagination: false,
      req,
      where: { id: { in: unpopulatedIds } },
    })
    for (const booking of found.docs) resolved.set(booking.id, booking)
  }

  const withBooking = (catchReturn: CatchReturn) => ({
    catchReturn,
    booking:
      typeof catchReturn.booking === 'number'
        ? resolved.get(catchReturn.booking)
        : (catchReturn.booking as Booking | null | undefined),
  })

  const mostRecentEligible = catchReturns.docs
    .map(withBooking)
    .filter(({ booking }) => booking?.active === true)
    .map(({ booking, catchReturn }) => ({
      bookingDate: new Date(booking?.date ?? catchReturn.createdAt),
      catchReturn,
    }))
    .filter(({ bookingDate }) => bookingDate < now)
    .sort((a, b) => b.bookingDate.getTime() - a.bookingDate.getTime())[0]?.catchReturn

  if (!mostRecentEligible || mostRecentEligible.returnCompleted) {
    return { blocked: false }
  }

  return { blocked: true, publicId: mostRecentEligible.publicId }
}
