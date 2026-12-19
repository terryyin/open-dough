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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer reading the Board on a phone sees all of it: the Board ends where
the browser's bottom toolbar begins, and its last card can be read and tapped.

#### Reported behavior

On the developer's phone the bottom of the Board is cut off, as if the browser's
toolbar were at the top of the page and needed no room at the bottom. When it
starts (on load, after the keyboard, or as the toolbar moves) is not known.

#### What the investigation found

At revision `5bd1e9c5c`:

- The Board's only bottom boundary is `.page-column { height: 100dvh }` in
  `dashboard/src/side-panel.css`. The document itself never scrolls, only
  `.board-scroll` inside that column, so anything below the visible edge cannot
  be scrolled into view by moving the page.
- Nothing reserves room for browser controls: `dashboard/index.html` does not
  set `viewport-fit`, and no style uses `safe-area-inset-bottom`.
- Only the session terminal follows the browser's live visible area
  (`dashboard/src/useTerminalVisualViewportFit.ts`). The Board and Review
  changes share the `100dvh` column and have no such fit.
- In emulated iPhone WebKit and Android Chromium, the Board ended exactly at
  the window's bottom on every check, and Review changes did in WebKit.
  Emulation draws no browser toolbar, so it cannot show this defect.

The likely cause is that the phone's `100dvh` includes room its toolbar covers.
This is not confirmed on a phone. Open reports describe iOS Safari 26
disagreeing with itself here, such as
[WebKit 306465](https://bugs.webkit.org/show_bug.cgi?id=306465) and
[this Apple forum thread](https://developer.apple.com/forums/thread/803987),
so do not choose a measurement from documentation alone.

#### Start with

Read `innerHeight`, `visualViewport.height`, `visualViewport.offsetTop`, the
`100dvh` height, `safe-area-inset-bottom` and `scrollY` on the developer's phone
while the Board is cut off. They decide whether the column should follow the
visible area, as the terminal does, or reserve a safe area, or recover from a
page left moved by the keyboard.

#### Acceptance examples

- With the browser's toolbar at the bottom of the phone screen, scrolling the
  Board to its end shows the last card whole above the toolbar.
- When the toolbar shrinks, hides or returns, the Board's bottom follows it,
  with no cut-off content and no empty strip.
- After the on-screen keyboard opens and closes, the project selector is at the
  top again and the Board still ends above the toolbar.
- Review changes, which shares the same column, also ends above the toolbar.
- On a desktop window the Board's height is unchanged.
