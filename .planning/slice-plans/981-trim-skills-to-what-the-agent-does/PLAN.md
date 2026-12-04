# Trim agent skills to what the executing agent does

**Identity:** SEED-423#trim-skills-to-what-the-agent-does

**Source:** [Trim agent skills to what the executing agent does](../../seeds/SEED-423-shrink-the-installed-distribution.md#trim-skills-to-what-the-agent-does)

## Goal and scope

Installed skills keep only what the executing agent reads to do the job.
Explanations of how the dashboard receiver, CI observer, host hooks, the
installer or a script behave inside leave the skills. Developer setup moves to
`docs/`; what an agent needs from a script moves into that script's usage,
refusal or `recovery` text. The places are the ones the seed's Scope lists.

Exclusions: no size target (the 23–25 KB survey is an estimate), no change to
script behavior beyond message text, no paid comparison run, and no other
skills than those listed. Guidance the agent follows stays, even when long.

## Current decisions

- Follow [ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md):
  runtime text addresses the agent, each rule keeps one home, and shorter prose
  must not remove a safeguard or hide a required dependency. Apply the
  [author-open-dough-skills](../../../.agents/skills/author-open-dough-skills/SKILL.md)
  runtime-audience and behavior review to every changed skill file.
- Delete removed text without negation: write the resulting default, never
  "the agent no longer needs X".
- Precedent: commit `4a41a89f6` moved CI setup guides to `docs/` and put the
  collector's report formats into its usage text. Follow the same shape.
- Receiver, observer and hook internals already live in code and tests; they
  get no new `docs/` page. Only setup a person performs (declaring
  `integratedStateCompletion`, tuning variables, hook registration by the
  installer) goes to `docs/`, beside `docs/ci-proof-setup.md`.
- `payload-declaration-links.sh` checks relative link targets but not
  anchors. Each slice greps `Distribution/src`, `docs/` and `.planning/` for
  links to any heading it removes or renames and repoints them.
- Local gate: run long macOS verification while fully awake on AC power under
  `caffeinate -s -i`. Each slice runs `npm run --silent lint -- --authored &&`
  before its focused proof, and `npm run --silent format`. Failing and flaky tests
  follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Execution context

- Story Branch Mode in the established `trim-agent-skills-to-what-the-executing-agent-do`
  worktree on `codex/trim-agent-skills-to-what-the-executing-agent-do`.
  Publisher `dashboard-territory.local-open-dough`, author Anri-chan. The
  published Take `2f02b4576a663edb2336e7caf707acd1948ab99b` is on `origin/main`
  and initially on the execution branch.
- Codex execution-branch observer `seed-423-anri-chan`,
  `/tmp/dough-ci-501/watch-Q8wu2G`, PID `50919`, cell `g66:14`, session `34529`.
  GitHub Actions `terryyin/open-dough`, verified selector `ci.yml` (`CI`).

## Decisive premises

| Premise | Consuming operation | Observation | Result |
| --- | --- | --- | --- |
| The dashboard guidance check reads only text the trim keeps | `expectInstalledCompletionGuidance` in `e2e/sessions/agent-completion-quiet.spec.ts` | Read `dashboard/test-support/support/installedCompletionGuidance.ts` at `19af95048` and verified its caller in the execution checkout | It asserts "final operation", "--outcome unfinished", "no message file" and link/order facts, all in kept text; slice 1 keeps them |
| The update helper's own output names the refusal and `--force` | `dough-update` step 6/7 report | Read the helper's messages in `Distribution/src/install/*.sh` at `19af95048`; `update-refuses-unverifiable.sh` asserts the "older than the supported update baseline … Use --force" text | Downgrade, older-baseline, edited/partial and leftover refusals carry their reason and the `--force` path; "Unsafe destination collision" names the path but no recovery, so slice 3 adds it |
| A `resolve-dependency` refusal is readable on its own | `product-backlog.mjs resolve-dependency` | Ran `node …/product-backlog.mjs resolve-dependency` (prints "Missing identity: supply --identity. Nothing was written.") and read `product-backlog-dependency-resolution.mjs` at `19af95048` | Most refusals name the fix; "requires recoverable supplier outcome evidence" and "missing, unreadable, or ambiguous" do not say what to supply, so slice 5 adds it |
| `test-entry-rules.md` is a test input, not only guidance | `Distribution/tests/support/makeme-skill-files.mjs` copies it into scratch installations | Read that file at `19af95048` | It copies the file by path only; trimming its prose leaves the copy valid |

## Slices

### 1. Landing completion guidance keeps only the agent's steps
Type: Behavior
Status: done
Proof: `env -u NO_COLOR -u FORCE_COLOR npm run test:dashboard:backend -- agent-launch-workspace-reporting-support` (2 cases), `bash scripts/test.sh Distribution/tests/installation/payload-declaration-links.sh` (1 check), and `env -u NO_COLOR -u FORCE_COLOR npm run test:e2e -- e2e/sessions/agent-completion-quiet.spec.ts --grep "Story Branch Wrap Up"` (1 case invoking `expectInstalledCompletionGuidance` on the installed copy) passed. Behavior review confirmed the flags, landing recovery and receipt handling in both references. Terminal evidence: `slice1.log.run.json` and `slice1-report.md` in the checkout's Git evidence directory.

Behavior: an agent landing a dashboard-started story → reads
`dough-land/references/dashboard-completion.md` and `completion-attention.md` →
passes the outcome flags, retains and supplies `--landing-context`, waits for
the matching receipt, runs the printed retry and acts on `landing.state`,
without text on how the receiver validates, pins, retains or expires records,
or on what the dashboard displays.

### 2. Execution runtime setup moves developer setup to docs
Type: Behavior
Status: done
Proof: `bash scripts/test.sh Distribution/tests/installation/payload-declaration-links.sh Distribution/tests/skills/dough-execute-plan/*.test.mjs` passed all 236 selected checks. The runner accepts file selectors, so the named directory was expanded. Behavior review confirmed the original launch and recovery actions and the developer setup link. Terminal evidence: `slice2-expanded.log.run.json` and `slice2-report.md` in the checkout's Git evidence directory.

Behavior: a developer declaring `integratedStateCompletion` or tuning the
observer → opens `docs/ci-runtime-setup.md` → finds the declaration, timeouts,
tuning variables and installer hook registration. An agent starting execution
→ follows the shorter `runtime-setup.md` and `ci-notify-hosts.md` (keeping the
`--session-json` rule) → runs the same commands as before.

### 3. Updater reports the helper's own outcome
Type: Behavior
Status: done
Proof: `bash scripts/test.sh Distribution/tests/installation/update-refuses-unverifiable.sh Distribution/tests/installation/install-all-tools.sh` passed both files after the new fixture used the physical macOS path. The force cases exercise both destination collisions and confirm the target stays intact. Behavior review confirmed helper-led reporting and explicit force authority. Independent refactoring shared the recovery wording and isolated the collision fixtures. Its `install-all-tools.sh` rerun passed with the earlier updater refusal proof still applicable. Terminal evidence: `slice3-retry.log.run.json`, `slice3-report.md` and `slice3-refactor-outcomes.tsv` in the checkout's Git evidence directory.

Behavior: an agent offered an update the helper refuses (newer installed
version, collision, edited files) → reports the helper's message and offers
`--force` only with the user's authorization, from step 6's short form,
without the skill restating the helper's comparison policy or `SOURCE`/`VERSION`
write order.

### 4. CI wait, monitor and fresh-increment references drop script internals
Type: Behavior
Status: done
Proof: `bash scripts/test.sh` on `Distribution/tests/skills/dough-execute-plan/` `ci-monitor-unavailable.test.mjs`, `ci-github-acquisition.test.mjs`, `ci-mailbox-complete.test.mjs` and `execution-increment-fresh.test.mjs` passed all 38 cases. Behavior review traced each needed action to existing usage, refusal or receipt output, so no new script messages or assertions were needed. All 41 incoming heading links resolve. Terminal evidence: `slice4.log.run.json` and `slice4-report.md` in the checkout's Git evidence directory.

Behavior: an agent waiting for CI, monitoring a run or refreshing an
increment → runs the command and acts on its receipt and printed usage or
refusal → succeeds without the references describing the `complete-revision`
deadline, how the observer judges and fetches, discovery internals or the
`fresh` command's internal order.

### 5. Supplier dependency refusals name the fix
Type: Behavior
Status: done
Proof: `bash scripts/test.sh Distribution/tests/support/product-backlog-help.test.mjs Distribution/tests/support/supplier-integration-visit.test.mjs Distribution/tests/support/supplier-publication-visit-refusal.test.mjs Distribution/tests/support/supplier-dependency-refusal.test.mjs Distribution/tests/support/supplier-reconciliation-refusal.test.mjs` passed all 10 cases in five files. The reconciliation refusal case exercises both messages through the public CLI and confirms the consumer homes preserve their bytes. Independent review added the required remote and target and the caller's backlog file to recovery. The focused reconciliation refusal rerun passed. Behavior review confirmed the retained inputs, ownership and recovery instructions. Terminal evidence: `slice5.log.run.json`, `slice5-report.md` and `slice5-refactor-outcomes.tsv` in the checkout's Git evidence directory.

Behavior: an agent running `resolve-dependency` without supplier evidence or
with an unmatched consumer → reads a refusal that names what to supply → fixes
it without `supplier-dependencies.md` describing the `resolve-dependency` and
`visit-consumers` mechanics.

### 6. Test-entry rules reference keeps only what selection asks of the agent
Type: Behavior
Status: done
Proof: `bash scripts/test.sh Distribution/tests/support/test-entry-rules-installed.test.mjs Distribution/tests/makeme/makeme-scheduled-selection.test.mjs` passed both cases. Behavior review confirmed both selector commands, test and support-source scope, convention links and missing-guidance handling. Terminal evidence: `slice6.log.run.json` and `slice6-report.md` in the checkout's Git evidence directory.

Behavior: an agent choosing focused proof → reads `test-entry-rules.md` →
declares and runs entries as before, with the selection semantics left to the
script's output.

### 7. Backlog guidance drops dashboard display notes
Type: Behavior
Status: done
Proof: `bash scripts/test.sh Distribution/tests/product-backlog/product-backlog-native.sh Distribution/tests/installation/payload-declaration-links.sh` passed both files. The behavior review confirmed the recorder inputs, readiness and digest handling, and authority at Take, resume and scope changes. All linked headings remain. Terminal evidence: `slice7.log.run.json` and `slice7-report.md` in the checkout's Git evidence directory.

Behavior: an agent recording preparation or taking work → follows the
recorder steps → records the same facts, with the notes on what the
dashboard shows removed.

Reorganization: `record-preparation.md` starts at 266 lines. Keep the existing
anchors and bring the file within 250 lines by consolidating repeated readiness
and digest guidance across execution, Take, plan delivery and scope changes.
Keep the recorded judgment and reason, `changedSinceReview`, authorized-start
checks, assessment owner and recorder inputs. Execute Plan, Story Refinement,
Story Wrap Up and Backlog remain on their current links. The native backlog and
payload-link checks plus the behavior review cover these callers' shared contract.

## Concern evidence

Refinement was not needed: each slice owns one skill area with its own proof
loop, and no slice prepares for another. No slice-specific concern remains.
The installation and dashboard proofs are existing suites; each slice only
extends assertions where it changes a script message.

## Execution complete

Product advice: no change. The installed guidance preserves the agent's actions under ADR 0006, with CI setup in the developer guide and refusal recovery at the CLI boundary. Focused proof covered all seven slices and extended the installer and supplier refusal checks. The story-branch CI receipt remains pending at review.
