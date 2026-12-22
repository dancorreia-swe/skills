# Khagwal Interaction Patterns & Recipes

From frame-level analysis of 26 clips from `khagwal.com/interactions/` plus live source from `notification-bar`, `continuous-tabs`, and `scroll-island`. Use this to choose a clip, then watch it with `scripts/clip.py <key>`. Exits, presence and tested recipes for anything that unmounts are in [exits.md](./exits.md).

## What the clips do on the way out

Read frame by frame at 60 fps. Times are what the recording shows, spring tail included; a product runs shorter (SKILL.md, "Timing").

| Clip | In / out | On the way out |
| --- | --- | --- |
| `dropdown_disclosure` | ~570 / ~350 ms | The tick moves to the new choice first. Then the menu shrinks **with its rows still at full opacity**, cut by its edges; they fade over the middle third, and the trigger's label rises in from below into the same box. The box itself never fades. |
| `filter_disclosure` | ~700 / ~370 ms | In: the box grows from the button empty, then the rows arrive top to bottom. Out: tick, then the box closes onto the button; the rows leave **together**, no stagger. |
| `expand_details` | ~680 / ~300 ms | The card folds up; the text stays sharp for the first third and is cut from the bottom, then blurs. The chevron turns on the same clock. The title never moves inside the card. |
| `list_stack` | ~535 / ~550 ms | The cards slide back under the first one, last card first to be covered. `Hide` ↔ `Show All` blur-swaps while the button rides the list's edge. Same time both ways. |
| `tags` | ~500 / ~350–420 ms | The same chip travels from the tray to the field and back again. The chips beside it close the space while it is still in flight. It never fades. |
| `transaction_list` | ~530–580 / ~350–430 ms | The row's icon, name and amount travel into the detail's header; the rest cross-fades. Closing carries those three back to **their own row**. |
| `inline_disclosure_delete` | 350 / 350 ms | `Delete` goes up and out while `Yes, delete` · `Cancel` come up from below; Cancel runs it downwards. The card's size and the other rows never change. |
| `timed_undo_action` | ~600 / ~580 ms | Colour, width and a letter-by-letter label swap run together, and the same way back. |

---

## Family A — Stateful & Morphing Buttons

**Studied clips:** `multi_step_button`, `stateful_button`, `copy_confirmation`

### Visual Anatomy
- **Shared-prefix text morph (`copy_confirmation`):** Left-anchor the pill so sibling controls never shift. Keep `Cop` stationary and sharp; wrap only the changing suffix (`y` ↔ `ied`) in an overlapping grid stack (`grid-area: 1 / 1`) that blur-crossfades (`blur(4px)` + `opacity`) in lockstep with the icon blur-swap and continuous background-color interpolation.
- **Geometry-encoded phases (`stateful_button`):** Wide pill + vertically rolling odometer digits (`37%` → `92%` → `100%`, `%` anchored) during determinate download → collapse width into a circle (`width === height`) with a clockwise radial progress stroke for indeterminate/install phases → re-expand into the next action pill (`Install` → `Restart`).
- **Concentric track + contained celebration (`multi_step_button`):** Circular icon button expands an outer concentric progress track around a recessed inner disc, then contracts into a tight white bezel framing a solid completion disc + checkmark with micro-sparkles contained strictly inside the button's clip bounds.

### Recipe: Shared-Prefix Blur-Morph Button (CSS)
```tsx
// Keep the invariant prefix outside the swapping stack so it never blurs or shifts.
<button type="button" className="k-pill" data-copied={copied || undefined}>
  <span className="k-icon-stack" aria-hidden="true">
    <span className="k-layer k-idle"><CopyIcon /></span>
    <span className="k-layer k-done"><CheckIcon /></span>
  </span>
  <span className="k-label">
    Cop
    <span className="k-suffix-stack">
      <span className="k-layer k-idle">y</span>
      <span className="k-layer k-done">ied</span>
    </span>
  </span>
</button>
```
The stack is as wide as its longest layer, even a hidden one. For a letter or two that is fine. When the labels differ more (`Copy` / `Copied to clipboard`), set the stack's `width` to the shown layer's measured width in a layout effect, and add `width 220ms cubic-bezier(0.32, 0.72, 0, 1)` to its transition.
```css
.k-pill {
  display: inline-flex; align-items: center; gap: 6px;
  border-radius: 999px;
  transition: background-color 220ms var(--ease-out), transform 120ms var(--ease-out);
}
.k-pill:active { transform: scale(0.97); }
.k-icon-stack, .k-suffix-stack { display: inline-grid; align-items: center; justify-items: start; white-space: nowrap; }
.k-layer {
  grid-area: 1 / 1;
  transition: opacity 180ms var(--ease-out), filter 200ms var(--ease-out), transform 200ms var(--ease-out);
}
.k-done { opacity: 0; filter: blur(4px); transform: scale(0.92); }
.k-pill[data-copied] .k-idle { opacity: 0; filter: blur(4px); transform: scale(0.92); }
.k-pill[data-copied] .k-done { opacity: 1; filter: blur(0); transform: scale(1); }

@media (prefers-reduced-motion: reduce) {
  .k-pill:active { transform: none; }
  .k-layer { filter: none !important; transform: none !important; transition: opacity 140ms ease-out; }
}
```

---

## Family B — Reversible & Inline Confirmations

**Studied clips:** `undo_send`, `confirm_to_delete`, `inline_action_confirmation`, `inline_toast`

### Visual Anatomy
- **In-place toast with ambient progress sweep (`inline_toast`):** Keep exact constant outer capsule width, height, and radius. Blur-crossfade the trigger content (`B3E45S7T` + `Copy`) into confirmation (`✓ Code Copied!`) while a subtle low-contrast linear background bar sweeps `0% → 100%` inside `overflow: hidden` to show remaining auto-reset time without extra chrome.
- **Anchored circular affordance flip (`undo_send`):** Expand the pill leftward to reveal countdown (`9` → `8` → `7`) + `Sending` while keeping the right circular icon badge anchored and swapping `↑` → `↶` (Undo). A soft feathered left-to-right ambient tint conveys remaining undo window peripherally.
- **Right-anchored 3-stage width morph (`inline_action_confirmation`):** Inside a fixed outer row (`Calendar`), right-anchor the action pill so it contracts through 3 silhouettes: `Sync Events` pill → compact pill with dark indeterminate track → compact solid circle with `✓` → back to `Sync Events`, with zero shift on the left label.
- **Destructive split on anchor side (`confirm_to_delete`):** Keep the destructive action (`🗑` → red `Confirm`) on the original anchor side while extruding neutral `Cancel` outward (with a subtle blur-crossfade on both labels). For showcase liquid splits, pair an SVG gooey filter (`feGaussianBlur` + `feColorMatrix` alpha threshold) on the background layer ONLY (keep text crisp in a sibling layer above, bridged with `blur(4px)`).

### Recipe: In-Place Confirmation Pill with Linear Sweep
```css
.k-inline-toast {
  position: relative; overflow: hidden; border-radius: 999px;
}
.k-inline-toast::before {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: color-mix(in srgb, var(--ink) 7%, transparent);
  /* At rest it is full width and clear, so when the time is up it fades out instead of vanishing. */
  transform-origin: left center; opacity: 0; transition: opacity 180ms ease-out;
}
.k-inline-toast[data-done]::before {
  opacity: 1;
  animation: k-sweep 3s linear; /* the same time as the reset timer */
}
@keyframes k-sweep { from { transform: scaleX(0); } }
@media (prefers-reduced-motion: reduce) {
  .k-inline-toast[data-done]::before { animation: none; opacity: 0; }
}
```

---

## Family C — Progressive Disclosure & Focus Cues

**Studied clips:** `scale_to_cue_focus`, `layered_progressive_disclosure`, `dialog_stack`, plus live `scroll_island`

### Visual Anatomy
- **Transform-only focus nudge (`scale_to_cue_focus`):** When the user submits while a required field is already focused and empty, pulse ONLY that input with a centered `scale(1.045)` (~240ms spring/ease-out back to `1`). Zero layout shift, calmer than horizontal error shaking or red alert banners.
- **Scoped multi-tier disclosure (`layered_progressive_disclosure`):**
  - Pin top anchor fields (`Width`/`Height`).
  - Place dependent sub-toggles (`Asymmetric`) *inside* the same tinted sub-tray as their parent (`Transition`).
  - Place view-scoping segmented tabs (`Insertion | Removal`) *outside* the tray right above the property rows they mutate.
  - Expand/collapse strictly symmetrically (`Level 0 → 1 → 2 → 1 → 0`) using CSS grid rows (`0fr → 1fr` on `--spring-move` open, `cubic-bezier(0.32, 0.72, 0, 1)` close, the parent's gap folding with it) + optical unblur (`blur(4px) → 0`).
- **Receding stacked dialogs (`dialog_stack`):**
  - Pushing Dialog 2 translates it up from below at `1.0×` while Dialog 1 scales to `scale(0.92)`, peeks `10–12 px` above Dialog 2's top edge, and dims its inner content so it reads as spatial breadcrumb context without visual noise.
  - Popping restores Dialog 1 to `1.0×`; dismissing the root dialog translates downward along the same axis.
- **Floating focus-pull dialog / island (`scroll_island` + command palette):**
  - Static `backdrop-filter: blur(6px)` on the backdrop (faded via `opacity` only — zero per-frame blur repaints).
  - Enter: `opacity` fast (`160ms var(--ease-out)`), `filter: blur(6px) → 0` (`200ms var(--ease-out)`), `transform: translateY(-10px) scale(0.96) → none` (`360ms var(--spring-move)`).
  - Exit: reverse the **full** path (`translateY(-10px) scale(0.96)` + `blur(6px)`) with `transform 270ms cubic-bezier(0.32, 0.72, 0, 1)`, `filter 180ms ease-in`, and `opacity 190ms cubic-bezier(0.55, 0, 1, 0.45) 55ms` so the reverse glide and blur stay clearly visible before disappearing.

### Recipe: Calm Focus-Cue Nudge (WAAPI — interruptible, zero CSS bloat)
```ts
export function cueFieldFocus(el: HTMLElement | null) {
  if (!el) return;
  el.focus({ preventScroll: true });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.getAnimations().forEach((a) => a.cancel());
  el.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.045)', offset: 0.35 },
      { transform: 'scale(1)' },
    ],
    { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
  );
}
```

---

## Family D — Contextual Splits, Bars & Radial Controls

**Studied clips:** `contextual_action_split`, `contextual_ai_bar`, `split_button`

### Visual Anatomy
- **Mirror-symmetric anchor conservation (`contextual_action_split`):** Resting `[ Pay ] [ Request ]`. Clicking `Pay` splits the left pill into `[ Contact ] [ Scan QR ]` while the unselected right sibling (`Request`) morphs into `[ × ]` on the right; clicking `Request` mirrors it (`[ × ]` on the left, `[ Contact ] [ My QR ]` on the right). Blur-crossfading (`blur(4px)`) masks the label swap during pill separation/re-unification.
- **Single-surface mode bar (`contextual_ai_bar`):** Keep a persistent 2-option segmented switcher (`[ ♪ | ✦ ]`) pinned at the left end of one floating pill. Toggling `✦` widens the pill smoothly into an inline prompt bar with a matching elevated circular `[ → ]` button bookending the right edge; toggling back restores the compact icon toolbar with zero modal hop.
- **Elastic fan-out & blur-merge (`split_button`):** Single `[ New Project ]` pill fans horizontally into `[ < ] [ iOS ] [ macOS ] [ tvOS ]` with brief spring gap overshoot (`bounce: 0.25–0.3`), then collapses cleanly with `New Project` resolving out of `blur(4px)` + opacity fade.

---

## Family E — Tactile Pickers, Steppers & Tabs

**Studied clips:** `clamped_slider`, `pop_stepper`, `discrete_tabs`, plus live `continuous_tabs`

### Visual Anatomy
- **Clamped floor width + pinned unit (`clamped_slider`):** Map minimum value (`2 days`) to a generous visual floor (~35% track width) so embedded readout + drag handle (`|`) never collide. Track pointer 1:1 with hard min/max clamping; keep `days` pinned and vertically roll only the leading digit (`translateY(±40%)` + `blur(2px)` + `opacity`).
- **Magnetic control + transient chromatic impulse (`pop_stepper`):** Keep the center readout box stationary. Scale the hovered/active `-`/`+` circle slightly on fine pointers, compress on `:active`, and fire a brief (~180ms) transient accent-color + micro-scale pop on the updated number that settles back to neutral ink.
- **Simultaneous circle ↔ pill tabs (`discrete_tabs`):** Inactive tabs collapse to monochrome circles (icon only); clicking expands the target to a semantic-colored icon + label pill while collapsing the previous pill simultaneously. Clip label inside `overflow: hidden` with `blur(3px)` + opacity sweep so text never wraps mid-morph.
- **Continuous gliding pill (`continuous_tabs`):** Shared-element pill (`{ type: "spring", stiffness: 160, damping: 20 }` or dual-edge `usePill`) gliding behind fixed tab labels; snap instantaneously when navigating by keyboard.

---

## Family F — Spatial Continuity, Morphing Navigation & Text/Icon Swaps

**Studied clips:** `morphing_sidebar_controls`, `quick_switcher`, plus live `notification-bar`

### Visual Anatomy
- **Shared-element header anchors + blur body crossfade (`morphing_sidebar_controls`):** Keep invariant header actions (Play) strictly pinned while moving the view toggle across the header (`⚡` ↔ `←`). Resize the card height smoothly while crossfading the outgoing/incoming body trees through `blur(4px–6px)` + opacity so dissimilar layouts (2×2 grid ↔ stacked form rows) feel like one unified inspector.
- **Synchronized multi-region micro-roll (`quick_switcher`):** Lock the outer bar, pill housing, and `^v` chevrons completely still. Apply identical timing (`translateY(±6px)` + `blur(4px)` + `opacity`) to both the mode glyph on the left and the placeholder text in the input so two spatially separated regions read as one atomic state switch.
- **Character-staggered word morph (`notification-bar`):** Stack outgoing and incoming character `<span>`s in `display: inline-grid` (`grid-area: 1 / 1`). Split geometry (`spring: visualDuration 0.36, bounce 0.36`, `y: ±6px, scale: 0.9 ↔ 1`) from optics (`tween: 0.36s [0.65, 0, 0.35, 1]`, `opacity + blur(4px)`), stagger characters by `35 ms`, overlap incoming by `+100 ms`, and clear inline styles on `rAF` after `Promise.all` resolves.
