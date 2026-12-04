# Prove working-tree preparation origins hold no released installation

**Identity:** SEED-334#prove-working-tree-origins-hold-no-release
**Source:** [Story](../../seeds/SEED-334-product-wide-end-to-end-tests.md#prove-working-tree-origins-hold-no-release)

## Goal and scope

Give maintainers a test failure when a working-tree Codex queued preparation
receives the tagged installation from the shared run-wide origin. Cover this
with one Backend Vitest case. The selected correction concerns the run-wide
origin. Per-process cache coverage and fixture redesign are outside its scope.

## Source and provenance

[Plan 891's retained Intent Coverage report](../../done/SEED-334_observe-tagged-install-and-read-e2e-proof.json)
recorded the missing test path at `fda707f32f03b027d91fdfd04dbe5f3ceb3ea667`.
Removing the release suffix from `startOriginArtifactKey` made both registrations
use `start-origin-codex-queued`. The global setups' Map retained the later tagged
entry. The examined maintained checks passed while the working-tree Codex
browser fixture received v0.3.97.

## Outside-in proof

| Promise | Owning proof |
| --- | --- |
| The working-tree Codex queued request receives the current preparation skill with no release version. | Slice 1 reads the copied project's `.agents/skills` files after starting the origin. It checks that `dough-update/VERSION` is absent and compares `dough-story-refinement/SKILL.md` with the live source under `Distribution/src/skills`. |
| A shared-key collision that supplies the tagged installation is detected. | Slice 1 runs the same maintained case with the release suffix temporarily removed in the owned workspace. Require failure on the release-version assertion and a pass after restoring the original source. |

## Decisive premises

| Consuming operation | Observation on Dec 3, 2026 at `10ae5580c348908d18c5596e784fad453afdbb45` |
| --- | --- |
| The Backend worker calls `startOrigin(queuedReadyRepository().please(), { host: "codex" })` without a release and reads the resulting project. | The temporary case in `start-origin-isolation.spec.ts` ran through Backend global setup with both origins registered. The baseline and restored runs each passed all three cases, including both file observations. With `const suffix = ""` in `startOriginArtifactKey`, only the temporary case failed, observing the release version where it expected absence. The local v0.3.97 tag peeled to `d2d303b6215e3c707a75a8a257b98dc257e1bc7b`. Both temporary edits were restored. |
| The tagged companion journey reads the installed provenance in the browser runner. | `caffeinate -s -i npm run test:e2e -- launches/released-installation-preparation.spec.ts --workers=1` passed one case after restoration. |

The Backend premise used `caffeinate -s -i npm run test:dashboard:backend -- dashboard/backend-tests/launches/start-origin-isolation.spec.ts`
from the owned preparation checkout on AC power with Node 24.21.0 and lockfile
dependencies. The observations settle the two selected paths.

## Current decisions

- Reuse Backend global setup, its real Git origin, and the existing MakeMe
  queued-ready repository. The concurrent-copy case proves private repository
  isolation. Give installation provenance its own case in
  [start-origin-isolation.spec.ts](../../../dashboard/backend-tests/launches/start-origin-isolation.spec.ts),
  using the existing origin cleanup in that file.
- Follow the North Star's
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  by exercising the artifact consumer in Backend Vitest and retaining the
  tagged Playwright companion. Follow
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  by reading the installed files directly from the existing fixture. This
  reuses the existing proof boundary under
  [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md).
- Keep default timeouts and apply the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  as written in every delegation and repair handoff.

## Ordered slices

### 1. Observe that a working-tree prepared origin holds no released installation
Type: Behavior
Status: done
Proof: Run the Backend spec with and without the scratch collision as mapped
above. After restoring the source, run the Backend spec and the tagged
companion to verify the two fixture consumers.

Behavior: Both Codex queued origins are registered. The Backend case requests
the working-tree origin and checks the installed preparation skill and the
absence of a release version. A collision that substitutes the tagged origin
fails the case.

Local gate on AC power, from [AGENTS.md](../../../AGENTS.md):

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run test:dashboard:backend -- dashboard/backend-tests/launches/start-origin-isolation.spec.ts
caffeinate -s -i npm run test:e2e -- launches/released-installation-preparation.spec.ts --workers=1
caffeinate -s -i npm run typecheck:dashboard
```

The tagged companion exercises the same registration in E2E. The dashboard
typecheck checks the new TypeScript case against the fixture's typed interface.

## Accepted proof

- Backend Vitest ran the named spec with both Codex queued origins registered
  by Backend global setup. The new case found no installed
  `dough-update/VERSION` and matched the installed preparation skill byte for
  byte against the live Distribution source. The gate above passed all three
  cases before and after the scratch change.
- With the release suffix temporarily emptied, the same Backend command
  failed only the new case at the `VERSION` assertion. The other two cases
  passed. The source was restored byte for byte before the last run.
- The tagged companion passed its one case with the pinned release provenance
  and a published preparation assignment. The dashboard typecheck passed.

Execution continued in Story Branch Mode on
`codex/prove-working-tree-preparation-origins-hold-no-r` from the published
Take `bdaaaa47dda771fdef4796feeaaa77df6de5d19c`. The local gates ran on AC
power with Node 24.21.0, locked dependencies, and Chromium. The independent
refactor pass was skipped because the change is confined to its subject spec
and reuses the existing fixture, repository root and cleanup.

## Slice review

Slice-plan refinement was unnecessary. One case, its collision proof, and
restoration deliver one observable outcome within one slice. The selected
148-line spec already owns origin installation and cleanup, and this case
needs no new structure. The review found no remaining slice-specific concern.

## Execution complete

Product advice: Keep the working-tree provenance assertion in Backend Vitest
and the tagged preparation journey in Playwright. The scratch collision
demonstrated the new case's protection. No product or backlog change follows
from this correction.
