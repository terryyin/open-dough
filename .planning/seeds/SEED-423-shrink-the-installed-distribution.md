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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/956-retire-inferred-coverage-residue/PLAN.md"}
```

#### Goal

A maintainer reading or running the CI comparison and observer code meets no
browser journey, comment or result shape that still describes coverage
inferred from workflow paths, which
[Report a missing exact run without inferring coverage](https://github.com/terryyin/open-dough/blob/0b4c8353d05f59078ec20b68c7e000c11367345d/.planning/seeds/SEED-423-shrink-the-installed-distribution.md#report-a-missing-exact-run-without-inferring-coverage)
retired.

#### Scope

- Remove the adapter planning-skip browser journey that duplicates the
  missing-run cases, the comments and test headers naming retired behavior,
  and the observer's two-shape coverage result. Behavior is unchanged. Plan:
  [956](../slice-plans/956-retire-inferred-coverage-residue/PLAN.md).

<a id="check-shipped-script-imports"></a>

### Catch imports missing from the shipped skills

**Identity:** SEED-423#check-shipped-script-imports

```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/952-catch-imports-missing-from-the-shipped-skills/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"f35c475b53b5ee2dbaf2525733f7b48ab435c672f80132768bf4707a2f298c02","plan":"1011543533f7baa97c78272c569bb910d8386910182cc19c66656699a60ffe51"}}
```

**Goal.** A maintainer moving or removing a module during Distribution
cleanup learns in CI, before release, when a shipped script would fail to load
a module in a client checkout. Today the payload inventory and Markdown link
checks pass while a script imports a file that exists only in the Open Dough
repository, and the failure first shows when a client runs the skill.

**Scope.**

- Required behavior. A Distribution test reads every `.mjs` file under
  `Distribution/src/skills/` and follows each literal relative module
  reference that loads code at runtime: static `import` and `export … from`,
  bare `import "./…"`, `import("./…")` with a literal path, and a literal
  `new URL("./….mjs", import.meta.url)` used to spawn a script. It passes when
  each target is a file under `Distribution/src/skills/`. It fails, naming the
  importing script and the specifier, for each target that resolves outside
  that directory or does not exist, and reports every such import in one run.
- Required restriction. References inside template text and comments are not
  followed: generated project sources and JSDoc import types load nothing at
  runtime, and following them would fail the check on code that works.
- Scope limits. Bare package specifiers (`node:fs`), computed specifiers and
  shell scripts that start `node` are not checked. The installer scripts under
  `Distribution/src/install/` are not part of the payload and stay unchecked.
  The test reuses the reference scanning of
  `Distribution/evaluation/src/native-import-closure.mjs` rather than adding a
  second parser.
- Starting state. At `2bd56180f` all 255 shipped `.mjs` files reach only
  shipped modules, so the check starts green.

**Key examples.**

- Today's tree. The check passes.
- A shipped script gains
  `import { isPlainObject } from "../../../install/open-dough-register-hook-events.mjs"`.
  In this repository the import loads, because `Distribution/src/install/`
  sits beside `skills/`; in an installed checkout `.claude/skills/` has no
  `install/` beside it, so the script fails with `ERR_MODULE_NOT_FOUND`. The check fails and
  names that script and that specifier.
- A shipped script imports `./renamed-away.mjs` after its target moved. The
  check fails and names both, without stopping at the first unreadable file.
- A script whose template literal holds `import x from "../outside.mjs"` as
  generated source. The check passes.

**Effort hypothesis.** S. The native evaluation tool already walks literal
relative imports for evidence hashing.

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
