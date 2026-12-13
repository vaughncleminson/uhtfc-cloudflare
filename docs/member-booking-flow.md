# Member booking flow (no payment) — code path and D1 writes

Purpose: show exactly which SQLite (D1) rows one successful member booking creates, so a duplicate
booking and its related data can be found and removed by hand.

Scope: a logged-in **member** booking with `totalAmount = 0` (`paymentStatus = 'not-required'`).
Paid / non-member bookings differ (see "Differences" at the end).

Reference rows:

- Clean booking: `bookings.id = 148` (Vaughn Cleminson-Test, Test Location, 4 Dec 2026)
- Faulty booking: `bookings.id = 135` (Keith MacQuillin, Lake Isabella, 29 Nov 2026). Rows in
  `bookings` and `booking_history` have already been partly deleted.

## 1. Code flow

1. **Frontend** `src/frontend/components/forms/bookingForm.tsx` builds a `Booking` product in the
   Jotai `order` atom and sends the user to `/checkout`.
2. **Frontend** `src/frontend/components/forms/orderForm.tsx` `submit()` POSTs `{ order }` to
   `/api/checkout`. Nothing is written to the database yet.
3. **API** `src/app/(payload)/api/checkout/route.ts` `POST`:
   1. Authenticates the user. `order.userId` and every booking's `userId` must equal the
      authenticated user.
   2. Rejects if `users.arrears_amount > 0`.
   3. Reads, with no writes: all `booking_history` rows (`limit: 0`), enabled `locations`, and the
      `settings` global.
   4. For each booking, runs `validateBookingDates()` (`src/admin/utils/validateBookingDates.ts`).
      If the location is unavailable or has too few rods, it returns the reason and stops.
   5. If `order.totalAmount === 0` and the order has a booking product, it sets
      `paymentStatus = 'not-required'` and calls `createOrderEntries(order)` (the writes, section 2).
   6. `sendBookingEmails()` sends a confirmation email to the member and, if configured, to the
      landowner. Each send writes an `email_audit_logs` row.
   7. It returns `{ success: true, checkout.redirectUrl: /checkout?status=success&orderId=… }`.
4. **Frontend** `orderForm.tsx` handles the `status=success` redirect in a `useEffect`. It POSTs
   `{ orderId, userId }` to `/api/payment-success` (unauthenticated; it trusts the body), then
   shows "Booking successful". For a free order this route only **updates** rows: it re-saves
   the order's `bookings` with `active=true` (already true). It then tries to update a `payments`
   row, which does not exist for free orders, so `id` is undefined. That call probably throws and
   the route returns 500, which the frontend ignores. It creates no rows. Because the effect
   depends on `[status, orderId, order, user, …]`, it can fire more than once per visit.

## 2. Writes, in order (`createOrderEntries`)

Payload `create` calls run one after another, with **no transaction** and **no uniqueness check**
on user + location + date.

| # | Table | Rows | Notes |
|---|-------|------|-------|
| 1 | `orders` | 1 | `payment_status='not-required'`, `total_amount=0`. The `products` JSON column holds a **full snapshot of the booking** (anglers, vehicle, location, date). `orders.id` is the order id. |
| 1a | `orders_line_items` | 0..n | One row per line item. FK `_parent_id → orders.id`, cascade delete. |
| 2 | `bookings` | 1 per booking product | `active=1` (because not-required). `order_id = orders.id`, `user_id`, `location_id`, `location_name`, `date`, `public_id` (random UUID, unique), `role`, vehicle fields, `total_amount`. A `beforeChange` hook runs first and checks the arrears and outstanding-catch-return gates. |
| 2a | `bookings_anglers` | 1 per angler | FK `_parent_id → bookings.id`, cascade. |
| 2b | `bookings_line_items` | 0..n | FK `_parent_id → bookings.id`, cascade. |
| 3 | `booking_history` | 1 per booking product | `booking_id = bookings.id` (**no FK**, just a number), `location_id`, `user_id`, `order_id`, `date`, `rods_booked`, `members` / `member_guests` / `non_members` (counts of anglers by role). |
| 4 | `email_audit_logs` (+ `_to`, `_cc`, `_bcc`) | 1 per email sent | Member confirmation, plus a landowner notification if `sendLandownerEmail` is set. No FK to the booking; match on `subject` / `to`. |

Payload also touches these tables, which are not part of the booking data:

- `payload_locked_documents_rels` and `payload_preferences*`. These hold admin-panel locks and
  preferences only. Rows referencing a deleted `bookings.id` cascade away.

Not written at booking time:

- `catch_returns`. Rows are created by the daily 8 AM job `emailCatchReturnLinks`
  (`src/admin/tasks/emailCatchReturnLinks.ts`) **on the booking date**, one per `bookings` row with
  that date. A future booking has none yet. Once created, `catch_returns.booking_id → bookings.id`
  is `ON DELETE SET NULL`, so deleting a booking leaves an orphan catch return with a null
  `booking_id`.
- `payments`. Only written for paid orders.
- `users` is not modified.

## 3. Why Lake Isabella shows "Twice a month quota reached"

`validateBookingDates()` does **not** read `bookings`. It reads only **`booking_history`**.

For each location it counts `booking_history` rows where:

- `user_id` = current user
- `location_id` = that location
- the date being booked falls within `(bh.date, bh.date + 1 month)`

It then compares the count with `settings.booking_rules_same_location_booking_in_month` (default 2).
When the count is at or above the limit, the location shows "Twice a month quota reached". The
weekly rule works the same way with a 1-week window and
`booking_rules_same_location_booking_in_week` (default 1), which gives "Once a week quota reached".

Consequences for the cleanup:

- A leftover or duplicate `booking_history` row keeps blocking the member even when no matching
  `bookings` row exists.
- The reverse also holds. A `bookings` row with no `booking_history` row does not count toward
  quotas or rod capacity. This is the opposite problem: the booking is invisible to availability.
- The month window looks forward from each past booking date. Any Keith / Lake Isabella
  `booking_history` row dated roughly 29 Oct – 29 Nov that counts toward his quota will affect
  availability in the next month. Check for rows other than 135's.

## 4. Diagnostic SQL (read-only; run with `wrangler d1 execute … --command`)

```sql
-- 1. Everything for the user + location (find the user id first)
SELECT id, first_name, last_name, email FROM users WHERE last_name LIKE 'MacQuillin%';

SELECT id, order_id, user_id, location_id, location_name, date, active, public_id, created_at
FROM bookings WHERE user_id = :uid ORDER BY date;

SELECT id, booking_id, order_id, user_id, location_id, date, rods_booked, created_at
FROM booking_history WHERE user_id = :uid ORDER BY date;

-- 2. Duplicate bookings: same user + location + day
SELECT user_id, location_id, substr(date,1,10) AS day, count(*) n, group_concat(id) ids
FROM bookings GROUP BY 1,2,3 HAVING n > 1;

-- 3. Same check on booking_history (this is what drives the quota message)
SELECT user_id, location_id, substr(date,1,10) AS day, count(*) n, group_concat(id) ids,
       group_concat(booking_id) booking_ids
FROM booking_history GROUP BY 1,2,3 HAVING n > 1;

-- 4. Orphans: history rows whose booking no longer exists
SELECT bh.* FROM booking_history bh LEFT JOIN bookings b ON b.id = bh.booking_id
WHERE b.id IS NULL;

-- 5. Bookings with no history row (invisible to availability)
SELECT b.* FROM bookings b LEFT JOIN booking_history bh ON bh.booking_id = b.id
WHERE bh.id IS NULL;

-- 6. Orders with no bookings left, or several orders with the same snapshot
SELECT o.id, o.user_id, o.created_at, o.payment_status,
       (SELECT count(*) FROM bookings b WHERE b.order_id = o.id) AS bookings
FROM orders o WHERE o.user_id = :uid ORDER BY o.id;

-- 7. Orphan catch returns
SELECT * FROM catch_returns WHERE booking_id IS NULL AND user_id = :uid;

-- 8. Emails sent (compare with the booking creation time)
SELECT id, sent_at, subject, status FROM email_audit_logs
WHERE subject LIKE '%Lake Isabella%29%' ORDER BY sent_at;
```

Use booking 148 as the pattern. Its rows should be exactly: 1 `orders`, 1 `bookings`, N
`bookings_anglers`, 1 `booking_history` (`booking_id=148`, same `order_id`), and 1–2
`email_audit_logs`.

## 5. Removal order for a duplicate (once identified)

Take a D1 export first. Then:

1. Decide which duplicate to keep, and **keep its `orders`, `bookings` and `booking_history`
   rows together** (same `order_id`).
2. For the unwanted booking, remove `booking_history` (match `booking_id` and `order_id`), then
   `bookings`. `bookings_anglers` and `bookings_line_items` cascade.
3. Remove its `orders` row if that order has no other bookings (`orders_line_items` cascade).
4. Optionally remove its `email_audit_logs` rows. They are history, so leaving them is harmless.
5. If a `catch_returns` row exists for it, delete that too. It will have `booking_id` NULL if the
   booking was already deleted.
6. Re-run the diagnostic queries 2–6, then check that Lake Isabella is available again on Book Now.

Prefer deleting via the Payload admin UI (`/admin/collections/bookings` etc.) where possible. Rows
deleted there go through Payload and clean up the child tables. Raw SQL deletes skip the
cascade-by-hook behaviour, but `ON DELETE CASCADE` FKs still apply if D1 foreign keys are enabled.

## 5a. Findings from the local D1 copy (prod snapshot, 13 Dec 2026 morning)

Duplicate user + location + day groups found:

| Group | Rows | Notes |
|-------|------|-------|
| User 9 (Keith), Glengariff, 18 Oct 2026 | `bookings` 89, 90, 91, 92; `booking_history` 89–92; `catch_returns` 71–74 (booking_id 91, 89, 92, 90) | All on order 104, created within 1.4 s. Order 104's `products` JSON holds **two identical** booking products, giving 2×2 = 4 rows. |
| User 9 (Keith), Lake Isabella, 29 Nov 2026 | Only `bookings` 135, `booking_history` 135 and `catch_returns` 111 remain, all on order 147 | Order 147's `products` also holds two identical booking products. Four catch-return emails went out on 29 Nov (`email_audit_logs` 1617–1620), so four rows were created and three have been deleted. |

These are the only two orders with more than one booking product. There are no orphan history rows
and no bookings without history.

Quota block for Keith / Lake Isabella: he has `booking_history` rows 120 (15 Nov) and 135 (29 Nov).
Any date within a month of both counts 2, which is the limit. Booking 135 has `active=0`, but the
quota check ignores `active`. Removing booking 135's `booking_history` row (and its `bookings` row,
order 147, catch return 111) clears the block, if 135 is the unwanted one.

## 6. Hypotheses to check later (not this session)

These are observations from the code and are **unverified** as the cause.

1. **Nested loop in `createOrderEntries`** (`checkout/route.ts` ~lines 295–333). The outer
   `for (product of products)` iterates over **all** products, and its `case 'booking'` inner loop
   iterates over **all** booking products again. An order with N booking products creates N × N
   `bookings` and `booking_history` rows (each booking product is created N times). One booking in
   the cart is fine, but two or more would duplicate. Check whether `orders.products` for Keith's
   order contains more than one booking.
2. **No uniqueness or transaction.** The availability check reads `booking_history` and writes
   later. Two concurrent or double-submitted POSTs to `/api/checkout` (e.g. double-click on
   `submit()`, retry after a timeout) both pass validation. No DB constraint prevents a second row
   for the same user + location + date.
3. **Stale `booking_history` snapshot.** The quota check applies the `isBetween` window to *past*
   history rows only, with no check on the exact same day/location. Quota rules rely on settings
   (`sameLocationBookingConsecutiveDays` blocks same-day bookings only when it is true).

## 7. Differences for paid / non-member orders

- `paymentStatus = 'payment-pending'`; `bookings.active = 0`.
- A Yoco checkout is created (`createYocoCheckout`) and a `payments` row (`status='pending'`) is
  written.
- `/api/payment-success` flips `orders.payment_status`, `bookings.active` and `payments.status`.
- `/api/cancel-order` (payment cancel/failure redirect) **deletes** the `orders`, `bookings`,
  `payments` and `booking_history` rows for that order.
- `/api/cancel-booking` (member cancels from My Bookings) only sets `bookings.active = false`.
  It does **not** delete `bookings` or `booking_history`, so a cancelled booking **still counts
  toward quotas and rod capacity**, because the quota check reads `booking_history` and ignores
  `active`. Check whether Keith cancelled a Lake Isabella booking this way: an inactive
  `bookings` row plus its `booking_history` row would produce the same symptom with no real
  duplicate.
