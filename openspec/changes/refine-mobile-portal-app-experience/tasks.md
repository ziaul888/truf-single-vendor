# Tasks

## 1. Mobile navigation and screen hierarchy

- [x] 1.1 Refine the venue header, bottom tabs, and content insets in the existing portal shell. Check active labels, 44 CSS px targets, no page overflow from 320 CSS px, and reachability of the final control above the bottom bar.
- [x] 1.2 Compact phone home around venue context and date and filter controls. Keep one in-flow Find slots button and reachable venue information. Exercise single-ground and multi-ground searches with the chosen date and applicable filters.
- [x] 1.3 Align the grounds list and detail, confirmation, My bookings, and Account with the phone shell. Verify customer back navigation retains the venue and search context and signed-out Account opens sign-in.

## 2. Slot selection and checkout

- [x] 2.1 Coordinate the slot picker and checkout action areas with bottom navigation and safe-area spacing. Verify one sticky action after a selection, tab restoration when it is cleared, and a usable return path when checkout cannot proceed.
- [x] 2.2 Keep the live checkout summary, payment controls, terms, and sign-in dialog usable in short viewports. Exercise the guest sign-in-required and card paths, phone or email sign-in in the dialog, keyboard scrolling, and restoration of the selected slot and payment method.

## 3. Loading and shimmer

- [x] 3.1 Match home, grounds, and slot picker placeholders to their phone layouts. Use delayed responses to check a photo-free ground, a ground with photos, initial availability, and a cached refresh.
- [x] 3.2 Match checkout, confirmation, My bookings, and Account loading layouts to their resolved screens. Check the inert sticky checkout placeholder, a stable confirmation card through both loading phases, and the transition to empty and error states.
- [x] 3.3 Verify shimmer in Manchester, Dark, Pitch, and System. Assert Reduced Motion keeps placeholders visible and static, decorative blocks stay unfocusable and hidden from assistive technology, and each pending region exposes a meaningful status.

## 4. Integration verification

- [x] 4.1 Exercise the complete customer journey in Playwright using local demo data at 320, 390, and 430 CSS px, a short landscape viewport, both sides of 768 and 1024 CSS px, and a normal desktop viewport. Check browser and standalone behavior, first paint, hydration, and deep links. Verify keyboard and inset behavior on iOS Safari and Android Chrome or record the device checks that remain unverified.
- [x] 4.2 Run the available lint, portal type check, booking and portal navigation tests, and portal production build. Record any verification gaps with their exact conditions.

## Verification

- Playwright passed the local demo journey at 320, 390, and 430 CSS px, landscape and desktop breakpoint checks, scoped Back navigation, and delayed loading with all portal themes and Reduced Motion.
- A 320 px first-paint test held the hydration scripts to check the server-rendered layout. A separate Chrome app window confirmed standalone display and ground navigation.
- A short emulated viewport and 24 px simulated safe-area insets covered sign-in and bottom-bar behavior. Physical iOS Safari and Android Chrome keyboard, safe-area, and installed-app behavior remain unverified.
- The portal type check and production build passed. All 10 booking and navigation tests passed. Lint reported zero errors and 11 existing warnings.
