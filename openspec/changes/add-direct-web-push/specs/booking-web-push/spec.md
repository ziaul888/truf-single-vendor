# Booking Web Push

## Purpose

Keep customers informed about their bookings and help venue staff respond to time-sensitive events while the website is in the background.

## ADDED Requirements

### Requirement: Signed-in users control push alerts on their device

Customer booking alerts SHALL remain enabled for a signed-in customer while the browser grants permission. The customer portal SHALL omit notification enrollment controls. The venue dashboard SHALL offer per-device opt-in and opt-out. Any browser permission prompt SHALL follow an explicit user action.

#### Scenario: Staff enables alerts

- **WHEN** a staff member selects Enable notifications and the browser grants permission
- **THEN** TurfOps saves the device subscription for the signed-in staff account and current turf
- **AND** staff can disable alerts from the dashboard

#### Scenario: Customer returns with permission already granted

- **WHEN** a signed-in customer with a verified phone opens the portal on a browser that already allows notifications
- **THEN** TurfOps restores a missing subscription for the current account and turf without asking for permission again

#### Scenario: Customer opens My Bookings without permission

- **WHEN** a customer opens My Bookings on a browser without granted permission
- **THEN** the page shows the booking list without offering enrollment or prompting for permission

#### Scenario: A staff browser cannot receive push

- **WHEN** a browser blocks permission, lacks Web Push support, or requires an Apple Home Screen installation
- **THEN** the dashboard explains the next action available on that device while staff can still manage bookings

### Requirement: Booking changes notify the appropriate audience

The system SHALL attempt automatic delivery to opted-in devices for customer booking confirmation, cancellation and recorded refund, and for staff new booking, pending wallet verification, customer cancellation request and refund to send.

#### Scenario: A booking event commits

- **WHEN** an eligible booking event has been recorded
- **THEN** the system addresses the notification to the booking customer or authorized staff of that turf as appropriate
- **AND** repeated scans do not routinely send another notification for the same event to the same device

### Requirement: An unpaid deadline generates a reminder

The system SHALL attempt a reminder for a confirmed portal deposit booking during the hour before its active balance deadline if the remaining payment is still due.

#### Scenario: Eligible balance becomes due within one hour

- **WHEN** the deadline is still in the future and no balance payment is pending review
- **THEN** the opted-in customer receives a reminder that opens the booking

#### Scenario: A reminder becomes ineligible

- **WHEN** the balance was paid or submitted for review, the deadline was cleared, or the booking was cancelled
- **THEN** the system suppresses any outstanding reminder that has yet to be sent

### Requirement: A push alert opens an authorized booking view

Notification clicks SHALL open a same-origin booking view that checks the customer's or staff member's current access. Notification payloads SHALL exclude payment references, signed booking tokens and contact information.

#### Scenario: A subscription expires or becomes invalid

- **WHEN** the push service replies that the subscription is gone
- **THEN** TurfOps stops attempting delivery to that endpoint

#### Scenario: Web Push is unavailable

- **WHEN** delivery is disabled, unavailable, or permission is missing
- **THEN** booking, payment, cancellation and refund operations continue and the portal displays their latest state through its existing views
