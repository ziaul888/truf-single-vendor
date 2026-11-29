# Design

## Context

`BookingQueriesService` builds public responses for both the signed receipt and My Bookings. Its eligibility helpers already account for the booking source, status, earliest slot, venue clock, and payment review. `CancelRequestService` records `cancelRequestedAt`. `BookingCancellationService` releases slots and records refunds. `StaffBookingsService` already verifies wallet payments and records when manual wallet refunds are sent. Tenant portal routes delegate to the same booking services in the venue context.

The portal currently picks its cancellation component using the eligibility flags and payment display state. The staff review queue and booking details already display a request badge. See the proposal for the customer and staff changes.

## Goals / Non-Goals

- **Goals**. Reuse the booking and payment lifecycle, derive customer-visible progress from existing records, and extend the API compatibly across the portal and staff apps.
- **Non-goals**. Changes to cancellation policy, individual-slot cancellation, new payment integrations, automated wallet transfers, new notification channels, and changes to the booking lead time.

## Decisions

### Use the venue clock and the booking record for eligibility

Compute the deadline from the earliest live slot and `cancellationCutoffHours` using the same venue-local date and minute basis as the server guard. Return the venue-local date and time with its timezone so a customer travelling across timezones sees the same deadline as venue staff. Keep the current eligibility flags and send the additional cancellation details on the receipt and My Bookings responses. Deriving the deadline in the browser from the booking time would require duplicating the venue settings and clock rules.

The portal will show the open request first, then the eligible cancel or request action, then the late cancellation message for an active booking. Use the existing venue profile's public phone or email for **Contact venue**. Revalidate an open receipt at the deadline and after any eligibility conflict, then render the current action. Refresh the booking list and receipt after mutations or when the customer returns so the server remains the source of truth.

### Derive a customer refund summary from payment records

Use the existing payment aggregation and method labels to show the collected amount before cancellation. After cancellation, group actual refunded payments by method and status and calculate amounts from the payment rows. Reuse the wallet refund due/sent logic and expose only the customer-safe amounts, methods, and recorded timestamps. The staff refund object includes the payer number and audit details, so give the public response its own projection.

For wallet payments, `refundSentAt` is the source of truth for **Refund sent**. A wallet refund without that timestamp remains **Refund pending**. A processor refund ID supports **Refund issued** for card payments. An offline payment record without a settlement signal supports **Refund recorded** with delivery status unavailable. Treat a retained payment and a booking without a successful payment distinctly. An aggregate booking payment status alone cannot represent these cases, particularly for deposits and mixed payments.

### Resolve a received wallet payment and cancellation together

Add a staff action to the existing guarded booking API for an open cancellation request with a pending wallet payment. Reuse the receipt verification and cancellation operations in a shared transaction to record the payment received, record the refund due, set the booking to cancelled, release its live slots, and write the audit events. Check the booking, request, and payment states before committing. Existing concurrent review rules and conditional updates should allow only one resolution. A competing action or stale entry should surface the current booking state and leave payments and slots consistent.

Use the new action in the staff review queue and booking details. Continue to offer **Reject** when the transfer was not received. Staff can resolve a request submitted before the customer cutoff while the pending booking and wallet review are still open, even if the cutoff or slot time passes during review. Terminal booking states continue to block this action, and elapsed slots remain unavailable to new bookings. The existing **Mark refund sent** action records the separate manual transfer. The two-step verify and cancel workflow creates an intermediate confirmed booking and can send conflicting status to the customer.

### Reuse the booking screens and their mobile layout

Keep cancellation on the signed booking confirmation screen. Reuse the existing confirmation frame, controls, mobile navigation, and theme tokens. The confirmation step should identify the affected slots, expected refund when known, and the option to keep the booking. Show a read-only status summary in My Bookings with its existing booking link. Keep pure booking reads and checkout independent of mutations. A separate cancellation page would duplicate signed-link handling and booking details.

### Balance deadline for deposit bookings

The venue can configure hours before the first slot. The server places the effective deadline at least one hour before the existing online booking cutoff and gives new deposit orders at least 30 minutes before their deadline. Nearer bookings require full payment. Capture the deadline at checkout so settings changes apply to new bookings. Show the amount, deadline, and what happens to the advance in checkout and the receipt.

Use the existing pending wallet review flow for timely submissions. A valid signed booking link can submit the TrxID. Staff verify the transfer or reject it and allow a retry until the deadline. The expiry job uses the existing cancellation service to reopen slots, keeping the verified advance for a missed deadline disclosed at checkout. If staff first verify the initial advance at or after the deadline, record its refund when expiring that booking. Pending payment submissions stay reserved during review and the job checks current state before cancelling.

Before expiry, a venue owner or admin can choose **Keep booking with balance due** on a confirmed, partially paid booking. The guarded action clears that booking's deadline and records the admin and original deadline in its activity. The same receipt then shows the ordinary pay-at-venue balance. Conditional writes keep this action consistent with concurrent balance submissions, cancellations, and expiry.

## Risks / Trade-offs

- **Stale eligibility** → Keep the server cutoff authoritative, show the updated action after a conflict, and keep a submitted request visible after the deadline passes.
- **Incorrect refund promises for older records** → Derive display states from available payment evidence and show when delivery status is unavailable. Keep existing processor refund behavior where card payment is enabled.
- **Duplicated payment or slot changes** → Test repeated actions and verify/reject/cancel races, and keep refund initiation and slot release within their existing payment and booking consistency rules.
- **Different app and API release times** → Add response fields and the new staff action compatibly. Let updated clients handle omitted details during rollout without guessing amounts, deadlines, or refund status.

## Migration Plan

The cancellation changes use the existing request and payment fields. The balance deadline adds an opt-in setting and a booking deadline column to the public and tenant schemas, with no backfill for earlier bookings. Coordinate the additive `turf-api` release with the portal and admin clients. Run the migration and release the API before enabling the new feature in the frontend. The frontend OpenSpec change records the work across both repositories.
