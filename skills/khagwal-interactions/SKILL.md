---
name: khagwal-interactions
description: Craft tactile, fluid micro-interactions after Nitish Khagwal's Interactions archive (khagwal.com/interactions) with a complete exit for every entrance, checked frame by frame, covering morphing and stateful buttons, blur-bridged swaps, inline confirm and undo, disclosures, dropdowns, list rows that come and go, stacked dialogs, and pickers. Use when the user asks for Khagwal-style motion, a morph or an optical blur transition, or says something pops, vanishes, has no exit, blinks, hiccups, jumps, feels stiff or comes from the wrong side. Pair with animate and animation-performance for gating and frame budget, and animate-expo for React Native.
---

# Khagwal Interactions Craft

Utility first: keep the user oriented in place, and hide hard DOM swaps behind continuous motion. The usual failure is not a bad curve. It is **a motion that was never built**: an exit, the neighbours that make room, the second list on the same screen. So the work is a list to complete, then a measurement.

## Workflow

### 1. Write the motion ledger, before any edit

One row for **every** thing in scope that appears, leaves, moves or swaps, found by reading the code (each conditional render, `.map`, `hidden`, open state) and by using the screen.

| Thing | Trigger | Enters from | Leaves to | What makes room | Clip | Measured |
| --- | --- | --- | --- | --- | --- | --- |
| List row | chip / ✕ | the row above, downwards | back up into it | rows below, card, empty line | `expand_details` | |

- A row with an entrance and an empty "Leaves to" is unfinished. "None" is allowed with a reason (keyboard, repeated all day, a product rule).
- List the first item in, the last item out, the empty line, the auto-reset of a confirmation, Cancel and Esc. Those are the ones that get forgotten.
- Look for the same pattern on the rest of the screen, and on the mobile app if the project has one. Do them too when they are in the request's scope; otherwise name them in the reply.

### 2. Watch a reference

Prose about a clip is not the clip. Choose the nearest key from [patterns.md](./references/patterns.md) or [catalog.md](./references/catalog.md), then look at its frames, opening **and** closing:

```sh
python3 -I <this skill>/scripts/clip.py expand_details      # or a path to the user's own recording
```

It prints each burst of motion with its duration and makes a sheet of frames per burst. Read the sheets for the way in and the way out, and note three things: what leads, what never moves, what is still readable halfway out. Build those. If the clip can't be fetched, say so and use the notes in patterns.md.

When the user sends a recording, run the same script on it first and find the frame that is wrong. Don't guess from the code.

### 3. Use what the project has

Look for the project's existing presence list, disclosure, popover and copy button before writing one, and read its motion docs if it has any. A project's own motion rules win over this skill.

### 4. Build the exit first

Read [exits.md](./references/exits.md). It has the tested recipes and the symptom table. Then the entrance is the same path the other way.

### 5. Measure it

Typecheck and unit tests cannot see motion; "tests pass" says nothing about an exit. In the running app, evaluate [scripts/probe.js](./scripts/probe.js), then for each ledger row:

```js
kProbe.arm({ watch: '.list-row', around: '.list-row, .list-empty, .card-foot' })
// a real pointer click on the trigger
await kProbe.result()      // { ok, problems: [VANISHED | CUT_SHORT | FADED_FIRST | JUMPED | …], elements }
```

Once in, once out, once reversed halfway (`turns: true`). Check that x, y, width and height on the way out undo the way in. Fix every problem or say why it is meant. Fill "Measured" with the result. No browser at hand: write "not measured" there and tell the user.

For anything that adds, removes or reorders items, then run [stress.md](./references/stress.md): keyboard, reduced motion, a second tap, another device.

### 6. Report

Say what enters and leaves and how, what was measured, and what was not (a phone, a browser, a case). Don't hand the user a "feel-check at 25 %" in place of step 5.

## Rules

**Exits**
1. **Something must hold the element until its exit ends.** `{open && <X/>}` and `items.map` delete it on the first frame, whatever the CSS says. Commit the data at once; hold only the node.
2. **It goes back where it came from**, by the same axis and edge. Down in, up out.
3. **It moves before it fades.** The container leads, its content stays readable and is cut by the edge, and the fade finishes last. In the clips the content is still at full opacity a quarter to a third of the way out.
4. **A dismissal is quicker, a swap is not.** Closing takes about 0.55–0.75× of opening. Two equal states (`Delete` ↔ `Yes, delete`, stack ↔ list) take the same time both ways.
5. **No bounce, and no `--ease-out` on a long exit**: it covers most of the path in the first frames and reads as vanishing. Use `cubic-bezier(0.32, 0.72, 0, 1)`.
6. **The choice shows before the surface closes.** The tick lands a couple of frames before the menu folds.

**What is around it**
7. **Neighbours move on the same clock.** The row's gap folds inside the row; a margin or flex `gap` outside it snaps at unmount.
8. **One thing moves a place.** If a tray closes above while a row opens below, the row takes over the tray's space; otherwise it travels backwards.
9. **Freeze what didn't change**: the shared prefix (`Cop`·`y` → `Cop`·`ied`), the unit, the header controls, the far edge of the pill.
10. **A hidden layer still takes room.** Stacked labels size the button to the longest one; fit the width to the label showing.

**Craft**
11. **Split the channels.** Geometry on a spring or a drawer curve, `opacity` and `blur` on a plain tween. Opacity and blur never bounce.
12. **Blur is for small swaps**: glyphs, labels, short panels, ≤ 6 px. Never on two overlapping full-height views (double-exposed grey text); there, slide an opaque layer over the other. Keep `backdrop-filter` static and fade its opacity.
13. **Transitions, not `@keyframes`, for mounts.** A keyframe replays whenever `animation: none` is lifted, and it can't be caught midway.
14. **Catch it midway.** A second click starts from the frame on screen, and stale handles and inline styles are cleared.
15. **Keyboard actions and anything repeated all day are instant.** `prefers-reduced-motion` drops transform, blur and size changes and keeps a short fade.

## Timing, by the size of what moves

The clips run slower than a product should. These are the values that survived review.

| What | In | Out |
| --- | --- | --- |
| Press | 120 ms `scale(.97)` | same |
| Glyph or label swap | 170–200 ms, `blur(3–4px)`, `scale(.92)` | same, both at once |
| Dropdown, popover | **160 ms** ease-out, from its trigger, `scale(.96)` | 110–120 ms |
| Row, chip, small tray | 280–320 ms | 210–220 ms |
| Side panel, dialog | 360 ms move spring, page content on the same clock | 270 ms drawer curve; fade 190 ms after a 55 ms wait |
| Full view push / back | 420 ms drawer curve, opaque, the view under it shifts −28 % and dims | 360 ms, reversed |
| Stagger | 26–35 ms a step, ≤ 6 steps | none: leave together |

A move spring given less time than it was tuned for (`--spring-move` is 360 ms) feels stiff. For springs in JS: `{ visualDuration: 0.36, bounce: 0.3 }` for small expressive surfaces, `{ stiffness: 160, damping: 20 }` for a tab pill.

## References

- [exits.md](./references/exits.md): presence, tested recipes, and symptom → cause → fix. Read it for any work where something leaves.
- [stress.md](./references/stress.md): the harsh cases, and how to run them without writing data.
- [patterns.md](./references/patterns.md): the six families, with what the clips show.
- [catalog.md](./references/catalog.md): all 131 clips by UI problem.
