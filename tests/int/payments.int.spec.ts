// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, expect, it } from 'vitest'
import config from '@/payload.config'

let payload: Payload
const createdIds: number[] = []
const summary = `payment-default-sort-${Date.now()}`

beforeAll(async () => {
  payload = await getPayload({ config: await config })
})

afterAll(async () => {
  for (const id of createdIds) {
    await payload.delete({ collection: 'payments', id })
  }
})

it('defaults to newest payment date first, regardless of creation order', async () => {
  for (const date of ['2040-01-01', '2000-01-01']) {
    const payment = await payload.create({
      collection: 'payments',
      data: {
        date,
        firstName: 'Sort',
        lastName: 'Test',
        orderId: 1,
        status: 'pending',
        summary,
        totalAmount: 1,
        userId: 1,
      },
    })
    createdIds.push(payment.id)
  }

  const result = await payload.find({
    collection: 'payments',
    depth: 0,
    pagination: false,
    where: { summary: { equals: summary } },
  })

  expect(result.docs.map(({ id }) => id)).toEqual(createdIds)
})
