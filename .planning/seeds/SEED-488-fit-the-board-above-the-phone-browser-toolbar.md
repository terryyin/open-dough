---
id: SEED-488
status: active
planted: 2026-12-19
planted_during: SEED-487, a report that the dashboard's height is broken on a phone
trigger_when: selected from the product backlog
scope: one story
---

# SEED-488 — Fit the Board above the phone browser's toolbar

<a id="fit-the-board-above-the-phone-browser-toolbar"></a>

### Fit the Board above the phone browser's toolbar

**Identity:** SEED-488#fit-the-board-above-the-phone-browser-toolbar
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1013-fit-the-board-above-the-phone-browser-toolbar/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"6784eb5d9f0bf69671e49292b7e34551ebc2fd5b19993e5cf531e9895616f558","plan":"2b7351d512adc9d5bc54ba7dd67400b469e49e9bb34860db7fe7e277b9309a65"}}
```

#### Goal

A developer reading the Board on a phone can always reach all of it: the Board
never extends behind the browser's bottom toolbar, so its last card can be read
and tapped without reloading the page.

#### Scope

- The Board, and what shares its page frame (Review changes, a final report,
  and the Sessions sidebar beside the page), take the height that is visible
  while the browser shows its toolbars, whatever the browser's toolbars and
  keyboard did before.
- Accepted trade-off, chosen by the developer on 2026-12-22: while the browser
  hides its toolbar, a plain strip up to the toolbar's height may show below
  the Board until the toolbar returns. Never being cut off matters more than
  following the toolbar.

Scope limits: the session terminal keeps its own fit to the visible area
(`dashboard/src/useTerminalVisualViewportFit.ts`), and dialogs, menus and
messages keep their maximum heights. Neither was reported cut off.

#### What is known

The Board's height is `100dvh` in `dashboard/src/side-panel.css`, and only the
list inside it scrolls, so a part behind the toolbar cannot be reached.

Observed on 2026-12-22 on the developer's iPhone, in Chrome 159 on iOS 27.2.1,
with a test page holding the same `100dvh` column and scrolling list:

- The Board in an open tab was cut off at the bottom. The dashboard in a new
  tab fitted, and the test page loaded into the cut-off tab fitted. So a page
  gets stuck too tall, and loading a page clears it.
- While the keyboard was open and the toolbars moved, `100dvh` grew from 671 to
  as much as 734 pixels. `100svh` stayed at 671, the visible height, in all 322
  readings; `100lvh` was 761.
- `env(safe-area-inset-bottom)` stayed 0, so it cannot reserve the room.
- At rest `visualViewport.height` was also 671.

Not observed: the measurements while the Board is stuck. That it keeps a grown
`100dvh` is the likely cause, not a confirmed one. In
[a report of the same symptom](https://github.com/isledecomp/isle-portable/pull/888)
in Chrome on an iPhone, `innerHeight` and `visualViewport.height` were both too
tall while `100svh` was right, so following the visible area as the terminal
does is not a safe remedy.

Emulated browsers draw no toolbar and give all these heights one value, so only
a phone can show the defect or its repair.

#### Key examples

- The Board is open on a phone with the browser's toolbar showing → the
  developer scrolls the Board to its end → the last card is whole above the
  toolbar.
- The Board is open → the developer types in the Start session dialog, moves
  the page while the keyboard is open, and closes both → the project selector
  is at the top and the Board still ends above the toolbar.
- The Board is open → the developer changes to another app and comes back, or
  turns the phone and turns it back → the Board still ends above the toolbar.
- Review changes is open over the Board on a phone → the developer scrolls to
  its end → its last line is whole above the toolbar.
- The browser hides its toolbar for a moment → nothing of the Board is cut off;
  a plain strip may show below it until the toolbar returns.
- A desktop window → the Board, the side panel and the Sessions sidebar end at
  the window's bottom, as before.
