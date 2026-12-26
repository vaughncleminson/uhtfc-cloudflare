import type { Params, Payload } from 'payload'
import { formatAdminURL } from 'payload/shared'
import { getDashboardData } from '@/dashboard/getDashboardData'
import { getLocationOptions } from '@/dashboard/getLocationOptions'
import { formatDisplayDate } from '@/utils/date'
import { CaughtCell } from '../CatchReturns/CaughtCell'
import { CatchReturnFilters } from './CatchReturnFilters'
import { DashboardDetailsModal } from './DashboardDetailsModal'
import { LocationFilter } from './LocationFilter'
import './AdminDashboard.scss'

type AdminDashboardProps = {
  payload: Payload
  searchParams?: Params
}

export const AdminDashboard = async ({ payload, searchParams }: AdminDashboardProps) => {
  const {
    bookingSummaries,
    endDate,
    locationId,
    recentCatchReturns: recentCatchReturnsResult,
    requireCaughtOrComments,
    startDate,
    upcomingBookings,
  } = await getDashboardData(payload, searchParams)
  const locationOptions = await getLocationOptions(payload)

  const formattedEndDate = endDate
  const formattedStartDate = startDate

  return (
    <div>
      <section aria-label="Upcoming Bookings" className="card dashboard-summary">
        <div className="dashboard-summary__heading">
          <h2>Upcoming Bookings</h2>
        </div>
        <div className="dashboard-summary__table-wrap">
          <table className="dashboard-summary__table">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Location</th>
                <th>Anglers</th>
                <th>Mobile Number</th>
                <th>Vehicle Colour</th>
                <th>Vehicle Model</th>
              </tr>
            </thead>
            <tbody>
              {upcomingBookings.map((booking) => {
                const href = formatAdminURL({
                  adminRoute: payload.config.routes.admin,
                  path: `/collections/bookings/${encodeURIComponent(String(booking.id))}`,
                })

                return (
                  <tr key={booking.id}>
                    <td className="dashboard-summary__nowrap">
                      <a href={href}>{formatDisplayDate(booking.bookingDate)}</a>
                    </td>
                    <td>{booking.locationName || '-'}</td>
                    <td>{booking.anglersNames || '-'}</td>
                    <td className="dashboard-summary__nowrap">{booking.mobileNumber || '-'}</td>
                    <td>{booking.vehicleColour || '-'}</td>
                    <td>{booking.vehicleModel || '-'}</td>
                  </tr>
                )
              })}
              {upcomingBookings.length === 0 && (
                <tr>
                  <td className="dashboard-summary__empty" colSpan={6}>
                    No bookings for today or in the future
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section aria-label="Bookings" className="card dashboard-summary">
        <div className="dashboard-summary__heading">
          <h2>
            Rods and Catches - {formatDisplayDate(startDate)} to {formatDisplayDate(endDate)}
          </h2>
          <DashboardDetailsModal endDate={formattedEndDate} startDate={formattedStartDate} />
          <LocationFilter locationId={locationId} locationOptions={locationOptions} />
        </div>

        <div className="dashboard-summary__table-wrap">
          <table className="dashboard-summary__table">
            <thead>
              <tr>
                <th>Location Type</th>
                <th>Count of Rods</th>
                <th>Total Catches</th>
                <th>Average Length</th>
                <th>Largest Fish</th>
              </tr>
            </thead>
            <tbody>
              {bookingSummaries.map((summary) => (
                <tr key={summary.LocationType}>
                  <td>{summary.LocationType}</td>
                  <td className="dashboard-summary__text">{summary.CountOfRods}</td>
                  <td className="dashboard-summary__text">{summary.TotalCatches ?? 0}</td>
                  <td className="dashboard-summary__text">{summary.AvgLength ?? 0}</td>
                  <td className="dashboard-summary__text">{summary.MaxLargeFish ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section aria-label="Latest completed catch returns" className="card dashboard-summary">
        <div className="dashboard-summary__heading">
          <h2>Catch Returns</h2>
          <CatchReturnFilters requireCaughtOrComments={requireCaughtOrComments} />
        </div>
        <div className="dashboard-summary__table-wrap">
          <table className="dashboard-summary__table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Location</th>
                <th>Anglers</th>
                <th>Caught</th>
                <th>Largest Fish</th>
                <th>Comments</th>
              </tr>
            </thead>
            <tbody>
              {recentCatchReturnsResult.map((catchReturn) => (
                <tr key={catchReturn.id}>
                  <td>
                    <a
                      href={formatAdminURL({
                        adminRoute: payload.config.routes.admin,
                        path: `/collections/catchReturns/${encodeURIComponent(String(catchReturn.id))}`,
                      })}
                    >
                      {formatDisplayDate(catchReturn.created_at)}
                    </a>
                  </td>
                  <td>{catchReturn.location_name}</td>
                  <td>{catchReturn.BookingsAnglersNames || '-'}</td>
                  <td className="dashboard-summary__nowrap">
                    <CaughtCell rowData={catchReturn} />
                  </td>
                  <td className="dashboard-summary__text">{catchReturn.stats_large_fish || ''}</td>
                  <td>{catchReturn.comments || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
