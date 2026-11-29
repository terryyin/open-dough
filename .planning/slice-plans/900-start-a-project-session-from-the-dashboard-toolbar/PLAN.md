# Start a project session from the Dashboard toolbar

**Identity:** SEED-416#put-story-actions-in-the-comment-toolbar

**Source:** [Start a project session from the Dashboard toolbar](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#put-story-actions-in-the-comment-toolbar)

Design evidence: the seed's
[approved toolbar mockup](../../seeds/SEED-416-dashboard-toolbar/dashboard-action-toolbar.html).
Only its row and **Start session** apply here: a `nav` named "Dashboard
actions" directly below the banner, Start session at its far right with the
`square-terminal` icon and its text under the icon on wide screens, and
icon only with the tooltip on narrow screens. The mockup's other actions,
Recent stories popover, and board-meta strip are not part of this plan.

## Goal and scope

A developer on a project's Board starts a project session from the action
row under project selection. The seed's Scope and Key examples are the
promise. This plan does not restate them.

- One row component, `DashboardActions`, owns the row. It renders the
  existing `StartSession` unchanged in behavior: same dialog, same
  `Start session in <project>` accessible name, same starting answer and
  launch problem, same terminal handoff. The answer renders beneath the row
  inside it, so `aria-describedby` and phone reading keep working.
- Placement: `ConfiguredDashboardContent` renders the row before its
  `PerspectiveScroll`, only while `showsBoard`. The page column is a flex
  column, so the row sits between the banner and the scrolled body.
- `ProjectActions` loses `StartSession`. Direction, maintenance line,
  legend, Checked time and Refresh stay.
- Exclusions: every other toolbar action, the Recent stories move, the
  selectors, and the mockup's board-meta strip. The North Star's open
  question about Start session across perspectives stays open; the
  Board-return story settles it.

## Current decisions

- Narrow form: reuse the banner's width rule. Labels show under the icon at
  `@container page (width >= 48rem)`, as the banner's perspective name does
  ([banner.css](../../../dashboard/src/banner.css)). Below it the label is
  hidden and the frame tooltip shows the accessible name, using `FrameTooltip`
  in a `tooltip-control` group ([Icon.tsx](../../../dashboard/src/Icon.tsx)).
  Add no second width rule, so slice 899's Review changes inherits this one.
- PFE: reuse `StartSession`, `IconButton`/`FrameTooltip` styling and the
  banner breakpoint. Add no new launch path or state.
- North Star
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  page objects locate the row through `parts(page).dashboardActions`
  ([dashboardParts.ts](../../../dashboard/test-support/dashboardParts.ts)).
  The three page objects that read startup text from `projectActions` move
  to it. Add no test-only wrapper.
- North Star
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  new mounted cases are plain Vitest Browser Mode in `dashboard/frontend-tests/`.
- [ADR 0008 Dashboard UI concepts](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
  names no Start session placement. No clause changes.

## Execution context

- Story Branch Mode. Dashboard-owned workspace `/Users/terryyin/git/open-dough/.worktrees/start-a-project-session-from-the-dashboard-toolb`, branch `codex/start-a-project-session-from-the-dashboard-toolb`, integration checkout `/Users/terryyin/git/open-dough`, integration target `origin/main`.
- Publisher `dashboard-territory.local-open-dough`, agent Shunka-chan. Starting revision `292fe807b0efce2fc64416ad23f0508fe5d7eba8`. Accepted Take on trunk and the execution branch: `04db54607418bf9b6147764677fee15fcedb2202`, also the initial candidate.
- Node 24.21.0. `npm ci` and `npm run typecheck:dashboard` passed here. Existing replanning authority applies.
- GitHub Actions `ci.yml` (CI). Codex coordinator `shunka-chan-416-82f2825c`, observer `/tmp/dough-ci-501/watch-MSwmBc`, PID `94090`, session `86224`, cell `g53:17`, watching the execution branch. The earlier Take on trunk is unobserved by this stream.
- Slice 1 accepted and registered on the execution branch at `604884bc0276504daa7598edd755a29a54cfc942`.
- Slice 1 CI repair accepted and registered on the same branch at `59daaf81e097d3207611896518c46067b8b8b052`. The paused slice 2 edits were restored.
- Slice 2 accepted and registered on the same branch at `d0a4f69ff5da9e4429d3cb5fc5bd0443055752a2`.

## Decisive premises

Observed in this preparation workspace at `a6f030023`, macOS, Node 24.21.0,
29 November 2026, after `npm ci`. Load average 3.28 at 17:58. The scratch
edit moved `StartSession` from `ProjectActions` into a `nav` named
"Dashboard actions" rendered before `PerspectiveScroll` while `showsBoard`.
It was reverted, and afterwards `git status` showed only this story's seed.

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| A row before `PerspectiveScroll` sits directly below the banner and its Start session opens the project dialog | Scratch mounted spec on `mountBoardFrame(boardWork(longBacklog), {width: 1000, height: 700})`, run with `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npx vitest run --config dashboard/frontend.vitest.config.mts <scratch spec>` | Passed. Banner bottom 69 px, row top 69 px. One Start session button; clicking it opened "Start a session in Open Dough in Claude Code" |
| The Board body never scrolls under the row in the seed's journeys | Same scratch, viewports 390×700, 1000×360 and 1000×230, `.board-scroll` scrolled to its height | `scrollHeight` equalled `clientHeight` each time: the Board pages its columns to fit. The seed therefore promises no scroll behavior |
| Mounted consumers of Start session's place | Full `npm run test:dashboard:frontend` with the scratch applied, under `caffeinate -s -i` | 5 failed of 957: four cases in `launches/ad-hoc-start-session-answer.spec.ts` (they mount `ProjectActions` alone) and `navigation/accessible-board-keyboard.spec.ts` (tab stops). All else passed |
| E2E consumers of Start session's place | `npm run test:e2e --` the eight specs reaching `expectQuietAdHocActionsRow`, `startedSessionTerminal`, `cursorUnconfirmedStop` and `adHocTerminalStartup`, with the scratch applied | Failed: `sessions/agent-session-cursor-stop.spec.ts` (2 cases, launch problem read in `projectActions`) and `terminals/agent-launch-ad-hoc-terminal.spec.ts` (2 cases, "Admitting a story." read in `projectActions`). `expectQuietAdHocActionsRow` passed vacuously, so it moves too. Other page objects locate Start session by name and passed |

## Ordered slices

### 1. Start session lives in the Dashboard actions row

Type: Behavior
Status: done
Estimate: 15 active minutes.

Pre-condition: a project's Board, with or without a selected Taken story;
then an accepted start and a refused start.
Trigger: press Start session in the row.
Result: these match seed examples 1, 2, 3 and 5. The row is directly below
the banner with Start session at its far right and its text under the icon.
It opens the project dialog whatever story is selected. The starting answer
or launch problem reads beneath the row, and the terminal opens as today.
The project row has no Start session. Intent and the roster show no row.

Add `DashboardActions` and render it from `ConfiguredDashboardContent`;
remove `StartSession` from `ProjectActions`. Add `dashboardActions` to
`parts(page)` and move `expectQuietAdHocActionsRow`,
`cursorUnconfirmedStop`'s launch problem and `adHocTerminalStartup`'s
"Admitting a story." to it. Move `ad-hoc-start-session-answer.spec.ts` to
mount the row: its placement case asserts far right below the banner
instead of opposite the direction; its phone cases keep the answer readable
in whole words. Update the keyboard stops in
`accessible-board-keyboard.spec.ts` to the new reading order.

Proof: new mounted spec
`dashboard/frontend-tests/launches/dashboard-actions-start-session.spec.ts`
on `mountBoardFrame`: row below the banner, Start session at the right
end, dialog for the project with a Taken story selected, no Start session
in the project row, no row in Intent. It fails first while Start session is
in the project row. The moved mounted and e2e consumers below pass.

Accepted observations: `slice1-report.md` in the checkout's Git evidence
directory links the failing-first layout case, five passing mounted specs
(17 cases), both typechecks, and the 16 affected E2E specs proved in serial
groups. The Board row retains its mounted launcher across perspective changes
for pending terminal handoff. The affected E2E reader search found two more
refusal readers in the old project row. Both moved and passed. The host
was on AC with no swap, but overlapping native test runs raised its load
above 80. One worker and the existing admission wait at the record boundary
recovered the terminal tests. The Settings case's install and Preview startup
consumed about 18 seconds before navigation during the failing run. Its
individual budget now allows the real admission wait alongside that setup;
the same case passed with the scoped change (`slice1-settings-budget.log.run.json`)
and E2E TypeScript passed. Independent refactor review made no further edits.

Hosted repair: CI run `46261239500` exposed a Recent stories fixture whose
programmatic selection left the card outside the reading room and a compact
Taken session clipped below the Board after closing a covering terminal.
The fixture now starts with its selection in view. The sidebar reveal fits
the requested session and story heading where they can share the room, while
tall cards keep their sticky reading edge. The diagnosis record beside this
plan and `repair1-report.md` retain failing-before evidence, 21 passing mounted
cases, Dashboard TypeScript and six passing E2E cases.

### 2. The row's narrow form

Type: Behavior
Status: done
Estimate: 15 active minutes.

Pre-condition: the Board at phone width (390 px) and at 48rem and wider.
Trigger: look at the row; hover and keyboard-focus Start session.
Result: seed example 4. Below 48rem Start session is icon only at the row's
right end, keeps the accessible name `Start session in Open Dough`, and
shows that name in the frame tooltip on hover and focus. At 48rem and wider
the text shows under the icon. The starting answer still reads in whole
words beneath the row at phone width.

Interim until this slice: the slice 1 row shows its text at every width,
which fits the phone viewport the existing phone cases use.

Proof: cases in the slice 1 spec at 390 px and 1000 px. The narrow case
fails first while the label still shows. `frame-launch-look.spec.ts` keeps
its narrow and 200% zoom reachability.

Accepted observations: `slice2-report.md` retains the three red cases on the
first toolbar increment and their passing results on the combined repair and
responsive changes. At 390 px the icon is at the row end and its project name
appears in the existing tooltip on hover and Tab focus. The label becomes
visible at 768 px and sits below the icon at 1000 px. Phone startup and refusal
text retain whole words and describe the button. Seventeen mounted specs (63
cases), four touch and responsive E2E cases with one worker, and both typechecks
passed. The mounted selection also covered Recent stories and compact and tall
session reveals after the CI repair. Independent refactor review made no edits.

## Proof and local gate

From the checkout root. Run long checks on an awake macOS machine on AC
under `caffeinate -s -i`, per [AGENTS.md](../../../AGENTS.md). Apply the
shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure and repair handoff, and carry this link into every
delegation brief.

The local gate is the affected mounted specs, the e2e specs that reach the
moved page objects, and the typecheck. The consumer premises show that only
these depend on Start session's place; hosted CI runs the rest after
publication.

```sh
# Mounted
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- \
  'frontend-tests/(launches/(dashboard-actions-start-session|ad-hoc-start-session-answer)|navigation/(accessible-board-keyboard|frame-launch-look|frame-board-look))\.spec\.ts$'
# E2E consumers of the moved page objects
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- e2e/launches/agent-launch-ad-hoc-instructed.spec.ts \
  e2e/terminals/agent-launch-ad-hoc-terminal.spec.ts \
  e2e/sessions/agent-session-cursor-stop.spec.ts \
  e2e/launches/agent-launch-start-session-touch.spec.ts \
  e2e/launches/agent-launch-start-session-isolated.spec.ts \
  e2e/launches/agent-launch-ad-hoc-codex.spec.ts \
  e2e/configuration/system-settings-running-session.spec.ts \
  e2e/terminals/agent-terminal-cursor-page.spec.ts
npm run typecheck:dashboard
npx tsc --noEmit -p e2e
```

| Promise (seed key example) | Owning slice | Observation |
| --- | --- | --- |
| 1. Row under project selection, Start session far right with text, opens the project dialog | 1 | Mounted: row top at banner bottom, button right edge at the row's end, dialog named for the project |
| 2. Selected Taken story → same project-level dialog | 1 | Mounted: dialog name "Start a session in Open Dough in Claude Code" with a Taken story selected |
| 3. Starting answer and launch problem beneath the row; terminal opens | 1 | Mounted `ad-hoc-start-session-answer` cases on the row; e2e `agent-launch-ad-hoc-terminal` and `agent-session-cursor-stop` through `dashboardActions` |
| 4. Phone width → icon, accessible name, tooltip | 2 | Mounted case at 390 px: label hidden, name kept, tooltip text on hover and focus |
| 5. Project row keeps direction, Checked time, Refresh; no Start session | 1 | Mounted: no Start session inside `.project-actions`; direction and Refresh present |

## Preparation review

Slice-plan refinement was not needed. Slice 1 moves the launch and its
consumers in one proof loop; separating them would break CI. Slice 2's
narrow form has its own proof loop and an acceptable interim. No remaining
slice-specific concern was found.

## Story obligations

### G1. Phone label remains visible after moving the row
Reported: slice 1 — "The relocated Start session label is visible at every width until slice 2."
Story clause: "On narrow screens it shows only the icon, keeps its accessible name, and shows that name in the styled tooltip on hover or keyboard focus, as other icon-only controls do."
Disposition: proved by slice 2: dashboard-actions-start-session.spec.ts verifies the 390 px icon, project-specific name, tooltip on hover and keyboard focus, and the 48rem label transition. See slice2-report.md in the checkout evidence directory.

## Execution complete

Product advice: no change to the queued toolbar sequence. The Start session
row has independent placement, responsive and accessibility proof. A real
acceptance and terminal handoff are exercised in E2E. The Recent stories and
Sessions sidebar continuation failures identified in hosted CI received a
fixture repair and a bounded Dashboard layout repair with failing-before proof.
ADR 0008 still governs these interactions as Dashboard UI presentation.
Hosted validation of the final responsive revision remains pending. Process
review is selected and continues during wrap-up after Intent Coverage checks
the relocated launch-answer assertion.

The later E2E attempt `46264024435` found that the session disclosure page
object could press Enter while an ancestor fieldset disabled it during
startup. The hosted and local failing traces match. The existing page object
now waits for the control to enable before pressing Enter. Seven focused E2E
cases and both typechecks passed. See the diagnosis beside this plan and
`repair2-report.md`. The product advice and plan obligations still hold.

Hosted attempt `46265174176` found a cross-project Recent stories assertion
sampled the old scroll offset while the returned card was rendering. Its
test now waits for the intermediate project card to be readable before its
programmatic selection and observes the same strict reading-room edges
after returning. All 965 mounted cases and Dashboard TypeScript passed in
the checkout. The Linux geometry was captured in hosted evidence and did
not recur locally. See the adjacent diagnosis and `repair3-report.md`.
