# Refresh a borrowed default checkout like any other at claim closure

**Identity:** SEED-423#decide-borrowed-checkout-refresh-rule
**Source:** [Story](../../seeds/SEED-423-shrink-the-installed-distribution.md#decide-borrowed-checkout-refresh-rule)

## Goal and scope

Admitted claim closure stops withholding the borrowed checkout from
`refreshDefaultCheckout`. A default checkout that a launch with default
choices borrowed then gets the same fast-forward as after any other closure.
Remove `admittedRefreshCheckout` and its call in `trunk-closure.mjs`. Remove
the clause in `wrap-up-closure-publication.md` saying closure "leaves the
borrowed checkout as it is". Remove the symlink alias case from
`admitted-session-no-change-completion.spec.ts`.

Excluded: the refresh guards in `maintain-default-checkout.mjs`, other
closure paths, and the installed copies under `.claude/skills` and
`.agents/skills`, which the next release updates.

## Decisive premise: the fast-forward does not harm the open session

Consuming operation:
`trunk-closure.mjs finish --admitted-launch-context … --default-checkout <borrowed>`
through the installed children. The backend harness `finishAdmittedClaim`
drives it while the in-process Codex native session stays open until
`afterEach`.

Observation at `64fc71b90` in this preparation workspace. The scratch edits
are reverted. The observation made `admittedRefreshCheckout` return its
`checkout` and logged the closure's `refresh`, the borrowed checkout's HEAD,
branch and status, and its `open-dough/session-record` Git path before and
after. Command:
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npx vitest run --config dashboard/backend.vitest.config.mts dashboard/backend-tests/sessions/admitted-session-no-change-completion.spec.ts`.

| Run | Borrowed before | `refresh` | Borrowed after | Spec |
| --- | --- | --- | --- | --- |
| Rule kept | `main`, clean, behind | `not applicable` | unchanged | passed |
| Rule removed | `main`, clean, behind | `advanced`, `head` = fetched trunk (the closure record above `final`), status clean | at fetched trunk | passed |

In both runs the published session record kept its one no-change range
`{ base, candidate: final }`. The first-landing expectation was cleared, and
the borrowed checkout's session-record Git path was unchanged (absent). The
Dashboard writes the completion reporting files and landing context at
launch, outside the checkout (`dashboard/server/completionReporting.ts`), so
the fast-forward cannot change them. Result: no harm. The rule protects only
what the refresh guards already protect: edits, other branches and commits
of the checkout's own.

Unverified remainder: a paid native host reading files that change under it.
The fast-forward changes only tracked files to trunk content that already
contains the session's landed work. This is the same change an ordinary
closure makes to the default checkout. The story's harm definition excludes
it.

## Ordered slices

### 1. Refresh a borrowed default checkout at claim closure
Type: Behavior
Status: done

Behavior: an admitted no-change closure runs with `--default-checkout`
naming the borrowed default checkout, through a symlink alias as today. The
checkout is clean, on `main` and behind. The closure reports
`refresh.result: "advanced"`, and the borrowed checkout's HEAD equals
`origin/main` after the closure.

Remove `admittedRefreshCheckout`, its import and call. Pass `defaultCheckout`
straight to `refreshDefaultCheckout`. Drop the module comment clause "without
changing the borrowed checkout". In `wrap-up-closure-publication.md`, the
claim-checkout paragraph ends at "retires it". Keep the spec's alias, since
an alias path now needs no special handling, and rename its case to state
that the borrowed checkout advances to the accepted closure. Assert the HEAD.
`finishAdmittedClaim` may return the closure's `refresh`, or the spec reads
the HEAD directly against the origin. Keep the existing range and
first-landing assertions.

Proof: the changed spec fails with the rule restored (HEAD unchanged) and
passes without it. Also run
`dashboard/backend-tests/sessions/admitted-session-shared-checkout-completion.spec.ts`,
which shares `finishAdmittedClaim`. The literal focused command is
`npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npx vitest run --config dashboard/backend.vitest.config.mts dashboard/backend-tests/sessions/admitted-session-no-change-completion.spec.ts dashboard/backend-tests/sessions/admitted-session-shared-checkout-completion.spec.ts`.
Search for `admittedRefreshCheckout` and "borrowed checkout as it is" across
`Distribution/src`, `Distribution/tests`, `dashboard` and `e2e`; there are
no matches. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Hosted CI runs the e2e `admitted-session-completion.spec.ts` journey, which
passes no default checkout and is unaffected.

Accepted proof: with the rule still present, the changed spec failed on the
HEAD assertion (borrowed HEAD stayed at the claim, behind `origin/main`).
After removal, the literal focused command passed (2 files, 5 tests). The
named searches found no matches. The refactor pass was skipped: the change
removes the rule's only consumer, and its other edits sit in the subject spec.

## Execution complete

Product advice: no change. The borrowed default checkout now refreshes like
any other at claim closure; the remaining SEED-423 stories keep their order.

## Current decisions

- The rule is removed rather than kept: the observation above found no harm.

## Plan review

Refinement was not needed: one slice with one outcome. This review
identified no remaining slice-specific concern.
