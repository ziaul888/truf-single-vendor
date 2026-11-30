# Tasks

## 1. Device enrollment

- [x] 1.1 Add public-schema storage, VAPID configuration and authenticated customer and staff subscription APIs. Verify tenant and account scoping and endpoint validation.
- [x] 1.2 Extend the existing service worker and add a browser permission control to My Bookings and per-device controls to dashboard settings. Verify permission states and same-origin click handling.
- [x] 1.3 Keep customer alerts enabled with browser permission, restore missing subscriptions after sign-in, and reserve in-app opt-out for staff. Verify reconnection and staff opt-out.
- [x] 1.4 Remove the My Bookings notification controls. Verify background reconnection with existing permission and staff enrollment.

## 2. Automatic booking alerts

- [x] 2.1 Deliver booking event and deadline alerts to eligible recipients. Verify duplicate prevention, pending payment suppression and invalid subscription handling.
- [x] 2.2 Resolve customer notification links through authenticated booking ownership and send staff to their booking detail. Verify that another customer's booking cannot be accessed.

## 3. Verification

- [x] 3.1 Run frontend and backend checks and exercise enrollment, delivery and click-through in a browser with an isolated test configuration.
