# Proposal

## Why

Venue owners need a way to fill specific open slots at a lower price. TurfOps currently derives slot prices from a ground's regular and peak rates, so changing those rates affects more than the intended slots.

## What Changes

- Let venue owners and admins apply, replace, or remove a percentage discount from one or more selected future available slots in the dashboard.
- Show the regular and discounted prices in the customer portal's slot picker, Find Slots results, and checkout.
- Use the discounted subtotal for new bookings and existing payment calculations. Check that the price approved at checkout matches the price used to create the booking.
- Preserve discounts for matching slots through schedule regeneration and preserve the price already recorded for held or booked slots.

## Capabilities

### New Capabilities

- `selected-slot-discounts` covers discount management, price display, price confirmation, and booking price snapshots for selected slots.

### Modified Capabilities

## Impact

The Owner Dashboard reuses slot list selection and actions. The customer portal and shared slot types expose the discount. Turf API adds tenant-scoped discount storage and pricing checks for the existing booking paths.

This proposal uses a percentage discount per selected occurrence. Weekly rules and coupon codes are outside its scope.
