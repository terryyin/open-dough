# Land a launch the first time

**Identity:** SEED-010#land-a-launch-first-time

**Source:** [Land a launch the first time](../../seeds/SEED-010-learn-from-execution-retrospectives.md#land-a-launch-first-time).
Evidence: [ODF-644](../../../docs/maintainer/findings/ODF-644.md) and
[ODF-645](../../../docs/maintainer/findings/ODF-645.md).

## Goal and scope

An agent started from the Dashboard lands its first work on trunk at the first
attempt, without reading delivery scripts or guessing the checkout. The seed
holds the scope and key examples. The work changes the `fresh` usage line and
guide under `Distribution/src/skills/dough-execute-plan/`, and one refusal in
`dashboard/server/launchLandingGit.ts` with the two specs that assert it.

Excluded:

- Which checkout the Dashboard accepts, and the launch's reporting instruction.
- Other options the `fresh` usage line leaves out.
- Resolving an omitted landing context for the only open launch.
- The installed copies under `.agents/skills/` and `.claude/skills/`. A release
  updates them.
- The story's Evaluation. It is observed in later launches, after release.

## Existing solutions

- `fresh` already takes `--landing-context` through the flag reader it shares
  with `deliver`, and the
  [launch landing guidance](../../../Distribution/src/skills/dough-land/references/dashboard-completion.md#retain-the-launch-landing)
  already says when to supply it. The guide links that guidance; it does not
  restate it.
- `verifyLanding` already holds the launch's recorded workspace as
  `prepare.workspace` when it compares HEAD with the candidate, and the
  reporting command already relays a refusal's message to stderr. The refusal
  uses both as they are.

North Star: [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
The changed cases use the existing landing setup in their own spec files.
Nothing is added to test support.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| `fresh` reads `--landing-context` from its command line. | At `c656c9401`, 2026-12-31: `readIncrementCliRequest(["fresh", "--mode", "trunk", …, "--landing-context", "/abs/landing-context.json"])` returned `fresh: true` and `request.landingContext` with that path. ODF-644 retains a `fresh` publication on 0.3.125 whose landing was recorded with the option. |
| The usage line is what a caller sees for a wrong command, and it lists the option for `deliver` only. | Same revision: `node …/execution-increment-delivery.mjs bogus` printed the three usage lines to stderr and exited 2. The `fresh` line ends at `--message-file FILE`. |
| A message thrown for the HEAD mismatch reaches the caller unchanged, and one backend case sees it. | Scratch edit at `c656c9401`: the HEAD check threw a 409 refusal naming `prepare.workspace`, and the catch passed refusals through. `landingPinRecovery.spec.ts` "a prepare admits only this launch's comparison of its workspace HEAD" failed at its first row (`revision: base`) on the message; the other three cases passed. Reverted. |
| The same message reaches the reporting command's stderr with the recorded workspace path. | Same scratch edit: `story-branch-landing-capture.spec.ts` "…refuses a candidate that is not the workspace HEAD" failed on its expected substring. Stderr read "Landing capture was not acknowledged: …" followed by the launch's worktree path as recorded. Reverted. |
| No other test or source reads the current refusal text. | `grep -rn "workspace candidate and commit comparison"` over `*.ts` and `*.mjs` at `c656c9401`: `launchLandingGit.ts`, and the two specs above. |
| File sizes against the 250-line limit. | `wc -l` at `c656c9401`: `launchLandingGit.ts` 228, `landingPinRecovery.spec.ts` 250, `story-branch-landing-capture.spec.ts` 246, `execution-increment-request.mjs` 85, `execution-increment-fresh-context.test.mjs` 137, `fresh-increment.md` 159. |

Unobserved: an admitted launch's refusal from an owned worktree with the main
checkout recorded. The check and the message read the same recorded workspace,
so the path named is the one the check compares.

## Current decisions

- The refusal reads "This is not the HEAD of the established launch's workspace
  `<path>`.", with the workspace as the launch recorded it. It keeps status 409.
  The Dashboard cannot see which checkout sent the request, so the message
  states only this.
- Only the HEAD comparison gets that message. A different repository, a
  comparison that is not two commits with the base in the candidate's history,
  and a launch branch or observed trunk outside the candidate's history keep
  "This is not the established launch's workspace candidate and commit
  comparison."
- `landingPinRecovery.spec.ts` is at 250 lines. The changed case stays within
  the limit by replacing its expected messages in place. If it cannot, the
  prepare-admission case moves to its own spec file beside it, with the setup it
  uses.
- The usage test runs the command as a caller does and reads stderr.

## Ordered slices

Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) when the
selector enables it for an edited file. Each changed or new case fails before
its change.

### 1. The `fresh` usage line and guide name the landing context

Type: Behavior
Status: done

Behavior: an agent in a Dashboard launch prepares its first Trunk Mode `fresh`
publication → it reads the
[`fresh` guide](../../../Distribution/src/skills/dough-execute-plan/references/fresh-increment.md#publish),
or runs the command wrongly and reads its usage → both show
`--landing-context`, and the guide says it belongs on the launch's first trunk
publication and links the launch landing guidance.

Follow [author-open-dough-skills](../../../.agents/skills/author-open-dough-skills/SKILL.md)
and its behavior review. Edit the command block and one sentence of
`fresh-increment.md`.

Proof: a new case in `execution-increment-fresh-context.test.mjs` runs
`execution-increment-delivery.mjs` with an unknown command and finds
`[--landing-context PATH]` on the `fresh` usage line. The behavior review is
walked for a Trunk Mode launch that holds a `landing-context.json` and reads
only the `fresh` guide.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/execution-increment-fresh-context.test.mjs
```

### 2. A landing refused for the wrong HEAD names the launch's workspace

Type: Behavior
Status: done

Behavior: a launch recorded one checkout as its workspace and its first landing
names a candidate that is not that checkout's HEAD → the landing is prepared →
it is refused with 409, and the message gives the recorded workspace's path.
When the candidate is that HEAD and the comparison's base is not a commit in
its history, the refusal keeps its current text and names no path.

Proof: in `landingPinRecovery.spec.ts`, the prepare-admission case expects the
new message with its workspace for the `revision: base` row, keeps the current
message for its other rows, and gains one row whose revision is the workspace
HEAD and whose base is not a commit. In
`story-branch-landing-capture.spec.ts`, the refused prepare expects the launch's
workspace path in the reporting command's stderr.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- dashboard/backend-tests/server/landingPinRecovery.spec.ts
npm run --silent lint -- --authored && npm run --silent test:e2e -- e2e/review/story-branch-landing-capture.spec.ts
```

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| The `fresh` usage line lists the option | 1 | New case |
| The `fresh` guide shows the option, says when to pass it, and links the landing guidance | 1 | Behavior review |
| A first `fresh` publication with the option records the landing | 1 | Unchanged behavior; first premise |
| A landing refused for the wrong HEAD gives the recorded workspace's path | 2 | Changed backend row |
| The publication command prints that path | 2 | Changed e2e expectation |
| A refusal for another cause names no checkout | 2 | New backend row; existing rows keep their message |
| An accepted landing is recorded as today | 2 | Both spec files stay green |

## Plan review

Refinement was not needed: two slices with independent outcomes and proof
loops, each observed by a scratch run. This review found no remaining
slice-specific concern.

## Execution

- Story Branch Mode, Airi-chan, publisher `dashboard-territory.local-open-dough`.
  Execution checkout `/Users/terryyin/git/open-dough/.worktrees/land-a-launch-the-first-time`
  on `codex/land-a-launch-the-first-time`, integration `/Users/terryyin/git/open-dough`
  on `main`. Started at `6bf9a64ef7c0478ca6fa4b1dcf2d74a225245d6d`.
  Take `ac1a447a0306ed6717bf2a50df89e215b419b2dd` accepted on
  `origin/main` and the origin story branch. Take CI unobserved.
- GitHub Actions `terryyin/open-dough`, story branch push, `ci.yml` (CI).
  Codex observer `airi-fb229b1d`, key
  `ci-watch-execution:terryyin/open-dough:codex/land-a-launch-the-first-time:airi-fb229b1d`,
  cell `g10:10`, session 73487, PID 91318, `/tmp/dough-ci-501/watch-VjNPkW`.

### Slice 1 proof

The focused command above failed on the missing option with Homebrew Bash 5
and passed after the change. The CLI test reads real stderr and distinguishes
the `fresh` line from `deliver`. The guide walkthrough with a Dashboard Trunk
Mode launch led directly to the supplied file for the first trunk push and to
the existing landing instructions. Parsing was unchanged. Independent review
found no refactor needed. Use Homebrew Bash 5 first on PATH for shell tests.

Slice 1 published to `origin/codex/land-a-launch-the-first-time` at
`2ec7c7ace29ca0f9886892135566c2338b86bae4` on the Take.

### Slice 2 proof

Both focused commands failed on the missing path before the server change.
All four backend and three end-to-end tests then passed. The prepare case
distinguished a wrong HEAD from a tree base with the correct HEAD. The real
reporting command printed the recorded workspace, left no preparation on
refusal, and recorded the subsequent valid merge. Independent review found
no refactor needed. The separate main-checkout example remains inferred from
the shared workspace input to the HEAD check and the message.

Slice 2 published to the same branch at
`b311e7597fc6282ba852447029ef34f5973295dd` on slice 1.

### Outcome review

The two published slices are the complete implementation since the Take.
The end-to-end refusal drove the server change and covers stderr and recovery.
The handler test owns comparison variants and state protection. No support code
was added. The shared guide links to the landing procedure, consistent with
[ADR 0006, Write skills for executing agents](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md).
Installed copies await release under
[ADR 0003, Release lifecycle and versioning](../../../docs/adrs/0003-tagged-release-versioning-accepted.md).
No correction identified. Process review follows the assertion coverage check
during wrap-up.

## Execution complete

Product advice: No change. The existing option and workspace check cover the
story once callers can discover them. The next five qualifying launches after
release will show whether the guidance and refusal settle both findings.
