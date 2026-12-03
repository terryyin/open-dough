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

<a id="retire-inferred-coverage-residue"></a>

### Retire inferred coverage residue

**Identity:** SEED-423#retire-inferred-coverage-residue
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/956-retire-inferred-coverage-residue/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"6675a3bce231456454cef4b031b8eb52111964327aecf82a97daffc6c8d19525","plan":"b5d6262b95319512984449078e2eb440a31bf7a63a6cdbc4520e9baf9fe0b455"}}
```

#### Goal

A maintainer can read the current CI comparison and observer rules without
tracing a redundant browser journey, obsolete comments, or a second observer
result shape left over from workflow-path inference. The inference was retired by
[Report a missing exact run without inferring coverage](https://github.com/terryyin/open-dough/blob/0b4c8353d05f59078ec20b68c7e000c11367345d/.planning/seeds/SEED-423-shrink-the-installed-distribution.md#report-a-missing-exact-run-without-inferring-coverage).

#### Scope

- Remove the duplicate adapter planning-skip browser journey and update the
  references and comments that describe the retired behavior. The surviving
  adapter comparison journey covers isolation from GitHub Actions.
- Return the discovery events array directly to the observer. Preserve exact
  attempt status, discovery advisories, and completion from declared
  integrated-state evidence.
- Keep missing-run recovery, provider-reported skip evidence, and the readers
  that re-observe legacy records. Retiring the legacy readers belongs to a
  later release that no longer encounters those records.
- Run the local browser and observer checks on a fully awake Mac on AC power
  with the sleep guard specified in [Plan 956](../slice-plans/956-retire-inferred-coverage-residue/PLAN.md).

<a id="retire-legacy-skip-readers"></a>

### Retire the legacy skip readers

**Identity:** SEED-423#retire-legacy-skip-readers

```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A maintainer reads one CI coverage record shape. The
  observer reads an older `not_required` record as undiscovered, and Landed
  CI collection re-observes a kept skip that lacks the provider's skipped run
  (`skipWithoutProviderEvidence` in `dashboard/server/landedCiProviderSkip.ts`).
  Both exist only for records that releases before the exact-run change wrote.
- **Evaluation.** Remove both readers and their legacy cases once a release no
  longer encounters those records. The exact-run, provider-skip and
  missing-run journeys still pass.
- **Effort hypothesis.** S, medium confidence.
- **Depends on.** A release whose update no longer meets those records.
- **Safe stopping point.** One reader removed.

<a id="decide-borrowed-checkout-refresh-rule"></a>

### Decide whether claim closure needs its own borrowed-checkout refresh rule

**Identity:** SEED-423#decide-borrowed-checkout-refresh-rule

```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A maintainer knows, from an observed closure, whether a
  borrowed checkout needs protection beyond the ordinary default-checkout
  refresh.
- **Evaluation.** `admittedRefreshCheckout` in
  `trunk-closure-admitted-session.mjs` withholds the borrowed checkout from
  `refreshDefaultCheckout`, comparing real paths, and
  `wrap-up-closure-publication.md` says so. That refresh already
  fast-forwards only a clean checkout strictly behind fetched trunk. Evidence
  first: one admitted closure with the rule removed, against a borrowed
  checkout that is clean and behind while its native session is still open,
  shows whether the fast-forward harms that session. The result is either
  the removal of the rule, its sentence and the alias case in
  `admitted-session-no-change-completion.spec.ts`, or a recorded reason to
  keep them.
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
