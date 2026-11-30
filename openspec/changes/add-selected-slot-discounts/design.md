# Design

## Context

`ground-schedule.ts` calculates the price of the entire slot, including any peak half-hours. Slot generation stores that base price in `Slot.price`. Updating a ground's schedule or rates can replace future free slot rows. Public availability publishes the stored price, and portal checkout, staff bookings, and the repeat booking generator copy slot prices into booking records. The tenant portal runs against its venue's operational schema.

## Goals / Non-Goals

Keep the existing base pricing, booking eligibility, service fee and payment rules. Allow owners and admins to reduce the rate of selected occurrences, and use the same effective price for display and booking creation. Weekly discount schedules, coupons, discount stacking and retroactive adjustments are outside this change.

## Decisions

1. **Identify discounts by the scheduled occurrence.** Store a tenant-scoped discount record keyed by ground, venue-local date, start hour, start minute, and slot duration. Retain one effective rule per occurrence. This allows a regeneration of the same slot to reuse the percentage even when the slot row ID changes. When a schedule removes or replaces the occurrence, retire the discount. Updating the base slot price directly would lose the original rate and make regeneration or removal ambiguous.
2. **Reuse the slot list for single and bulk edits.** Add an Apply discount action to an eligible row and the selected-slots toolbar. The editor previews the regular and discounted prices and supports changing or removing a discount. Apply the entire selection in one transaction after verifying the caller's venue and role, slot availability, start times and percentage. If any slot becomes ineligible, return a conflict and reload the list.
3. **Calculate the effective price in Turf API.** Keep the base amount in `Slot.price`, then calculate the effective price by multiplying that amount by the remaining percentage and rounding once. The minimum remains one minor unit if a later rate change would round an existing discount to zero. Add the base price and optional discount metadata to slot responses, with the effective price in the existing charged price field. Use the same calculation for Find Slots, ground availability, portal checkout, manual staff booking and generated series occurrences. Persist the accepted effective price using the existing `BookingSlot.price`, booking amount and payment amounts.
4. **Check the accepted quote when claiming a slot.** Have interactive portal and staff booking requests send the selected slot prices and total just reviewed. The backend computes its own price and compares the values, including the portal service fee where applicable. Staff review the initial dates of a repeat booking. Automatic extensions use each new occurrence’s effective price inside their transaction. Coordinate discount writes, rate regeneration and slot claims through locks on the affected slot rows so the price cannot change between that check and reservation. For a price change return `409 SLOT_PRICE_CHANGED` with refreshed prices for still-available slots, then require a new confirmation. If a manual wallet reference was entered, retain it in the form and route the customer to the venue for reconciliation. Use the recorded amount for existing Stripe sessions, balance collection and refunds.
5. **Read prices live at checkout.** Keep the live availability read on checkout. If a Find Slots result used a temporarily cached price, show the current API price before any payment instructions are used. Include discount information on each affected line so a mixed selection can be reviewed.

## Risks / Trade-offs

- The slot ID can change during regeneration. Discount lookup uses the occurrence identity, and writes and bookings recheck the current row before changing state.
- A wallet transfer may leave TurfOps before the booking submit. When a stale quote arrives with a reference, direct the customer to the venue before any retry or additional payment. This change keeps the existing wallet verification process.
- Older checkout clients may omit accepted prices. Release updated checkout and staff clients before exposing discount editing. The API can keep accepting legacy requests for slots with no discount pricing history. Require an accepted quote for a discounted slot or one whose discount has since changed or been removed, and advise stale clients to reload.

## Migration Plan

Add discount storage with no active discounts in the public operational schema, existing turf schemas, and provisioning for new turfs. Deploy additive API support and updated checkout clients before exposing slot discount actions. Validate regular and discounted bookings, a slot regeneration and a stale-price request in an isolated test database before enabling editing in production.
