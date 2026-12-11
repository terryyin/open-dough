# Launch Grok Build from the dashboard

**Identity:** SEED-479#launch-grok-build-from-the-dashboard

**Source:** [Launch Grok Build from the dashboard](../../seeds/SEED-479-launch-grok-build-from-the-dashboard.md#launch-grok-build-from-the-dashboard)

## Goal and scope

A developer using the dashboard can choose Grok Build, see the models the
current CLI lists, and start a session the dashboard keeps.

Included: the `cursor-agent` host's developer-facing name, model listing, new
session start, and resume of a recorded session. The stored host id stays
`cursor`. The invoked executable stays `cursor-agent`.

Excluded: Accepted ADR edits, other backlog stories, cloud-agent launches,
token usage, code and file renames, historical findings, and installed
guidance that mentions Cursor as a past or separate tool. No dashboard login
flow. [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
keeps the name Sessions sidebar; its sentence that says "Running Cursor
sessions" stays for a human wording update.

Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout. Focused proof is the cursor host journeys named on each slice.
Hosted CI runs the rest. A long macOS check runs on a fully awake machine on
AC power under `caffeinate -s -i`.

## Architecture and PFE

The responsibility is listing models and keeping a session for the local
agent CLI the dashboard already launches. That CLI is Grok Build 2.0.15, and
`cursor-agent`, `grok`, and `agent` are the same program. The existing
solution is `dashboard/server/hosts/cursor` together with the `cursor` entry
in `dashboard/src/hostDescription.ts`. Change that host. Do not add a second
host or a second model parser.

- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md):
  Sessions sidebar, Story card, and Side panel keep those names. The optional
  running-sessions section stays that section; slice 5 changes the tool label
  the developer reads.
- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  change `cursorOptions` and the launch and resume command builders in place.
  The existing `cursor-agent` stand-in
  (`dashboard/test-support/support/fakeCursor.ts` and
  `fakeCursorModels.ts`) changes its printed listing and the argv it already
  recognizes. Add no test-support file or wrapper.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  the model listing is proved in Dashboard Backend Test. Journeys that already
  open the launch dialog stay in `e2e/`.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  changed cursor journeys act when the control is shown, with retrying
  assertions and no new fixed wait.

## Decisive premises

Observations on 2026-12-11, preparation workspace at `f855ddad2`, Node
v24.21.0, installed `grok 2.0.15 (f5c6f2a85b5a, public 1.0.106)`, not logged
in (`grok about` reported User Email "Not logged in").

| Premise | Consuming operation and result |
| --- | --- |
| Signed-out `cursor-agent models` exits 0 and prints a preamble plus `* default (default)`, and the dashboard treats that as no models. | `cursorOptions(AbortSignal.timeout(10000))` from `dashboard/server/hosts/cursor/options.ts` via `node --experimental-strip-types`. Threw `CursorModelLookupError`: "Cursor CLI returned no recognizable models." Stdout was the signed-out listing; stderr was empty. |
| `create-chat` is not a subcommand, and `--workspace` is not a flag. `--session-id`, `--resume`, and `--cwd` are documented. | `grok help create-chat` printed `unrecognized subcommand 'create-chat'`. `grok --help` has no `--workspace`. The same help documents `--session-id` for a new UUID, `--resume`, and `--cwd`. |
| Signed in as terry@odd-e.com on 2026-12-11, `cursor-agent models` exits 0. After the preamble (`You are logged in with cursor.com.`, `Default model: grok-4.7`, `Available models:`), models are bullets: `  - <id>`, and the current default is `  * grok-4.7 (default)`. `(default)` marks the current default. The offered name is the id unless another parenthetical is present. | Same CLI as the rows above, after `cursor-agent login`. Stderr was empty. Slices 2–4 consume this grammar. A parenthetical other than `default` remains a display name so the existing fixture names still parse. |
| A new session is `cursor-agent --session-id <uuid> --cwd <dir>`. Resume is `cursor-agent --resume <uuid> --cwd <dir>`. Neither uses `create-chat` or `--workspace`. | Scratch `/tmp/grok-session-probe-Vl8Q`, id `f563a162-37c8-40e2-8ec3-78f8210ed225`. Create printed `pong` and resume printed `ack`, both exit 0. The probe also passed `--max-turns 1 --output-format plain -p` so the process exited. The dashboard types the prompt into the pty and does not pass `-p`. `--model` stays on the first client when a model is chosen. |

## Outside-in proof

| Promise | Owning slice and observation |
| --- | --- |
| Signed-out and signed-in listings become offered models, not a failed lookup | 2, after 1 records the signed-in grammar |
| A chosen model starts a kept session without `create-chat` or `--workspace` | 3, using the argv slice 1 records |
| A recorded `cursor` session resumes with the current command | 4 |
| The developer-facing host name is Grok Build | 5 |
| Host id `cursor` and command name `cursor-agent` stay | 3 and 5: stored host and executable assertions that already require them stay green |

Slices 2–4 may still show the name Cursor. Slice 5 replaces that interim label.

## Slices

### 1. Record the signed-in listing and a real session command

Type: Behavior
Status: done

Behavior: Grok Build 2.0.15 is installed and the developer can sign in → the
developer runs the steps below → the plan's premise row records the signed-in
`models` stdout and the argv that creates a session and resumes it. A
different listing grammar, or a create/resume that still needs `create-chat`
or `--workspace`, stops slices 2–4 until this plan is revised to that result.

Recorded 2026-12-11. The signed-in listing is the bullet grammar in the
premises, and create/resume use `--session-id`/`--resume` with `--cwd`.

The developer does these steps. The agent cannot sign in or start a billed
session for them.

1. Run `cursor-agent whoami`. If it is not signed in, run `cursor-agent login`
   and finish that sign-in.
2. Run `cursor-agent models` and keep the stdout.
3. In a scratch directory, start one short session with a new UUID. Try
   `cursor-agent --session-id <uuid> --cwd <scratch> -p <one line>` first,
   then resume that id with `cursor-agent --resume <uuid> --cwd <scratch>`.
   Keep the argv that actually created and resumed, including a refusal.

Proof: the premise row quotes that stdout and argv, with the CLI version and
the time. No product edit in this slice.

### 2. The dialog lists the models the CLI prints

Type: Behavior
Status: done

Behavior: `cursor-agent models` prints the bullet grammar slice 1 recorded,
including the signed-out `* default (default)` listing and signed-in
`  - <id>` / `  * <id> (default)` lines → the developer opens this host's
launch dialog → each printed model is offered by its id, or by a
parenthetical that is not `default`, and the dialog does not say the model
list could not be read. The dialog may still say Cursor until slice 5.

Change `cursorOptions` in place so it reads that grammar and ignores the
preamble. Keep one grammar, the one slice 1 records. Update the lines
`writeCursorModelListing` already writes. Add no parser module and no
test-support file. Apply
[`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) before editing
a selected test.

Proof: the signed-out stdout from the premise, fed through `cursorOptions`,
returns `default`. The backend model specs, with the stand-in printing the
confirmed grammar, offer those models. Then the model journey shows them in
the dialog.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/agent-launch-cursor-model-verification.spec.ts dashboard/backend-tests/launches/agent-launch-cursor-model-admission.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/launches/agent-launch-cursor-model.spec.ts e2e/launches/agent-launch-cursor-model-verification.spec.ts
```

Accepted 2026-12-11 from this checkout. The backend command passed 8 tests.
The e2e command exited 0; a passing run stays silent. Refactor skipped: the
parser stays in `options.ts`, the existing listing writer emits these bullets,
and the old `<id> - <name>` grammar is gone.

### 3. A start keeps a new Grok Build session

Type: Behavior
Status: done

Behavior: the developer chooses a listed model and starts a story session →
the dashboard starts `cursor-agent` with the create argv slice 1 recorded,
in the project directory, with that model, and without `create-chat` or
`--workspace` → the session is kept, the record's host is `cursor`, and the
stored continuation uses the resume argv from slice 1.

Change `launch.ts` and the existing stand-in's create path in place. Search
`create-chat` under `dashboard/` and `e2e/` and update new-start readers in
this slice. Resume readers stay with slice 4. Apply dough-makeme before a
selected test edit, and
[`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
before an `e2e/` edit. Run `npm run --silent typecheck:dashboard` when a
signature changes.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/agent-launch-start-session-handoff-cursor.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/launches/agent-launch-start-cursor.spec.ts
```

Add any other spec the `create-chat` search shows asserting a new start.

Accepted 2026-12-11. Backend handoff, admission, and the terminal launch, exit, stop, and rejoin specs passed. The updated Cursor end-to-end specs exited 0, including the start journey and the unconfirmed-stop journeys. A prompted start checks that the runner is reachable before it records a session. Refactor skipped: `command.ts` is the one argv shared by launch and replacement. Resume of a stored `--workspace` command stays with slice 4.

### 4. Opening a recorded session uses the current resume command

Type: Behavior
Status: done

Behavior: a session stored with host `cursor`, a session id, and a workspace,
including one whose continuation still contains `--workspace` → the developer
opens it → the dashboard runs the resume argv slice 1 recorded for that id
and workspace, and keeps the session.

Build that command from the stored id and workspace in
`recoveryResume.ts` and `terminal.ts`, rather than replaying retired flags.
Change the existing stand-in in place. Apply dough-makeme and
dough-page-objects as in slice 3. Typecheck when a signature changes.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/sessions/cursor-runner-restart-shapes.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/sessions/cursor-session-recovery.spec.ts e2e/sessions/cursor-session-recovery-replacement.spec.ts
```

Accepted 2026-12-11. The restart and environment specs passed, including a saved `--workspace` command resumed as `--cwd` and `--resume`. The recovery end-to-end specs exited 0. Refactor skipped: both readers call the argv `command.ts` already shares.

### 5. The host the developer reads is named Grok Build

Type: Behavior
Status: done

Behavior: the developer opens the launch dialog, a model error, or the
Sessions sidebar's running-sessions section → the tool is named Grok Build.
`chooseHost("cursor")`, the stored host id, and `cursor-agent` stay.

Change developer-visible copy in `hostDescription.ts` and the running-sessions
section, plus launch and resume sentences that name this tool Cursor. Leave
code identifiers and comments. Search `dashboard/src` and `e2e/` for the old
visible sentences and update the tests that assert them. Apply dough-makeme
and dough-page-objects before those edits. Run each spec the search shows
reading a changed sentence, including:

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/launches/agent-launch-cursor-model.spec.ts e2e/sessions/cursor-runner-sessions.spec.ts e2e/sessions/cursor-sessions-sidebar-navigation.spec.ts
```

Accepted 2026-12-11. Lint and the dashboard backend and frontend specs that read the renamed sentences passed. The end-to-end set that reads them exited 0 (45 tests), including the launch dialog, model catalog, runner sentences, and the running-sessions section. Host id `cursor` and `cursor-agent` stay. The matched screen "Cursor could not load this chat." stays. Refactor skipped: the sentences stay in the existing catalog, runner wording, and explanation owners. No new representation.

## Current decisions

- One host, id `cursor`, command `cursor-agent`.
- Slice 1's transcript and argv are the contract for slices 2–4.
- The model listing keeps a single grammar. Effort ids stay on the existing
  projector when the recorded ids still use its suffixes.
- This plan does not edit ADR 0008.

## Planning review

Slice-plan refinement was not needed: five slices, one host, one listing
grammar, and the name change is a single later slice rather than a second
outcome inside the launch work. No remaining slice-specific concern. Slices
2–4 showing the name Cursor until slice 5 is the interim label that slice
replaces.

## Execution complete

Product advice: no change. The dashboard names this host Grok Build in the
launch dialog, model catalog, runner sentences, and running-sessions section.
Host id `cursor` and `cursor-agent` stay. The load-chat screen contract and
ADR 0008 stay with their existing owners. Hosted CI for the implementation
revision was still pending at review.
