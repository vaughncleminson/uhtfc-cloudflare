// @vitest-environment node
import config from '@/payload.config'
import { getDashboardData } from '@/dashboard/getDashboardData'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let payload: Payload

const tag = `dashupcoming-${Date.now()}`
const now = new Date('2035-06-15T10:00:00+02:00')
const createdIds = {
  bookings: [] as number[],
  locations: [] as number[],
  users: [] as number[],
}

describe('dashboard Upcoming Bookings', () => {
  let futureBookingId: number
  let inactiveBookingId: number
  let pastBookingId: number
  let todayBookingId: number

  beforeAll(async () => {
    payload = await getPayload({ config: await config })

    const user = await payload.create({
      collection: 'users',
      data: {
        email: `${tag}@example.test`,
        firstName: 'Upcoming',
        lastName: 'Member',
        mobileNumber: '0821234567',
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

    const createBooking = async (date: string, active: boolean) => {
      const booking = await payload.create({
        collection: 'bookings',
        context: { skipCatchReturnGate: true },
        data: {
          active,
          anglers: [{ firstName: 'Guest', lastName: date.slice(8, 10) }],
          date,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          location: location.id,
          productType: 'booking',
          publicId: crypto.randomUUID(),
          userId: user.id,
          vehicleColour: 'Green',
          vehicleModel: 'Land Cruiser',
        },
      })
      createdIds.bookings.push(booking.id)
      return booking.id
    }

    pastBookingId = await createBooking('2035-06-14T00:00:00.000Z', true)
    futureBookingId = await createBooking('2035-06-20T00:00:00.000Z', true)
    inactiveBookingId = await createBooking('2035-06-16T00:00:00.000Z', false)
    todayBookingId = await createBooking('2035-06-15T00:00:00.000Z', true)
  })

  afterAll(async () => {
    await Promise.all(
      createdIds.bookings.map((id) => payload.delete({ collection: 'bookings', id })),
    )
    await Promise.all(
      createdIds.locations.map((id) =>
        payload.delete({
          collection: 'locations',
          context: { disableRevalidate: true },
          id,
        }),
      ),
    )
    await Promise.all(createdIds.users.map((id) => payload.delete({ collection: 'users', id })))
  })

  it('lists active bookings from today onward in ascending date order', async () => {
    const { upcomingBookings } = await getDashboardData(payload, undefined, now)
    const testBookings = upcomingBookings.filter((booking) =>
      createdIds.bookings.includes(booking.id),
    )

    expect(testBookings.map((booking) => booking.id)).toEqual([todayBookingId, futureBookingId])
    expect(testBookings.map((booking) => booking.id)).not.toContain(pastBookingId)
    expect(testBookings.map((booking) => booking.id)).not.toContain(inactiveBookingId)
  })

  it('returns the list fields needed by the dashboard', async () => {
    const { upcomingBookings } = await getDashboardData(payload, undefined, now)
    const booking = upcomingBookings.find((row) => row.id === todayBookingId)

    expect(booking).toMatchObject({
      anglersNames: 'Guest 15',
      locationName: `${tag}-Water`,
      mobileNumber: '0821234567',
      vehicleColour: 'Green',
      vehicleModel: 'Land Cruiser',
    })
    expect(booking?.publicId).toBeTruthy()
  })
})
