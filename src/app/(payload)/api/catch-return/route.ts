import config from '@payload-config'
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { CatchReturn } from '@/payload-types'
import { catchReturnSchema } from '@/frontend/schemas/catchReturnSchema'

// This API route is used to get the catch return details for a given publicId.
// The related booking is available under catchReturn.booking when populated.
export async function GET(request: NextRequest) {
  const publicId = request.nextUrl.searchParams.get('publicId')

  if (!publicId) {
    return NextResponse.json({ error: 'publicId is required' }, { status: 400 })
  }

  const payload = await getPayload({ config })

  const catchReturnResult = await payload.find({
    collection: 'catchReturns',
    where: {
      publicId: {
        equals: publicId,
      },
    },
  })

  if (catchReturnResult.totalDocs === 0) {
    return NextResponse.json({ error: 'Catch return not found' }, { status: 404 })
  }

  const catchReturn = catchReturnResult.docs[0] as CatchReturn

  return NextResponse.json({ catchReturn })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validationResult = catchReturnSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        {
          message: 'Invalid catch return payload',
          errors: validationResult.error.flatten(),
        },
        { status: 400 },
      )
    }

    const data = validationResult.data
    const payload = await getPayload({ config })

    const catchReturnResult = await payload.find({
      collection: 'catchReturns',
      where: {
        publicId: {
          equals: data.publicId,
        },
      },
      limit: 1,
    })

    if (catchReturnResult.totalDocs === 0) {
      return NextResponse.json({ message: 'Catch return not found' }, { status: 404 })
    }

    // Valid return rows are authoritative if the client sends stale nil-return state.
    // Filter out invalid return rows (quantity > 0 and length > 0), keeping only valid returns in validCatchReturn_Returns
    const validCatchReturn_Returns = data.returns.filter(
      (item) => item.quantity > 0 && item.length > 0,
    )
    const nilReturn = validCatchReturn_Returns.length === 0

    // Calculate statistics based on the normalized returns
    const total = validCatchReturn_Returns.reduce((sum, item) => sum + item.quantity, 0)
    const totalLength = validCatchReturn_Returns.reduce(
      (sum, item) => sum + item.length * item.quantity,
      0,
    )
    const averageLength = total > 0 ? Number((totalLength / total).toFixed(2)) : 0
    const largeFish = validCatchReturn_Returns.reduce(
      (max, item) => (item.length > max ? item.length : max),
      0,
    )
    //save the updated catch return data back to the database
    //set returnCompleted to true, update the returns and stats fields, and set nilReturn based on the submitted data
    const updatedCatchReturn = await payload.update({
      collection: 'catchReturns',
      id: catchReturnResult.docs[0].id,
      data: {
        booking: data.booking ?? null,
        returnCompleted: true,
        nilReturn,
        comments: data.comments ?? '',
        returns: validCatchReturn_Returns,
        stats: {
          total,
          averageLength,
          largeFish,
        },
      },
    })

    return NextResponse.json({
      message: 'Catch return submitted successfully',
      catchReturn: updatedCatchReturn,
    })
  } catch (error) {
    console.error('Error submitting catch return:', error)
    return NextResponse.json({ message: 'Failed to submit catch return' }, { status: 500 })
  }
}
