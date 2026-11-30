# Tasks

## 1. Turf API storage and discount editing

- [x] 1.1 Add percentage discount storage to the operational schema, existing turf schemas and new turf provisioning. Verify the additive migration against an isolated database and check that regenerated matching slots retain their rules while shifted slots use the base price.
- [x] 1.2 Add venue-scoped owner/admin apply, replace and remove operations for one or more selected slots. Verify permissions, percentage bounds, ineligible slots and all-or-nothing updates with API tests.

## 2. Price calculation and reservation

- [x] 2.1 Expose base and effective prices on slot read paths and use the effective rate for new portal, staff and repeat booking occurrences. Test peak and off-peak slots, mixed multi-slot totals, and the one-time service fee and deposit calculation.
- [x] 2.2 Add accepted-price checks in the booking transaction and coordinate locks with discount changes and slot regeneration. Verify an old quote creates no booking, hold or payment. Test concurrent edits, legacy regular-price requests and existing hold, balance and refund amounts.

## 3. Dashboard and customer portal

- [x] 3.1 Add price previews and discount editing to the dashboard row actions and selected-slots toolbar. Have staff booking submit reviewed prices and show a price conflict. Check a single slot, a bulk selection, edit and remove actions, and conflicts when availability or price changes.
- [x] 3.2 Show base and discounted prices in Find Slots, the ground slot picker and checkout. Submit the reviewed price, show refreshed totals on a conflict, and preserve wallet references while guiding customers to the venue. Verify on mobile and desktop with a stale search result and an already-entered wallet reference.

## 4. Integration verification

- [x] 4.1 Run frontend lint, type checks and builds, backend checks and relevant booking tests. Verify an owner applying a discount through the dashboard and a customer booking that slot through the portal, including the receipt and affected deposit or balance amounts.
