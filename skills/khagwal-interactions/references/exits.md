# Exits: presence, recipes, and what goes wrong

The recipes below were run in Chromium and WebKit under `scripts/probe.js` and came out clean: in, out, and (the row) reversed halfway.

## Who holds the element

An exit needs the node to outlive the state that removed it. Pick the first that applies:

1. The project's own presence list or tray, if it has one.
2. The component library: Base UI and Radix keep the node through `data-ending-style` / `data-state="closed"`. Style that state.
3. Motion's `AnimatePresence`, if Motion is already installed. It must stay mounted itself, with the condition inside it and stable keys.
4. An element that is always there: `hidden` or a class, with the CSS below.
5. A list you write: render the items plus those leaving, each after the row it used to follow, with `inert` and `aria-hidden`; drop one when its exit resolves.

The data changes at once in every case. Removal can also come from elsewhere (sync, undo), so the exit belongs to the list, not to the ✕ button's handler. Rows need a key of their own: with the index as key, removing the second animates the last. The parent must not unmount with its last child, or the last one out vanishes.

## Row in, row out (WAAPI)

The row is a box that folds; its only child holds the gap (as padding) and the content.

```html
<li class="row"><div class="row-in"><!-- padding-top: 8px is the gap --> … </div></li>
```

```ts
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

/** Opens a row downwards, or folds it back up. False when a later call turned it around. */
export async function foldRow(row: HTMLElement, way: 'in' | 'out'): Promise<boolean> {
  const inner = row.firstElementChild as HTMLElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const all = () => [...row.getAnimations(), ...inner.getAnimations()];
  const live = getComputedStyle(inner);
  // Caught midway, it goes on from the frame on screen.
  const now = all().length ? { height: row.getBoundingClientRect().height, opacity: live.opacity, transform: live.transform } : null;
  all().forEach((a) => a.cancel());
  const home = { height: row.getBoundingClientRect().height, opacity: '1', transform: 'none' };
  const away = { height: 0, opacity: '0', transform: 'translateY(-10px)' };
  const start = now ?? (way === 'in' ? away : home);
  const end = way === 'in' ? home : away;
  const timing = { duration: way === 'in' ? 280 : 210, easing: EASE, fill: 'both' } as const;
  row.style.overflow = 'clip';
  const moves = [
    row.animate([{ height: `${start.height}px` }, { height: `${end.height}px` }], timing),
    inner.animate([{ opacity: start.opacity, transform: start.transform }, { opacity: end.opacity, transform: end.transform }], timing),
  ];
  try {
    await Promise.all(moves.map((a) => a.finished));
  } catch {
    return false; // cancelled by the other way
  }
  if (way === 'in') {
    moves.forEach((a) => a.cancel());
    row.style.overflow = '';
  }
  return true;
}
```

Call it for `in` in a layout effect, before the first paint. After `out` resolves `true`, unmount.

## Popover or dropdown (CSS only)

```css
.pop {
  transform-origin: top left; /* the trigger's corner */
  transition: transform 160ms var(--ease-out), opacity 120ms ease-out, filter 120ms ease-out, display 160ms allow-discrete;
}
@starting-style {
  .pop { opacity: 0; transform: translateY(-6px) scale(0.96); filter: blur(3px); }
}
.pop[hidden] {
  display: none; opacity: 0; transform: translateY(-6px) scale(0.96); filter: blur(3px);
  transition: transform 120ms ease-in, opacity 90ms ease-in 30ms, filter 120ms ease-in, display 120ms allow-discrete;
}
```

`display … allow-discrete` is what keeps it on screen while it leaves. With `popover` or `<dialog>`, add `overlay` the same way.

## Side panel

```css
.panel      { transition: transform 360ms var(--spring-move), opacity 160ms ease-out; }
.panel.off  { transform: translateX(48px); opacity: 0;
              transition: transform 270ms cubic-bezier(0.32, 0.72, 0, 1), opacity 190ms cubic-bezier(0.55, 0, 1, 0.45) 55ms; }
```

What the panel pushes aside (a margin, a grid column) takes the same two durations and curves.

## A tray that folds, inside a flex parent with `gap`

`grid-template-rows: 0fr ↔ 1fr` reaches zero, then the parent's gap snaps at unmount. Fold the gap on the same clock:

```css
.tray         { display: grid; grid-template-rows: 0fr; margin-top: calc(var(--gap) * -1); transition: grid-template-rows 220ms cubic-bezier(0.32, 0.72, 0, 1), margin-top 220ms cubic-bezier(0.32, 0.72, 0, 1); }
.tray.is-open { grid-template-rows: 1fr; margin-top: 0; transition-duration: 320ms; }
.tray > div   { overflow: hidden; min-height: 0; }
```

Mount it closed, read a layout property in a layout effect, then open it on the next frame. Without that read, a 120 Hz screen paints it open at once.

## React Native (Reanimated)

`entering={FadeInUp}`, `exiting={FadeOutUp}` and `layout={LinearTransition}` on each row; `layout` also on whatever is below the list. `FadeInUp` comes from above. The list's parent stays mounted when empty.

## Symptom → cause → fix

Every line here was reported by the user, or found while fixing what they reported.

| What it looks like | Probe says | Cause | Fix |
| --- | --- | --- | --- |
| It vanishes on ✕ | `VANISHED` | nothing holds the node | presence, above |
| It has an exit in the CSS, and still vanishes | `FADED_FIRST` | opacity runs at once on an ease-out | start the fade ~55 ms later, on an ease-in; drawer curve for the path |
| It blinks away near the end | `CUT_SHORT` | a timer shorter than the longest channel | unmount on the animation's end |
| A hiccup at the very end | `JUMPED` | a gap, margin or placeholder outside the folding box | fold the gap too; the "nothing here" line comes back on the same clock |
| The new row comes from below | `TURNED_BACK`, or y going up | a tray above it is closing | the row takes over the tray's height |
| Sometimes it just pops in | `POPPED_IN` | the closed state never painted | mount closed, read layout, open next frame |
| The whole section flashes after typing | | a `@keyframes` entrance replayed when a root attribute changed | `@starting-style` and `transition` |
| It feels stiff | | a spring cut to less than its tuned time, or the page snapping while the panel glides | full time; same clock for both |
| It feels slow | | a small popover given a panel's 260–360 ms | 160 ms in, 110 ms out |
| It feels shallow | | the old view cut on the first frame under a 12 px nudge | move both views, across a real distance |
| Grey, doubled text halfway | | two translucent, blurred full-size layers | one opaque layer slides over the other |
| The selection bar glitches on fast clicks | `JUMPED` | one bar per row, destroyed on each click | one bar for the list that glides |
| Dead space in the button at rest | | a hidden longer label sizes the stack | fit the width ([patterns.md](./patterns.md), A) |
| A dark slit at a panel's edge | | the full-bleed background itself was moved or scaled | hold the background, move what is in it |
| A jolt as it slides in | | `focus()` scrolled the clipped parent | `focus({ preventScroll: true })` |
