import 'server-only'

import { sql } from '@payloadcms/db-d1-sqlite'
import type { Params, Payload } from 'payload'

export type BookingSummary = {
  AvgLength: number | null
  CountOfRods: number
  LocationType: string
  MaxLargeFish: number | null
  TotalCatches: number | null
}

export type RecentCatchReturn = {
  BookingsAnglersNames: string | null
  comments: string | null
  created_at: string
  id: number
  location_name: string | null
  nil_return: number | null
  return_completed: number
  stats_large_fish: number
  stats_total: number
  userId: number | null
  userName: string
  NumberOfRods: number
}

export type UpcomingBooking = {
  anglersNames: string | null
  bookingDate: string
  id: number
  locationName: string | null
  mobileNumber: string | null
  publicId: string
  vehicleColour: string | null
  vehicleModel: string | null
}

const formatDashboardDate = (date: Date) => date.toISOString().slice(0, 10)

const formatDashboardToday = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-ZA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Africa/Johannesburg',
    year: 'numeric',
  })
    .formatToParts(date)
    .reduce<Record<string, string>>((result, part) => {
      result[part.type] = part.value
      return result
    }, {})

  return `${parts.year}-${parts.month}-${parts.day}`
}

const getSelectedBoolean = (value: string | string[] | undefined) => {
  const selectedValue = Array.isArray(value) ? value[0] : value
  return selectedValue !== 'false'
}

const getSelectedDate = (value: string | string[] | undefined, fallback: Date) => {
  const date = Array.isArray(value) ? value[0] : value

  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? date
    : formatDashboardDate(fallback)
}

const getSelectedLocationId = (value: string | string[] | undefined) => {
  const selectedValue = Array.isArray(value) ? value[0] : value

  return typeof selectedValue === 'string' && /^\d+$/.test(selectedValue)
    ? selectedValue
    : undefined
}

export async function getDashboardData(
  payload: Payload,
  searchParams?: Params,
  now: Date = new Date(),
) {
  const defaultEndDate = new Date()
  const defaultStartDate = new Date(defaultEndDate)
  defaultStartDate.setDate(defaultStartDate.getDate() - 30)

  const endDate = getSelectedDate(searchParams?.endDate, defaultEndDate)
  const startDate = getSelectedDate(searchParams?.startDate, defaultStartDate)
  const requireCaughtOrComments = getSelectedBoolean(searchParams?.caughtOrComments)
  const locationId = getSelectedLocationId(searchParams?.locationId)
  const today = formatDashboardToday(now)

  const bookingSummaryQuery = sql`
    SELECT     locations.type AS LocationType,    
      sum((select count(bookings_anglers.id) from bookings_anglers 
      where bookings_anglers._parent_id = bookings.id )) AS CountOfRods,    
      SUM(catch_returns.stats_total) AS TotalCatches,   
      CAST(ROUND(sum(catch_returns.stats_average_length * catch_returns.stats_total)       
      / SUM(catch_returns.stats_total),0) AS INTEGER) AS AvgLength,    
      COALESCE(MAX(catch_returns.stats_large_fish), 0) AS MaxLargeFish  
    FROM bookings   INNER JOIN locations ON locations.id = bookings.location_id  
      LEFT JOIN catch_returns ON catch_returns.booking_id = bookings.id  
      AND catch_returns.return_completed = 1
      AND bookings.active = 1
    WHERE DATE(bookings.date) >= DATE(${startDate})
      AND DATE(bookings.date) <= DATE(${endDate})
      ${locationId ? sql`AND locations.id = ${Number(locationId)}` : sql``}
    GROUP BY locations.type
  `

  // code below is to write sql to the console for debugging purposes
  // const compiledQuery = new SQLiteAsyncDialect().sqlToQuery(bookingSummaryQuery)
  // console.log({
  //   sql: compiledQuery.sql,
  //   params: compiledQuery.params,
  // })

  const RecentCatchReturnQuery = sql`
    SELECT
      catch_returns.id,
      bookings.date AS bookingDate,
      catch_returns.created_at,
      (select count(bookings_anglers.id) from bookings_anglers 
      where bookings_anglers._parent_id = bookings.id ) as NumberOfRods,
      (SELECT GROUP_CONCAT(
        TRIM(COALESCE(bookings_anglers.first_name, '') || ' ' || COALESCE(bookings_anglers.last_name, '')),
        ', '
      )
      FROM bookings_anglers
      WHERE bookings_anglers._parent_id = bookings.id
      ORDER BY bookings_anglers._order) AS BookingsAnglersNames,
      catch_returns.nil_return,
      catch_returns.location_name,
      catch_returns.comments,
      catch_returns.user_id AS userId,
      catch_returns.stats_total,
      catch_returns.stats_large_fish,
      catch_returns.stats_average_length,
      TRIM(COALESCE(users.first_name, '') || ' ' || COALESCE(users.last_name, '')) AS userName
    FROM catch_returns
    INNER JOIN bookings ON bookings.id = catch_returns.booking_id
    LEFT JOIN users ON users.id = catch_returns.user_id
    WHERE catch_returns.return_completed = 1
        AND bookings.active = 1
        AND DATE(bookings.date) >= DATE(${startDate})
      AND DATE(bookings.date) <= DATE(${endDate})
      ${requireCaughtOrComments ? sql` AND (catch_returns.nil_return = 0 OR catch_returns.comments <> '')` : sql``}
      ${locationId ? sql`AND bookings.location_id = ${Number(locationId)}` : sql``}
    ORDER BY catch_returns.created_at DESC
  `

  const upcomingBookingsQuery = sql`
    SELECT
      bookings.id,
      bookings.public_id AS publicId,
      bookings.date AS bookingDate,
      COALESCE(bookings.location_name, locations.title) AS locationName,
      (
        SELECT GROUP_CONCAT(
          TRIM(COALESCE(bookings_anglers.first_name, '') || ' ' || COALESCE(bookings_anglers.last_name, '')),
          ', '
        )
        FROM bookings_anglers
        WHERE bookings_anglers._parent_id = bookings.id
        ORDER BY bookings_anglers._order
      ) AS anglersNames,
      users.mobile_number AS mobileNumber,
      bookings.vehicle_colour AS vehicleColour,
      bookings.vehicle_model AS vehicleModel
    FROM bookings
    LEFT JOIN locations ON locations.id = bookings.location_id
    LEFT JOIN users ON users.id = bookings.user_id
    WHERE bookings.active = 1
      AND DATE(bookings.date) >= DATE(${today})
    ORDER BY DATE(bookings.date) ASC, bookings.date ASC, bookings.id ASC
  `
  // code below is to write sql to the console for debugging purposes
  // const compiledRecentCatchReturnQuery = new SQLiteAsyncDialect().sqlToQuery(RecentCatchReturnQuery)
  // console.log({
  //   sql: compiledRecentCatchReturnQuery.sql,
  //   params: compiledRecentCatchReturnQuery.params,
  // })

  const [bookingSummaries, recentCatchReturns, upcomingBookings] = await Promise.all([
    payload.db.drizzle.all<BookingSummary>(bookingSummaryQuery),
    payload.db.drizzle.all<RecentCatchReturn>(RecentCatchReturnQuery),
    payload.db.drizzle.all<UpcomingBooking>(upcomingBookingsQuery),
  ])

  return {
    bookingSummaries,
    endDate,
    locationId,
    recentCatchReturns,
    requireCaughtOrComments,
    startDate,
    upcomingBookings,
  }
}
