---
id: SEED-423
status: active
planted: 2026-11-22
planted_during: Terry Yin requested a dead-code and simplification audit of the Distribution scripts
trigger_when: selected from the product backlog
scope: Distribution simplification stories
---

# SEED-423 — Shrink the installed distribution to code that serves a purpose

## Why this matters

A developer who installs or updates Open Dough receives everything under
`Distribution/src/`, and every agent working in that project can find, read
and run it. On 2026-11-22 that was 414 files: 282 `.mjs` scripts, 111 guidance
files, 12 shell files and 9 assets. A script earns its place when guidance, a
hook, the installer, the Dashboard or a maintained repository script reaches
it. Its own unit tests do not count.

The audit built the import graph of all 282 scripts, listed every export with
no caller outside tests, and read each script area against the guidance that
invokes it. The first pass removed the unambiguous cases and left 412 files
and 280 scripts. The findings below are what remains. Line counts are
estimates from that reading at `8a9643c0f`.

These estimates run high. The lead reader was estimated to lose 49% to 66%
of its lines and lost 34% while keeping its observed behavior. Before a story
here sets a line target, settle a premise that measures which code no
observed behavior reads.

## Alternatives and decision

Remove code by purpose, not by file count: merging files to pass a count
leaves the same code installed. The remaining stories each remove a capability
or replace a mechanism, so each needs either a decision about who still uses
it or a measured comparison.

Effort bands are relative. S is one script area with its tests. M crosses
script areas or changes guidance agents follow. L changes a mechanism the
Dashboard and installed scripts share.

## Story decomposition

<a id="retire-legacy-skip-readers"></a>

### Retire the legacy skip readers

**Identity:** SEED-423#retire-legacy-skip-readers

```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/970-retire-legacy-skip-readers/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"25278b48258e57e0fc8c98cff38b10a69587fa2a09d4c72d887c8a0b2d05f140","plan":"cafad4ed32203fadd9307327147ee3782acf8df81f455ea941c179a460ecb8b6"}}
```

**Goal.** A maintainer reads one CI coverage record shape and one kept-skip
shape. Two readers exist only for records that releases before 0.3.119 wrote,
and the installed distribution and the Dashboard both shed them:

- the CI observer maps an older `not_required` revision record to
  `undiscovered` and drops its `basis` (`missingExactRun` in
  `ci-mailbox-revision-records.mjs`); and
- Landed CI collection re-observes a kept skip that lacks the provider's
  skipped run (`skipWithoutProviderEvidence` in
  `dashboard/server/landedCiProviderSkip.ts`).

**Why removal is safe now.** Observed on 2026-12-04 at `23d31fcad`:

- 0.3.119 (2026-12-03) is the first release that writes no `not_required`
  record. Doughnut, Terry Talks and Lizard run 0.3.119; Pygardon runs
  0.3.118, which still writes them.
- The 186 `not_required` records under `/tmp/dough-ci-501` all sit in ended
  mailboxes (each has `result.json`), last written 2026-11-30, for revisions
  no new observation registers.
- Without the mapping, such a record still proves nothing. No code reads
  `basis`. `await` and closure selection give no verdict for any state other
  than `success` or `failure`. A live observer's next poll rewrites a
  non-terminal record as `undiscovered`. A Pygardon observer that crosses its
  update therefore still ends as a missing exact run.
- `~/.open-dough/dashboard/landed-ci-history.json` holds 512 kept
  observations across five projects and none without the provider's skipped
  run, so collection has already re-observed every legacy skip.

So the story no longer waits on a release.

**Scope.**

- Remove `missingExactRun` so revision records are read as stored.
- Remove `skipWithoutProviderEvidence`, its module, and its two uses. A
  landing resolves again only while it has no observation or a pending one,
  and every other kept observation stays final.
- Remove the tests and test cases that exist only for these readers. That
  includes the `not_required` cases in the CI mailbox, Codex completion,
  coverage stop-state and closure-selection tests,
  `landed-ci-history-legacy-skips.spec.ts`, and `not_required` in the
  coverage test data type.
- Remove the guidance sentences about an earlier observer's `not_required`
  record from `custom-ci.md`, `ci-completion-wait.md` and `ci-monitor.md`,
  and the code comments that name a legacy skip.
- Not in scope: other legacy shapes in the landed CI history, the
  missing-exact-run handling itself, or deleting old `/tmp` mailboxes.

**Key examples.**

1. A live observer registers a revision whose exact run never appears. Its
   record reads `undiscovered`, and the wait ends as a missing exact run,
   as it does today.
2. An ended pre-0.3.119 mailbox holds `{ state: "not_required", basis:
   { state: "success" } }` for a revision. Closure selection or `await` for
   that revision gets no success from it and reports the gap.
3. A landing kept with the provider's skipped run stays final through the
   next collection pass, and a pending landing resolves again, as today.
4. The exact-run, provider-skip and missing-run journeys pass unchanged, and
   no installed guidance or test mentions `not_required`.

- **Effort hypothesis.** S, medium confidence.
- **Depends on.** None.
- **Safe stopping point.** One reader removed.

<a id="decide-borrowed-checkout-refresh-rule"></a>

### Decide whether claim closure needs its own borrowed-checkout refresh rule

**Identity:** SEED-423#decide-borrowed-checkout-refresh-rule

```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/966-decide-borrowed-checkout-refresh-rule/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"c01ff994681a136070cc1c4ced476b1d3d0e0d32f989e9f9db69c4eb121df2e4","plan":"bcb576912c36326d11ba8f966cadf8b0611e59ef863c36917b4538842374a66b"}}
```

**Goal.** A maintainer closing an admitted Dashboard claim gets the same
default-checkout refresh as every other closure, unless an observed closure
shows the borrowed checkout needs more. Today `admittedRefreshCheckout` in
`trunk-closure-admitted-session.mjs` withholds the borrowed checkout from
`refreshDefaultCheckout` by real path. A launch with default choices borrows
the default checkout, so this common case skips the refresh and leaves the
default checkout behind trunk after the closure. The refresh already changes
only a clean checkout on the integration branch that is strictly behind
fetched trunk. The rule was added in plan 833 to preserve borrowed work, which
those guards already preserve. The story removes code and guidance if the
rule protects nothing.

**Scope.**

- Evidence first. Run one admitted no-change closure with the rule removed,
  using the existing backend harness. The in-process native session stays
  open until the closure and its completion report finish, and the borrowed
  default checkout is clean, on `main` and behind the accepted closure. This
  costs nothing and uses no paid host.
- Harm means the open session loses or changes something it owns or uses
  next. That covers its uncommitted edits, its `open-dough/session-record`
  evidence, its retained landing input, its dashboard completion report
  receipt, and the published session range. Advancing the checkout to the
  trunk that already holds the session's landed work and the closure does not
  count as harm.
- No harm: remove `admittedRefreshCheckout` and its call. Remove the
  `wrap-up-closure-publication.md` claim that closure leaves the borrowed
  checkout as it is. Remove the symlink alias from
  `admitted-session-no-change-completion.spec.ts`. That spec keeps its
  no-change range proof and asserts that the borrowed checkout reaches the
  accepted closure.
- Harm: keep the rule. Its comment names the observed harm, and the spec case
  that guards it states that harm.
- Not in scope: changing the default-checkout refresh guards, other
  closure paths, or the later-launch evidence retention in plan 833's G7.

**Key examples.**

1. The default checkout is borrowed, clean, on `main` and behind the accepted
   closure, with the native session open. No-change closure publishes. The
   refresh reports `advanced`, and the checkout is at the accepted closure.
   The session record, the published range `{ base, candidate: final }` and
   the completion receipt are unchanged from a run with the rule kept.
2. The borrowed checkout has an uncommitted edit. The refresh reports
   `deferred` / `pending-edit` and leaves the checkout unchanged. The existing
   refresh guard covers this; the story adds no case for it.
3. The borrowed checkout is on another branch, or has commits of its own. The
   refresh reports `unexpected-branch` or `diverged`/`unpublished-commits` and
   leaves the checkout unchanged.
4. The observation in example 1 shows harm, for example a failed completion
   report or a changed session record. The rule stays, its comment names that
   harm, and nothing is removed.

- **Effort hypothesis.** S, medium confidence; under 0.5 KB.
- **Depends on.** None.
- **Safe stopping point.** The recorded observation.

## Ordering and scope reduction

Sharing setup, observation and completion logic across the three hosts
remains a candidate for a separate story.

Start with CI reuse removal, the smaller custom CI interface, retirement of
legacy formats, and payload derivation. The notification, backlog command,
Git adapter and publication stories change mechanisms agents use daily and
carry medium confidence. Coverage inference is last: largest uncertainty,
and it could cost reliability. It is the first to drop. Keep the GitHub request owner for cross-process read
deduplication, the concurrency cap of eight, and a single first request after a
rate-limit hold expires. Direct calls would need to rebuild that coordination
and make the shared hold safe for multiple writers. The comparison is
recoverable at `34aa451ae8e69ff6c84e9017f8c9e406da605eed:docs/maintainer/github-request-owner-comparison.md`.

Not proposed: merging files that the 250-line limit split. It removes no code.
`execution-start*` is ten files for one command and is the clearest case for
a redesign by responsibility when that area is next changed.

## When to surface

Whenever a release adds files to the installation.

## Breadcrumbs

- Removed in the first pass: `ci-observer-stream.mjs`,
  `dough-bug-fixing/scripts/retained-artifacts.mjs`, the unread `delivered`
  marker check, `request.sha`, and the `origHead` and `headName` fields.
- Checked and live, so not listed: every `dough-story-refinement`,
  `dough-story-wrap-up` and `dough-land` script and flag; both backlog merge
  drivers; the guard hook; the done catalog; and every other
  `product-backlog.mjs`, `ci-mailbox.mjs` and `execution-start.mjs` verb and
  flag that guidance names.
- `ci-mailbox.mjs register-push` has no guidance recipe, and two references
  say not to run it separately; it is used by hand after integration, so it
  stays.
