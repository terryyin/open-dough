# Hold an automatic start when the published head cannot be verified

**Identity:** SEED-435#hold-automatic-start-on-unverified-git

**Source:** [SEED-435 story](../../seeds/SEED-435-read-published-ci-inputs-from-local-git.md#hold-automatic-start-on-unverified-git)

## Goal and scope

When the fresh shared check of published Git answers no verified trunk
head, the automatic start of the next queued story holds. It accepts no
launch, so no native session and no Taken claim follow. The hold has its
own reason and a detail naming the trunk whose published head could not be
verified. It reaches Messages and the notification once, like every other
held automatic start. A CI read that could not be judged at a verified head
keeps starting while confirming that unread judgment. Pass, failed, running
and the manual start's confirmation flow keep their current rules.

Excluded: a verified head whose local first-parent history cannot be read.
That case is not an unverified published head and keeps the current rule.
Also excluded are Messages wording, inbox mechanics, and a dedicated
held-start action. The developer starts a held story manually from its
story, and the manual start judges fresh Git again.

## Architecture and existing owners

[ADR 0008 — Project Dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
makes origin authoritative for published facts. This plan only stops the
automatic start from treating an unverified origin as an acceptable base.

Relevant [North Star topics](../../NORTH-STAR.md):

- **Share one refresh for published Dashboard Git reads.** The automatic
  start already judges through `judgeLaunchBase` with the report's
  `ProjectRefresh` and a fresh demand. Keep that path and add no Git read.
- **Make production code directly testable instead of growing test support.**
  Prove the real path with `configuredFixtureProject`, `knownSource`,
  `executionCheckout` and the production `judgeLaunchBase`, as
  `ci-comparison-git-root.spec.ts` does. Add no test-support wrapper.
- **Plain Vitest for unit tests; Playwright only for E2E.** All new proof
  is Node Vitest.

| Responsibility | Reuse or change |
| --- | --- |
| Unverified head as a typed fact | `verifiedBranchHistory` already tells an unverified head (`undefined`) apart from a confirmed absence (`unpublished: true`). Mark the unverified unread judgment the same way, with `unverified: true` on `BaseCiJudgment` in `baseCiNearest.ts`. Do not classify the reason text. `judgeBranchCi` returns a history's judgment unchanged. |
| Automatic decision | `automaticBaseCiDecision` in `baseCiStartGate.ts` holds a marked judgment with reason `published head unverified` and the judgment's reason as detail. Every other branch is unchanged. |
| Hold delivery | `heldStartMessages` turns any held outcome into one message, and the inbox notifies once per saved message. No change. |
| Wire answers | The marker also reaches CI status answers that spread the judgment. Their browser schema (`baseCiFoundSchema`, `z.object`) strips unknown keys, as it already does for `unpublished`. No contract change. |

## Decisive premises and preparation observations

Observed on 2026-12-01 at `dab4621e9` in the owned worktree, using Node
24.21.0 and the lockfile's Vitest 5.1.2 after `npm ci --no-audit --no-fund`.
All scratch edits were reverted before this plan was written.

| Consuming operation | Observation and result |
| --- | --- |
| The production automatic-start judgment (`judgeLaunchBase` with a fresh demand on the report's refresh) answers an unverified head when origin is unreachable. The backlog read comes first and stays local. | Command A ran a scratch Node Vitest case using `configuredFixtureProject(ordinaryTrunkModeCompletedHistory())`, with origin renamed away and `judgeLaunchBase(knownSource(id), executionCheckout(source), new ProjectRefresh())`. Without the change, it answered `unread`, `revision: "unavailable"`, `reason: "The published head of main could not be verified"`, and `automaticBaseCiDecision` returned `proceed` with that confirmation. With the scratch change, the same call carried `unverified: true` and the decision was held. `publishedBacklog` reads the landing repository's tracking ref with local `git`, so an unreachable origin does not change the backlog answer that precedes the base judgment. |
| Adding the marker leaves other judgment consumers green. | With the scratch change, Command B passed for `automatic-start`, `automatic-start-refusal-messages` and `ci-comparison-git-root`. Command C passed both Intent CI status specs. A scratch assertion of `unverified: "nope"` failed with `true`, which shows the mounted disconnected-origin CI status carries the marker. Browser parsing uses a non-strict `z.object`. |

```sh
# A: scratch real-path case (removed), focused runner
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/scratch-unverified-start.spec.ts
# B
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/automatic-start.spec.ts dashboard/backend-tests/launches/automatic-start-refusal-messages.spec.ts dashboard/backend-tests/intent/ci-comparison-git-root.spec.ts
# C
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- dashboard/backend-tests/intent/intent-ci-status-read-boundary.spec.ts dashboard/backend-tests/intent/intent-ci-status-story-branch.spec.ts
```

## Ordered slices

### 1. Hold the automatic start on an unverified published head

Type: Behavior
Status: done
Proof: a Node Vitest case in `automatic-start.spec.ts` drives
`startNextStory` with the production base judgment against a configured
fixture project whose origin is unreachable. It records the held outcome
with no acceptance. The existing unread-CI case still starts with its
confirmation.

Behavior: a completion names a queued story, and origin cannot be verified
→ the automatic start is evaluated → the kept outcome is `held`, with reason
`published head unverified` and detail `The published head of main could
not be verified`. Nothing is accepted. A CI read that could not be judged
at a verified revision → the start proceeds and confirms that judgment, as
before.

Add the `unverified` marker in `verifiedBranchHistory` and
`BaseCiJudgment`, and its branch in `automaticBaseCiDecision`. Update that
function's comment and the automatic-start spec's header. Rename the
existing "an unread build" case so it names a CI read that could not be
judged at a verified head. Its typed judgment carries no marker.

Learnings: the consumer trace selected `review/board-confirmation.spec.ts`,
which premise B missed; its exact unread expectation now matches with
`toMatchObject`. Accepted focused proof added `board-confirmation`,
`launch-base-fresh-git`, `authenticated-branch-read-boundary` and
`story-review-shared-check-notice` to the planned command and passed with 58
tests. Removing the hold branch alone made the new case start instead of hold.

## Outside-in proof and local gates

| Promise | Owner | Check |
| --- | --- | --- |
| Unreachable origin holds the automatic start with no acceptance | 1 | New case in `dashboard/backend-tests/launches/automatic-start.spec.ts`: `configuredFixtureProject(ordinaryTrunkModeCompletedHistory())`, origin renamed away, inputs with `baseCi: () => judgeLaunchBase(source, executionCheckout(source), refresh)`, and the spec's counting acceptance. Assert the returned and kept outcome, and that `accepted` is empty. Command A showed this case fails without the behavior. |
| Unread CI at a verified head keeps starting, with confirmation | 1 | The existing typed-judgment case in the same spec, renamed. |
| One message and notification per hold | — | Existing `automatic-start-messages`, `-notification` and `-holds` specs cover held outcomes generically. The slice keeps them in its focused run. |
| Other judgment consumers unchanged | 1 | `ci-comparison-git-root` and both `intent-ci-status-*` specs. |

Before the slice, apply [executable proof ownership](../../../.agents/skills/dough-story-refinement/references/executable-proof.md)
and the shared [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Select MakeMe for the changed spec under [AGENTS.md](../../../AGENTS.md).
Use the default test timeout.

Focused proof, with Dashboard typecheck because `BaseCiJudgment` is shared:

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/automatic-start.spec.ts dashboard/backend-tests/launches/automatic-start-refusal-messages.spec.ts dashboard/backend-tests/launches/automatic-start-messages.spec.ts dashboard/backend-tests/launches/automatic-start-notification.spec.ts dashboard/backend-tests/launches/automatic-start-holds.spec.ts dashboard/backend-tests/intent/ci-comparison-git-root.spec.ts dashboard/backend-tests/intent/intent-ci-status-read-boundary.spec.ts dashboard/backend-tests/intent/intent-ci-status-story-branch.spec.ts
```

Run long local checks on a fully awake Mac on AC
power under `caffeinate -s -i`. Hosted CI runs the configured complete
groups.

## Plan concerns

Slice-plan refinement was not needed: one Behavior slice owns the single
outcome, using an existing typed-marker pattern and a settled real-path
proof. No slice-specific concern was identified.

## Execution complete

Product advice: no change. The held start reuses the generic hold message
and inbox path, so the queued sibling story, Resolve CI follow-ups and
Landed collection at the verified trunk, stays next as planned.
