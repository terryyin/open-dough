# Catch imports missing from the shipped skills

**Identity:** SEED-423#check-shipped-script-imports
**Source:** [Story](../../seeds/SEED-423-shrink-the-installed-distribution.md#check-shipped-script-imports)

## Goal and scope

A Distribution test fails, naming the importing script and specifier, for every
literal relative module reference in a shipped `.mjs` file under
`Distribution/src/skills/` whose target resolves outside that directory or does
not exist; it passes on today's tree. References in template text and comments
are not followed.

Exclusions: bare package and computed specifiers, shell scripts that start
`node`, and the installer scripts under `Distribution/src/install/`.

## Current decisions

- One scanner. Move the reference scanning of
  `Distribution/evaluation/src/native-import-closure.mjs` (the
  template-and-comment blanking and both reference patterns) into an exported
  module beside it, named by responsibility; the closure command imports it
  and keeps its output. The shipped-import check uses the same module. No
  second parser.
- `native-import-closure.mjs` is a hash-bound evidence input. The two writers
  that list it, `native_result_journey_input_hash_lines` in
  `native-result-retain-journey.sh` and `take_write_evidence_inputs` in
  `product-backlog-native-take.sh`, also list the new scanner module;
  `native-guidance-check-retain.sh` takes it from the closure itself. Their
  later bases change; under
  [comparison.md](../../../Distribution/evaluation/comparison.md) a paid rerun
  follows only an agent-facing input change on a human's request, and this
  is neither, so no native run is part of this plan.
- The check is a Node test under `Distribution/tests/installation/`, so CI
  share 3 (the remainder share in `.github/workflows/ci.yml`) runs it with no
  matrix change. It reads files and runs no installer. Its checking function
  takes the skills root and returns every `{ script, specifier }` miss, so
  unit cases pass a temporary tree of module bytes as their input, as
  `native-import-closure.test.mjs` does, and one case runs it on the real
  `Distribution/src/skills/` expecting no miss. Per
  [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  no test-support wrapper.
- `Distribution/tests/README.md`'s protection table gains the row
  "Shipped scripts import only shipped modules" owned by the new test.

## Decisive premises

| Premise | Observation (form and profile) | When | Result |
| --- | --- | --- | --- |
| The existing scanner reads every shipped script and reaches only shipped modules, so the check starts green | `node Distribution/evaluation/src/native-import-closure.mjs . <all 255 Distribution/src/skills/**/*.mjs>` in this workspace | `2bd56180f`, 2026-12-03 | exit 0; 255 lines, every one under `Distribution/src/skills/`, no stderr |
| The key example loads in the source checkout and fails in an installed one | Scratch `dough-land/scripts/probe-import.mjs` holding `import { isPlainObject } from "../../../install/open-dough-register-hook-events.mjs"`, run with `node` from `Distribution/src/skills/` and from this workspace's installed `.claude/skills/`, then removed | `2bd56180f`, 2026-12-03 | source: prints `loaded true`, exit 0; installed: `ERR_MODULE_NOT_FOUND`, exit 1; workspace clean after removal |
| An extra module imported by the closure tool must be listed by its identity writers | Scratch `import "./probe-scanner.mjs"` added to `native-import-closure.mjs` with that file present; `bash scripts/test.sh Distribution/evaluation/tests/native-harness/native-evidence-identity.sh`; both files restored | `2bd56180f`, 2026-12-03 | fails naming exactly the two writers above as omitting `probe-scanner.mjs`; 29 s; workspace clean after restore |

The installed `.claude/skills/` copy is what `dough-update` delivered into this
checkout, so its layout is the client's layout.

## Ordered slices

### 1. Fail on a shipped import that an installation lacks

Type: Behavior
Status: done
Estimate: 20–30 active minutes

Behavior: a shipped script whose literal relative import resolves outside
`Distribution/src/skills/` or to an absent file → the Distribution test runs →
it fails, listing each such script and specifier in one run; today's tree and a
template-text import pass. Includes the scanner extraction above and the README
row.

Proof map:

| Promise (key example) | Observation |
| --- | --- |
| Today's tree passes | the real-tree case returns no miss |
| Import into `../../../install/open-dough-register-hook-events.mjs` fails, naming script and specifier | fixture tree with `skills/` and a sibling `install/` holding the target; the miss names both |
| Moved-away `./renamed-away.mjs` fails without stopping early | fixture with two absent targets in two scripts; both misses returned |
| Template-literal import passes | fixture with the import only in template text; no miss |
| `import()`, `export … from` and spawned `new URL(…, import.meta.url)` are followed | one fixture case per form reaching outside `skills/` |
| The closure command is unchanged | `native-import-closure.test.mjs` passes |
| Evidence identities list the new scanner module | `native-evidence-identity.sh`, `git-publication-fixture-identity.sh` and `native-comparison-pair-fixture.sh` users pass |

Discrimination: with the real-tree case, add the key example's scratch
importer under `Distribution/src/skills/`, see the test fail naming it, and
remove it.

Accepted proof: the scanner lives in
`Distribution/evaluation/src/module-references.mjs` and the check in
`Distribution/evaluation/src/shipped-script-imports.mjs`, kept apart so
changing the check leaves hashed evidence inputs alone. The local-verification
command, plus `product-backlog-native-take-fixture.sh` selected by the consumer
trace, exited 0 after the refactor pass (about 200 s). Discrimination failed
naming `dough-land/scripts/probe-import.mjs` and its specifier, then passed
after removal.

Learning: `native-guidance-check-retain.sh` listed `native-import-closure.mjs`
literally instead of taking it from the closure, so it missed the scanner
module; the refactor pass now passes the closure tool through the closure.

## Local verification

Apply the installed MakeMe selection before writing the test. Run
`npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/installation/<new test> Distribution/evaluation/tests/native-harness/native-import-closure.test.mjs Distribution/evaluation/tests/native-harness/native-evidence-identity.sh Distribution/evaluation/tests/git-publication/git-publication-fixture-identity.sh`,
plus each test that sources `native-comparison-pair-fixture.sh`.
Use the default timeout. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and record the
[consumer trace](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace)
for the moved scanner; its consumers are the closure command, the identity
writers above, and `native-guidance-check-retain.sh`.

## Plan concerns

No refinement pass was needed: one Behavior slice owns the single outcome, and
the scanner move is the implementation detail it needs. This review found no
remaining slice-specific concern.

## Execution complete

Product advice: no change. The shipped-import check now guards the remaining
SEED-423 cleanup, so later module moves can proceed in their queued order.
