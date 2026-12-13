// @vitest-environment node
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { emailCatchReturnLinksTask } from '@/admin/tasks/emailCatchReturnLinks'

const sendEmail = vi.hoisted(() => vi.fn())
vi.mock('@/admin/utils/mailerSendTemplateAdapter', () => ({ default: sendEmail }))

let payload: Payload

const tag = `crjob-${Date.now()}`
// A date far in the past so no real data shares it.
const jobDate = '1997-03-04'

const createdIds = {
  bookings: [] as number[],
  catchReturns: [] as number[],
  users: [] as number[],
}

describe('emailCatchReturnLinks daily job', () => {
  let userId: number

  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })

    const user = await payload.create({
      collection: 'users',
      data: {
        email: `${tag}@example.test`,
        firstName: 'Job',
        lastName: 'Tester',
        mobileNumber: '0000000000',
        password: 'password123!',
      },
    })
    userId = user.id
    createdIds.users.push(user.id)
  })

  beforeEach(() => {
    sendEmail.mockReset()
  })

  afterAll(async () => {
    const found = await payload.find({
      collection: 'catchReturns',
      limit: 0,
      where: { userId: { equals: userId } },
    })
    await Promise.all(
      found.docs.map((doc) => payload.delete({ collection: 'catchReturns', id: doc.id })),
    )
    await Promise.all(
      createdIds.bookings.map((id) => payload.delete({ collection: 'bookings', id })),
    )
    await Promise.all(createdIds.users.map((id) => payload.delete({ collection: 'users', id })))
  })

  const createBooking = async (active: boolean) => {
    const booking = await payload.create({
      collection: 'bookings',
      context: { skipCatchReturnGate: true },
      data: {
        active,
        anglers: [{ fullName: 'Angler One' }],
        date: `${jobDate}T00:00:00.000Z`,
        email: `${tag}@example.test`,
        firstName: 'Job',
        lastName: 'Tester',
        productType: 'booking',
        publicId: crypto.randomUUID(),
        userId,
      },
    })
    createdIds.bookings.push(booking.id)
    return booking
  }

  const runJob = () =>
    (emailCatchReturnLinksTask.handler as (args: unknown) => Promise<unknown>)({
      input: { date: jobDate },
      req: { payload },
    })

  const catchReturnsFor = async (bookingId: number) =>
    (
      await payload.find({
        collection: 'catchReturns',
        where: { booking: { equals: bookingId } },
      })
    ).docs

  it('creates a Catch Return and sends an email for an active Booking dated today', async () => {
    const booking = await createBooking(true)

    await runJob()

    expect(await catchReturnsFor(booking.id)).toHaveLength(1)
    expect(sendEmail).toHaveBeenCalledTimes(1)
  })

  it('creates no Catch Return and sends no email for an inactive Booking dated today', async () => {
    const booking = await createBooking(false)
    // Remove the active Booking left by the previous test so only the inactive one is in play.
    for (const id of createdIds.bookings.filter((id) => id !== booking.id)) {
      await payload.update({ collection: 'bookings', id, data: { active: false } })
    }

    await runJob()

    expect(await catchReturnsFor(booking.id)).toHaveLength(0)
    expect(sendEmail).not.toHaveBeenCalled()
  })
})
