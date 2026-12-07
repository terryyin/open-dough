# Report every static refusal in Open Dough's focused proof

**Identity:** SEED-345#report-every-static-refusal-in-focused-proof

**Source:** [Report every static refusal in Open Dough's focused proof](../../seeds/SEED-345-session-token-efficiency.md#report-every-static-refusal-in-focused-proof)

## Goal and scope

The repository's delegated focused-proof preamble reports every lint and type
error that guarded delivery would refuse after its own formatter runs. Each
one appears as an ordinary diagnostic before the runner. The change covers
`scripts/lint.mjs --authored` and the readers that describe it: the
[AGENTS.md](../../../AGENTS.md#test-automation) preamble rule and
`docs/installation-platforms-and-update-safety.md` (the `--authored` bullet).

Exclusions: shared delegation guidance (ODF-329); Prettier or shell checks in
the preamble; any change to `.githooks/pre-commit`, `--staged`, `--fix` or the
whole-tree lint. Key examples are in the source story.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| The preview, not read-only ESLint, causes both DD-657 symptoms. | 2026-12-07 at `cbbfe9036`, this worktree, ESLint 10.14.0 and TypeScript 6.0.3: a scratch `dashboard/server/zzProbe.ts` (`object-shorthand` plus a `void run()` callback and an unresolved import) made `npm run --silent lint -- --authored` crash in `normalizeSlashes` under `@typescript-eslint/no-floating-promises`. Without the import, `eslint --fix-dry-run` reported bogus `no-unsafe-call`/`no-unsafe-member-access` on the line after the fix. `eslint --format json` read-only on the same file reported only `object-shorthand` with `fix` present. Reverted. |
| The Distribution lint fixture can reproduce the symptom, so slice 1's regression test fails before the change. | 2026-12-07 at `cbbfe9036`: a scratch `node --test` over `hookFixture` plus a `dashboard/tsconfig.node.json` (`include: ["server"]`, the leaf project `eslint.config.mjs` assigns to `dashboard/**`) and `dashboard/server/probe.ts`. `lint.mjs --authored` exited 1 with the bogus `no-unsafe-call`/`no-unsafe-member-access` pair. With the unresolved import it crashed (`TypeError` in ESLint). Read-only `eslint` reported only `object-shorthand`, fixable. Under `src/` (project service) neither symptom appeared, so the regression file must sit under `dashboard/`. Scratch test removed. |
| The fixture already has the typecheck programs slice 2 needs. | `Distribution/tests/support/pre-commit-hook-fixture.mjs` gives `typecheck:dashboard` (`tsc -p tsconfig.json`, `src`) and `typecheck:distribution` (`evaluation/`). `pre-commit-typecheck-hook.test.mjs` already observes TS2345 through them in the hook at `cbbfe9036`. |
| The typechecks the preamble adds take about 19 s locally. | 2026-12-07, this host at load ~11: `typecheck:dashboard` 16.4 s and 15.4 s, `typecheck:distribution` 3.2 s. |

## Local gate and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
in each brief and repair. Each slice's focused proof:

`npm run --silent lint -- --authored && npm test -- Distribution/tests/support/lint-authored.test.mjs Distribution/tests/support/pre-commit-typecheck-hook.test.mjs Distribution/tests/support/pre-commit-lint-hook.test.mjs`

This was green and silent at `cbbfe9036`, about 9 s. The hook suites guard
the unchanged `--staged` mode and the shared fixture. Search for
`--authored` and `fix-dry-run` across the repository outside `.planning` and
`docs/maintainer`. Each hit must describe the new behavior. Use ordinary
independent refactor, publication and overlapping CI.

## Current decisions

- Authored mode runs ESLint once, read-only, over the existing authored
  selection. It fails on each message without a `fix`. It lists messages with
  a `fix` as ones `npm run format` will fix. It never runs a fix preview.
  Whether this uses the ESLint Node API or the CLI's JSON output is the
  implementer's choice. The existing toolless-tree pass must still hold.
- The typechecks are the hook's own `npm run --silent typecheck:dashboard`
  and `typecheck:distribution`. They run when the authored selection includes
  a script source by the hook's extension list. The preamble keeps its
  literal command `npm run --silent lint -- --authored &&`.

## Ordered slices

### 1. Authored lint reports findings without a fix preview

Type: Behavior
Status: done

Behavior: an authored `dashboard/server` TypeScript file whose only finding
is `object-shorthand` → `lint.mjs --authored` → it exits 0 and lists that
finding as one the formatter will fix, with no crash and no other finding. A
file with a non-fixable finding (the existing `no-return-assign` case, and a
`dashboard/` TypeScript `no-unsafe-assignment`) exits 1 with that finding.

Replace the `--fix-dry-run` call and its comment. Update the `--authored`
bullet in `docs/installation-platforms-and-update-safety.md`.

Proof: a new case in `lint-authored.test.mjs` on a fixture with the
`dashboard/tsconfig.node.json` leaf project and the probe source above. It
fails at `cbbfe9036` with the bogus pair and passes after. The existing
authored cases stay green under the focused command.

Delivered: `checkAuthored()` reads `eslint --format json` once. The probe
case failed test-first with the bogus pair plus `require-await`, then passed.
The `no-unsafe-assignment` case passed before the change too; it guards
coverage and does not prove the fix. Refactor moved the shared ESLint run and
exit handling into `lintEslintFiles()`, also used by `--fix`, which
`format-changed-files.test.mjs` covers. `ProjectFindings.md` and
`docs/maintainer/findings/ODF-329.md` still name `--fix-dry-run` as dated
records; wrap-up decides them.

### 2. The authored preamble refuses the type errors the hook refuses

Type: Behavior
Status: done

Behavior: an authored script source with a TS2345 argument error →
`lint.mjs --authored` → it exits non-zero with the `tsc` diagnostic. An
authored change with no script source runs neither typecheck. A clean script
change passes.

Run the hook's two typechecks under the decision above. Reword the AGENTS.md
preamble sentence so it says the step stops lint and type errors delivery
would refuse, and fix the matching documentation bullet.

Proof: new `lint-authored.test.mjs` cases on `hookFixture`. An untracked
`src/wrong.ts` with `double("two")` fails with
`src/wrong.ts(…): error TS2345`. A commit made with `--no-verify` leaves a type
error in place; an authored Markdown-only change then exits 0, which shows no
typecheck ran. A clean `src/ok.mjs` edit exits 0. The TS2345 case fails at
`cbbfe9036`.

Delivered: `--authored` runs both typechecks through `check()` when the
pre-ignore `scriptFiles` selection is non-empty, so it reports every type
error where the hook stops at the first. The TS2345 case failed test-first.
The Markdown-only and clean-script cases passed before too and guard the skip
and pass paths. `authoredFixture` now builds on `hookFixture`, which gained a
`files` option, because authored script cases now need the typecheck scripts.
The hook and `lint.mjs` keep separate copies of the extension list. Merging
them would change the hook or `--staged`, which this story excludes.

## Execution complete

Product advice: no change. Both slices meet every key example. The story's
evaluation stands: count preamble `normalizeSlashes` stops and refused
deliveries at DD-657 and DD-669 local over the next executions. A possible
later story could move the hook's typecheck step into `lint --staged`, so the
script extension list lives in one place. That change needs its own approval
because it changes the hook.

## Evaluation after delivery

The story's evaluation applies. Over the next executions, count
`normalizeSlashes` stops in the preamble and guarded deliveries refused for a
lint or type error the preamble passed, and record them at
[DD-657](../../../ProjectFindings.md#dd-657) and
[DD-669 local](../../../ProjectFindings.md#dd-669-local).

## Plan review

Refinement was not needed. The plan has two slices with distinct effects and
proof loops: the lint report and the added typecheck. Each slice touches one
script mode and its prose readers. No slice-specific concern remains. Both
regression premises reproduce in the fixture, and the typecheck cost is
measured.
