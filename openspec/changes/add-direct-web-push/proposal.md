# Proposal

## Why

Customers need a timely reminder before an unpaid balance can release their slot. Venue staff also need to see bookings and payment actions while the dashboard is in the background.

## What Changes

- Keep customer booking alerts enabled while the browser allows notifications. Let venue staff enable or disable dashboard alerts per device.
- Send automatic customer alerts for booking confirmation, upcoming balance deadlines, cancellation and recorded refunds.
- Alert authorized venue staff about new bookings, wallet payments to verify, cancellation requests and refunds to send.
- Open the relevant booking from each notification and keep account and turf access checks on the booking page.

## Capabilities

### New Capabilities

- `booking-web-push` covers browser enrollment, automatic booking alerts and secure notification navigation.

### Modified Capabilities

## Impact

The customer portal and owner dashboard reuse the existing PWA service worker. The Turf API owns subscription storage, booking event delivery and balance reminder timing. Deployments configure a VAPID key pair for direct Web Push.
