# Settle a records-only completion tip through a CI adapter

**Identity:** SEED-010#settle-records-only-completion-through-a-ci-adapter

**Source:** [Settle a records-only completion tip through a CI adapter](../../seeds/SEED-010-learn-from-execution-retrospectives.md#settle-records-only-completion-through-a-ci-adapter)

## Goal and scope

A project observed through `ciAdapter` whose CI skips pushes by a published
workflow's push `paths-ignore` declares that policy. The completion wait then
settles a records-only tip from its implementation ancestor's adapter-reported
result instead of ending `undiscovered` at the ten-minute bound.

Included: the declaration in `.planning/open-dough.json`, its use by the
installed observer for adapter attempts, and the custom CI guidance.

Excluded: any adapter request or response change, a new CI provider, the
ten-minute bound, and Pygardon's own declaration, which Pygardon adds in its
repository after the release
(`{"workflow": ".github/workflows/ci.yml", "check": "pygardon-ci", "context": "push"}`).

## Current decisions

- **Declaration.** `ciPushExclusion: { "workflow", "check", "context" }`,
  read by `readCiConfiguration` only beside a nonempty `ciAdapter`.
  `workflow` is the repository-relative path of the published workflow file
  whose push `paths-ignore` the project's CI applies. `check` and `context`
  name the adapter attempts that may stand behind an excluded revision. All
  three are nonempty strings; a malformed declaration fails the
  configuration read, as the other CI settings do.
- **PFE: reuse.** `excludedRevisionObserver` (`ci-excluded-revision.mjs`)
  with `publishedPushExclusion` already owns the Git proof, the source read,
  and the effective coverage, completion and await paths. The command
  acquisition passes the declared policy as its `pushExclusionPolicy`; the
  observer takes the workflow path from the policy when it names one and
  matches a listed attempt's context where a GitHub run has its event. No
  second observer, proof rule or receipt shape.
- **Source attempts.** Only an attempt for which the adapter names the
  target `branch`, the declared `check` and the declared `context` can be a
  source. Any other ancestor attempt proves nothing and the tip stays on its
  exact path.
- **North Star.** [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  the cases reuse the existing excluded-revision journey and the test-owned
  custom provider, and write the declaration through the existing
  `makeMe.projectCiSettings` builder. No wrapper is added under
  `Distribution/tests/support/`.
- **File sizes (limit 250).** `watch-ci-execution.mjs` 232,
  `ci-integrated-state-custom-test-fixtures.mjs` 214,
  `ci-command-adapter.mjs` 211, `ci-excluded-revision-test-fixtures.mjs` 194,
  `ci-excluded-revision.mjs` 187. All expected edits fit. The new cases go in
  their own `ci-excluded-revision-adapter-cases.mjs`, imported by
  `ci-excluded-revision.test.mjs`.
- **Installed copies.** Edit `Distribution/src/` only. The `.claude/` and
  `.agents/` installations change with the release rollout.

## Decisive premises

Observed 2026-12-14 in this preparation's worktree at `65979c4bd`, Node
24.21.0, Homebrew Bash 5, through
`bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/<scratch>.test.mjs`
with `createExcludedRevisionJourney(t, { provider: customProvider() })`. All
scratch edits were reverted.

| Premise | Consuming operation and result |
| --- | --- |
| Today an adapter-backed excluded tip never settles from its ancestor. | Unchanged source: A carried the workflow ignoring `.planning/**` and a completed custom-provider attempt, D added `.planning/d.md`; the installed `await-revision` on D was still waiting after 90 s and was stopped. `createCommandAcquisition` returns no `pushExclusionPolicy`. |
| The existing observer inherits over adapter attempts once the acquisition names a policy. | Scratch: `createCommandAcquisition` returned `pushExclusionPolicy: { workflow: ".github/workflows/ci.yml", check: "project-checks", context: "push" }`; `excludedRevisionObserver` took `policy.workflow` as its workflow path and filtered listed runs by `run.event ?? run.context`. `await-revision` on D then answered at once with `verdict: failure` (and `success` for a green A), `effectiveEvidence.source: inherited`, `inherited.sha` A with the adapter's `runId` `target/opaque:1000` and attempt `try:alpha`, `requested.state: undiscovered`, and the one `.planning/d.md` edge. |
| The installed `complete-revision` reports that inherited failure for an adapter-backed tip. | Same scratch plus `journey.claim(directory)`: `completeRevision(directory, d)` returned `verdict: failure`, `source: inherited`, `inherited.sha` A in under 20 s. The fixture's completion guard reads `journey.listings`, which only the GitHub provider supplies; the scratch substituted `() => 0`. Slice 1 has the custom provider supply its discovery count as `listings`. |
| A pending adapter source is followed to its result. | Same scratch: `holdPending(a)`, then `inheritedOutcome(directory, d, "pending", "try:alpha")` held; after `release()`, `await-revision` on D returned `verdict: success` inherited from A. |
| A covered change keeps an adapter-backed tip on its exact path. | Same scratch: D changed `.planning/d.md` and `src.txt`; after two more observer polls D was `undiscovered` with no `inherited`. |

## Ordered slices

### 1. A declared adapter-backed excluded tip settles from its ancestor

Type: Behavior
Status: done

Behavior: the project sets `ciAdapter` and `ciPushExclusion` naming a
workflow that ignores `.planning/**`; implementation revision A has an
adapter attempt on the target naming the declared check and context; D
publishes only `.planning/**` and is registered.

- A's attempt failed → `complete-revision` on D returns `verdict: failure`
  with `effectiveEvidence.source: inherited`, `inherited.sha` A and the
  adapter's run and attempt IDs, while `requested.state` stays
  `undiscovered`.
- A's attempt pending → D's coverage shows the inherited source pending;
  once A succeeds, `await-revision` on D returns `verdict: success`
  inherited from A.

Change: `readCiConfiguration` returns the declaration; the watcher hands it
to `createCommandAcquisition`, which returns it as `pushExclusionPolicy`;
`excludedRevisionObserver` reads the policy's workflow path and matches
adapter attempts under **Source attempts** above. The custom provider
fixture writes the declaration and supplies `listings`.

Proof: the two cases in `ci-excluded-revision-adapter-cases.mjs` through the
installed observer, with the existing GitHub cases and adapter suites green.
Discrimination: with the acquisition's `pushExclusionPolicy` removed in a
scratch edit, both cases fail (the first premise row); revert.

Delivered: adapter attempts match only on the adapter-named
`providerBranch` (absent `event` marks an adapter run), the declared `check`
and `context`. Both cases passed with the five suites; with
`pushExclusionPolicy` removed both failed. `OPEN_DOUGH_TEST_OUTCOMES=<file>`
records `scripts/test.sh` per-file results as evidence.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs Distribution/tests/skills/dough-execute-plan/ci-integrated-state-custom.test.mjs Distribution/tests/skills/dough-execute-plan/ci-command-adapter.test.mjs Distribution/tests/skills/dough-execute-plan/ci-command-adapter-history-coverage.test.mjs Distribution/tests/skills/dough-execute-plan/ci-client-configuration.test.mjs
```

### 2. An adapter-backed tip inherits only what the declaration proves

Type: Behavior
Status: done

Behavior, same history as slice 1 unless stated:

- No `ciPushExclusion` → after two more polls D is `undiscovered` with no
  inherited evidence, as today.
- Declared, and D also changes a path the policy covers → no inherited
  evidence; D waits for its own attempt.
- Declared, and A's only attempt names another check or context, or names
  no branch → no inherited evidence.
- `ciPushExclusion` with a missing or non-string `workflow`, `check` or
  `context` → `readCiConfiguration` throws naming `ciPushExclusion`.
- `ciPushExclusion` without a nonempty `ciAdapter` → the GitHub selection
  and its exclusion policy are unchanged.

Proof: the journey cases join `ci-excluded-revision-adapter-cases.mjs`; the
two configuration cases join `ci-rebuild-configuration.test.mjs`, which calls
`readCiConfiguration` on a settings file. Discrimination for the source
rule: with the check, context and branch match relaxed in a scratch edit,
the third case fails; revert.

Delivered: the five journey cases share one table; a `branchless` option on
the test-owned custom provider gives A an attempt naming no branch. With the
adapter filter relaxed, the three mismatched-source cases failed.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-excluded-revision.test.mjs Distribution/tests/skills/dough-execute-plan/ci-client-configuration.test.mjs Distribution/tests/skills/dough-execute-plan/ci-rebuild-configuration.test.mjs
```

### 3. The custom CI guidance documents the declaration

Type: Behavior
Status: done

Behavior: a developer configuring an adapter-backed project reads how to
declare the push exclusion and what it requires.

- `docs/ci-runtime-setup.md` gains the `ciPushExclusion` declaration beside
  integrated-state completion: its three fields, that it applies only with
  `ciAdapter`, that the CI must skip a push exactly by that workflow's push
  `paths-ignore`, and that a malformed declaration makes observation
  unavailable.
- `docs/custom-ci/custom-ci.md` says, under how the observer uses the
  answers, that a registered revision the declared policy excludes takes its
  nearest ancestor's attempt naming the target `branch`, `check` and
  `context`, and otherwise stays exact.
- `Distribution/src/skills/dough-execute-plan/references/runtime-setup.md`
  names the setting where it names `integratedStateCompletion`.

Proof: the manual's runnable example still passes, authored lint passes, and
the coordinator reads the three passages against slices 1 and 2.

Delivered: `docs/ci-runtime-setup.md` gains "Declare an adapter's push
exclusion", `docs/custom-ci/custom-ci.md` a "Push exclusion" subsection, and
the runtime-setup reference names `ciPushExclusion`; read against
`ci-project-configuration.mjs` and `ci-excluded-revision.mjs`. The manual
example and `payload-declaration-links.sh` passed.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/custom-ci-manual-example.test.mjs
```

## Execution complete

Product advice: no change. The outcome is evaluated as **After delivery**
says, once the containing release ships and Pygardon declares
`ciPushExclusion` and closes a story with a records-only tip.

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| Adapter-reported ancestor failure reaches the completion wait on a records-only tip without the bound | 1 | `complete-revision` journey case |
| A pending ancestor is followed to its result | 1 | pending-then-success journey case |
| Completion wait, receipt and effective coverage report as for GitHub | 1 | Receipt assertions on `source`, `inherited`, `requested`; existing GitHub cases green |
| Without the declaration an adapter-backed project inherits nothing | 2 | undeclared journey case |
| GitHub proof rules hold unchanged | 1, 2 | covered-change case; `ci-excluded-revision.test.mjs` green |
| Only attempts naming branch, check and context are sources | 2 | mismatched-attempt case with scratch discrimination |
| A malformed declaration is refused | 2 | `ci-rebuild-configuration.test.mjs` case |
| Guidance documents the declaration | 3 | Read passages; manual example test |

Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) to every
authored or changed test. Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
No local full-suite gate: the focused commands above cover the changed
observer, acquisition and configuration readers, and hosted CI runs the rest.

## After delivery

Wrap-up records the actual response and its first containing release at
[ODF-600](../../../docs/maintainer/findings/ODF-600.md). The story's
evaluation then waits for that release, Pygardon's declaration, and
Pygardon's next closure with a records-only tip.

## Plan review

Refinement was not needed: three slices, each with one proof loop, over one
existing observer and one new setting. This review found no remaining
slice-specific concern.
