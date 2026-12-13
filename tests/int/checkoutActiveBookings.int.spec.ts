// @vitest-environment node
import config from '@/payload.config'
import { getPayload, Payload } from 'payload'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

let authToken = ''

vi.mock('next/headers', () => ({
  headers: async () => new Headers({ Authorization: `JWT ${authToken}` }),
}))
vi.mock('@/admin/utils/mailerSendTemplateAdapter', () => ({ default: vi.fn(async () => {}) }))

let payload: Payload
const tag = `checkout-active-${Date.now()}`

const baseSettings = (week: number, month: number) => ({
  bookingRules: {
    allowedFutureBookingDays: 3650,
    sameLocationBookingInWeek: week,
    sameLocationBookingInMonth: month,
    sameLocationBookingConsecutiveDays: false,
    requireFMDSprayWhenBooking: false,
  },
  riversClosed: { closeDate: '2000-01-01', openDate: '2000-02-01' },
  damsClosed: { closeDate: '2000-01-01', openDate: '2000-02-01' },
})

const created = {
  users: [] as number[],
  locations: [] as number[],
}

const createLocation = async (rodLimit = 2) => {
  const location = await payload.create({
    collection: 'locations',
    context: { disableRevalidate: true },
    data: {
      title: `${tag}-loc-${created.locations.length}`,
      topic: ['trout'],
      type: 'stillwater',
      enabled: true,
      layout: [
        {
          blockType: 'locationDetails',
          rodLimit,
          membersOnly: false,
          bagLimit: '2 X 450g',
          fishingMethods: 'Bank only',
        },
      ],
    },
  })
  created.locations.push(location.id)
  return location
}

const createUser = async () => {
  const email = `${tag}-${created.users.length}@example.test`
  const user = await payload.create({
    collection: 'users',
    data: {
      email,
      firstName: 'Check',
      lastName: 'Out',
      mobileNumber: '0000000000',
      password: 'password123!',
      role: 'member',
    },
  })
  created.users.push(user.id)
  return { user, email }
}

const login = async (email: string) => {
  const result = await payload.login({
    collection: 'users',
    data: { email, password: 'password123!' },
  })
  authToken = result.token as string
}

/** Seed a Booking plus its Booking history row, as order creation would. */
const seedBooking = async (o: {
  userId: number
  locationId: number
  date: string
  active: boolean
  rods?: number
}) => {
  const booking = await payload.create({
    collection: 'bookings',
    context: { skipCatchReturnGate: true },
    data: {
      anglers: Array.from({ length: o.rods ?? 1 }, () => ({ fullName: 'Angler' })),
      date: o.date,
      email: `${tag}@example.test`,
      firstName: 'Check',
      lastName: 'Out',
      productType: 'booking',
      publicId: crypto.randomUUID(),
      userId: o.userId,
      active: o.active,
    },
  })
  await seedHistory({ ...o, bookingId: booking.id })
  return booking
}

const seedHistory = async (o: {
  userId: number
  locationId: number
  date: string
  rods?: number
  bookingId?: number
}) =>
  payload.create({
    collection: 'bookingHistory',
    data: {
      bookingId: o.bookingId,
      locationId: o.locationId,
      firstName: 'Check',
      lastName: 'Out',
      email: `${tag}@example.test`,
      userId: o.userId,
      date: o.date,
      rodsBooked: o.rods ?? 1,
    },
  })

const cartBooking = (userId: number, locationId: number, date: string, anglers = 1) => ({
  productType: 'booking',
  userId,
  firstName: 'Check',
  lastName: 'Out',
  role: 'member',
  email: `${tag}@example.test`,
  vehicleModel: 'x',
  vehicleRegistration: 'x',
  vehicleColour: 'x',
  location: locationId,
  locationName: 'Test',
  date,
  active: false,
  anglers: Array.from({ length: anglers }, () => ({ fullName: 'Angler', role: 'member' })),
  totalAmount: 0,
  lineItems: [{ displayName: 'b', description: 'b', quantity: 1, price: 0 }],
  acceptTerms: true,
})

const checkout = async (userId: number, locationId: number, date: string, anglers = 1) => {
  const { POST } = await import('@/app/(payload)/api/checkout/route')
  const res = await POST(
    new Request('http://localhost/api/checkout', {
      method: 'POST',
      body: JSON.stringify({
        order: {
          userId,
          firstName: 'Check',
          lastName: 'Out',
          role: 'member',
          email: `${tag}@example.test`,
          totalAmount: 0,
          products: [cartBooking(userId, locationId, date, anglers)],
          lineItems: [{ displayName: 'b', description: 'b', quantity: 1, price: 0 }],
        },
      }),
    }),
  )
  return (await res.json()) as { success?: boolean; available?: boolean; reason?: string }
}

describe('checkout availability only counts active Bookings', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  afterAll(async () => {
    const userIdIn = { in: created.users }
    for (const collection of ['catchReturns', 'bookings', 'bookingHistory', 'orders'] as const) {
      await payload.delete({ collection, where: { userId: userIdIn }, context: {} }).catch(() => {})
    }
    for (const id of created.locations) {
      await payload.delete({ collection: 'locations', id, context: { disableRevalidate: true } })
    }
    for (const id of created.users) await payload.delete({ collection: 'users', id })
  })

  const setup = async (week: number, month: number, rodLimit = 2) => {
    vi.spyOn(payload, 'findGlobal').mockResolvedValue(baseSettings(week, month) as never)
    const location = await createLocation(rodLimit)
    const { user, email } = await createUser()
    await login(email)
    return { location, user }
  }

  it('an inactive Booking does not count toward the weekly quota', async () => {
    const { location, user } = await setup(1, 99)
    await seedBooking({
      userId: user.id,
      locationId: location.id,
      date: '2030-03-01',
      active: false,
    })
    const res = await checkout(user.id, location.id, '2030-03-04')
    expect(res.success).toBe(true)
  })

  it('an active Booking still counts toward the weekly quota', async () => {
    const { location, user } = await setup(1, 99)
    await seedBooking({
      userId: user.id,
      locationId: location.id,
      date: '2030-03-01',
      active: true,
    })
    const res = await checkout(user.id, location.id, '2030-03-04')
    expect(res.available).toBe(false)
    expect(res.reason).toBe('Once a week quota reached')
  })

  it('inactive Bookings do not count toward the monthly quota', async () => {
    const { location, user } = await setup(99, 2)
    await seedBooking({
      userId: user.id,
      locationId: location.id,
      date: '2030-04-01',
      active: false,
    })
    await seedBooking({
      userId: user.id,
      locationId: location.id,
      date: '2030-04-08',
      active: false,
    })
    const res = await checkout(user.id, location.id, '2030-04-15')
    expect(res.success).toBe(true)
  })

  it('active Bookings count toward the monthly quota', async () => {
    const { location, user } = await setup(99, 2)
    await seedBooking({
      userId: user.id,
      locationId: location.id,
      date: '2030-05-01',
      active: true,
    })
    await seedBooking({
      userId: user.id,
      locationId: location.id,
      date: '2030-05-08',
      active: true,
    })
    const res = await checkout(user.id, location.id, '2030-05-15')
    expect(res.available).toBe(false)
    expect(res.reason).toBe('Twice a month quota reached')
  })

  it('an inactive Booking does not reduce rod capacity', async () => {
    const { location, user } = await setup(99, 99, 2)
    const { user: other } = await createUser()
    await seedBooking({
      userId: other.id,
      locationId: location.id,
      date: '2030-06-10',
      active: false,
      rods: 2,
    })
    const res = await checkout(user.id, location.id, '2030-06-10', 2)
    expect(res.success).toBe(true)
  })

  it('an active Booking reduces rod capacity', async () => {
    const { location, user } = await setup(99, 99, 2)
    const { user: other } = await createUser()
    await seedBooking({
      userId: other.id,
      locationId: location.id,
      date: '2030-07-10',
      active: true,
      rods: 2,
    })
    const res = await checkout(user.id, location.id, '2030-07-10')
    expect(res.available).toBe(false)
    expect(res.reason).toBe('Fully Booked')
  })

  it('booking history with no matching Booking does not count', async () => {
    const { location, user } = await setup(1, 99)
    await seedHistory({ userId: user.id, locationId: location.id, date: '2030-08-01' })
    await seedHistory({
      userId: user.id,
      locationId: location.id,
      date: '2030-08-02',
      bookingId: 999999999,
    })
    const res = await checkout(user.id, location.id, '2030-08-04')
    expect(res.success).toBe(true)
  })

  it('Keith scenario: active 15 Nov and inactive 29 Nov leave a later date available', async () => {
    const { location, user } = await setup(1, 2)
    await seedBooking({
      userId: user.id,
      locationId: location.id,
      date: '2030-11-15',
      active: true,
    })
    await seedBooking({
      userId: user.id,
      locationId: location.id,
      date: '2030-11-29',
      active: false,
    })
    const res = await checkout(user.id, location.id, '2030-12-04')
    expect(res.success).toBe(true)
  })
})
