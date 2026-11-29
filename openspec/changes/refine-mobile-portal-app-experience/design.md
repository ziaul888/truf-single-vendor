# Design

## Context

The portal's persistent layout owns its sticky header, mobile menu, bottom tabs and customer sign-in provider. The manifest already requests standalone display. Phone tabs currently stop at the `md` breakpoint, while picker and checkout action bars continue to `lg`. The home hero uses a 384 CSS px media region and fixes Find slots above the tabs on phones.

A Playwright baseline using local demo data and delayed responses confirmed the following at 390 CSS px in Pitch mode.

| Screen | Observed behavior |
| --- | --- |
| Home | The 384 px hero, fixed Find slots action and fixed tabs appear together. |
| Ground detail | The route fallback has a 176 px image placeholder that disappears on a photo-free ground. The availability query uses a second shimmer as slots load. |
| Checkout | The route fallback hides the tabs and paints an inline button shape. The loaded form adds the fixed action area. |
| Confirmation | The delayed booking query renders a spinner with a loading heading and zero shimmer blocks. |
| Reduced Motion | The slot shimmer pauses and its placeholder remains visible. |

## Goals / Non-Goals

**Goals**

- Make browser and installed phone views share the same navigation, insets, hierarchy, and loading patterns.
- Keep route-level and data-level loading layouts aligned with their resolved screen.
- Retain access to venue information, filters, payment and sign-in behavior, and independent theme controls.

**Non-Goals**

- Native iOS or Android app development, offline booking, and new API contracts.
- A desktop redesign or a change to the booking and payments business rules.

## Decisions

### Reuse the portal shell

Keep the portal layout, four existing tab destinations, mobile menu, theme selector, and scoped link utilities. Define the phone shell below the existing `md` breakpoint. At tablet widths retain the desktop header and explicitly coordinate any booking bars still needed before `lg`. Keep the same responsive server and client markup so first paint and hydration agree.

Make Home a booking entry screen. Put compact venue context and its date and filter controls near the top, with Find slots inside the search surface. Use media and venue details as supporting content beneath or alongside the core task at phone sizes. The existing desktop hero still uses its transparent search treatment. Considered a separate mobile route, which would duplicate tenant URLs, metadata, layout, and booking state.

### Coordinate bottom space from the portal layout

Use the existing bottom-tab and booking-action markers as the starting point for one consistent ownership and spacing rule. Tabs occupy the bottom area on top-level phone screens. Slot selection hands the area to Continue. Valid checkout uses the same region for sign-in or submission, including an inert placeholder during the initial wait. Reserve the active bar height and safe-area inset once. Missing or expired selections keep a reachable escape path. Reuse the sign-in dialog with a viewport-bounded, internally scrollable content region on phones if needed by keyboard testing. Considered showing both tabs and checkout controls together, which would consume extra vertical space when a keyboard or short viewport already limits it.

### Use the same screen structure through loading and data updates

Keep `SkeletonBlock` and `SkeletonLine` and the existing theme-aware `.shimmer` and reduced-motion styles. Reuse structural classes or shared frames where the loaded UI and skeleton need matching spacing, especially the slot grid, compact checkout summary and confirmation card. Keep decorative shapes hidden from assistive technology and expose a single loading status for each pending content region. Maintain live content during refreshes when the data is still valid.

Keep early ground fallback media-neutral while photo metadata is unknown. Once known, reserve an aspect-ratio box only for media that actually exists. Keep compact heading and booking regions in place through the transition. Reuse a confirmation frame across route and client waits, and reserve a fixed action region only on paths where booking can still proceed. Considered a generic loader or spinner for every page. That would lose the spatial cues customers use to orient themselves during slow navigation.

## Risks / Trade-offs

- **Short viewports and keyboard overlays** → Check the last controls and dialog actions in phone portrait and landscape, including safe-area insets and sign-in focus recovery.
- **Uncertain optional media or fields** → Use shared content structure and reserve only predictable space until data determines the optional region.
- **Loading appears to offer an action** → Make placeholder actions inert and leave invalid selections with a visible recovery link.
- **Desktop or theme regression** → Check an ordinary desktop viewport, the 767/768 and 1023/1024 boundaries, and all portal theme options, including Reduced Motion.

## Migration Plan

The change ships with the portal frontend. Use the existing tenant URLs and manifest entry points. It requires no database migration or settings reset.
