// @vitest-environment node
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/admin/utils/mailerSendTemplateAdapter', () => ({ default: vi.fn(async () => {}) }))

import { POST } from '@/app/(payload)/api/checkout/route'

let payload: Payload
const tag = `checkout-${Date.now()}`
const created = {
  bookings: [] as number[],
  bookingHistory: [] as number[],
  orders: [] as number[],
  users: [] as number[],
  locations: [] as number[],
}
let originalSettings: any
let user: { id: number; email: string }
let locationId: number

const makeBooking = (date: string) => ({
  productType: 'booking',
  userId: user.id,
  firstName: 'Check',
  lastName: 'Out',
  role: 'member',
  email: user.email,
  vehicleModel: 'Car',
  vehicleRegistration: 'ABC123',
  vehicleColour: 'Red',
  location: locationId,
  locationName: 'Test Location',
  date,
  active: false,
  anglers: [{ fullName: 'Angler One', role: 'member' }],
  totalAmount: 0,
  lineItems: [] as any[],
  acceptTerms: true,
})

const makeOrder = (dates: string[]) => ({
  userId: user.id,
  firstName: 'Check',
  lastName: 'Out',
  role: 'member',
  email: user.email,
  products: dates.map(makeBooking),
  paymentStatus: null as string | null,
  totalAmount: 0,
  lineItems: [{ displayName: 'Booking', description: 'x', quantity: 1, price: 0 }],
})

const checkout = async (dates: string[]) => {
  const res = await POST(
    new Request('http://localhost/api/checkout', {
      method: 'POST',
      body: JSON.stringify({ order: makeOrder(dates) }),
    }),
  )
  return res
}

const rowsForUser = async () => {
  const bookings = await payload.find({
    collection: 'bookings',
    where: { userId: { equals: user.id } },
    limit: 0,
  })
  const history = await payload.find({
    collection: 'bookingHistory',
    where: { userId: { equals: user.id } },
    limit: 0,
  })
  for (const b of bookings.docs) if (!created.bookings.includes(b.id)) created.bookings.push(b.id)
  for (const h of history.docs)
    if (!created.bookingHistory.includes(h.id)) created.bookingHistory.push(h.id)
  const orders = await payload.find({
    collection: 'orders',
    where: { userId: { equals: user.id } },
    limit: 0,
  })
  for (const o of orders.docs) if (!created.orders.includes(o.id)) created.orders.push(o.id)
  return { bookings: bookings.docs, history: history.docs, orders: orders.docs }
}

describe('checkout POST: Booking creation', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    originalSettings = await payload.findGlobal({ slug: 'settings' })
    await payload.updateGlobal({
      slug: 'settings',
      data: {
        riversClosed: { closeDate: '2000-01-01', openDate: '2000-01-02' },
        damsClosed: { closeDate: '2000-01-01', openDate: '2000-01-02' },
        bookingRules: {
          allowedFutureBookingDays: 3650,
          sameLocationBookingInWeek: 100,
          sameLocationBookingInMonth: 100,
          sameLocationBookingConsecutiveDays: false,
          requireFMDSprayWhenBooking: false,
        },
      },
    })
    const u = await payload.create({
      collection: 'users',
      data: {
        email: `${tag}@example.test`,
        firstName: 'Check',
        lastName: 'Out',
        mobileNumber: '0000000000',
        password: 'password123!',
        role: 'member',
      } as any,
    })
    user = { id: u.id, email: u.email }
    created.users.push(u.id)
    const loc = await payload.create({
      collection: 'locations',
      data: {
        title: tag,
        topic: ['trout'],
        type: 'stillwater',
        enabled: true,
        layout: [
          {
            blockType: 'locationDetails',
            rodLimit: 50,
            bagLimit: '5',
            fishingMethods: 'Bank only',
          },
        ],
      } as any,
    })
    locationId = loc.id
    created.locations.push(loc.id)
    vi.spyOn(payload, 'auth').mockResolvedValue({ user: { ...u, collection: 'users' } } as any)
  })

  afterAll(async () => {
    await rowsForUser()
    const del = (collection: any, ids: number[]) =>
      Promise.all(ids.map((id) => payload.delete({ collection, id }).catch(() => {})))
    await del('bookingHistory', created.bookingHistory)
    await del('bookings', created.bookings)
    await del('orders', created.orders)
    await del('users', created.users)
    await del('locations', created.locations)
    await payload.updateGlobal({ slug: 'settings', data: originalSettings }).catch(() => {})
  })

  it('creates exactly one Booking and one history row for a one-Booking cart', async () => {
    const res = await checkout(['2031-03-03'])
    expect(res.status).toBe(200)
    const { bookings, history, orders } = await rowsForUser()
    expect(bookings).toHaveLength(1)
    expect(history).toHaveLength(1)
    expect(orders).toHaveLength(1)
    expect(history[0].bookingId).toBe(bookings[0].id)
    expect(history[0].orderId).toBe(orders[0].id)
  })

  it('creates exactly two Bookings and two history rows for a two-Booking cart', async () => {
    const before = await rowsForUser()
    const res = await checkout(['2031-04-04', '2031-05-05'])
    expect(res.status).toBe(200)
    const after = await rowsForUser()
    expect(after.bookings).toHaveLength(before.bookings.length + 2)
    expect(after.history).toHaveLength(before.history.length + 2)
    expect(after.orders).toHaveLength(before.orders.length + 1)
    const orderId = after.orders.find((o) => !before.orders.some((b) => b.id === o.id))!.id
    const newHistory = after.history.filter((h) => h.orderId === orderId)
    expect(newHistory).toHaveLength(2)
    expect(new Set(newHistory.map((h) => h.bookingId)).size).toBe(2)
  })

  it('rejects two identical Bookings in one cart and writes nothing', async () => {
    const before = await rowsForUser()
    const res = await checkout(['2031-06-06', '2031-06-06'])
    expect(res.status).toBe(409)
    const body = (await res.json()) as { error: string }
    expect(body.error).toMatch(/already/i)
    const after = await rowsForUser()
    expect(after.bookings).toHaveLength(before.bookings.length)
    expect(after.history).toHaveLength(before.history.length)
    expect(after.orders).toHaveLength(before.orders.length)
  })

  it('rejects a Booking when an active Booking exists for the member, Location and date', async () => {
    expect((await checkout(['2031-07-07'])).status).toBe(200)
    const before = await rowsForUser()
    const res = await checkout(['2031-07-07'])
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: string }).error).toMatch(/already/i)
    const after = await rowsForUser()
    expect(after.bookings).toHaveLength(before.bookings.length)
    expect(after.orders).toHaveLength(before.orders.length)
  })

  it('allows the same request when the existing Booking is inactive', async () => {
    expect((await checkout(['2031-08-08'])).status).toBe(200)
    const existing = (await rowsForUser()).bookings.find((b) => b.date.startsWith('2031-08-08'))!
    await payload.update({ collection: 'bookings', id: existing.id, data: { active: false } })
    const res = await checkout(['2031-08-08'])
    expect(res.status).toBe(200)
    const after = await rowsForUser()
    expect(after.bookings.filter((b) => b.date.startsWith('2031-08-08'))).toHaveLength(2)
  })

  it('treats SAST-midnight and a later time on the same SAST day as one day', async () => {
    // 2031-09-09 00:00 SAST is 2031-09-08T22:00:00Z; 10:00 SAST is 08:00Z the same SAST day.
    const first = await checkout(['2031-09-08T22:00:00.000Z'])
    expect(first.status).toBe(200)
    const second = await checkout(['2031-09-09T08:00:00.000Z'])
    expect(second.status).toBe(409)
    const dup = await checkout(['2031-09-08T22:00:00.000Z', '2031-09-09T08:00:00.000Z'])
    expect(dup.status).toBe(409)
  })
})
