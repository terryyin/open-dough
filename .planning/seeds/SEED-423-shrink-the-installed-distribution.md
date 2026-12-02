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

<a id="read-test-leads-from-a-smaller-reader"></a>

### Read test optimization leads from a smaller reader

**Identity:** SEED-423#read-test-leads-from-a-smaller-reader

```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/950-read-test-leads-from-a-smaller-reader/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"25f5e8d0d100bfa4bd742e122f934d17fd3283c852f0ca16d23e384768b7a508","plan":"80bdd98bc61ed2b53ffe1b50e59597f2aa7219cdc48bb1be1435a2f37acc1130"}}
```

**Goal.** A developer optimizing tests gets the same first leads from the
retained CI proof, from a lead reader small enough to maintain. Every project
that installs Open Dough carries less code that only this table uses.

**Scope.**

- Required behavior. `ci-proof-leads.mjs` keeps its command line: `--revision`
  (default `HEAD`), `--scope` (default the Intent locations), `--summary`,
  `--repository`, and exit 0 when something ranked, 1 when nothing could,
  2 on a usage error. It keeps the attempt choice for GitHub Actions and a CI
  adapter: a complete, successful attempt at the requested revision, then
  at an ancestor, then a completed one that did not succeed. A `--summary`
  file is used only when it is that attempt's. The table names the
  repository, the requested revision, the source, the attempt with its
  revision and outcome, and how that revision relates to the requested one,
  with any in-scope paths changed between them. Per unit, test cases and
  test files, it shows the totals, the leads ranked by summed CI time and the
  folders with the most summed time among the items beyond the leads. A short
  list names each gap in one line.
- Removed from the table. The Tail row. The Selection block: the guidance always
  sends the agent to the CI configuration, and missing or ambiguous parts
  remain gaps. Remedy text on each gap: `evidence-and-leads.md` names the
  remedy for each kind of gap once. The gaps that only repeat the Attempt
  line, such as passed-over attempts.
- Required restrictions. The reader never prints a raw summary, and its
  output stays bounded, because the table goes into an agent's context. A
  summary from a file is checked against the repository and attempt before
  it ranks, so leads never come from another revision's run. Time, counts
  and shares never cross units, because a test-case sum and a test-file sum
  measure different things.
- Scope limits. `ci-proof-read.mjs`, `ci-proof-check.mjs`,
  `ci-proof-archive.mjs` and the summary writer stay as they are: the
  Dashboard and `dough-execute-plan` use them too. The interpretation of
  leads stays in `evidence-and-leads.md`.
- Size. The eleven reader-only scripts total 1,753 lines at `d9f8c4739`.
  The story aims for about 1,100, with their tests shrinking to match:
  below that, observed diagnostics such as the `--summary` refusal reasons
  would go.

**Key examples.**

- This repository at `d9f8c4739`, whose newest successful run is 10 commits
  earlier with no in-scope change. Before: the table names run 46898856825
  attempt 1 as an ancestor. Test-case leads start with
  `production-watcher-updates.spec.ts` (61.4 s),
  `cursor-session-recovery.spec.ts` (59.9 s) and
  `feedback-maintenance-due-row.spec.ts` (52.5 s); folders start with
  `e2e/launches` (1,273.7 s) and `e2e/sessions` (1,189.4 s). Test-file leads
  start with `delivery-evidence-return-transport.sh` (69.2 s). The gaps are
  7 untimed backend cases and 2,259 untimed Distribution cases. After: the
  same attempt, the same first leads and folders in the same order, and
  the same two gaps.
- A CI adapter whose proof answer has no file breakdown for an entry. The
  entry ranks as one item and one gap line names it; the guidance says to
  rerun with the retained full summary.
- CI cannot list attempts, or lists none at or before the requested
  revision. One gap line says so, nothing ranks, and the exit is 1; the
  guidance gives the `--summary` remedy.
- `--summary` holds a different attempt from the one CI chooses. The table
  says why it was refused, and the exit is 1.

**Considered.** The audit proposed dropping the folder roll-up. On this
repository no single file holds more than 0.9% of test-case time, while
`e2e/launches` holds 18.7%. Without folders the first leads would change,
so the folder ranking stays and only the tail row goes. Folders keep
excluding the leads: counting lead items would put `e2e/sessions`
(1,189.4 + 141.5 s) ahead of `e2e/launches` (1,273.7 + 52.5 s).

**Effort hypothesis.** M, medium confidence.

**Depends on.** None.

<a id="ask-github-without-a-shared-request-owner"></a>

### Decide whether GitHub requests need a shared owner process

**Identity:** SEED-423#ask-github-without-a-shared-request-owner

```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/948-decide-whether-github-requests-need-a-shared-owner/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"970d5fc9fbdb5280f84ade3d0b0b1eacab8cda41507dd3181aadddb250c93cb6","plan":"51b5b74be176a4028c93421a2fd7b821d5e20bfbf3559db053fef3f563c39ae7"}}
```

**Goal**

Give Open Dough maintainers a measured basis for deciding whether the detached
GitHub request owner earns its maintenance cost. Finish with either a bounded
removal proposal or a reason to retain the owner.

**Scope**

- Compare the current owner with a disposable alternative in which each process
  calls `gh api` directly and shares only the rate-limit hold file. Preserve the
  read contract and within-process sharing so the comparison isolates the loss
  of cross-process sharing and admission.
- Use this repository's Dashboard CI status and one separate CI workflow read
  to measure GitHub API request counts under matched conditions. Use an isolated
  replay to measure duplicate reads, peak in-flight requests, and rate-limit
  recovery. State the workload and the limits of the evidence with the result.
- Base the decision on useful answers, request and rate-limit behavior, and the
  maintenance cost of retaining or replacing the owner. The audit's estimate
  of 1,400 to 1,600 removable lines is a hypothesis for the proposal.
- The deliverable is the recorded comparison and decision. Product transport
  changes, deployment, and workflow mutations are outside this story.

**Key examples**

- With the same published revision and workflow, two isolated Dashboard
  processes read CI status and a CI command reads the configured workflow. For
  each mode the maintainer sees the returned verdict and workflow identity,
  distinct and repeated API requests, and when the reads overlapped.
- When GitHub directs a wait in a replay, subsequent reads in the other
  processes attempt the same rate-limit resource before and after it expires.
  The maintainer sees whether they honor the wait and how many reach GitHub
  together when it ends.
- When the comparison shows a worthwhile simplification with acceptable
  request and recovery behavior, the record gives a scoped removal proposal.
  When it exposes a material regression or leaves a decisive gap, the record
  gives the reason to retain the owner and the evidence that could change it.

**Safe stopping point.** The recorded comparison and decision.

<a id="report-a-missing-exact-run-without-inferring-coverage"></a>

### Report a missing exact run without inferring coverage

**Identity:** SEED-423#report-a-missing-exact-run-without-inferring-coverage

```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A developer whose revision has no CI run of its own gets a
  plain report in place of an inference built from workflow path rules.
- **Evaluation.** `ci-path-applicability`, the hand-written workflow path
  parser in `ci-workflow-path-policy`,
  `ci-revision-applicability-classification`, `ci-integrated-state*`,
  `ci-mailbox-queue-progress` and most of `ci-mailbox-revision-coverage`,
  about 1,100 lines, shrink to the rule this repository relies on. A
  documentation-only or superseded commit still completes.
- **Effort hypothesis.** L, low confidence; 500 to 800 lines. This
  repository sets `integratedStateCompletion` and the Dashboard imports the
  path policy.
- **Depends on.** None.
- **Safe stopping point.** Keeping only the integrated-state rule.

<a id="check-shipped-script-imports"></a>

### Catch imports missing from the shipped skills

**Identity:** SEED-423#check-shipped-script-imports

```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A maintainer moving a module during Distribution cleanup
  learns in CI if a shipped skill would fail to load it in a client checkout.
  The payload inventory and Markdown link checks can pass while a script
  imports a file available only in the Open Dough repository.
- **Evaluation.** The Distribution check passes for relative `.mjs` imports
  whose targets are shipped under `Distribution/src/skills/`. It fails and
  names the importing script and specifier when a literal relative `.mjs`
  import resolves outside that directory or its target is absent. Prove the
  boundary with an import that resolves in the source checkout and fails in
  an installed checkout.
- **Effort hypothesis.** S. The native evaluation tool already walks literal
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
carry medium confidence. The leads reader, request owner and coverage
inference are last: largest uncertainty, and the last two could cost
reliability. They are the first to drop.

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
