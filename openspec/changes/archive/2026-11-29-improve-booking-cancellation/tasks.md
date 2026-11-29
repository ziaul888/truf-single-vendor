# Tasks

## 1. Booking API in `turf-api`

- [x] 1.1 Derive the venue-local deadline and open-request state for the signed receipt and My Bookings. Test a multi-slot booking, a cutoff on the previous day, and submissions before and at the exact deadline.
- [x] 1.2 Add the customer-safe refund summary using real payment amounts, methods, and refund records. Test unpaid and retained payments, deposits, mixed methods, wallet refunds due and sent, older records, and exclusion of payer and staff audit details.
- [x] 1.3 Add the guarded **Verify payment and cancel** action and reuse the existing rejection and wallet refund tracking paths. Test an atomic successful resolution, rejection with no transfer received, resolution after the cutoff, transaction rollback, and competing staff actions that cannot duplicate payment or slot changes.
- [x] 1.4 Verify that signed receipt links and signed-in booking lists still authorize by customer and venue. Exercise the existing cancellation, refund tracking, and booking availability suites and confirm the API accepts older clients.

## 2. Customer portal and shared types

- [x] 2.1 Extend shared API types and build one cancellation section in the existing receipt. Verify eligible direct cancellation, an unverified payment request, late contact through the published venue details, a missing contact fallback, and a stale action at the cutoff.
- [x] 2.2 Show the affected slots and collected refund amount in the confirmation step. Show request and refund progress on the receipt and in My Bookings, and refresh both after changes. Verify a wallet deposit, a repeat visit after staff marks a refund sent, and safe fallback when older API responses omit the new fields.

## 3. Staff dashboard

- [x] 3.1 Wire **Verify payment and cancel** and **Reject** to pending requests in the review queue and booking details. Verify that a successful resolution updates booking and refund views and that a conflict reloads the latest state. Verify that ordinary verification and **Mark refund sent** still work.

## 4. Integrated verification

- [x] 4.1 Run the API tests, lint, and type checks and the frontend booking tests, lint, and type checks. Record any baseline failures separately from failures introduced by this change.
- [x] 4.2 Use Playwright with test data to verify direct cancellation, cutoff, both staff resolution paths, refund progress after refresh, and reopened slot availability across the portal and admin. Check the receipt on mobile and desktop, including keyboard operation and light and dark themes. Smoke-test checkout and My Bookings with the updated API.

## 5. Balance payment deadline

- [x] 5.1 Add the venue setting, capture the deadline at checkout, and add a signed wallet balance submission. Test the cutoff boundary, existing bookings, timely submissions, and staff verification and rejection.
- [x] 5.2 Run expiry for both standalone and tenant bookings. Test release with an unpaid balance, protection during payment review, refunds when initial verification is late, and the payment/expiry race.
- [x] 5.3 Show the balance rule at checkout, the payment form and expiry state on the receipt, and the balance deadline setting in the dashboard. Verify the flow using the active API on desktop and mobile.
- [x] 5.4 Add the owner and admin action to keep one booking with its balance due at the venue. Verify role restrictions, payment and slot preservation after the prior deadline, rejection after expiry, and the dashboard and receipt flow.
