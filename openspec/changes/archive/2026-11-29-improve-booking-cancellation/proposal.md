# Proposal

## Why

Customers cannot see their cancellation deadline or tell when a bKash or Nagad refund has been sent. Staff also have to confirm a booking before cancelling it when a customer asks to cancel during payment verification.

## What Changes

- Show one cancellation action on the booking details screen based on eligibility. Display the deadline in venue time and offer a venue contact action once online cancellation closes.
- Before confirmation, explain which slots will be released and show the refund amount based on payments received, including deposits. When payment is still under review, explain that the booking stays active until staff resolve the request.
- Show cancellation progress and refund status on the customer receipt and in **My Bookings**. Use the staff refund record to show when a wallet refund was sent.
- Give staff a single **Verify payment and cancel** action for an open request when they find the wallet transfer. Keep the rejection path for unreceived payments and the existing manual wallet transfer and **Mark refund sent** steps.
- Retain the venue's configured cutoff, whole-booking cancellation, and staff handling for late cancellations. New-booking availability and existing payment methods keep their current rules.
- Let venues enable a balance deadline for new deposit bookings. Customers use bKash or Nagad to pay the remainder before the first slot. The system releases overdue unpaid slots for rebooking and keeps a timely submission reserved while staff check it.
- Let venue owners and admins keep an individual booking before its balance deadline and collect the outstanding balance at the venue.

## Capabilities

### New Capabilities

- `booking-cancellation` covers customer cancellation eligibility, staff resolution of unverified wallet payments, slot release, and customer-visible refund status.

### Modified Capabilities

## Impact

- `apps/portal` booking confirmation and **My Bookings** screens, including the existing mobile app shell.
- `apps/admin` pending bookings and booking details, plus shared booking types and API clients in `packages/web-shared`.
- The sibling `turf-api` service supplies the deadline and refund summary and handles the staff resolution. This proposal records the coordinated API work in the frontend OpenSpec change.
