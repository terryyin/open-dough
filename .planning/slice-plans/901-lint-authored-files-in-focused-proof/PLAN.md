# Lint authored files in Open Dough's focused proof

**Source:** [SEED-345#lint-authored-files-in-open-dough-focused-proof](../../seeds/SEED-345-session-token-efficiency.md#lint-authored-files-in-open-dough-focused-proof)

**Identity:** SEED-345#lint-authored-files-in-open-dough-focused-proof

## Goal and scope

Delegated implementers and refactor agents in Open Dough meet the ESLint
findings that `npm run format` cannot fix before their focused tests start,
so guarded formatting stops refusing slices after green proof. One read-only
project command checks the formatter's own file selection, and Open Dough's
project guidance makes every delegated focused proof command start with it.
Completion records the response and adoption revision at
[ODF-329](../../../docs/maintainer/findings/ODF-329.md).

Excluded: Prettier, shfmt and ShellCheck findings (they stay at the
coordinator's selective formatting), the pre-commit staged lint and typecheck,
guarded delivery, the focused runners themselves, and shipped guidance under
`Distribution/src/`. Counting refusals in later ordinary executions belongs to
later feedback cycles.

## Current decisions

- Add an `--authored` read-only mode to [`scripts/lint.mjs`](../../../scripts/lint.mjs),
  run as `npm run --silent lint -- --authored`. It reuses the existing
  `changed` listing (changed against HEAD, the index and new non-ignored
  files) and the ESLint ignore filtering, then runs
  `eslint --fix-dry-run --max-warnings=0 --no-warn-ignored` on the remaining
  script files. It runs no Prettier, shfmt or ShellCheck, writes nothing, and
  with no remaining script file exits 0 without invoking ESLint. `--authored`
  combined with `--fix` or `--staged` is refused like the existing
  `--fix --staged` combination.
- `--fix-dry-run` rather than a plain check, because guarded formatting applies
  `eslint --fix` first: a fixable-only finding must not stop the worker (see
  premises).
- Adoption lives in [AGENTS.md](../../../AGENTS.md) under **Test automation**:
  a delegated focused proof command starts with
  `npm run --silent lint -- --authored &&` before its runner, so the literal
  composed command travels in briefs and returns. This is the composition the
  [2026-11-23 response](../../../docs/maintainer/findings/ODF-329.md#response-2026-11-23-scoped-lint-replay)
  names; the runners stay lint-free so test-first red runs and CI are
  unaffected.
- Prove the runner through its real entry point with the existing
  [lint runner fixture](../../../Distribution/tests/support/lint-runner-fixture.mjs),
  as the North Star on
  [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  prefers. The fixture's shared `violation` constant (`var unused = 1;`) is
  fixable by `no-var` and passes `--fix-dry-run`; the failing case needs a
  non-fixable rule such as `no-return-assign`.

## Decisive premises

| Consuming operation | Observation | Result |
| --- | --- | --- |
| `npm run --silent format` refuses exactly the ESLint findings `eslint --fix-dry-run` reports | 2026-11-30 at `401a19597`, preparation worktree with the integration checkout's `node_modules` linked temporarily, Node 24.21.0. Three untracked `dashboard/server/scratchLint*.ts` files: a `no-return-assign` arrow, a `let` that `prefer-const` fixes, and a Prettier-unformatted constant. `node node_modules/eslint/bin/eslint.js --fix-dry-run --max-warnings=0 --no-warn-ignored -- <file>` per file; then `npm run --silent format`, then again without the first file | `--fix-dry-run`: exit 1 naming `no-return-assign` at 2:23; exit 0 for the fixable and unformatted files; all three byte-identical afterwards. Plain ESLint also failed the fixable file. `format`: exit 1 on the same `no-return-assign` finding only; without that file exit 0, fixing the other two. Scratch files and link removed. |
| The fixture's `.mjs` inputs discriminate | Same session: `--fix-dry-run` on `src/scratchViolation.mjs` (the fixture's `violation` content) and `src/scratchReturnAssign.mjs` | `violation`: exit 0. `no-return-assign`: exit 1. Removed afterwards. |
| The `changed` listing selects the files a delegated worker authored | Read [`scripts/lint.mjs`](../../../scripts/lint.mjs) listings and filters at `401a19597`: `git diff HEAD`, `git diff --cached`, untracked non-ignored, then ESLint ignores | Same selection guarded formatting uses; workers run in the coordinator's checkout with earlier slices committed. No remaining unverified input. |

## Ordered slices

### 1. Authored ESLint check gates delegated focused proof
Type: Behavior
Status: done

Behavior: a working tree with a changed or new script file →
`npm run --silent lint -- --authored && <focused runner>` → a finding
`npm run format` would leave fails the command, naming rule and file, before
the runner starts; a clean, fixable-only or unformatted file passes unchanged
and the runner starts; a clean tree passes without invoking ESLint.

Add the mode, its fixture tests and the AGENTS.md line, then replay and record
the response at ODF-329 (its **Queued follow-up** line becomes the actual
response with the adoption revision). Estimate 30–45 active minutes.

**Proof.**

| Promise | Proof |
| --- | --- |
| Non-fixable finding fails, named, before anything else | Fixture test: committed fixture plus an untracked `.mjs` with `no-return-assign`; `node scripts/lint.mjs --authored` exits non-zero and output names `no-return-assign` and the file |
| Fixable-only and unformatted files pass, bytes unchanged | Fixture test: the `violation` content and an unformatted clean `.mjs`, changed against HEAD; exit 0, file contents identical |
| Only authored files are checked | Fixture test: a committed non-fixable violation outside the change set; exit 0 with a clean change |
| Clean tree invokes no linter | Fixture test under `toollessEnv`: exit 0 with no change |
| Refused combinations | Fixture test: `--authored --fix` and `--authored --staged` exit 2 |
| Composed command stops before tests (key examples 1–2) | Replay in the execution checkout: reintroduce plan 862 slice 2's `no-return-assign` in an authored spec and run `npm run --silent lint -- --authored && npm run test:dashboard:backend -- authenticated-read-admission.spec.ts`; observe the failure with no runner output, then the clean edit passing lint and the spec; then `npm run --silent format` accepts the clean candidate. Revert the scratch edit |
| Existing lint modes unchanged | `bash scripts/test.sh Distribution/tests/support/lint-file-set.test.mjs Distribution/tests/support/lint-whole-tree-orchestration.test.mjs` plus the new test file, and the pre-commit hook fixture's test that consumes `lint --staged` (found by the consumer trace on `scripts/lint.mjs`) |

Delivered: `lint-authored.test.mjs` covers the five fixture rows through `node scripts/lint.mjs --authored`; the lint-file-set, whole-tree, pre-commit hook and `format-changed-files.test.mjs` consumers passed (`ci-lint-job.test.mjs` reads only the workflow). Replay on `dashboard/backend-tests/observation/authenticated-read-admission.spec.ts`: a scratch `no-return-assign` arrow failed at lint (exit 1, no runner output); the clean file passed lint and 13/13 spec cases, and `npm run --silent format` changed nothing. The fixture copies `scripts/lint.mjs` and lints it, so the runner itself must stay Prettier-formatted. Wrap-up reverted the refactor pass's shared `lint()` export from `lint-runner-fixture.mjs`, which the North Star forbids as a new test-support wrapper; each test file spawns the runner itself, and the five lint consumer files passed again.

## Local gate and readiness

Focused proof above through `bash scripts/test.sh` (Homebrew Bash 5) and the
Dashboard backend runner, under the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
No full suite is required: the change adds a mode to the lint runner and a
guidance line, and hosted CI runs the rest after publication.

Refinement was not needed: one Behavior slice owns one runner mode and its
adoption line, with every premise observed. This review identified no
remaining slice-specific concern.

## Story obligations

## Execution complete

Product advice: no change. Whether delegated briefs that start with `npm run --silent lint -- --authored &&` stop guarded formatting refusals is counted in later feedback cycles under ODF-329.
