---
id: SEED-341
status: active
planted: 2026-11-13
planted_during: Terry reviewed the session tests SEED-300 changed and asked for shorter cases and cheaper proof
trigger_when: Session test cases read long, loop over case tables, or prove pure reading rules end to end
scope: story
---

# SEED-341 — Short session tests with proof at the cheapest tier

## Parent goal and scope

Terry reviewed the session-related dashboard tests that
[Express session discovery and report test intent through page objects](https://github.com/terryyin/open-dough/blob/891a05400ffabebbe64505d67561c0a6e20afd42/.planning/seeds/SEED-300-dashboard-test-page-objects.md#express-session-test-intent-through-page-objects) changed and found
them verbose: long cases, loops over case tables outside and inside tests, and
long comments explaining what the code already says. A developer reading a
session test should see only the facts that matter to its case. MakeMe
builders supply defaults for everything else.

Most session tests began as full-app or end-to-end browser journeys. Under the installed
[shared test boundary rule](../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary)
and the [Architectural North Star](../NORTH-STAR.md), behavior one service can
prove belongs in plain Vitest unit tests that exercise production code
directly: backend session cases run in plain Node Vitest calling strongly typed
handlers in `dashboard/server/` (testing the raw wire only when wire behavior
itself is under test), and frontend session UI cases use Vitest browser mode
to mount the smallest rendered component or view that owns the interaction.
Supply narrow typed inputs or shared contracts and keep controls beside the
specs. Test support holds only MakeMe data builders and `e2e/` page
objects — add zero wrappers and only remove session `test-support` wrappers as
production seams become directly testable. One recorded exception, accepted by
Terry on 2026-12-01: `dashboard/backend-tests/support/heldClaudeCompletion.ts`
owns the held Claude launch shared by the early completion specs, because one
spec holding both confirmations exceeded the 250-line file check. A few end-to-end journeys remain in
`e2e/` (`@playwright/test`) for what only the integrated page shows: pace,
placement, persistence across restarts and reloads, and no unintended reads.

Preserve every distinct behavior check at some tier. Remove an end-to-end
variant only when a cheaper test proves the same rule and a remaining journey
still proves the integration. No dashboard behavior changes.

## Starting evidence and delivery order

On 2026-11-13, the 112 session specs averaged 60 lines per case. The then-longest
cases ranged from 150 to 206 lines. That inventory predates the quiet completion,
attention completion, and Recently done setup corrections recorded under this
seed, and the completed
[published changes review](../done/SEED-427_review-published-changes.json).
Refresh the case roster at refinement of each follow-up.

The interim `dashboard/tests/sessions/` owns no product specs following the
SEED-334 move. Plan against `e2e/sessions/`,
`dashboard/frontend-tests/sessions/`, and `dashboard/backend-tests/sessions/`.
The [backend runner cutover](SEED-413-renovate-dashboard-unit-tests.md#retire-legacy-dashboard-backend-runner)
owns runner changes. [Launch and session repository state](SEED-353-declarative-git-test-state.md#declare-launch-session-repository-state)
owns shared repository fixture redesign. Each session story can simplify its
own cases using the current runner and builders.

Start with the held Claude launch because the seed has an observed timeout at
that boundary. The later candidates are listed by expected maintainer value
and reuse of the first result. Each has an independent stopping point. The
selected queue slot and identity carry the first outcome. The other candidates
stay in this seed for individual selection and refinement.

<a id="simplify-remaining-session-tests"></a>

### Make early Claude completion proof fast and reliable

**Identity:** SEED-341#simplify-remaining-session-tests
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/924-make-early-claude-completion-proof-reliable/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"2a6cfc844baa54b0905182ff6c344a5150681badd178eb5ca31accbffcc871f8","plan":"796ff37bdae9a929046abaa255c46c803ab1fcfbdd48f67273138779ec2d7ea6"}}
```

**Goal.** Give Dashboard maintainers short, reliable Node Vitest feedback when
a Claude session reports before its native identity is known. Keep the default
timeout and measure the gain from removing repeated installed Take work.

**Scope.** Simplify `dashboard/backend-tests/sessions/agent-completion-binding.spec.ts`.
The start's published outcome is a precondition for this proof. Preserve the
real Claude adapter's first input, production receiver and store, and the
native listing consumed by Recheck. Preserve the distinct reporting, binding,
stale write, and manual Done outcomes with named cases and MakeMe data.
The November 30 first-input case timed out at 5.4 s at load 37 and ran in
1.5 s alone at load 27. Keep the adjacent deletion-before-settlement case
as an integration control. The remaining completion journeys and broader
session-family simplification have their own candidates below.

**Key examples.**

- A queued Claude execution reaches native dispatch. Its actual first input
  supplies the launch reference and installed reporting command, and a report
  asserting an unconfirmed native session ID receives a 409.
- While native confirmation is held, a quiet or attention submission through
  the installed command returns a receipt for the launch alone. Confirmation
  through normal settlement or Recheck binds that same receipt to the session.
  Stale native writes preserve it. Manual Done marks the session and still
  preserves the receipt.
- An older unbound quiet receipt with no launch reference attaches to its
  record while the session stays open.

<a id="move-early-recovery-onto-held-claude-fixture"></a>

### Run early deletion proof on the held Claude fixture

**Identity:** SEED-341#move-early-recovery-onto-held-claude-fixture
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Outcome.** A Dashboard maintainer reads one held Claude launch setup for
early completion proof, and the deletion control stops running the installed
Take. `agent-completion-early-recovery.spec.ts` still repeats the setup
that `heldClaudeCompletion()` owns. It waits up to 30 s for the installed
Take where the binding specs use `makeMe.aStartCommand`, and took about 1.4 s
at load 5 on December 1. Move it onto that fixture with its settlement held
after native binding, keeping its refusal of rebinding and later reporting.
Compare per-case timings under the same runner and worker count.

<a id="simplify-recently-done-selection-and-paging"></a>

### Make Recently done selection and paging proof read like the UI

**Identity:** SEED-341#simplify-recently-done-selection-and-paging
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Outcome.** A maintainer can read which list and page is open, which session
is selected, and what reopens without following host discovery or application
boot setup. Prove paging, layout, and local selection with the owning view
and typed page data and actions. Use the real state owner for reopening and
scope switches, following the
[Project Intent revision example](https://github.com/terryyin/open-dough/blob/2294ce3f9f4fa243024941f689e862ee01b7d0bf/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#project-intent-revision-family-example).
Keep integrated navigation, placement, persistence, and no unintended reads
in the representative journeys that observe them. This result stands on its
own if the review and sidebar candidates are deferred.

<a id="simplify-session-sidebar-reading"></a>

### Make session sidebar reading and navigation proof short

**Identity:** SEED-341#simplify-session-sidebar-reading
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Outcome.** A maintainer can see which session state, row, or action explains
the sidebar result without following case tables. Prove pure read and
attribution rules alongside `session-reading-rule.spec.ts` and show local
ordering, status, and interaction in the owning mount. Keep representative
keyboard or touch navigation and its recovery in E2E when they cross real
boundaries. Recently done paging and Running Cursor controls have their own
owners.

<a id="simplify-recently-done-review-proof"></a>

### Simplify the surviving Recently done review proof

**Identity:** SEED-341#simplify-recently-done-review-proof
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Outcome.** A maintainer can see which session review cue or published
comparison a case explains. Start from the live published-range journey in
`e2e/sessions/recently-done-published-sessions.spec.ts`, the ad hoc review-cue
journey, and their mounted review-cue and review-mark counterparts. Retain a
real published-range observation with and without local launch evidence and
the distinct mark and cue transitions. Verify receiving proof before cutting
variants. The [touch review follow-up](SEED-321-match-touch-review-titles-to-viewport-coverage.md#match-touch-review-titles-to-viewport-coverage)
owns matching titles and steps to viewports. Review comparator changes and
expired-history recovery have their own stories.

<a id="simplify-remaining-completion-reporting"></a>

### Shorten Dashboard completion reporting proof

**Identity:** SEED-341#simplify-remaining-completion-reporting
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Outcome.** A maintainer can distinguish quiet and attention completion,
recovery, and delivery to the correct session without repeated whole-app
setup. Keep installed delivery, native actions, and persistence across
restart or reload in the journeys that uniquely observe them. Use the typed
receiver and narrow mounted owners for additional rule and display variants.
Early Claude binding and final-report reading are separate outcomes.

<a id="simplify-session-final-report-and-touch"></a>

### Shorten final-report and touch proof

**Identity:** SEED-341#simplify-session-final-report-and-touch
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Outcome.** A maintainer can read the final report or touch action under proof
without reconstructing unrelated session-management setup. Put report
rendering, divider, and local touch details in an owning component mount.
Keep the native final-report and representative touch management paths that
prove the action reaches the right session across layers. Published review
and workspace retirement have separate proof.

<a id="simplify-session-workspace-retirement"></a>

### Shorten session workspace retirement proof

**Identity:** SEED-341#simplify-session-workspace-retirement
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Outcome.** A maintainer can identify the evidence that a retired checkout's
session is still available or explains why its action is held. Put record and
startup rules at typed backend boundaries and the held report cue at its
owning mount. Retain actual retirement and host-specific terminal lifetime
where they supply independent integration evidence.

<a id="simplify-running-cursor-session-proof"></a>

### Shorten Running Cursor session proof

**Identity:** SEED-341#simplify-running-cursor-session-proof
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Outcome.** A maintainer can distinguish cursor runner recovery, scope,
session placement, and controls without following setup shared across the
whole app. Use the typed runner or scope owner for pure variants, and an
owning mount for display and local controls. Keep real replacement, restart,
and noninterference observations when no smaller tier can see them.
