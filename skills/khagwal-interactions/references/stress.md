# Stress list

A motion that passes `scripts/probe.js` for one calm tap is half checked. Run these too, in Chromium and WebKit, and after each one compare **the rows on screen with the items in the data**: the probe can't see a row that should have gone.

| Case | Do | Must hold |
| --- | --- | --- |
| Reduced motion | remove with `prefers-reduced-motion: reduce` | the row is gone, not only still |
| Keyboard | focus the remove button, press Enter (or with the project's keyboard-mode flag) | the row is gone; focus lands on a neighbour, not on `BODY` |
| Keyboard, on | hold Enter down; undo with a key; remove the last one | one item per press; focus back in the list, never on `BODY` |
| Second tap | click the same point again after 100, 200 and 300 ms | one item removed, not the one that slid under the finger |
| Two neighbours | remove two, 80 ms apart | both fold, nothing jumps |
| Turn around | add or undo while it leaves | carries on from where it is |
| Another device | change the list from a second window of the same browser context | only the changed row moves; the others keep their nodes |
| Another device, mid-exit | the same, 80 ms after a local removal | the local exit finishes |
| Position | first, middle, last, only one; page scrolled to its end | no snap at the end |
| Amount and content | 20 rows, 6x slower CPU, long names at 360 px | no `STALLED`, no overflow |

## What it found first

- **An instant exit must still remove.** With motion off, a child's layout effect that calls "I'm gone" runs before its parent's layout effect. A parent that then stores the rows it rendered puts the leaving row back, for good. Test the no-motion path as an exit of its own.
- **Never give every row a new key** because the list changed from outside. All of them vanish and pop in. Match old rows to new items first.

## Reading the probe here

Page scrolling counts as a jump, and Playwright's `click()` scrolls. Bring the target into view before `arm()`, then use `page.mouse`. Navigating away, committing/locking a view, and reduced motion are instant by design, so `VANISHED` there is not a defect.

To leave no trace in a dev database, use a sample record, then block write API routes and live sockets before the first tap.
