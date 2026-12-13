# Spec: Prevent duplicate Bookings and ignore inactive Bookings

Triage label to apply when published: `ready-for-agent`

## Problem Statement

A member (Keith MacQuillin) ended up with duplicate Bookings for the same Location on the same
day, and the Book Now page now shows Lake Isabella as unavailable ("Twice a month quota
reached") even though he has only one real Booking there. Investigation of the production data
shows three underlying faults:

1. When a cart contains more than one Booking, the order is created with every Booking created
   once per Booking in the cart (2 Bookings produce 4 rows, each with its own history row and its
   own Catch Return and email on the day). Two production orders were hit this way.
2. Nothing stops a second Booking for the same member, Location and date being created.
3. Quota and capacity checks count every Booking history row regardless of whether the Booking
   is active. A cancelled Booking (and a stray duplicate) still counts, so members are blocked
   by Bookings they can no longer see. Catch Returns have the same blind spot: cancelled
   Bookings still get a Catch Return and email, and an old Catch Return for a cancelled Booking
   can block the member from booking again.

## Solution

A Booking is created exactly once per Booking in the cart. Checkout rejects, with a clear
message, a Booking for a member, Location and date that already has an active Booking. Only
active Bookings count toward quotas, rod capacity and the Catch Return gate. The daily Catch
Return job skips inactive Bookings.

## User Stories

1. As a member, I want one Booking in my cart to create exactly one Booking, so that I am not
   double-counted against my quotas.
2. As a member, I want two different Bookings in one cart to create exactly two Bookings, so that
   multi-date checkouts work.
3. As a member, I want a clear error if I try to book a Location on a day I already have an
   active Booking there, so that I know why it was refused.
4. As a member, I want the same refusal if the duplicate is inside my own cart, so that I cannot
   submit it by mistake.
5. As a member, I want to be refused when a double-click or retry submits my checkout twice, so
   that I do not get two Bookings.
6. As a member, I want a Booking I cancelled to stop counting toward my weekly and monthly
   quota at that Location, so that I can book again.
7. As a member, I want a cancelled Booking to stop reducing the rods available at a Location,
   so that other members can use the capacity.
8. As a member, I want the Book Now page and the checkout validation to agree on what is
   available, so that I never see a date as available and then get refused.
9. As a member, I do not want a Catch Return email or Catch Return for a Booking I cancelled, so
   that I am not asked to report on a visit that did not happen.
10. As a member, I do not want an old Catch Return for a cancelled Booking to block me from
    booking, so that cancelling never leaves me locked out.
11. As a member, I still want an outstanding Catch Return for an active, past Booking to block
    new Bookings, so that the club rule is preserved.
12. As a club administrator, I want duplicate Bookings prevented at the source, so that I do not
    have to hand-edit the database.
13. As a club administrator, I want the existing duplicate data (Keith's Booking rows and the
    18 Oct Glengariff group) left untouched by this change, so that I can clean it up
    deliberately with the data cleanup doc.
14. As a club administrator, I want existing Catch Returns for inactive Bookings left in place,
    so that no history is lost.
15. As a landowner, I want one notification per real Booking, so that I am not sent duplicates.
16. As a developer, I want a single place that decides which Bookings count for availability, so
    that Book Now and checkout cannot diverge.
17. As a developer, I want the rule covered by tests at the checkout seam, so that a regression
    in order creation is caught.

## Implementation Decisions

- **Order creation:** each Booking product in the order creates one Booking and one Booking
  history row. The existing nested iteration is removed.
- **Duplicate guard at checkout:** before creating any rows, checkout rejects an order if (a)
  two Bookings in the cart share the same member, Location and date, or (b) an active Booking
  already exists for that member, Location and date. The response is an error with a clear,
  member-readable reason and an HTTP error status, and no rows are written.
- **Concurrency:** the guard reads then writes without a transaction, so two simultaneous
  submissions could still pass. A database-level uniqueness constraint is not part of this
  spec (see Further Notes).
- **Active filter:** a shared module returns the Booking history rows that count toward
  availability: those whose referenced Booking exists and is active. It joins to the Bookings
  collection in memory (not an SQL `IN` list, to stay under D1's bound-parameter limit). Both
  the checkout handler and the Book Now page load their availability data through it. The pure
  availability function itself does not change.
- **Pending payments:** a Booking awaiting payment is inactive and so does not hold rod
  capacity until payment succeeds. This is accepted. Failed payments are already deleted by the
  existing cancel-order flow.
- **Cancellation:** cancelling a Booking continues to only set it inactive. With the active
  filter this frees the quota and capacity.
- **Catch Return job:** the daily job that creates Catch Returns and emails links only considers
  active Bookings dated today.
- **Catch Return gate and dashboard:** the logic that finds a member's most recent eligible
  Catch Return, and the dashboard data, ignore Catch Returns whose Booking is inactive.
- **Existing data:** no migration, backfill or deletion. Existing Catch Returns for inactive
  Bookings are left as they are.
- **Domain language:** "Booking" and "Catch Return" follow `GLOSSARY.md`. "Active Booking" (a
  Booking that is not cancelled and, if paid, has been paid for) should be added to the
  glossary.

## Testing Decisions

- Good tests assert external behaviour only: the HTTP response and the rows that exist
  afterwards, not which helper functions were called.
- **Primary seam: the checkout `POST` handler**, called with an authenticated member and an
  order, against the Vitest Payload instance. Cases:
  - one Booking in cart creates exactly one Booking and one history row;
  - two different Bookings create exactly two of each;
  - two identical Bookings in the cart are rejected and nothing is written;
  - a Booking for a member, Location and date that already has an active Booking is rejected;
  - the same request is allowed when the existing Booking is inactive;
  - a cancelled (inactive) Booking does not count toward the weekly or monthly quota, or toward
    rod capacity;
  - the Keith scenario: active Lake Isabella Bookings on 15 Nov and an inactive one on 29 Nov
    leaves a further Lake Isabella date available.
- **Secondary seam: the pure availability function**, with no database, for quota window edge
  cases (week and month boundaries).
- **Catch Returns:** extend the outstanding Catch Return gate tests (inactive Booking's Catch
  Return does not block) and add a test of the daily job (an inactive Booking dated today
  creates no Catch Return and sends no email; an active one does).
- Prior art: the existing integration tests for bookings, Catch Returns and the gate in the
  integration test folder.
- No end-to-end tests.

## Out of Scope

- Cleaning up Keith's existing Booking and Booking history rows, the 18 Oct Glengariff
  duplicates, and the related Catch Returns, orders and emails. This is done by hand using
  `docs/member-booking-flow.md`.
- A database uniqueness constraint or transaction for Bookings.
- Making Booking cancellation delete rows.
- Securing the unauthenticated payment-success endpoint.
- Changing what the member sees in My Bookings.
- Backfilling or deleting existing Catch Returns for inactive Bookings.

## Further Notes

- Evidence: two orders in the production snapshot (a 4-row group on 18 Oct at Glengariff and
  the 29 Nov Lake Isabella order) each contain two identical Booking products. See
  `docs/member-booking-flow.md` section 5a.
- Remaining race: a double-submit that arrives at the same instant could still pass the guard.
  A unique index on member, Location and date for active Bookings would close it but is a
  schema change and would need a data cleanup first, so it is a candidate follow-up ticket.
- The payment-success route updates a payment that does not exist for free orders. This is
  harmless today and not changed here.
