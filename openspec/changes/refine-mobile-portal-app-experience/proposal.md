# Proposal

## Why

Customers already have bottom tabs and sticky actions on phones, but the tall home hero and stacked bottom controls still feel like a desktop website compressed onto a smaller screen. During loading, some routes change layout or switch from shimmer to unrelated loading UI, making their navigation feel less predictable.

## What Changes

- Refine the phone experience in the existing customer web app with a compact venue header, persistent top-level tabs, and concise, task-focused screens for finding, making, and managing bookings.
- Put date, filters, availability, and the next booking action within easy reach. Use one primary action area during slot selection and checkout and keep the sign-in dialog usable with the phone keyboard open.
- Match loading placeholders to the mobile layouts for home, grounds, the slot picker, checkout, confirmation, My bookings, and Account. Preserve the active theme, safe-area spacing, and reduced-motion behavior while data loads.
- Check normal browser and installed-app views on phone sizes. Use the existing wider layout for desktop and preserve customer links, sign-in, checkout, and theme behavior.

## Capabilities

### New Capabilities

- `customer-portal-mobile-experience` covers phone navigation, booking action placement, and loading states that match the customer screens.

### Modified Capabilities

None. The existing `customer-portal-theme` requirements continue to apply.

## Impact

The change affects the Next.js customer portal layout, home search, grounds, checkout, confirmation, account screens, and portal skeleton components. It uses the existing web app manifest, UI primitives, theme tokens, and booking APIs.
