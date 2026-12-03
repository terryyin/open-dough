# Deferred submit-and-close follow-ups

**Source:** [Deferred submit-and-close follow-ups](../../seeds/SEED-398-deferred-submit-and-close-follow-ups.md#deferred-submit-and-close-follow-ups)
**Identity:** SEED-398#deferred-submit-and-close-follow-ups

## Goal and scope

Make **Submit and close** visible and operable in the Dashboard Side panel
terminal, and make Command+Enter work while focus is elsewhere in that
terminal panel. Both entry points send one ordinary Enter to an input-ready
attachment for a ready session. They close as for **Close** when that session
leaves ready and report unavailable confirmation while keeping the panel
open if the wait fails. The native session continues under the host's
existing Close behavior.

The developer selected the existing confirmation timing. Immediate close
and a new delivery acknowledgement are deferred. Plain Enter still submits
without closing, **Close** still dismisses without submitting, and Command+Enter
outside the terminal panel stays available to its current context.

## Execution context

- Story Branch Mode, publisher `dashboard-territory.local-open-dough`, agent
  `Nao-chan`, owned checkout
  `/Users/terryyin/git/open-dough/.worktrees/deferred-submit-and-close-follow-ups`.
- Starting revision `800490db2965f443cec5820d41870035688d53ce`. The accepted Take
  `833fa3802fa2fc70591c5dfb701b4489140313c8` was verified on `origin/main` and
  `origin/codex/deferred-submit-and-close-follow-ups`.
- Integration checkout `/Users/terryyin/git/open-dough`. Ordinary delivery
  targets `origin/codex/deferred-submit-and-close-follow-ups`.
- Slice 1 accepted on that execution branch at
  `07877ac0d580231c5a3076f98d44d6e5e7938fd0` and registered on the observer.
- Slice 2 accepted there at `76ba06888045908e8ab63b45a8790dcb457d3a62`
  and registered on the same observer. Its push superseded the first CI run.
- GitHub Actions `ci.yml` (`CI`), execution observer coordinator
  `nao-chan-7bb59a34-execution`, mailbox `/tmp/dough-ci-501/watch-bMX6y1`,
  completed on the execution record `8721047b7eeaa42ace71ae82ec8413eb3abc21f9`
  using successful slice 2 CI as its basis. The same coordinator rearmed after
  confirmed shutdown for the test-support correction in `/tmp/dough-ci-501/watch-9gKZXm`,
  PID `51414`, shell session `71150`, Codex cell `g151:92`.

## Existing solution and current decisions

- Reuse [the terminal confirmation operation](../../../dashboard/src/useSubmitAndCloseTerminal.ts)
  for both entry points. It already checks input acceptance and normalized
  ready activity, sends Enter through
  [the attachment](../../../dashboard/src/attachedTerminal.ts), asks for a
  session reread, and uses the existing Close callback. Ready means
  awaiting instruction or ready for review. Working or waiting confirms
  leave-ready. Keep that one activity rule and one confirmation lifecycle.
- Put the visible, keyboard-operable action on
  [the terminal surface](../../../dashboard/src/Terminal.tsx). Keep the
  existing route from terminal input to Dictate and Prompts, and check
  action reachability when the panel is narrow or covers the Dashboard.
  The shared controls also serve the Final report. Keep the submission
  action terminal-specific.
- Extend only the submit chord's focus predicate through
  [the page shortcut handler](../../../dashboard/src/pageShortcuts.ts).
  It already takes the chord before xterm, ignores held-key repeats, and
  protects open dialogs and System settings. The active terminal panel
  owns the action. Focus elsewhere stays available to that surface so
  acting on the Board cannot send Enter to an open terminal.
- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them)
  keeps terminal I/O on the existing WebSocket path and observes the host
  for activity. [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
  supports reusing the same submission operation across the two controls.

The [North Star](../../NORTH-STAR.md) topics
[Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
[Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
apply. Reuse the current MakeMe data and terminal page object, observe real
attachment traffic and session readings through the Dashboard, and use
retrying assertions on the effect of each action. Mounted keyboard readers
stay in Vitest.

## Decisive premises and preparation observations

| Premise and consuming operation | Observation in the owned checkout at `163ea5a90128c13eed6410eb8962ca835740a802` | Boundary |
| --- | --- | --- |
| The real Terminal and synthetic Claude attach path can observe one submitted line, Close and restored focus, and a lost attachment while ready. | `caffeinate -s -i npm run --silent test:e2e -- e2e/terminals/agent-terminal-submit-and-close.spec.ts e2e/terminals/agent-terminal-close-shortcut.spec.ts e2e/terminals/agent-terminal-keyboard.spec.ts --workers=1 --reporter=list` passed 3 tests covering focused submit, disconnect, plain Enter, ordinary dismissal and the shared dialog shortcut protection. | The existing success example supplies the Working listing before the chord. Slice 1 independently observes the panel staying open before flipping the listing. |
| Terminal focus can move from xterm to the Session actions group through Alt+F10 without editing the prompt. | `caffeinate -s -i npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/terminals/session-terminal-keyboard.spec.ts` passed 4 tests covering terminal Tab input, Alt+F10 focus and the Dictate and Prompts tab sequence. | Slice 2 adds the changed chord observation through this route and keeps the current outside-panel rejection. |

## Outside-in proof ownership

| Promise | Slice | Observable proof |
| --- | --- | --- |
| A visible, keyboard-operable action submits once and closes only upon confirmation. | 1 | Focus the named button through the panel and activate it with the keyboard. Observe one Enter and exactly one received prompt in the fake attachment. Keep its listing Ready for review until the panel is observed open. Change that same session's listing to Working, then observe dismissal and opener focus. Exercise the visible action with a pointer in a narrow panel and check its reachability. |
| Working or unavailable input leaves the panel open without sending Enter. An unconfirmed submission keeps the panel and shows feedback. | 1 | Exercise the action with a working session and with an attachment that cannot accept input. Observe no added submission and the panel still shown. For a ready submission, observe the prompt reaching the attachment, end the attachment while the listing stays ready, and observe confirmation-unavailable feedback in the open panel. Retain the existing confirmation bound. |
| Close and plain Enter retain their own effects. The session stays available after confirmed Close. | 1 | Keep the existing submit and dismissal specs. They inspect received lines, restored focus, attachment dismissal and the still-available session record. |
| Command+Enter from elsewhere within the same terminal panel uses the same confirmed submission. Outside focus, dialogs and settings keep their own keys. | 2 | After typing in a ready terminal, use Alt+F10 to move focus to Session actions. Observe one Enter and the same wait-to-close ordering. Use a ready, attached terminal for the Board opener and open dialog cases to isolate the focus boundary. Observe that the chord is left to the focused context and the attached terminal receives no Enter. Keep the existing shared settings exclusion and the focused-terminal regression. |

## Ordered slices

### 1. Submit and close from a visible terminal action
Type: Behavior
Status: done
Proof: Add `e2e/terminals/agent-terminal-submit-and-close-action.spec.ts`
using the existing synthetic Claude fixture and
[Terminal page object](../../../dashboard/test-support/terminalScreen.ts).
Use the first three proof rows and the affected-surface checks below.

Behavior: A developer with a typed prompt in a ready, connected terminal
activates **Submit and close**. The session receives one Enter and the panel
waits until confirmation, then closes as for Close. Ineligible input leaves
the pending terminal text and panel as they are. Losing confirmation gives
the existing feedback and leaves the panel open.

Accepted proof on the slice 1 candidate:

- The action spec holds the real session reread until the fake Claude
  attachment receives the prompt and the panel is still open. It reactivates
  the action during that wait, then releases the read with the same session
  Working. One carriage return, one native line, panel dismissal and opener
  focus are observed. The covering case uses a 360px viewport and a pointer at
  the shown action. It checks no bytes while Working, submission while Ready
  for review, and confirmation feedback and refusal after the attachment ends.
- `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/terminals e2e/navigation/side-panel-terminal-continuity.spec.ts e2e/navigation/side-panel-content-switching.spec.ts e2e/navigation/side-panel-content-replacement.spec.ts --workers=1 --reporter=list`
  selected 45. The unchanged journeys passed. Six older observations matched
  both Close and Submit and close. They use the existing exact-name locator
  after repair.
- `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/terminals/agent-terminal-keyboard.spec.ts e2e/terminals/agent-terminal-lifetime.spec.ts e2e/terminals/agent-terminal-touch-keyboard-fit.spec.ts e2e/terminals/agent-terminal-touch-keys.spec.ts e2e/terminals/agent-terminal.spec.ts e2e/terminals/agent-terminal-submit-and-close-action.spec.ts e2e/terminals/agent-terminal-submit-and-close.spec.ts e2e/terminals/agent-terminal-close-shortcut.spec.ts --workers=1 --reporter=list`
  passed 11 of 11, including all six repaired cases. The submit and Close
  specs observe plain Enter, ordinary dismissal, focus return and availability
  of the native session after detachment. All 45 distinct cases passed across
  the two runs.
- `npm run --silent lint -- --authored && OPEN_DOUGH_DASHBOARD_FRONTEND_PROOF_RECORD=/Users/terryyin/git/open-dough/.git/worktrees/deferred-submit-and-close-follow-ups/open-dough/evidence/slice-1-frontend-proof.json caffeinate -s -i npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/terminals dashboard/frontend-tests/navigation/side-panel-width.spec.ts dashboard/frontend-tests/navigation/side-panel-width-kept.spec.ts dashboard/frontend-tests/navigation/side-panel-width-covering.spec.ts dashboard/frontend-tests/navigation/board-scroll-side-panel.spec.ts dashboard/frontend-tests/navigation/frame-sessions-look.spec.ts dashboard/frontend-tests/intent/intent-ci-status-side-panel.spec.ts --workers=1`
  passed 42 of 42. Mounted readers observe Alt+F10 and the Dictate and Prompts
  order, every covering panel button in the viewport, and terminal and report
  Close navigation. `npm run --silent typecheck:dashboard` passed.
- After structuring the two new cases as Playwright steps with fixture-owned
  read cleanup, `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/terminals/agent-terminal-submit-and-close-action.spec.ts --workers=1 --reporter=list`
  passed both cases again. The remaining proofs still exercise the same paths.

### 2. Submit and close on Command+Enter within the terminal panel
Type: Behavior
Status: done
Proof: Add `e2e/terminals/agent-terminal-submit-and-close-panel-shortcut.spec.ts`
with the same attachment and page-object entry. Run it alongside
`agent-terminal-submit-and-close.spec.ts`, `agent-terminal-keyboard.spec.ts`,
and `agent-terminal-close-shortcut.spec.ts`. Use the fourth proof row.

Behavior: Focus is in the open terminal panel, including on its session
actions. Command+Enter uses the operation from slice 1. The chord stays
available outside that panel, and the common dialog and settings exclusions
continue to apply.

Accepted proof on the slice 2 candidate:

- `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/terminals/agent-terminal-submit-and-close-panel-shortcut.spec.ts e2e/terminals/agent-terminal-submit-and-close.spec.ts e2e/terminals/agent-terminal-keyboard.spec.ts e2e/terminals/agent-terminal-close-shortcut.spec.ts e2e/terminals/agent-terminal-submit-and-close-action.spec.ts --workers=1 --reporter=list`
  passed eight cases. The new spec observes Alt+F10 focusing Session actions,
  one received follow-up and one carriage return, the panel staying open
  while the session is ready, then dismissal and opener focus after a real
  reread sees Working. The Board opener and dialog cases hold an attached,
  ready session open and observe the key staying available with no bytes sent.
- `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/configuration/system-settings-running-session.spec.ts --workers=1 --reporter=list`
  passed the settings shortcut regression. Back restores the original
  terminal and sidebar with the same running attachment.
- `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/terminals/session-terminal-keyboard.spec.ts --workers=1`
  passed four cases covering terminal Tab bytes, the keyboard cue, focus and
  Dictate and Prompts order. `npm run --silent typecheck:dashboard` passed.
- Wrap-up identified that the fixture introduced during the slice 2 refactor
  conflicted with the cited North Star direction on new support wrappers.
  Both specs now call the existing read helper and release it in test cleanup.
  `npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/terminals/agent-terminal-submit-and-close-panel-shortcut.spec.ts e2e/terminals/agent-terminal-submit-and-close-action.spec.ts --workers=1 --reporter=list`
  passed all five affected cases on the correction. Dashboard typecheck
  passed. The correction only reverses the traced support extraction and
  keeps the test boundaries, so the other accepted proof still applies.

## Execution complete

Product advice: No change to the product queue. Both entry points share the
existing confirmation lifecycle, and the native host boundary and focus scope
are covered. Keep the developer's selected confirmation timing.

The retrospective found no product correction. The action and keyboard
delivery revisions above are the implementation under review. The existing
Close assertions now resolve the exact control through its page object. The
new E2E scenarios observe actual attachment input and the confirmation read,
and the mounted keyboard cases protect keyboard order without a native host.
Process review carries into wrap-up after the focused Intent Coverage check.

## Verification and delivery

- Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  as written. Resolve [test-entry selection](../../../.agents/skills/dough-execute-plan/references/test-entry-rules.md)
  for the actual paths and apply the selected MakeMe and page-object rules
  before authoring tests. Keep default timeouts. Use a single locator in the
  Terminal page object for the new control.
- Local gate for each slice, on a fully awake Mac on AC power: prefix focused
  proof with `npm run --silent lint -- --authored &&` and run the relevant
  spec paths above with `caffeinate -s -i npm run --silent test:e2e -- <spec paths> --workers=1 --reporter=list`.
  For the new visible control, run the mounting `e2e/terminals` directory,
  the panel-continuity and content-switching readers in `e2e/navigation`,
  and the mounted terminal keyboard and width/covering readers in
  `dashboard/frontend-tests`. Check other readers if the implementation
  changes shared layout, focus order, or status text. Report selected and
  passing cases by runner. The new control changes a surface already used
  by those journeys.
- Run `npm run --silent typecheck:dashboard` for changes to the typed
  terminal contract or its imports. Apply the ordinary
  [post-change refactor](../../../.agents/skills/dough-post-change-refactor/SKILL.md)
  and delivery gates. Keep each edited file within the existing size limit.
  The current Terminal component and old submit spec are close to it.

## Plan review

Two Behavior slices deliver independent entry points with one shared rule.
Slice 1 exposes the operation needed by the visible control. Slice 2 only
changes the keyboard boundary, which has its own outside-in proof and
preserves the same operation. No preparatory Structure or trunk-only step is
needed. Slice-plan refinement was not needed because each slice has a
bounded trigger and proof; this review found no remaining slice-specific concern.
