// @vitest-environment node
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { getDashboardData } from '@/dashboard/getDashboardData'

let payload: Payload

const tag = `dashinactive-${Date.now()}`
const dateRange = { caughtOrComments: 'false', endDate: '1998-06-30', startDate: '1998-06-01' }

const createdIds = {
  bookings: [] as number[],
  catchReturns: [] as number[],
  locations: [] as number[],
  users: [] as number[],
}

describe('dashboard Catch Returns for inactive Bookings', () => {
  let activeCatchReturnId: number
  let inactiveCatchReturnId: number

  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    const user = await payload.create({
      collection: 'users',
      data: {
        email: `${tag}@example.test`,
        firstName: 'Dash',
        lastName: 'Inactive',
        mobileNumber: '0000000000',
        password: 'password123!',
      },
    })
    createdIds.users.push(user.id)

    const location = await payload.create({
      collection: 'locations',
      data: {
        enabled: true,
        layout: [{ blockType: 'locationHero' }],
        title: `${tag}-Water`,
        topic: ['trout'],
        type: 'stillwater',
      },
    })
    createdIds.locations.push(location.id)

    const createCompletedCatchReturn = async (active: boolean, day: string) => {
      const booking = await payload.create({
        collection: 'bookings',
        context: { skipCatchReturnGate: true },
        data: {
          active,
          anglers: [{ fullName: 'Angler One' }],
          date: `1998-06-${day}T00:00:00.000Z`,
          email: user.email as string,
          firstName: user.firstName,
          lastName: user.lastName,
          location: location.id,
          productType: 'booking',
          publicId: crypto.randomUUID(),
          userId: user.id,
        },
      })
      createdIds.bookings.push(booking.id)
      const catchReturn = await payload.create({
        collection: 'catchReturns',
        data: {
          booking: booking.id,
          publicId: crypto.randomUUID(),
          returnCompleted: true,
          stats: { averageLength: 30, largeFish: 1, total: 2 },
          userId: user.id,
        },
      })
      createdIds.catchReturns.push(catchReturn.id)
      return catchReturn.id
    }

    activeCatchReturnId = await createCompletedCatchReturn(true, '10')
    inactiveCatchReturnId = await createCompletedCatchReturn(false, '11')
  })

  afterAll(async () => {
    await Promise.all(
      createdIds.catchReturns.map((id) => payload.delete({ collection: 'catchReturns', id })),
    )
    await Promise.all(
      createdIds.bookings.map((id) => payload.delete({ collection: 'bookings', id })),
    )
    await Promise.all(
      createdIds.locations.map((id) =>
        payload.delete({ collection: 'locations', context: { disableRevalidate: true }, id }),
      ),
    )
    await Promise.all(createdIds.users.map((id) => payload.delete({ collection: 'users', id })))
  })

  it('lists only the Catch Return for the active Booking', async () => {
    const result = await getDashboardData(payload, dateRange)
    const ids = result.recentCatchReturns.map((row) => row.id)

    expect(ids).toContain(activeCatchReturnId)
    expect(ids).not.toContain(inactiveCatchReturnId)
  })

  it('does not count catches from the inactive Booking in the summary', async () => {
    const result = await getDashboardData(payload, dateRange)
    const row = result.bookingSummaries.find((summary) => summary.LocationType === 'stillwater')

    expect(row?.TotalCatches).toBe(2)
  })
})
