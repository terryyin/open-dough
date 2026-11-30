# Correct held automatic start alerts and titles

**Identity:** SEED-366#correct-held-automatic-start-alerts-and-titles

**Source:** [Correct held automatic start alerts and titles](../../seeds/SEED-366-continue-split-stories-automatically.md#correct-held-automatic-start-alerts-and-titles),
a retrospective correction of
Tell the developer why an automatic start was held
(`SEED-366#tell-the-developer-why-an-automatic-start-was-held`).
Provenance: plan 916 as reviewed at `bcb6c74`, commits `d54769a`–`bcb6c74`
from Take `5c1e13636`; its story and plan are recoverable from `da488d0`.

## Goal and scope

A developer whose automatic start was held receives the desktop alert for
every saved hold, including one saved before the dashboard serves. The alert
names the project and the story, and the message keeps the story title the
backlog answer supplied. A distinguishing proof covers the Messages list's
newest-first order.

Excluded: observing the attempt store through the unlocked cached read and
skipping the inbox write when nothing is new. The review measured 34–56 ms
per 5 s pass with no observed developer impact. That cost change needs its
own measured justification and is independent of these alert and content
corrections. Also excluded: choosing the alert destination when several
dashboard processes share the machine stores, the wording of reasons, and the
process residue that plan 916's wrap-up owns.

## Current findings

Rechecked at `bcb6c74`. The focused messages, read-mark and notification
backend specs pass 18 tests.

1. **An alert is lost when no origin exists.** `observeAndNotify` in
   [`automaticStartInbox.ts`](../../../dashboard/server/automaticStartInbox.ts)
   saves through `observeHeldStarts` before it reads `origin()`. With an
   undefined origin it skips the send, and later passes do not offer the
   saved message again. `launchBoundary.ts` constructs the inbox during
   middleware installation, before the HTTP server listens.
   `repeatUntilStopped` runs the first pass at once. `dashboardOrigin` answers
   undefined before `listen`. That first pass also saves holds that
   accumulated while no dashboard was running.
2. **Newest first has no distinguishing check.**
   `automaticStartMessages()` sorts. Every multi-message backend case saves
   `[later, earlier]`, which is already sorted, and the store keeps
   insertion order. The mounted spec supplies a pre-sorted answer. Removing
   the sort leaves the suite green.
3. **The identity replaces an available title.** `decide()` in
   [`automaticStart.ts`](../../../dashboard/server/automaticStart.ts) returns a
   `title` only for the queued entry. A story listed elsewhere, such as Taken,
   is held as `not queued` without the title that the same answer carried.
   [`automatic-start-messages.spec.ts`](../../../dashboard/backend-tests/launches/automatic-start-messages.spec.ts)
   case "a story no longer queued" currently expects `title: nextStory` while
   its backlog lists `{ identity: nextStory, title, list: "Taken" }`.
4. **The alert does not name the project.** `heldStartNotification` titles the
   alert `Automatic start held · <title>`. Session alerts use
   `<project label> · <title>` (`notificationTitle` in
   [`sessionAlerts.ts`](../../../dashboard/server/sessionAlerts.ts)).

## Preserved promises

Every promise of plan 916 stays: one durable message per reporting attempt,
whose retry keeps the first; a later refusal's settlement time; readiness
reasons; no message for started, off, or lost reporting attempts; a
machine-wide newest-first list; story opening with unavailable feedback;
synchronized and replay-safe read marks; and one desktop alert per saved hold
with the serving story URL, best-effort delivery and stop on close. A message
saved without an alert opportunity must still appear in the list. The
correction delays saving only until a serving origin exists. Unreadable-inbox
behavior and retries stay unchanged. Session alert wording stays as it is.

## Current decisions

- **Wait for an origin, then save and alert.** When `origin()` is undefined,
  an observation neither saves nor sends. The next observation with an
  origin saves, then offers each newly saved hold once. This keeps one owner
  for both steps and preserves "saved before it is offered".
- **Use the same project label as session alerts.** The alert title reads
  `<project label> · Automatic start held · <title>`, keeping the existing
  `Automatic start held` subject and placing the project as session alerts
  do. The label is the configured project's label, or the project ID when the
  project is not configured. The inbox takes the label through a typed
  collaborator beside `origin`; production uses `configuredProject(id)` from
  [`projectConfiguration.ts`](../../../dashboard/server/projectConfiguration.ts),
  so unit tests mount no project environment. If the session alert lookup
  becomes a second copy, share it in the post-change refactor.
- **Take the title from any listing.** `decide()` finds the backlog entry by
  identity in any list. It keeps that entry's title and accepts only an entry
  in the queue. An unlisted story or an unreadable backlog still falls back to
  the identity.
- **Proof boundaries.** Use typed collaborators and Node Vitest under
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) when
  changing these specs. No browser test changes: the alert content and title
  capture are server behavior, and the existing E2E journey asserts the
  destination URL, not the title.
- **Architecture.** As plan 916:
  [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
  keeps messages as local operational state, and the start workflow keeps
  eligibility authority. Title capture still reads the same backlog answer.

## Decisive premises

Observed on 1 December 2026 at `bcb6c74` with Node 24.21.0.

| Consumer and premise | Observation and result |
| --- | --- |
| Slice 1: the first observation runs before the server listens and gets no origin. | `launchBoundary.ts` constructs `AutomaticStartInbox` with `() => dashboardOrigin(httpServer)` during middleware installation. `repeatUntilStopped` calls `observe` before waiting, and `dashboardOrigin` answers undefined without a bound port. Code reading at `bcb6c74`. |
| Slices 1 and 2 start from a green baseline in the owning specs. | `npm run --silent test:dashboard:backend -- 'backend-tests/launches/automatic-start-(messages\|message-reads\|notification)\.spec\.ts$'` passed 18 tests. |
| Slice 2: the not-queued case already supplies a listed title. | `heldStartEvaluation.ts` accepts `setup.backlog`, and the "a story no longer queued" case passes `{ identity: nextStory, title, list: "Taken" }`. |

## Ordered slices

### 1. Every saved hold is alerted with its project

Type: Behavior
Status: done
Estimate: 12 active minutes

A hold is kept while the dashboard has no serving origin. The first
observation saves nothing and sends nothing. Once an origin exists, the next
observation saves the hold and offers it to the sender exactly once. Its
title names the project label, falling back to the project ID, then
`Automatic start held` and the story title. Its destination stays the
serving story URL.

Proof: Node Vitest in
[`automatic-start-notification.spec.ts`](../../../dashboard/backend-tests/launches/automatic-start-notification.spec.ts).
Add a case that calls `observeAndNotify` with an origin that is undefined and
then defined. Assert an empty inbox after the first call and exactly one send
after the second. Update the existing first case to expect a configured label
through the injected label collaborator, for example `Open Dough` for the
`open-dough` project. Add one case where the configured lookup is absent and
the title uses the project ID. Rerun the messages spec, because
`observeHeldStarts` callers share the module.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- 'backend-tests/launches/automatic-start-(notification|messages)\.spec\.ts$'
```

Then run `npm run typecheck:dashboard`, because the inbox constructor gains
a collaborator wired in `launchBoundary.ts`.

Accepted proof (1 December 2026, evidence in the worktree's
`open-dough/evidence`): the notification spec's
"a hold found before the dashboard serves is saved and offered once it
serves" observes an empty inbox, then one send; the first case expects
`Open Dough · Automatic start held · …` through the injected
`ProjectLabel`. The post-change refactor moved "configured label, else the
project ID" into `projectLabel(id)` in `projectConfiguration.ts`, now used by
`sessionAlerts.ts` and production wiring, and dropped the inbox-only fallback
case; the ID fallback is observed by the unconfigured session-alert title
cases (`session-alerts-delivery.spec.ts`,
`session-alerts-input-continuity.spec.ts`). Session alert, notification and
messages backend specs (50 tests), the typecheck and the E2E
`automatic-start-messages` journey pass. The launches backend group passed
491 of 492: `agent-launch-cursor-model-admission.spec.ts` "passes the
composed listed model id…" timed out at 5.65 s under load 17–21; this change
does not touch it, and it passed alone three times (2.4–3.7 s per case,
close to the 5 s default). Delivered on that targeted proof plus CI.
Learning: the browser keeps its own copy of the label rule,
`projectLabel(projects, sourceId)` in `dashboard/src/projectList.tsx`.

### 2. Held messages keep the listed title and read newest first

Type: Behavior
Status: done
Estimate: 10 active minutes

The backlog lists the named story outside the queue with its title. The
evaluation holds it as `not queued` and the saved message carries that
title. Two holds saved earlier-then-later read back with the later one first.

Proof: Node Vitest. In
[`automatic-start-messages.spec.ts`](../../../dashboard/backend-tests/launches/automatic-start-messages.spec.ts),
change the "a story no longer queued" expectation to `title`. In
[`automatic-start-message-reads.spec.ts`](../../../dashboard/backend-tests/launches/automatic-start-message-reads.spec.ts),
make `savedHolds` save `[earlier, later]` and keep the existing
`[later, earlier]` expectations. Before restoring it, check that the reads
spec fails when the sort in `automaticStartMessages()` is removed. Rerun the
holds spec, because it reads the kept `automaticStart.title`.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- 'backend-tests/launches/automatic-start(-holds|-messages|-message-reads)?\.spec\.ts$'
```

Accepted proof (1 December 2026): with the sort removed from
`automaticStartMessages()` the reads spec failed 3 of 3 on order, and passes
with it restored; the "a story no longer queued" case observes the listed
title. The focused command (32 tests), the refusal-messages and notification
specs, the typecheck, and the whole launches backend group (492 tests at
load 6–8) pass. The post-change refactor pass was skipped: the change
loosens one lookup in `decide()` and adds no new representation.

## Proof and local gate

| Finding | Owner and proof |
| --- | --- |
| 1. Alert lost without an origin | Slice 1, the undefined-then-defined origin case |
| 4. Project missing from the alert | Slice 1, label and fallback title expectations |
| 3. Title fallback despite a listed title | Slice 2, the not-queued expectation |
| 2. Newest first not distinguished | Slice 2, reversed save order with a check that removing the sort fails the spec |

Each focused runner starts with `npm run --silent lint -- --authored`, per
[AGENTS.md](../../../AGENTS.md). Use `caffeinate -s -i` on a fully awake
machine on AC power for any long macOS check. Before delivery, run the
launches backend group because both slices change shared launch server
modules. Apply
[own executable proof](../../../.agents/skills/dough-story-refinement/references/executable-proof.md)
and the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Slice review

Slice-plan refinement was not needed. Each slice is one observable correction
loop. Slice 1 owns both alert findings in one module and spec. Slice 2 owns
the two message-content findings at the evaluation and inbox read. Two slices
fit the plan limit, and each is within 15 active minutes. This review
identified no remaining slice-specific concern.

## Execution complete

Product advice: no change. All four findings are corrected at `84046c9` and
`0d4d818` with distinguishing proof, and the excluded attempt-store cost
change still needs its own measured justification. The browser keeps a
separate copy of the project-label rule in `dashboard/src/projectList.tsx`;
merging it with the server's `projectLabel` is optional cleanup, not a defect.
