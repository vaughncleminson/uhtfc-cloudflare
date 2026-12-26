import type { Metadata } from 'next'

import configPromise from '@payload-config'
import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'

import type { Location } from '@/payload-types'
import { formatDisplayDate } from '@/utils/date'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Booking Details',
}

type BookingDetailsPageProps = {
  params: Promise<{ publicId: string }>
}

export default async function BookingDetailsPage({ params }: BookingDetailsPageProps) {
  const payload = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: await headers() })

  if (!user || user.collection !== 'users') {
    redirect('/?auth=false')
  }

  const currentUser = await payload.findByID({
    collection: 'users',
    depth: 0,
    id: user.id,
  })

  if (currentUser.committeeMember !== true) {
    notFound()
  }

  const { publicId } = await params
  const result = await payload.find({
    collection: 'bookings',
    depth: 1,
    limit: 1,
    where: {
      publicId: {
        equals: publicId,
      },
    },
  })
  const booking = result.docs[0]

  if (!booking) {
    notFound()
  }

  const member = await payload.findByID({
    collection: 'users',
    depth: 0,
    id: booking.userId,
  })
  const location =
    booking.location && typeof booking.location === 'object'
      ? (booking.location as Location).title
      : booking.locationName

  return (
    <main className="min-h-screen bg-slate-800 px-5 pb-24 pt-[120px] text-white lg:px-40">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <Link className="text-slate-300 hover:text-white" href="/dashboard">
            Back to dashboard
          </Link>
          <h1 className="text-4xl">Booking Details</h1>
        </header>

        <dl className="grid gap-px overflow-hidden border border-slate-600 bg-slate-600 sm:grid-cols-2">
          <BookingDetail
            label="Date"
            value={booking.date ? formatDisplayDate(booking.date) : '-'}
          />
          <BookingDetail label="Location" value={location || '-'} />
          <BookingDetail
            label="Booking Name"
            value={`${booking.firstName} ${booking.lastName}`.trim() || '-'}
          />
          <BookingDetail label="Mobile Number" value={member.mobileNumber || '-'} />
          <BookingDetail label="Email" value={booking.email} />
          <BookingDetail label="Role" value={booking.role || '-'} />
          <BookingDetail label="Vehicle Colour" value={booking.vehicleColour || '-'} />
          <BookingDetail label="Vehicle Model" value={booking.vehicleModel || '-'} />
          <BookingDetail label="Vehicle Registration" value={booking.vehicleRegistration || '-'} />
          <BookingDetail label="Active" value={booking.active ? 'Yes' : 'No'} />
          <div className="flex flex-col gap-2 bg-slate-800 p-4 sm:col-span-2">
            <dt className="text-sm text-slate-400">Anglers</dt>
            <dd>
              {booking.anglers.length > 0
                ? booking.anglers
                    .map(
                      (angler) =>
                        angler.fullName ||
                        `${angler.firstName || ''} ${angler.lastName || ''}`.trim(),
                    )
                    .filter(Boolean)
                    .join(', ')
                : '-'}
            </dd>
          </div>
        </dl>
      </div>
    </main>
  )
}

function BookingDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 bg-slate-800 p-4">
      <dt className="text-sm text-slate-400">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
