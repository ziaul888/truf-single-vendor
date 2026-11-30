# Design

## Context

The portal and dashboard share an existing service worker. The NestJS API records booking lifecycle events and tracks deposit balance deadlines. Turf bookings use isolated tenant schemas, while staff access and memberships are checked in the public schema.

## Goals / Non-Goals

Use explicit per-device subscription and direct Web Push for transactional booking alerts. This change covers account-bound alerts on supported browsers.

## Decisions

- Extend the existing worker with a push listener and same-origin click navigation. My Bookings provides the initial permission action and status. The signed-in portal restores missing subscriptions when permission is already granted. Staff retain device controls in Settings → Notifications.
- Store browser subscriptions and delivery deduplication in the public schema. Match the exact tenant and user. Staff delivery also checks active membership. Restrict subscription URLs to supported browser push providers before making outgoing requests.
- Scan committed booking events and outstanding balances on a recurring backend job. Recheck booking eligibility during each scan, bound the delivery window, and track per-device event delivery in the database. Use provider expiry responses to remove invalid subscriptions.
- Use a signed-in booking lookup for notification click-through. Generate the signed customer booking link only after the existing ownership check. Send generic lock-screen copy without customer or payment data.

## Risks / Trade-offs

- Push permission and delivery depend on the device. Checkout and My Bookings continue to display the authoritative payment deadline.
- Web Push credentials are stable per deployment environment. Changing the key pair requires existing devices to enroll again.

## Migration Plan

Apply the additive API migration and configure the VAPID subject and key pair before enabling production enrollment. Verify delivery and navigation from Android Chrome, desktop Chrome and an iPhone Home Screen installation.
