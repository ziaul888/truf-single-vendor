# Customer portal mobile experience

## Purpose

Give customers a consistent app-like experience for finding, making, and managing turf bookings on a phone, including while pages and data load.

## ADDED Requirements

### Requirement: The phone portal has an app shell

The customer portal SHALL present a compact venue header and a safe-area-aware bottom tab bar on top-level phone screens in both browser and installed modes. Tabs SHALL expose the destination and current selection. Content SHALL fit from 320 CSS pixels without horizontal page scrolling, and primary touch targets SHALL be at least 44 by 44 CSS pixels.

#### Scenario: Open a top-level screen on a phone

- **WHEN** a customer opens Home, Book, My bookings, or Account in a phone layout
- **THEN** the compact header and bottom tabs remain recognizable and the relevant tab is identifiable where the tabs are shown
- **AND** the customer can scroll to the last content or control above the bottom inset

#### Scenario: Return from a nested screen

- **WHEN** a customer opens a ground from the scoped portal and then returns using the browser back action
- **THEN** the customer returns to the originating screen within the same venue, with its selected date and filters when present

#### Scenario: Use the portal on a wider desktop

- **WHEN** a customer opens the portal in the desktop layout
- **THEN** the desktop navigation and booking controls remain available and the phone tab bar is hidden

### Requirement: Phone home prioritizes finding availability

The phone home screen SHALL place the venue and booking search before supporting content. It SHALL show Find slots in the search area and use the bottom area for navigation. The search SHALL keep date and applicable filters usable for both single-ground and multi-ground venues.

#### Scenario: Find slots at a single-ground venue

- **WHEN** a customer selects a date and taps Find slots at a single-ground venue
- **THEN** the portal opens that ground with the chosen date
- **AND** the home screen showed one visible Find slots action

#### Scenario: Search a venue with multiple grounds

- **WHEN** a customer sets a date and applicable filters and taps Find slots
- **THEN** the portal shows matching grounds for that search
- **AND** venue information and help remain reachable below the booking search

### Requirement: Booking uses one sticky primary action area on phones

On phones, picking a slot SHALL replace the bottom tabs with one sticky continuation area. Checkout SHALL use that area for the current sign-in or submission action. The area SHALL respect safe-area insets and leave the final form controls reachable.

#### Scenario: A customer selects a slot

- **WHEN** the customer selects an available slot
- **THEN** the sticky continuation area shows the selected booking and one Continue action
- **AND** clearing the selection restores the normal bottom tabs

#### Scenario: A guest chooses a payment method that requires sign-in

- **GIVEN** a signed-out customer has a selected slot in phone checkout
- **WHEN** the customer chooses a payment method that requires sign-in and taps the sticky action
- **THEN** the existing sign-in dialog opens over checkout
- **AND** its focused fields and submit action remain reachable when the on-screen keyboard is open
- **AND** completing sign-in restores checkout with the same slot and payment method and one sticky submission action

#### Scenario: A booking selection cannot be submitted

- **WHEN** checkout discovers an unavailable or missing slot
- **THEN** the customer sees an explanation and a way back to availability
- **AND** the portal exposes no enabled submission action for that selection

### Requirement: Phone loading states preserve screen structure

During initial route or data waits, the portal SHALL show theme-aware placeholders for unresolved content in home, grounds, slot picking, checkout, confirmation, My bookings, and Account. Loaded content and persistent navigation SHALL stay usable. Placeholders SHALL preserve matching content regions and reserve space for applicable fixed controls.

#### Scenario: A ground has no photos

- **WHEN** a customer opens a ground with no photos on a slow connection
- **THEN** its loading state does not insert a gallery-sized gap above the heading and slot picker
- **AND** a ground with photos shows its media in a reserved region once its media layout is known

#### Scenario: Checkout or confirmation waits for data

- **WHEN** checkout or confirmation loads in stages
- **THEN** its summary, result card, or sticky action space is represented while the relevant data is pending
- **AND** the next loading stage keeps the same layout instead of replacing it with a standalone spinner
- **AND** a placeholder is never operable as a booking control

#### Scenario: A request completes quickly or refreshes

- **WHEN** the initial request completes quickly or cached content refreshes
- **THEN** the portal avoids a full-screen loading flash and leaves any still-valid content in place

#### Scenario: An initial request returns no results or fails

- **WHEN** an initial request returns no results or fails
- **THEN** the portal replaces its placeholder with the applicable empty or error state and presents recovery when available

### Requirement: Loading feedback respects accessibility preferences

Loading placeholders SHALL use the current portal theme and SHALL remain visible and static with Reduced Motion enabled. The pending region SHALL expose one meaningful loading status to assistive technology and SHALL keep decorative blocks out of the focus order and accessibility tree.

#### Scenario: Reduced Motion is enabled

- **WHEN** the device requests reduced motion and a portal screen is loading
- **THEN** its placeholders remain visible without animation in Manchester, Dark, and Pitch, including when System resolves to a supported theme
- **AND** assistive technology can identify the loading state without visiting individual placeholder blocks
