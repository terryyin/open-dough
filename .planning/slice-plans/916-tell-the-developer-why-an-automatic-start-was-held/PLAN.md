# Tell the developer why an automatic start was held

**Identity:** SEED-366#tell-the-developer-why-an-automatic-start-was-held

**Source:** [Tell the developer why an automatic start was held](../../seeds/SEED-366-continue-split-stories-automatically.md#tell-the-developer-why-an-automatic-start-was-held)

## Goal and scope

A developer can step away from a split story and later read which named next
story was held, when, and why. One machine-wide Messages list shows saved
holds across projects, newest first. Any frontend served by the dashboard can
open the story and mark the message read. The existing desktop notification
opens the story and the saved message remains available afterwards.

The supplier's automatic start is already published. Other dashboard
notifications, message deletion, browser and phone push, and automatic retry
of the held execution are outside this increment.

## Current decisions

- **One hold, one record.** The already-kept effective outcome from
  [`keptAutomaticStart`](../../../dashboard/server/keptAutomaticStart.ts)
  is the input, including a child attempt that settles with `start-refused`.
  Use the reporting attempt ID as the message key and retain the project ID
  and next story identity as the destination. A separate evaluation for the
  same story can have its own message. Save the reason and full detail from
  that evaluation. Use the retained story title when known, with the title
  captured from the same backlog answer if needed. Use the identity when the
  title is unavailable. Keep the evaluation time or the later refusal's
  settlement time, as applicable.
- **Durable inbox.** Reuse the locked atomic machine JSON store with durable
  writes and unreadable-file preservation, as used by
  [story notes](../../../dashboard/server/storyNotes.ts). The automatic
  start store retains evidence for a bounded period, so persist the message
  and its read state in their own document. One server-owned observation uses
  the existing [non-overlapping loop](../../../dashboard/server/repeatingCheck.ts)
  to examine kept outcomes on startup and during operation, including after a
  delayed refusal or transient inbox write failure. Use the same retained
  evidence on subsequent observations. Insertion compares keys under the
  inbox lock and returns only new saved messages. Record an insert before
  calling the notifier. Delivery uses the existing sender's best-effort
  contract. A failed sender, a replay, or reading a message cannot undo a
  saved entry or send it again. Expired launch evidence supplies no new entry.
- **One reading and navigation path.** Give the list and read update one typed
  same-origin boundary and reuse foreground dashboard read and cancellation
  conventions. Derive the count from the answered entries and keep read state
  on the machine. A stale in-flight read cannot overwrite a confirmed read
  action. The banner follows the existing one-row behavior at mobile and wide
  widths. Reuse Selected story and
  [story-reference navigation](../../../dashboard/src/storyReferenceJourney.tsx)
  from the list, including its unavailable destination feedback. For desktop
  alerts reuse the existing [sender](../../../dashboard/server/terminalNotifier.ts)
  and [story URL](../../../dashboard/src/dashboardDestination.ts).
- **Architecture.** [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
  keeps messages as local operational evidence and the start workflow as the
  authority for eligibility. [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
  guides the direct mapping of the message and its story destination across
  store, handler, and frontend. Capture title and diagnostic evidence from the
  existing evaluation. Open the story through its ordinary published read so
  it follows [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
- **Proof boundaries.** Use typed handlers, controlled input collaborators,
  and focused owning components under
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
  Use [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  The test selector enabled MakeMe for backend, frontend and E2E tests here,
  and page objects for E2E. Recheck actual paths before authoring and extend
  the relevant page object through `dashboardPage.ts` for the E2E journey.

## Decisive premises

Observed on 30 November 2026 in this preparation checkout at `16b55dcfd`,
with Node 24.21.0 and, where applicable, Chromium 158.0.8127.18. Commands below
are listed without their `caffeinate -s -i` prefix.

| Consumer and premise | Observation and result |
| --- | --- |
| The kept outcome carries the real CI verdict and skips further work on off or replay. | `npm run --silent test:dashboard:backend -- 'backend-tests/(launches/automatic-start(-holds)?\|sessions/session-alerts-(delivery\|activation-command)\|configuration/machine-json-reuse)\.spec\.ts$'` passed 28 tests. The launch cases read the kept outcomes for failed trunk and a running build over a failed ancestor with its revision and run, and count acceptance on repeat, success, off and unavailable backlog. The store cases observed atomic replacement and fresh authoritative reads. The notifier cases observed literal text and destination through the sender and its activation command. |
| A refusal can be recorded after the reporting evaluation has written `started`; loss before evaluation yields no answer. | `npm run --silent test:dashboard:backend -- 'backend-tests/launches/scratch-held-start-premise\.spec\.ts$'` passed two scratch cases. The real `startNextStory` and kept attempt store read `started` before the child settled and `held` with the exact refusal afterwards. The real `startAfterReport`, with the reporting project configured and its previously kept attempt removed, made zero calls to acceptance and left the store without an outcome. Scratch spec removed. |
| Published eligibility can explain a waiting supplier, and this checkout's start receipt drops recorded readiness reason text. | `node --test --test-reporter=spec --test-name-pattern 'one start refusal names' Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-readiness.test.mjs` passed. The real published-source CLI returned `source-refused`, named the waiting supplier and `not-ready` assessment, and made no claim or workspace. A scratch assertion confirmed the fixture's `Scope unresolved` reason was absent from that same receipt. Scratch assertion reverted. Slice 3 propagates the existing blocker reasons through that receipt. |
| The served reporting route can drive a failed CI hold for the new E2E journey. | `npm run test:e2e -- --reporter=line -g 'scratch premise' e2e/launches/automatic-start.spec.ts` passed one scratch scenario. After the real bare-origin landing, fake GitHub reported the exact landed trunk SHA with a failed Actions run. The completion command was acknowledged and the served attempts read returned `held` with that SHA and run URL. The named next story had no launch record. Scratch scenario reverted. |
| Banner and published destination proof work in the mounted browser; the existing desktop callback and report work in a served browser. | `npm run --silent test:dashboard:frontend -- 'frontend-tests/navigation/(dashboard-header(-compact)?\|story-url-(arrival\|destination-unavailable)\|story-reference-(navigation\|done))\.spec\.ts$' --reporter=dot` passed 16 cases, including compact header and cross-project, absent and failed destination observations. `npm run --silent test:dashboard:frontend -- 'frontend-tests/navigation/(story-reference-recovery\|frame-sessions-look)\.spec\.ts$' --reporter=dot` passed four more, including cancellation of late navigation and a narrow or zoomed sidebar. `npm run test:e2e -- --reporter=line e2e/sessions/session-alerts-navigation.spec.ts e2e/launches/automatic-start.spec.ts` passed all three: two serving modes activated the captured notifier URL in a browser, and the real completion command and bare origin opened an automatic next execution through the synthetic host. These are the existing endpoints of the new E2E journey. |

## Ordered slices

### 1. A recorded failed start has a durable inbox entry

Type: Behavior
Status: done
Estimate: 15 active minutes

An evaluated completion holds a queued story on the failed trunk build → a
Dashboard inbox read returns one unread message naming its project, story,
time, failed revision and run. Replaying the observation, or racing two
observations, leaves one entry. The entry survives expiry of its launch
attempt and reopening the machine store. Other immediate holds use the same
detail. The same read remains empty for started, off, or no evaluation.

Proof: Node Vitest at the typed local inbox read and production automatic
start path, using real machine files, typed backlog and CI judgments, and a
recording acceptance collaborator. Keep title, revision and timestamps visible
in setup. Exercise same-origin read admission and an unreadable store response
through the boundary. The observer retries a failed write without starting
anything. Slice 2 completes later refusals and slice 4 exposes the list in the
browser.

Delivered: `dashboard/server/automaticStartMessages.ts` keeps
`automatic-start-messages.json` keyed by reporting attempt ID; the next
story's title is now kept on the automatic start record from the same backlog
answer. `dashboard/server/automaticStartInbox.ts` observes every 5 s through
`withKeptAttempts`. Proof: `automatic-start-messages.spec.ts` with the
automatic start, holds and machine JSON specs (35 tests), plus typecheck.

### 2. A later workflow refusal explains the held continuation

Type: Behavior
Status: done
Estimate: 12 active minutes

An accepted next launch has no hold yet → its actual start refusal is kept →
the same inbox reports the supplier named by the start script exactly once.
Both orders of recording the reporting evaluation and settling the next launch
converge on one entry. A completion whose reporting attempt disappeared before
evaluation launches nothing and creates no message.

Proof: Node Vitest through `startNextStory`, real stored attempt observations,
and the typed inbox read, first reading while the child is accepted and again
after a named refusal. Exercise both persisted orderings. Separately drive
`startAfterReport` with a configured project and a removed reporting attempt,
assert zero acceptance calls and an empty inbox. The existing start CLI case
above independently proves where the supplier wording comes from.

Delivered: `keptAutomaticStart` answers `decidedAt`, the refused child's
settlement time, which the inbox keeps as `heldAt`. The specs split by
concept, sharing `heldStartEvaluation.ts`; check every spec in the diff
against the 250-line limit at delivery. Proof: the messages, refusal
messages, holds and machine JSON specs (39 tests), plus typecheck.

### 3. A not-ready message includes the recorded readiness reasons

Type: Behavior
Status: done
Estimate: 12 active minutes

A queued story has published Not ready reasons → the start script refuses →
the refusal and inbox detail include the reasons that led to the decision.
Use the eligibility blocker's existing `reasons` in the ordinary source refusal
from `execution-source.mjs` and reuse the existing refusal propagation.
Installed versions that produce a less detailed refusal still display the
explanation they supply.

Proof: extend the source startup readiness fixture using the installed CLI
shape to assert the reason text alongside a waiting supplier and preservation
of refusal behavior. Prove the dashboard's start-result adapter and inbox carry
the reason text intact. Keep `execution-source.mjs` within the file-size rule
(248 lines at preparation) by keeping refusal formatting cohesive with its
existing helpers. Apply the repository's skill authoring guidance if the
distribution skill changes.

Delivered: refusal wording moved to
`Distribution/src/skills/dough-execute-plan/scripts/execution-start-refusal.mjs`,
whose `preparationStatus` also serves the one-shot refusal; the source
refusal reads `published preparation is not-ready: Scope unresolved`. The
dashboard adapter and inbox carry it unchanged. Proof: startup readiness,
supplier reconciliation and one-shot queued tests (18), five launch backend
specs (40), and the story-dependencies E2E case.
`workspace-publication-startup-dependencies-cases.mjs` is at 250 lines; a
later edit needs a cohesive split first.

### 4. Read the held story and its explanation from the banner

Type: Behavior
Status: done
Estimate: 15 active minutes

A message is available on the dashboard → a developer opens Messages on a
wide or narrow viewport → the banner shows the unread count and the list shows
the story, project, reason, detail and time newest first. Opening a message's
story uses its project and identity, selects it when available, and preserves
its unread state. If the destination has disappeared, show the ordinary
unavailable feedback and keep the explanation readable.

Proof: mounted Chromium Vitest with the typed messages read and published
work/navigation collaborators at the banner and frame. Check accessible names,
keyboard operation, focus return, narrow one-row header and an unavailable
destination. Rerun reached banner and story navigation consumers. Slice 5 adds
the mark action and proves the shared change on already-open frontends.

When wiring the inbox read's route, register it with the existing local
routing admission (`agentLaunchAdmission.ts` or `localJsonEndpoints.ts`),
reduce the handler to the typed `automaticStartMessages(file)` read, delete
slice 1's `AutomaticStartMessagesRequest` with its own method and origin
checks, and move the cross-origin case to that owner's admission proof.

Delivered: `AutomaticStartMessages.tsx` in the banner reads through
`launchExactReads.ts` and `launchBoundaryAnswer.ts`; the Sessions and Messages
counts share `.control-count` in `icon-control.css`; mounted specs build
messages with `makeMe.anAutomaticStartMessage`. Every mounted frame makes one
messages read. Proof: the new mounted spec, the inbox admission through
`launchBoundary()`, navigation, header and banner consumers, the sessions
sidebar E2E pair, and typecheck. Named follow-up for wrap-up: about ten
backend specs hand-build a loopback `IncomingMessage` and could share one
helper.
CI repair (run 46444468972): the banner's machine-wide Messages control was
missing from the E2E helpers `snapshotDependentControls` and
`expectSnapshotButtons`; the ten failing observation and roster specs pass.

### 5. Marking a hold read updates every frontend

Type: Behavior
Status: done
Estimate: 15 active minutes

Two frontends show an unread message → Mark as read succeeds on the phone →
both counts clear, the read entry stays in both lists and it survives reload.
Concurrent read marks are repeatable. A different hold for the same story
remains independent, and a replay or a stale frontend response preserves the
read mark.

Proof: Node Vitest at the real-store typed read/update boundary for idempotent
marking and replay, plus mounted Chromium for confirmed updates, stale
responses, and the read entry's continued visibility. Slice 6 checks the
same read state on two independent browser contexts served by one Dashboard.

Delivered: `markAutomaticStartMessageRead` through
`automaticStartMessageReadMark.ts`; Messages keeps confirmed marks over stale
reads, focuses the marked entry, and rereads after each settled machine
observation from `LaunchesOnPage`. Another open frontend therefore clears its
count within the 15-second visible observation pace, or at once when shown
again; slice 6's journey must allow for that. Proof: inbox read-mark backend
spec, mounted read-mark spec, launches backend (482), navigation and sessions
(221), launches and stories frontend (183), four read-counting E2E specs.

### 6. The desktop alert opens the held story

Type: Behavior
Status: done
Estimate: 15 active minutes

A hold is saved while the developer is away → the Dashboard calls the
existing available notifier once for that saved entry → clicking opens the
named story on the serving dashboard. A refused sender leaves the inbox
entry usable. Its lifecycle owns cancellation, and observer replay does not
notify again.

Proof: Node Vitest with an injected sender boundary checks newly saved versus
reobserved entries, a delivery refusal, and stop while a send is pending.
Add one Playwright journey beside `e2e/launches/automatic-start.spec.ts`, using
the real completion command, synthetic CLI and CI answers over a bare test
origin, and the captured branded notifier URL. Drive a failed CI hold,
assert the exact evidence on mobile and desktop context, use the actual
notification destination, then mark read on mobile and see the count clear
on the other context while the message remains readable. Use the existing
notification harness rather than requiring macOS permissions or real push.

Delivered: `observeAndNotify` in `automaticStartInbox.ts` offers each newly
saved hold once to the shared `TerminalNotificationSender` with
`dashboardDestinationUrl`; `e2e/launches/automatic-start-messages.spec.ts`
drives the served journey through `messagesPage.ts`. Proof: notification,
inbox and session-alert backend specs, launches and sessions backend groups,
the new journey with `automatic-start` and `session-alerts-navigation`, and
typecheck. The launches and sessions backend group was intermittently red
from an older cause, recorded in `diagnosis-follow-up-notes-timeouts.md`:
three sessions specs leaked the dashboard's Codex connection into worker
teardown, stranding a records lock. Codex fakes for in-process dashboards now
end its connections through `backend-tests/support/inProcessCodex.ts`, and
`machineJsonLock.ts` removes a lock by renaming it aside first; the group then
passed five consecutive runs.

## Proof and local gate

| Final promise | Owner and proof |
| --- | --- |
| Named failed CI revision/run, one durable message, replay and retention, nothing on success or off | Slice 1 store/handler and slice 6 served journey |
| Waiting dependency, late settlement and missing reporting attempt safety | Slice 2 production evaluation and stored child refusal, with the source startup readiness proof |
| Exact recorded readiness reasons | Slice 3 source refusal, launch adapter and inbox |
| Shared list and count, newest first, keyboard and mobile reach, open the story, missing destination | Slice 4 mounted view, slice 6 served mobile and desktop contexts |
| Read state independent of navigation, synchronized, durable and replay-safe | Slice 5 handler and mounted view, slice 6 two clients |
| Desktop delivery, correct click target, unavailability and duplicate containment | Slice 6 lifecycle proof and captured real callback destination |

Before each slice's focused runner use `npm run --silent lint -- --authored`.
For long macOS checks use a fully awake machine on AC power and
`caffeinate -s -i`, per [AGENTS.md](../../../AGENTS.md). Run focused Vitest or
the Node startup group at the owning slices, `npm run typecheck:dashboard`
for dashboard contract changes, and focused Playwright at slice 6. Apply
[own executable proof](../../../.agents/skills/dough-story-refinement/references/executable-proof.md)
and the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Trace the notification, launch settlement, shared banner and any altered
startup output through dependent readers before selecting regression checks.

## Slice review

Slice-plan refinement was unnecessary. The API establishes a usable durable
answer, later refusals reuse that answer and key, and the UI, shared read mark
and desktop notification each have a distinct observable proof loop. The
interim backend-only result and partial refusal coverage have named replacing
slices. Six slices fit the plan limit. No remaining slice-specific concern was
identified in this review.

## Execution complete

Product advice: Both SEED-366 stories are delivered; judge the held-start
reason wording on the first real holds, since no automatic start has run on
this machine yet. The list and alert show reason codes ("trunk build failed",
"not queued", "start refused") while the actionable detail appears only in the
list; a later story could word each reason for the developer with its next
action. Widening Messages to other notices needs entry types, and without
deletion the inbox only grows. Correction
[Correct held automatic start alerts and titles](../../seeds/SEED-366-continue-split-stories-automatically.md#correct-held-automatic-start-alerts-and-titles)
covers a lost alert before the server has an origin, the missing project in
the alert, the title fallback and the unproven newest-first order.
