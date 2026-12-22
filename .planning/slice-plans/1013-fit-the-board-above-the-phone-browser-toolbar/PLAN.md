# Fit the Board above the phone browser's toolbar

**Identity:** SEED-488#fit-the-board-above-the-phone-browser-toolbar

**Source:** [Fit the Board above the phone browser's toolbar](../../seeds/SEED-488-fit-the-board-above-the-phone-browser-toolbar.md#fit-the-board-above-the-phone-browser-toolbar)

## Goal and scope

A developer on a phone can always reach the whole Board: it never extends
behind the browser's bottom toolbar.

Included: the page frame's three columns (page column, side panel, Sessions
sidebar) take `100svh`, the height visible while the browser shows its
toolbars.

Excluded, as the story's scope limits: the session terminal's own fit, and the
maximum heights of dialogs, menus and messages. The strip that may show while
the toolbar is hidden is the story's accepted trade-off.

## Architecture

- **Reuse (PFE).** The terminal's fit,
  `dashboard/src/useTerminalVisualViewportFit.ts`, is the one existing solution
  that follows a phone's visible area. It is not extended to the Board: in the
  report the story cites, the height it reads was wrong too. A CSS unit that
  does not move needs no script and has no state to get stuck.
- The terminal keeps overriding `--side-panel-height` on a coarse pointer, so
  this change reaches the panel for Review changes, a final report, and a
  terminal on a fine pointer.
- No Accepted ADR or North Star topic bears on this change.

## Decisive premises

Phone readings: 2026-12-22, the developer's iPhone, Chrome 159 on iOS 27.2.1,
production at `9c599f122`. Local runs: this workspace at `4db5d9074`, Node
24.21.0, load average about 6, with scratch edits since reverted.

| Premise | Consuming operation and result |
| --- | --- |
| The defect is on the phone in current production. | The developer scrolled the open Board to its end: cut off. The dashboard in a new tab fitted. |
| `100svh` is the visible height and does not move with the keyboard and toolbars. | A test page with the same column: 671 in all 322 readings, the ruler readable to 660 of 671 at rest, while `100dvh` ranged from 671 to 734. |
| `100svh` stays right while the Board is stuck. | Not observed directly: the stuck Board cannot be produced on demand. Slice 2's rounds, which move the keyboard and toolbars and turn the phone, all passed. |
| No existing check depends on `100dvh`. | The four declarations changed to `100svh`: the nine specs of slice 1's command passed, 20 tests. |
| A too-short page column fails a check. | False today: at `92svh` only `final-report-touch.spec.ts` failed. With the Board region's bottom compared to `innerHeight` in `board-scroll-side-panel.spec.ts`, `92svh` failed (386 against 420) and `100svh` passed. |

No automated check can tell `100svh` from `100dvh`: every emulated browser
gives them one value. Local proof covers the unchanged desktop layout only.

## Ordered slices

### 1. The page frame takes the height visible with the toolbars shown

Type: Behavior
Status: done

Behavior: the Board, a side panel or the Sessions sidebar is open → the page is
laid out → each ends at the bottom of the height visible while the browser
shows its toolbars, which in a desktop window is the window's bottom.

`--page-frame-height` in `dashboard/src/styles.css` is `100svh` and states the
reason once; the page column, the side panel and the Sessions sidebar read it.

Proof: in `dashboard/frontend-tests/navigation/board-scroll-side-panel.spec.ts`,
the 1400×420 case also expects the Board region's bottom at `innerHeight`. That
assertion fails when `.page-column` is `92svh`. The other specs keep their
expectations.

Accepted 2026-12-22: the command below passed, 9 specs and 20 tests, on the
refactored change; with `.page-column` at `92svh` the new assertion failed (386
against 420).

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/navigation/board-scroll-side-panel.spec.ts frontend-tests/navigation/board-scroll.spec.ts frontend-tests/navigation/side-panel-width-covering.spec.ts frontend-tests/navigation/frame-board-look.spec.ts frontend-tests/navigation/frame-sessions-look.spec.ts frontend-tests/sessions/recently-done-sessions-sidebar-room-mount.spec.ts frontend-tests/sessions/recently-done-sessions-sidebar-three-lists-mount.spec.ts frontend-tests/sessions/final-report-touch.spec.ts frontend-tests/terminals/agent-terminal-touch-select-fit.spec.ts
```

### 2. The Board stays above the toolbar on the developer's phone

Type: Behavior
Status: done

Behavior: production serves slice 1 and the phone has loaded it → the developer
works through the rounds below → the Board and Review changes end above the
toolbar after each.

Proof: observed by the developer on the phone, in the browser that showed the
defect. Before asking, confirm that a `Production dashboard <sha>` line in
`~/.open-dough/dashboard/production-watcher.log` names a revision containing
slice 1. Ask once, for all rounds:

1. Reload the dashboard, or close its old tabs: an open tab keeps the old page.
   Scroll the Board to its end.
2. Open Start session, tap its text box, drag the page up and down while the
   keyboard is open, close the keyboard and the dialog. Scroll to the end, and
   check that the project selector is at the top.
3. Change to another app and back, then turn the phone and turn it back. Scroll
   to the end after each.
4. Open Review changes and scroll it to its end.

Each round passes when the last card or line is whole above the toolbar. A
plain strip below it while the toolbar is hidden is not a failure.

If a round is cut off, `100svh` is not the remedy or not all of it. Stop,
record the round and what was seen here, and return the story for a decision;
add no script-based fit under this plan.

If every round passes, record that these rounds passed, not that the stuck
state was reproduced.

Accepted 2026-12-22: production served `1e9d9f452`, and the developer reported
that all four rounds passed on the phone. The stuck state was not reproduced.

## Current decisions

- This plan uses Trunk Mode (`--trunk`). The phone reaches only production,
  which serves trunk, so slice 2 needs slice 1 published there.
- The developer chose never being cut off over following the toolbar.

## Preparation review

Slice-plan refinement was not needed: two slices, one CSS rule, and one
observation that needs the developer's phone. The one open premise is bounded
by slice 2, and no other slice depends on it. No other concern was identified.

## Execution complete

Product advice: no change. The phone rounds passed, and nothing learned here
changes the queue or its order.
