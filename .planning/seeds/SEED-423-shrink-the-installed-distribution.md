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

<a id="trim-skills-to-what-the-agent-does"></a>

### Trim agent skills to what the executing agent does

**Identity:** SEED-423#trim-skills-to-what-the-agent-does
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/981-trim-skills-to-what-the-agent-does/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"b9856fa20e3b4bf38a99758076cc7f74e68111b0af3d338b6b2fc08de634d41a","plan":"380f3daf4cb1748fcd3ca900f6891b37caca0776b7d646231aedab0d0efc8991"}}
```

#### Goal

Agents in an installed project read only what they need to do the skill's
job, so the installed guidance shrinks. Text that explains how the
dashboard, the CI observer, hooks, the installer or a script behave inside
leaves the skills. Setup material for people goes to `docs/`, and script
behavior goes into the script's own usage, refusal or `recovery` text.
Removing `ci-proof-summary.md` and the `custom-ci*` manuals from the install
(5 Dec 2026) set the pattern. A 5 Dec survey estimated about 23–25 KB more
across the places listed under Scope.

#### Scope

- `dough-land/references/dashboard-completion.md`: the receiver's own
  checks, how it keeps evidence and retries, and pin and retention details.
  Keep: pass the flag, wait for the matching receipt, run the printed retry,
  and act on `landing.state`.
- `dough-execute-plan/references/runtime-setup.md`: how to declare
  `integratedStateCompletion`, observer timeouts, polling and discovery
  limits, installer hook registration, the tuning-variable table, and how
  checkout identity is derived.
- `dough-execute-plan/references/ci-notify-hosts.md`: host hook contracts,
  hook delivery and claim internals, and how `stop` escalates. Keep the
  `--session-json` rule.
- `dough-update/SKILL.md` step 6 and its `SOURCE`/`VERSION` write notes: the
  update helper's policy restated. Keep: report the helper's refusal or
  outcome, and offer `--force` only when the user authorizes it.
- Script internals restated in prose: `ci-completion-wait.md`
  (`complete-revision` deadline, how the observer judges and fetches),
  `supplier-dependencies.md` (`resolve-dependency` and `visit-consumers`
  mechanics), `test-entry-rules.md` (selection semantics), `fresh-increment.md`
  (the `fresh` command's internal order) and `ci-monitor.md` (discovery
  internals). Move what the agent needs into each script's usage or refusal
  text.
- Notes on what the dashboard shows, in `dough-land/references/completion-attention.md`,
  `dough-product-backlog/SKILL.md` and `record-preparation.md`.
- Scope limits: the survey's 23–25 KB is an estimate, not an acceptance
  bar, and no story-level size target is set. Guidance an agent follows to
  do the job stays, even when it is long. No paid comparison run: the trim
  is judged by deterministic checks now and by the next real use of each
  trimmed skill.

#### Key examples

- An agent landing a story still reports completion correctly from
  `dashboard-completion.md` without reading how the receiver pins commits.
- An agent offered an Open Dough update still reports a refused downgrade or
  a collision from the helper's own output, without the skill listing them.
- A refused `resolve-dependency` names what to fix in its own message.
- A developer wiring `integratedStateCompletion` or tuning the CI observer
  finds the declaration and the tuning variables in `docs/`, while an agent
  starting an execution follows the shorter `runtime-setup.md` unchanged in
  what it runs.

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
