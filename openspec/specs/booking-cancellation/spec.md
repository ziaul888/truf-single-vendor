# booking-cancellation Specification

## Purpose

Lets customers understand and cancel bookings, and lets venue staff resolve pending payment reviews and record refund progress.

## Requirements

### Requirement: Customers can see their cancellation deadline and action

The portal SHALL show the deadline for an active portal booking in venue-local time, using the configured cutoff before the earliest booked slot. The booking details SHALL offer one cancellation action appropriate to the current state. The server SHALL enforce the same cutoff for direct cancellations and new cancellation requests. The existing rules for making new bookings SHALL continue to apply.

#### Scenario: Eligible customer can cancel from the booking details

- **GIVEN** a customer opens a valid signed confirmation link or opens the booking from My Bookings
- **WHEN** cancellation is still available and there is no wallet payment under review
- **THEN** the portal shows the venue-local deadline and **Cancel booking**

#### Scenario: Online cancellation closes at the deadline

- **WHEN** the venue reaches the cancellation deadline for an active booking
- **THEN** the portal offers **Contact venue** through the venue's published contact details
- **AND** if contact details are unavailable, it explains that the venue must handle the cancellation
- **AND** the server declines any new cancellation or request submitted at or after the deadline

#### Scenario: A booking is already closed

- **WHEN** the customer views a cancelled, completed, or no-show booking
- **THEN** the portal displays the booking status and omits cancellation actions

### Requirement: Direct cancellation releases the entire booking

Before asking for confirmation, the portal SHALL show the affected slots and the expected refund using the amount received and the recorded payment methods. On successful direct cancellation, the system SHALL cancel the entire booking, release all its slots, and process the refund of eligible payments through their original methods.

#### Scenario: Cancel an unpaid booking

- **WHEN** the customer confirms cancellation of an eligible unpaid booking
- **THEN** the booking is cancelled and all of its slots are released
- **AND** the receipt shows that there was no payment to refund

#### Scenario: Cancel a booking with a deposit

- **GIVEN** the customer paid a verified wallet deposit for a multi-slot booking and owes the balance at the venue
- **WHEN** the customer reviews the cancellation
- **THEN** the portal shows that all slots will be released and displays the deposit amount and wallet method as the expected refund
- **AND** confirming the cancellation releases all slots and records only the deposit as due for refund

### Requirement: Customers can request cancellation while a wallet payment is under review

For an eligible booking with an unverified bKash or Nagad payment, the portal SHALL let the customer request cancellation once. The booking and its slots SHALL remain reserved while staff review the request. The receipt and My Bookings SHALL show **Cancellation requested** until the request is resolved.

#### Scenario: Request cancellation while the venue checks payment

- **WHEN** the customer confirms a request before the deadline while the payment is under review
- **THEN** staff can see the request in the booking review queue
- **AND** the portal explains that the venue will verify the payment and the booking is still active
- **AND** reloading shows the request without offering a second cancellation action

#### Scenario: The cutoff passes during review

- **GIVEN** the customer submitted a request before the deadline
- **WHEN** the customer returns after the deadline and staff have yet to resolve the request
- **THEN** the portal continues to show **Cancellation requested** and staff can still resolve it

### Requirement: Staff can resolve an open cancellation request

Authorized venue staff SHALL be able to verify a received wallet payment and cancel the booking in one action while the request and payment review are open. The action SHALL record payment verification, cancellation, slot release, and the refund due together, without a customer-visible confirmed booking. Staff SHALL also be able to reject an unreceived payment.

#### Scenario: Staff received the wallet payment

- **GIVEN** a booking is pending with an open cancellation request and an unverified bKash or Nagad payment
- **WHEN** staff find the transfer and choose **Verify payment and cancel**
- **THEN** the system records receipt, cancels the booking, releases the slots, and records the amount received as due for refund
- **AND** the customer sees **Booking cancelled** with **Refund pending**

#### Scenario: Staff received no payment

- **WHEN** staff reject the unverified payment for an open cancellation request
- **THEN** the booking is cancelled and its slots are released
- **AND** the unreceived amount is excluded from the refund

#### Scenario: Two staff members try to resolve the same request

- **WHEN** competing actions attempt to resolve the same request
- **THEN** one resolution can succeed and the other action returns the current state or a conflict
- **AND** the booking has one resolution and no duplicate refund records

### Requirement: Customers can track the refund after cancellation

The receipt and My Bookings SHALL show the refund amount, method, and progress supported by payment records. A bKash or Nagad refund SHALL appear pending until staff record sending it. The portal SHALL distinguish a booking with no payment received, a collected payment with no refund issued, and a recorded refund whose delivery is unconfirmed.

#### Scenario: Staff sends a manual refund

- **GIVEN** a cancelled booking has a bKash or Nagad refund due
- **WHEN** staff send the refund in their wallet app and record it in TurfOps
- **THEN** the portal shows **Refund sent** with the recorded amount and method on the next refresh

#### Scenario: Some wallet refunds are still due

- **WHEN** the booking has multiple wallet refunds and some still lack a sent record
- **THEN** the portal shows the outstanding amount and reserves **Refund sent** for transfers that staff have recorded as sent

#### Scenario: An older refund record lacks delivery confirmation

- **WHEN** a cancelled booking has a recorded refund with no reliable evidence of delivery
- **THEN** the portal shows the recorded refund amount and explains that delivery status is unavailable

#### Scenario: Booking details are accessed without authorization

- **WHEN** a visitor uses an invalid booking link or tries to access a booking from another venue
- **THEN** the system denies access to the booking, cancellation actions, and refund details
- **AND** valid customer views exclude payer numbers, transaction references, and internal staff notes from the refund summary

### Requirement: Venues can require the balance before a deposit booking starts

A venue SHALL be able to set a balance deadline for new portal deposit bookings. The system SHALL show the remaining amount, deadline, and missed-deadline outcome before checkout. It SHALL release a booking with an active deadline after the deadline if the verified advance is the only payment and the customer has not submitted the balance for review.

#### Scenario: Deposit booking misses the balance deadline

- **WHEN** a deposit booking reaches the deadline with a verified advance and no balance submission
- **THEN** the system cancels the booking, retains the advance as disclosed at checkout, and releases all booked slots before the online booking window closes
- **AND** the customer can see the reason in the booking receipt

#### Scenario: Balance was submitted before the deadline

- **WHEN** a customer submits their bKash or Nagad balance payment before the deadline
- **THEN** the booking stays reserved during review and remains reserved once staff verify full payment
- **AND** staff can reject an unreceived balance payment, after which the customer can retry if the deadline is still open

#### Scenario: Advance verification takes until after the deadline

- **WHEN** staff verify the initial advance at or after the balance deadline and the balance remains unpaid
- **THEN** the system releases the booking and records the advance as due for refund

#### Scenario: The deposit option is unavailable close to the deadline

- **WHEN** the slot is still bookable but there is insufficient time for a new deposit booking to submit the balance
- **THEN** the portal offers full-payment methods for the slot

### Requirement: An admin can keep a booking with its balance due at the venue

A venue owner or admin SHALL be able to remove the balance deadline for one confirmed, partially paid booking before expiry. The system SHALL record the action in the booking activity and preserve the outstanding balance for collection at the venue.

#### Scenario: Owner or admin keeps a booking

- **GIVEN** the advance is verified and the payment deadline has yet to pass
- **WHEN** the owner or admin confirms **Keep booking with balance due**
- **THEN** the slots stay reserved and the receipt shows the balance payable at the venue
- **AND** the system records the actor and the removed deadline in the booking's activity

#### Scenario: The action is unavailable

- **WHEN** a manager attempts the action, or staff attempt it on a booking with a pending payment review, a passed deadline, or a released slot
- **THEN** the server rejects the action and preserves the current booking, slot, and payment states
