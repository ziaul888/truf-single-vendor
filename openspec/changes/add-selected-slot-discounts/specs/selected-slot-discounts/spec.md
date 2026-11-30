# Selected Slot Discounts

## Purpose

Let venues reduce the price of specific open slot occurrences and ensure that the advertised rate is the rate used when a booking is created.

## ADDED Requirements

### Requirement: Owners and admins can discount selected slots

The dashboard SHALL let authorized venue owners and admins apply, replace, or remove a discount on one or more selected future available slots of their venue. A discount SHALL be a whole percentage from 1 through 99 and yield a positive slot price. Each selection SHALL have at most one active discount per slot.

#### Scenario: Apply a discount to selected slots

- **WHEN** an authorized owner or admin selects eligible slots and applies 20%
- **THEN** each selected slot displays one 20% discount and its resulting price
- **AND** prices of other slots, including other occurrences of the same weekday and time, stay unchanged

#### Scenario: Edit or remove an existing discount

- **GIVEN** a future available slot already has a discount
- **WHEN** an authorized owner or admin changes or removes it
- **THEN** the new discount replaces the previous one or the slot returns to its current base price

#### Scenario: Reject an ineligible selection

- **WHEN** a request contains a held, booked, blocked, started, missing, or foreign-venue slot, an invalid percentage, or comes from an unauthorized user
- **THEN** the system rejects the request and leaves every slot in the selection unchanged

### Requirement: Customers can see the price and savings

The slot picker, Find Slots results, and checkout SHALL show the base price and effective price for discounted slots. The effective price SHALL be computed by the server from the original price of the entire slot and rounded once to the smallest currency unit.

#### Scenario: A customer books discounted and regular slots together

- **WHEN** a customer selects one ৳2,000 slot discounted by 20% and one regular ৳2,000 slot
- **THEN** the discounted slot costs ৳1,600 and the slot subtotal is ৳3,600
- **AND** the service fee is added once and the existing booking money and balance rules use the resulting total

#### Scenario: A date has no discounted slots

- **WHEN** a customer views a date or slot with no active discount
- **THEN** the portal shows the applicable regular or peak price

### Requirement: Checkout verifies the price accepted by the customer

Portal checkout and interactive staff booking SHALL check the accepted prices against current prices when creating a booking. A price mismatch SHALL stop the operation before claiming a slot or creating a booking, payment record, or card session. The relevant interface SHALL show the updated price and require review.

#### Scenario: The price changes while checkout is open

- **WHEN** a discount is applied, edited, or removed after checkout displays its prices
- **THEN** submitting the old charges returns a price conflict and displays the new charges
- **AND** the customer can confirm the updated charges if the slots are still available

#### Scenario: A wallet transfer was already sent at the previous amount

- **WHEN** a stale-price submission includes a bKash or Nagad transfer reference
- **THEN** the portal preserves the transfer details for the customer's reference and directs the customer to the venue for reconciliation
- **AND** the portal does not prompt for another transfer or attach the existing transfer to a different amount automatically

### Requirement: Discounts survive slot regeneration and preserve booking prices

The system SHALL retain a discount when regeneration replaces the same future slot occurrence. New bookings SHALL record the effective price at reservation. A held or booked slot SHALL retain the price recorded for that reservation, and payment and refund calculations SHALL continue to use the recorded amounts.

#### Scenario: Ground pricing changes and the same slot is regenerated

- **WHEN** a ground rate changes and an available slot is recreated with the same date, start time, and duration
- **THEN** its existing percentage applies to the new base price

#### Scenario: A schedule change shifts a discounted slot

- **WHEN** a schedule change alters the start time or duration of a discounted slot
- **THEN** the replacement slot displays its regular price

#### Scenario: Staff book an explicitly discounted slot

- **WHEN** staff create a booking that includes a discounted occurrence
- **THEN** the recorded price for that occurrence is the same effective slot price offered in the portal
- **AND** future occurrences use their own applicable prices

#### Scenario: A customer already reserved the slot

- **WHEN** a discount is added, removed, or affected by regeneration around a held or booked slot
- **THEN** the reservation and its payments, balance, and refunds continue to use its recorded prices and amounts
